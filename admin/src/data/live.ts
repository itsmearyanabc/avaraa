/**
 * The real database. What each colleague may read or change is decided by the database's own rules
 * (firestore.rules), not here: this file only asks. Every change is sent together with its line in the history, and
 * the rules refuse one without the other.
 */
import {
  collection,
  collectionGroup,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
  type DocumentSnapshot,
  type Firestore,
  type Query,
  type QueryConstraint,
} from "firebase/firestore";
import { addDays, dayOf } from "./labels";
import { checkLine } from "./types";
import type {
  Business,
  Did,
  HistoryEntry,
  Kept,
  OpenTrip,
  Page,
  PeopleShow,
  Person,
  Report,
  Role,
  Source,
  Staff,
} from "./types";

const PAGE = 25;
export const HOUR = 3_600_000;
/** Someone who left the team keeps their document, so the history stays readable, but this role opens nothing. */
const GONE = "none";

const date = (v: unknown): Date | null =>
  v instanceof Timestamp ? v.toDate() : typeof v === "string" && v ? new Date(v) : null;
const text = (v: unknown) => (typeof v === "string" ? v : "");
type Snap = DocumentSnapshot<DocumentData>;

const toPerson = (s: Snap): Person => {
  const d = s.data() ?? {};
  return {
    uid: s.id,
    name: text(d.name),
    email: text(d.email),
    joined: date(d.createdAt) ?? new Date(0),
    seen: date(d.seenAt),
    paused: d.paused === true,
    terms: text(d.terms) || undefined,
  };
};
/** Someone who never changed a setting has no such document. Then nothing is known, and nothing may be counted. */
const toLikes = (s: Snap): Pick<Person, "likes" | "counted"> => {
  const { prefs, privacy } = s.data() ?? {};
  return {
    likes: prefs && {
      city: text(prefs.homeCity),
      moods: Array.isArray(prefs.moods) ? prefs.moods.map(text) : [],
      budget: Number(prefs.tripBudget) || 0,
      language: text(prefs.language),
    },
    counted: privacy?.analytics === true,
  };
};
const toBusiness = (s: Snap): Business => {
  const d = s.data() ?? {},
    check = (key: string) => ({ state: d.checks?.[key]?.state ?? "todo", note: text(d.checks?.[key]?.note) });
  return {
    id: s.id,
    name: text(d.name),
    kind: text(d.kind),
    place: text(d.place),
    contact: { name: text(d.contact?.name), email: text(d.contact?.email), phone: text(d.contact?.phone) },
    owner: text(d.owner),
    status: d.status,
    sent: date(d.sentAt) ?? new Date(0),
    about: text(d.about),
    checks: {
      registration: check("registration"),
      place: check("place"),
      owner: check("owner"),
      safety: check("safety"),
    },
  };
};
const toReport = (s: Snap): Report => {
  const d = s.data() ?? {};
  return {
    id: s.id,
    kind: text(d.kind),
    details: text(d.details),
    contact: text(d.contact),
    about: text(d.about) || undefined,
    status: d.status,
    sent: date(d.sentAt) ?? new Date(0),
    answered: date(d.answeredAt),
    closed: date(d.closedAt),
    holder: text(d.holderName) || undefined,
    outcome: text(d.outcome) || undefined,
  };
};
const toStaff = (s: Snap): Staff => {
  const d = s.data() ?? {};
  return {
    uid: s.id,
    name: text(d.name),
    email: text(d.email),
    role: d.role,
    since: date(d.since) ?? new Date(0),
  };
};
const toTrip = (s: Snap): OpenTrip => {
  const d = s.data() ?? {};
  return {
    id: s.id,
    title: text(d.title),
    start: text(d.startDate) || null,
    days: (d.days ?? []).map((day: DocumentData) => ({
      title: text(day.title),
      items: (day.items ?? []).map((item: DocumentData) => text(item.title)),
    })),
    notes: (d.notes ?? []).map((note: DocumentData) => text(note.text)),
  };
};

/** This colleague's own staff document, or null if they aren't on the team, or not any more. */
export async function staffMember(db: Firestore, uid: string): Promise<Staff | null> {
  const found = await getDoc(doc(db, "admins", uid));
  return found.exists() && found.data().role !== GONE ? toStaff(found) : null;
}

export function liveSource(db: Firestore, me: Pick<Staff, "uid" | "name">): Source {
  const activity = collectionGroup(db, "activity"),
    count = async (q: Query) => (await getCountFromServer(q)).data().count;

  /** Changes something and writes it in the history, both or neither. */
  async function change(
    entry: { did: Did; about: string; aboutName?: string; why?: string },
    write: (batch: ReturnType<typeof writeBatch>, stamp: { change: string }) => void,
  ) {
    const batch = writeBatch(db),
      line = doc(collection(db, "history"));
    batch.set(line, {
      by: me.uid,
      byName: me.name,
      did: entry.did,
      about: entry.about,
      aboutName: entry.aboutName ?? "",
      why: (entry.why ?? "").trim(),
      at: serverTimestamp(),
    });
    write(batch, { change: line.id });
    await batch.commit();
  }
  async function page<T>(from: Query, size: number, map: (s: Snap) => T, after?: unknown): Promise<Page<T>> {
    const more = after ? [startAfter(after)] : [],
      found = await getDocs(query(from, ...more, limit(size + 1))),
      docs = found.docs.slice(0, size);
    return { items: docs.map(map), next: found.docs.length > size ? docs[docs.length - 1] : undefined };
  }
  const opening = (uid: string) => doc(db, "openings", `${me.uid}_${uid}`);
  const nameOf = async (kind: "businesses" | "admins", id: string) =>
    text((await getDoc(doc(db, kind, id))).data()?.name);

  return {
    count: (label) => count(query(activity, where("labels", "array-contains", label))),
    seenSince: (day) => count(query(activity, where("seen", ">=", day))),
    approvedIn: (place) =>
      count(query(collection(db, "businesses"), where("place", "==", place), where("status", "==", "approved"))),

    async people(show, search, after) {
      const users = collection(db, "users"),
        monthAgo = Timestamp.fromDate(new Date(`${addDays(dayOf(new Date()), -29)}T00:00:00+05:30`));
      if (search) {
        // The database can only match the start of a word, so look at emails, and at names as they are usually typed.
        const starts = (field: string, with_: string) =>
            getDocs(
              query(users, where(field, ">=", with_), where(field, "<", `${with_}\uf8ff`), orderBy(field), limit(PAGE)),
            ),
          typed = search.trim(),
          capital = typed.charAt(0).toUpperCase() + typed.slice(1),
          found = await Promise.all([starts("email", typed.toLowerCase()), starts("name", capital)]),
          unique = new Map(found.flatMap((f) => f.docs).map((d) => [d.id, toPerson(d)]));
        return { items: [...unique.values()].slice(0, PAGE) };
      }
      const by: Record<PeopleShow, QueryConstraint[]> = {
        newest: [orderBy("createdAt", "desc")],
        recent: [orderBy("seenAt", "desc")],
        quiet: [where("seenAt", "<", monthAgo), orderBy("seenAt", "desc")],
        paused: [where("paused", "==", true)],
      };
      return page(query(users, ...by[show]), PAGE, toPerson, after);
    },
    async person(uid) {
      const [found, settings] = await Promise.all([
        getDoc(doc(db, "users", uid)),
        getDoc(doc(db, "users", uid, "shelf", "preferences")),
      ]);
      return found.exists() ? { ...toPerson(found), ...toLikes(settings) } : null;
    },
    async footprint(uid) {
      const docs = (await getDocs(collection(db, "users", uid, "activity"))).docs,
        starting = (prefix: string) => docs.filter((d) => d.id.startsWith(prefix));
      return {
        days: starting("day_")
          .map((d) => d.id.slice(4))
          .sort(),
        steps: Object.fromEntries(starting("step_").map((d) => [d.id.slice(5), text(d.data().day)])),
        trips: starting("trip_")
          .map((d) => ({ ...d.data().trip, made: text(d.data().day) }))
          .sort((a, b) => b.made.localeCompare(a.made)),
      };
    },
    pausePerson: (uid, paused, why) =>
      change({ did: paused ? "person.pause" : "person.restore", about: uid, why }, (batch, stamp) => {
        batch.update(doc(db, "users", uid), { paused, ...stamp });
        // Kept outside the account too, so deleting it and starting again doesn't lift the pause.
        if (paused) batch.set(doc(db, "pauses", uid), { at: serverTimestamp() });
        else batch.delete(doc(db, "pauses", uid));
      }),
    async openUntil(uid) {
      const at = date((await getDoc(opening(uid))).data()?.at),
        until = at ? new Date(at.getTime() + HOUR) : null;
      return until && until > new Date() ? until : null;
    },
    open: (uid, why) =>
      change({ did: "person.open", about: uid, why }, (batch, stamp) =>
        batch.set(opening(uid), { by: me.uid, about: uid, at: serverTimestamp(), ...stamp }),
      ),
    async kept(uid): Promise<Kept> {
      const [trips, shelf] = await Promise.all([
          getDocs(collection(db, "users", uid, "trips")),
          getDoc(doc(db, "users", uid, "shelf", "saved")),
        ]),
        items: DocumentData[] = shelf.data()?.items ?? [];
      return {
        trips: trips.docs.map(toTrip),
        saved: items.map((item) => ({ title: text(item.title), kind: text(item.kind) })),
      };
    },

    businesses: async (status) =>
      (await getDocs(query(collection(db, "businesses"), where("status", "==", status)))).docs
        .map(toBusiness)
        .sort((a, b) => a.sent.getTime() - b.sent.getTime()),
    async business(id) {
      const found = await getDoc(doc(db, "businesses", id));
      return found.exists() ? toBusiness(found) : null;
    },
    async check(id, key, state, note) {
      const aboutName = await nameOf("businesses", id);
      await change({ did: "business.check", about: id, aboutName, why: checkLine(key, state, note) }, (batch, stamp) =>
        batch.update(doc(db, "businesses", id), { [`checks.${key}`]: { state, note: note.trim() }, ...stamp }),
      );
    },
    async decide(id, status, why) {
      const did = { approved: "business.approve", declined: "business.decline", paused: "business.pause" } as const,
        aboutName = await nameOf("businesses", id);
      await change({ did: did[status], about: id, aboutName, why }, (batch, stamp) =>
        batch.update(doc(db, "businesses", id), { status, ...stamp }),
      );
    },

    async reports(status) {
      const wanted = status === "closed" ? ["closed"] : ["new", "open"],
        found = await getDocs(query(collection(db, "reports"), where("status", "in", wanted), limit(200)));
      return found.docs.map(toReport).sort((a, b) => a.sent.getTime() - b.sent.getTime());
    },
    async report(id) {
      const found = await getDoc(doc(db, "reports", id));
      return found.exists() ? toReport(found) : null;
    },
    async handleReport(id, step, outcome) {
      const did = { take: "report.take", answer: "report.answer", close: "report.close" } as const,
        set = {
          take: { status: "open", holder: me.uid, holderName: me.name },
          answer: { answeredAt: serverTimestamp() },
          close: { status: "closed", closedAt: serverTimestamp(), outcome: (outcome ?? "").trim() },
        }[step];
      await change({ did: did[step], about: id, why: outcome }, (batch, stamp) =>
        batch.update(doc(db, "reports", id), { ...set, ...stamp }),
      );
    },

    staff: async () =>
      (await getDocs(collection(db, "admins"))).docs
        .filter((d) => d.data().role !== GONE)
        .map(toStaff)
        .sort((a, b) => a.since.getTime() - b.since.getTime()),
    async setRole(person, role: Role) {
      const at = doc(db, "admins", person.uid),
        before = (await getDoc(at)).data()?.role,
        already = before !== undefined && before !== GONE;
      await change(
        { did: already ? "staff.role" : "staff.add", about: person.uid, aboutName: person.name, why: role },
        (batch, stamp) =>
          already
            ? batch.update(at, { role, ...stamp })
            : batch.set(at, { name: person.name, email: person.email, role, since: serverTimestamp(), ...stamp }),
      );
    },
    async removeStaff(uid) {
      const aboutName = await nameOf("admins", uid);
      await change({ did: "staff.remove", about: uid, aboutName }, (batch, stamp) =>
        batch.update(doc(db, "admins", uid), { role: GONE, ...stamp }),
      );
    },

    history: (about, after) =>
      page(
        query(collection(db, "history"), ...(about ? [where("about", "==", about)] : []), orderBy("at", "desc")),
        PAGE,
        (s): HistoryEntry => {
          const d = s.data() ?? {};
          return {
            id: s.id,
            did: d.did,
            by: text(d.by),
            byName: text(d.byName),
            about: text(d.about),
            aboutName: text(d.aboutName),
            why: text(d.why),
            at: date(d.at) ?? new Date(),
          };
        },
        after,
      ),
  };
}
