import {
  EmailAuthProvider,
  deleteUser,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reload,
  signOut,
  type User as Person,
} from "firebase/auth";
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  runTransaction,
  serverTimestamp,
  type CollectionReference,
  type DocumentReference,
  type Timestamp,
  type Transaction,
  writeBatch,
} from "firebase/firestore/lite";
import { DEFAULTS } from "@/data/defaults";
import { EDITION } from "@/data/legal";
import { uid } from "@/lib/format";
import type { ConsentRecord, PrivacySettings, Settings, Shelf, Trip } from "@/types";
import type { AvaraApi } from "../types";
import { app, auth, person, toUser } from "./app";
import { attempt, Refusal, Unreadable } from "./fault";
import { ACCOUNTS, EMULATORS } from "./project";
import { pack, readSettings, readShelf, readTrip } from "./shapes";

/** The small, request-only version of Firestore. Nothing stays connected, and nothing extra is kept in the browser. */
const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
if (ACCOUNTS === "emulator") connectFirestoreEmulator(db, EMULATORS.host, EMULATORS.firestore);

const home = (who: string) => doc(db, "users", who),
  tripsOf = (who: string) => collection(db, "users", who, "trips"),
  consentsOf = (who: string) => collection(db, "users", who, "consents"),
  shelfOf = (who: string) => doc(db, "users", who, "shelf", "saved"),
  settingsOf = (who: string) => doc(db, "users", who, "shelf", "preferences");
/** An id has to be usable as part of a document's address. */
const usable = (id: string) => /^[\w-]{1,200}$/.test(id) && !/^__.*__$/.test(id);
const iso = (t: unknown) => (t as Timestamp).toDate().toISOString();

/** Thrown to leave a transaction without writing anything. */
class Alone extends Error {}

/** Change one document, starting from the copy the account holds now. Two devices writing at once take turns. */
async function change<T extends Trip | Shelf | Settings>(
  at: DocumentReference,
  read: (raw: unknown) => T,
  edit: (now: T | null) => T | null,
  also?: (tx: Transaction, now: T | null, next: T | null) => void,
): Promise<T | null> {
  let kept: T | null = null;
  try {
    return await runTransaction(
      db,
      async (tx) => {
        const raw = (await tx.get(at)).data(),
          now = raw ? read(raw) : null,
          next = edit(now);
        if (next === now) {
          kept = now;
          throw new Alone();
        }
        if (next) {
          const wire = pack(next);
          read(wire); // Whatever another device couldn't open again never goes up.
          tx.set(at, wire);
        } else tx.delete(at);
        also?.(tx, now, next);
        return next;
      },
      { maxAttempts: 3 },
    );
  } catch (e) {
    if (e instanceof Alone) return kept;
    throw e;
  }
}

export const trips: AvaraApi["trips"] = {
  list: (who) =>
    attempt(async () => {
      await person(who);
      const out: { trips: Trip[]; unread: string[] } = { trips: [], unread: [] };
      (await getDocs(tripsOf(who))).forEach((d) => {
        try {
          out.trips.push(readTrip(d.data()));
        } catch {
          out.unread.push(d.id);
        }
      });
      return out;
    }),
  update: (who, id, edit) =>
    attempt(async () => {
      await person(who);
      if (!usable(id)) throw new Unreadable();
      return change(doc(tripsOf(who), id), readTrip, edit);
    }),
};

export const shelf: AvaraApi["shelf"] = {
  get: (who) =>
    attempt(async () => {
      await person(who);
      const raw = (await getDoc(shelfOf(who))).data();
      return raw ? readShelf(raw) : null;
    }),
  update: (who, edit) =>
    attempt(async () => {
      await person(who);
      return change(shelfOf(who), readShelf, edit);
    }),
};

export const settings: AvaraApi["settings"] = {
  get: (who) =>
    attempt(async () => {
      await person(who);
      const raw = (await getDoc(settingsOf(who))).data();
      return raw ? readSettings(raw) : null;
    }),
  update: (who, edit) =>
    attempt(async () => {
      await person(who);
      return change(settingsOf(who), readSettings, edit, (tx, now, next) => {
        const before = (now ?? DEFAULTS).privacy;
        for (const about of Object.keys(next?.privacy ?? {}) as (keyof PrivacySettings)[])
          if (next!.privacy[about] !== before[about])
            tx.set(doc(consentsOf(who), uid("c")), {
              about,
              given: next!.privacy[about],
              edition: EDITION,
              at: serverTimestamp(),
            });
      });
    }),
};

/** The most deletions to send at once. Firestore takes 500. */
const LOT = 400;

async function empty(from: CollectionReference) {
  const all = (await getDocs(from)).docs;
  for (let i = 0; i < all.length; i += LOT) {
    const lot = writeBatch(db);
    all.slice(i, i + LOT).forEach((d) => lot.delete(d.ref));
    await lot.commit();
  }
}
/** Delete everything kept for someone. */
async function clear(who: string) {
  await empty(tripsOf(who));
  // The account goes in the same step as the records of what was agreed to. From then on nothing new can be added.
  const records = (await getDocs(consentsOf(who))).docs,
    step = writeBatch(db);
  for (const at of [shelfOf(who), settingsOf(who), home(who)]) step.delete(at);
  records.slice(0, LOT).forEach((d) => step.delete(d.ref));
  await step.commit();
  // Records that didn't fit in that step, and anything another device got in just before it.
  await empty(consentsOf(who));
  await empty(tripsOf(who));
}
/** Firebase only deletes a sign-in soon after someone has proved who they are. */
async function prove(p: Person, password?: string) {
  if (!p.providerData.some((w) => w.providerId === EmailAuthProvider.PROVIDER_ID))
    return void (await (await import("./google")).proveWithGoogle(p));
  try {
    await reauthenticateWithCredential(p, EmailAuthProvider.credential(p.email!, password ?? ""));
  } catch (e) {
    if (["auth/invalid-credential", "auth/wrong-password"].includes((e as { code?: string }).code ?? ""))
      throw new Refusal("That isn't your password, so nothing has been deleted.");
    throw e;
  }
}

export const account: AvaraApi["account"] = {
  opened: (who) =>
    attempt(async () => {
      await person(who);
      const at = (await getDoc(home(who))).data();
      return at ? { since: iso(at.createdAt) } : null;
    }),

  open: (who, edition) =>
    attempt(async () => {
      await person(who);
      const record = doc(consentsOf(who), `terms-${edition}`),
        both = () =>
          writeBatch(db)
            .set(home(who), { v: 1, createdAt: serverTimestamp(), terms: edition })
            .set(record, { about: "terms", given: true, edition, at: serverTimestamp() })
            .commit();
      try {
        await both();
      } catch {
        // It may have been opened a moment ago, here or on another device. Then the refusal is the right answer.
        if (!(await getDoc(home(who))).exists()) {
          // An account that has gone can leave its record behind, and a record is never written over.
          await deleteDoc(record);
          await both();
        }
      }
      return { since: iso((await getDoc(home(who))).data()!.createdAt) };
    }),

  details: (who) =>
    attempt(async () => {
      const p = await person(who);
      await reload(p);
      return {
        user: toUser(p),
        confirmed: p.emailVerified,
        ways: p.providerData.flatMap((w) =>
          w.providerId === EmailAuthProvider.PROVIDER_ID
            ? ["password" as const]
            : w.providerId === GoogleAuthProvider.PROVIDER_ID
              ? ["google" as const]
              : [],
        ),
      };
    }),

  consents: (who) =>
    attempt(async () => {
      await person(who);
      const out: ConsentRecord[] = [];
      (await getDocs(consentsOf(who))).forEach((d) => {
        const { about, given, edition, at } = d.data();
        out.push({ id: d.id, about, given, edition, at: iso(at) });
      });
      return out.sort((a, b) => a.at.localeCompare(b.at));
    }),

  remove: (who, password) =>
    attempt(async () => {
      const p = await person(who);
      await prove(p, password);
      await clear(who);
      await deleteUser(p);
      return null;
    }),

  abandon: (who) =>
    attempt(async () => {
      const p = await person(who);
      // Opened after all, perhaps on another device. Then it stays.
      if ((await getDoc(home(who))).exists()) await signOut(auth);
      else {
        await clear(who);
        await deleteUser(p).catch(() => signOut(auth));
      }
      return null;
    }),
};
