import type { TripOutline } from "./labels";

export type Role = "owner" | "support" | "checker" | "numbers";

export interface Staff {
  uid: string;
  name: string;
  email: string;
  role: Role;
  since: Date;
}

export interface Person {
  uid: string;
  name: string;
  email: string;
  joined: Date;
  seen: Date | null;
  paused: boolean;
  /** Which edition of the terms they agreed to. */ terms?: string;
  /** Their preferences live in a second document, so lists come without them. */
  likes?: { city: string; moods: string[]; budget: number; language: string };
  /** They switched on "Count my visits", so their visits may be counted. Unknown in lists. */ counted?: boolean;
}
/** What the panel shows about someone without opening their trips. */
export interface Footprint {
  /** Days they came by, oldest first. */ days: string[];
  steps: Partial<Record<"join" | "save" | "plan" | "went", string>>;
  trips: (TripOutline & { made: string })[];
}
/** What someone keeps in Avara. Only readable for an hour after writing down why. */
export interface Kept {
  trips: OpenTrip[];
  saved: { title: string; kind: string }[];
}
export interface OpenTrip {
  id: string;
  title: string;
  start: string | null;
  days: { title: string; items: string[] }[];
  notes: string[];
}

export const CHECKS = [
  {
    key: "registration",
    name: "Business registration",
    ask: "GST or registration number matches the public register.",
  },
  { key: "place", name: "Address and photos match", ask: "A video call or visit shows the place in the photos." },
  { key: "owner", name: "Owner identity", ask: "The person who signed up runs the business. Look, don't keep copies." },
  {
    key: "safety",
    name: "Fire and safety paperwork",
    ask: "The certificates this kind of business needs are in date.",
  },
] as const;
export type CheckKey = (typeof CHECKS)[number]["key"];
export type CheckState = "todo" | "passed" | "problem";
/** How a check is written in the history: "Owner identity: passed. Spoke on video." */
export const checkLine = (key: CheckKey, state: CheckState, note: string) =>
  `${CHECKS.find((c) => c.key === key)!.name}: ${state === "todo" ? "not checked yet" : state}. ${note}`.trim();

export type BusinessStatus = "waiting" | "approved" | "declined" | "paused";
export interface Business {
  id: string;
  name: string;
  kind: string;
  /** Slug of a place on the site. */ place: string;
  contact: { name: string; email: string; phone: string };
  owner: string;
  status: BusinessStatus;
  sent: Date;
  about: string;
  checks: Record<CheckKey, { state: CheckState; note: string }>;
}

export type ReportStatus = "new" | "open" | "closed";
export interface Report {
  id: string;
  kind: string;
  details: string;
  contact: string;
  about?: string;
  status: ReportStatus;
  sent: Date;
  answered: Date | null;
  closed: Date | null;
  holder?: string;
  outcome?: string;
}

/** Everything staff can do that changes something. Each one leaves a line in the history. */
export type Did =
  | "person.pause"
  | "person.restore"
  | "person.open"
  | "business.check"
  | "business.approve"
  | "business.decline"
  | "business.pause"
  | "report.take"
  | "report.answer"
  | "report.close"
  | "staff.add"
  | "staff.role"
  | "staff.remove";
export interface HistoryEntry {
  id: string;
  did: Did;
  by: string;
  byName: string;
  /** Id of the person, business, report or colleague. */ about: string;
  /** Never a traveller's name: people can delete their account, and this list can't be edited. */ aboutName: string;
  why: string;
  at: Date;
}

export interface Page<T> {
  items: T[];
  /** Hand this back to get the next page. Missing when there is no more. */ next?: unknown;
}
export type PeopleShow = "newest" | "recent" | "quiet" | "paused";

/** Everything the panel can ask for or change. One version talks to the database, the other to invented data. */
export interface Source {
  count(label: string): Promise<number>;
  /** People whose last visit was on or after that day. */ seenSince(day: string): Promise<number>;
  approvedIn(place: string): Promise<number>;

  people(show: PeopleShow, search: string, after?: unknown): Promise<Page<Person>>;
  person(uid: string): Promise<Person | null>;
  footprint(uid: string): Promise<Footprint>;
  pausePerson(uid: string, paused: boolean, why: string): Promise<void>;
  /** When this colleague's hour with what that person keeps ends, or null if it isn't running. */
  openUntil(uid: string): Promise<Date | null>;
  open(uid: string, why: string): Promise<void>;
  kept(uid: string): Promise<Kept>;

  businesses(status: BusinessStatus): Promise<Business[]>;
  business(id: string): Promise<Business | null>;
  check(id: string, key: CheckKey, state: CheckState, note: string): Promise<void>;
  decide(id: string, status: Exclude<BusinessStatus, "waiting">, why: string): Promise<void>;

  reports(status: "waiting" | "closed"): Promise<Report[]>;
  report(id: string): Promise<Report | null>;
  handleReport(id: string, step: "take" | "answer" | "close", outcome?: string): Promise<void>;

  staff(): Promise<Staff[]>;
  setRole(person: Pick<Person, "uid" | "name" | "email">, role: Role): Promise<void>;
  removeStaff(uid: string): Promise<void>;

  history(about?: string, after?: unknown): Promise<Page<HistoryEntry>>;
}
