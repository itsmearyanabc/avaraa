/** The panel on invented data. It lives in this browser tab, and a reload brings everything back. */
import { dayOf } from "../labels";
import {
  checkLine,
  type Business,
  type HistoryEntry,
  type Page,
  type Person,
  type Report,
  type Role,
  type Source,
  type Staff,
} from "../types";
import { SAMPLE_WEEKS, samplePeople } from "./people";
import { sampleBusinesses, sampleReports, sampleStaff } from "./records";

const HOUR = 3_600_000,
  PAGE = 25;

export function sampleSource(now = new Date(), weeks = SAMPLE_WEEKS, wait = 120): Source & { me: Staff } {
  const today = dayOf(now),
    crowd = samplePeople(now, today, weeks),
    byId = new Map(crowd.map((c) => [c.person.uid, c])),
    counts = new Map<string, number>(),
    team = sampleStaff(now),
    me = team[0],
    businesses = sampleBusinesses(now),
    reports = sampleReports(now),
    opened = new Map<string, Date>(),
    history: HistoryEntry[] = [];
  for (const c of crowd)
    for (const doc of c.activity) for (const label of doc.labels) counts.set(label, (counts.get(label) ?? 0) + 1);

  const add = (entry: Pick<HistoryEntry, "did" | "about"> & Partial<HistoryEntry>) =>
    history.unshift({
      id: `h${history.length + 1}`,
      by: me.uid,
      byName: me.name,
      aboutName: "",
      why: "",
      at: new Date(),
      ...entry,
    });
  // A little history to start with, oldest first.
  const ago = (hours: number) => new Date(now.getTime() - hours * HOUR),
    by = (who: Staff) => ({ by: who.uid, byName: who.name });
  const quiet = crowd[Math.min(17, crowd.length - 1)].person;
  quiet.paused = true;
  add({ ...by(me), did: "staff.add", about: team[2].uid, aboutName: team[2].name, why: "checker", at: ago(24 * 52) });
  add({
    ...by(team[2]),
    did: "business.approve",
    about: "laterite-house",
    aboutName: "Laterite House",
    at: ago(24 * 33),
  });
  add({ ...by(me), did: "staff.add", about: team[3].uid, aboutName: team[3].name, why: "numbers", at: ago(24 * 20) });
  add({
    ...by(team[2]),
    did: "business.decline",
    about: "party-boat-goa",
    aboutName: "Party Boat Goa 24x7",
    why: "Registration number belongs to someone else, and no boat licence.",
    at: ago(24 * 11),
  });
  add({ ...by(team[1]), did: "report.close", about: "r-1031", why: reports[3].outcome, at: ago(24 * 6) });
  add({
    ...by(team[1]),
    did: "person.pause",
    about: quiet.uid,
    why: "Sent the same advert to eleven people through shared trips.",
    at: ago(50),
  });
  add({ ...by(team[1]), did: "report.take", about: "r-1044", at: ago(28) });
  add({ ...by(team[1]), did: "report.answer", about: "r-1044", at: ago(22) });
  add({
    ...by(team[2]),
    did: "business.check",
    about: "kadal-homestay",
    aboutName: "Kadal Homestay",
    why: checkLine("place", "problem", "Two photos show another building. Asked for new ones."),
    at: ago(4),
  });

  /** Answers after a moment, like a real database. Add ?fail to the address to see what a failure looks like. */
  const answer = async <T>(value: () => T): Promise<T> => {
    await new Promise((done) => setTimeout(done, wait));
    if (typeof location !== "undefined" && new URLSearchParams(location.search).has("fail"))
      throw new Error("Pretend failure");
    // A copy, so a page can't change the data by accident.
    return structuredClone(value());
  };
  const page = <T>(list: T[], after: unknown): Page<T> => {
    const from = typeof after === "number" ? after : 0;
    return { items: list.slice(from, from + PAGE), next: list.length > from + PAGE ? from + PAGE : undefined };
  };
  const need = <T>(found: T | undefined): T => {
    if (!found) throw new Error("Not found");
    return found;
  };
  const business = (id: string) => need(businesses.find((b) => b.id === id)),
    report = (id: string) => need(reports.find((r) => r.id === id)),
    seen = (p: Person) => p.seen?.getTime() ?? 0;

  return {
    me,
    count: (label) => answer(() => counts.get(label) ?? 0),
    seenSince: (day) =>
      answer(() => crowd.filter((c) => (c.activity.find((a) => a.id === "last")?.seen ?? "") >= day).length),
    approvedIn: (place) => answer(() => businesses.filter((b) => b.place === place && b.status === "approved").length),

    people: (show, search, after) =>
      answer(() => {
        const words = search.trim().toLowerCase(),
          all = crowd.map((c) => c.person);
        if (words)
          return {
            items: all
              .filter((p) => p.name.toLowerCase().startsWith(words) || p.email.startsWith(words))
              .slice(0, PAGE),
          };
        const monthAgo = now.getTime() - 30 * 24 * HOUR;
        const list = {
          newest: () => all.sort((a, b) => b.joined.getTime() - a.joined.getTime()),
          recent: () => all.sort((a, b) => seen(b) - seen(a)),
          quiet: () => all.filter((p) => seen(p) < monthAgo).sort((a, b) => seen(b) - seen(a)),
          paused: () => all.filter((p) => p.paused),
        }[show]();
        return page(list, after);
      }),
    person: (uid) => answer(() => byId.get(uid)?.person ?? null),
    footprint: (uid) =>
      answer(() => {
        const docs = need(byId.get(uid)).activity;
        return {
          days: docs
            .filter((d) => d.id.startsWith("day_"))
            .map((d) => d.day)
            .sort(),
          steps: Object.fromEntries(docs.filter((d) => d.id.startsWith("step_")).map((d) => [d.id.slice(5), d.day])),
          trips: docs
            .flatMap((d) => (d.trip ? [{ ...d.trip, made: d.day }] : []))
            .sort((a, b) => b.made.localeCompare(a.made)),
        };
      }),
    pausePerson: (uid, paused, why) =>
      answer(() => {
        need(byId.get(uid)).person.paused = paused;
        add({ did: paused ? "person.pause" : "person.restore", about: uid, why });
      }),
    openUntil: (uid) => answer(() => opened.get(uid) ?? null),
    open: (uid, why) =>
      answer(() => {
        opened.set(uid, new Date(Date.now() + HOUR));
        add({ did: "person.open", about: uid, why });
      }),
    kept: (uid) => answer(() => need(byId.get(uid)).kept),

    businesses: (status) =>
      answer(() => businesses.filter((b) => b.status === status).sort((a, b) => a.sent.getTime() - b.sent.getTime())),
    business: (id) => answer(() => businesses.find((b) => b.id === id) ?? null),
    check: (id, key, state, note) =>
      answer(() => {
        const b = business(id);
        b.checks[key] = { state, note: note.trim() };
        add({ did: "business.check", about: id, aboutName: b.name, why: checkLine(key, state, note) });
      }),
    decide: (id, status, why) =>
      answer(() => {
        const b: Business = business(id);
        b.status = status;
        const did = { approved: "business.approve", declined: "business.decline", paused: "business.pause" } as const;
        add({ did: did[status], about: id, aboutName: b.name, why });
      }),

    reports: (status) =>
      answer(() =>
        reports
          .filter((r) => (r.status === "closed") === (status === "closed"))
          .sort((a, b) => a.sent.getTime() - b.sent.getTime()),
      ),
    report: (id) => answer(() => reports.find((r) => r.id === id) ?? null),
    handleReport: (id, step, outcome) =>
      answer(() => {
        const r: Report = report(id);
        if (step === "take") Object.assign(r, { status: "open", holder: me.name });
        if (step === "answer") r.answered = new Date();
        if (step === "close") Object.assign(r, { status: "closed", closed: new Date(), outcome });
        const did = { take: "report.take", answer: "report.answer", close: "report.close" } as const;
        add({ did: did[step], about: id, why: outcome ?? "" });
      }),

    staff: () => answer(() => team),
    setRole: (person, role: Role) =>
      answer(() => {
        const already = team.find((s) => s.uid === person.uid);
        if (already) already.role = role;
        else team.push({ uid: person.uid, name: person.name, email: person.email, role, since: new Date() });
        add({ did: already ? "staff.role" : "staff.add", about: person.uid, aboutName: person.name, why: role });
      }),
    removeStaff: (uid) =>
      answer(() => {
        const at = team.findIndex((s) => s.uid === uid);
        const [gone] = team.splice(at, 1);
        add({ did: "staff.remove", about: uid, aboutName: gone.name });
      }),

    history: (about, after) => answer(() => page(about ? history.filter((h) => h.about === about) : history, after)),
  };
}
