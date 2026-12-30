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
  updateDoc,
  type CollectionReference,
  type DocumentReference,
  type Timestamp,
  type Transaction,
  writeBatch,
} from "firebase/firestore/lite";
import { DEFAULTS } from "@/data/defaults";
import { EDITION } from "@/data/legal";
import { uid } from "@/lib/format";
import { stepDoc, tripDoc, visitDocs, type ActivityDoc } from "@/lib/visits";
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
  activityOf = (who: string) => collection(db, "users", who, "activity"),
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
const LOT = 400,
  FEW = 10;

async function empty(from: CollectionReference, except?: string) {
  const all = (await getDocs(from)).docs.filter((d) => d.id !== except);
  for (let i = 0; i < all.length; i += LOT) {
    const lot = writeBatch(db);
    all.slice(i, i + LOT).forEach((d) => lot.delete(d.ref));
    await lot.commit();
  }
}
/** Delete everything kept for someone. */
async function clear(who: string) {
  await empty(tripsOf(who));
  await empty(activityOf(who));
  // The account goes in the same step as the records of what was agreed to. From then on nothing new can be added.
  const records = (await getDocs(consentsOf(who))).docs,
    step = writeBatch(db);
  for (const at of [shelfOf(who), settingsOf(who), home(who)]) step.delete(at);
  records.slice(0, LOT).forEach((d) => step.delete(d.ref));
  await step.commit();
  // Records that didn't fit in that step, and anything another device got in just before it.
  await empty(consentsOf(who));
  await empty(tripsOf(who));
  await empty(activityOf(who));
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
      return at ? { since: iso(at.createdAt), paused: at.paused === true } : null;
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

  visit: (who, { day, joined, counting, steps, trips, gone }) =>
    attempt(async () => {
      const p = await person(who),
        at = (id: string) => doc(activityOf(who), id),
        missing = async (id: string) => !(await getDoc(at(id))).exists();
      await updateDoc(home(who), {
        name: toUser(p).name.slice(0, 120),
        email: p.email,
        seenAt: serverTimestamp(),
      });
      const first = writeBatch(db),
        add = (to: typeof first, { id, ...rest }: ActivityDoc) => to.set(at(id), rest);
      if (await missing("step_join")) add(first, stepDoc("join", joined, joined));
      if (!counting) {
        await first.commit();
        await empty(activityOf(who), "step_join");
        return null;
      }
      for (const mark of visitDocs(day, joined)) add(first, mark);
      // A first time stays the first time.
      for (const step of steps) if (await missing(`step_${step}`)) add(first, stepDoc(step, day, joined));
      await first.commit();
      // A few at a time, because the rules check every one of them.
      for (let i = 0; i < trips.length; i += FEW) {
        const lot = writeBatch(db);
        for (const outline of trips.slice(i, i + FEW)) {
          const before = (await getDoc(at(`trip_${outline.id}`))).data();
          add(lot, tripDoc(outline, before?.day ?? day));
        }
        await lot.commit();
      }
      for (const id of gone) await deleteDoc(at(`trip_${id}`));
      return null;
    }),

  visits: (who) =>
    attempt(async () => {
      await person(who);
      return (await getDocs(activityOf(who))).docs.map((d) => ({ ...d.data(), id: d.id }) as ActivityDoc);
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
