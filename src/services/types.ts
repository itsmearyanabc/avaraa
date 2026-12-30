import type {
  AccountDetails,
  Agency,
  AvaraEvent,
  BookingDraft,
  City,
  ConsentRecord,
  Destination,
  Interest,
  Mood,
  NearbyExperience,
  PlannerEvent,
  PlanRequest,
  Preferences,
  Quotation,
  QuoteRequest,
  Result,
  Settings,
  Shelf,
  Stay,
  Trip,
  User,
} from "@/types";
import type { ActivityDoc, Visit } from "@/lib/visits";

export interface DestinationQuery {
  q?: string;
  moods?: Mood[];
  maxBudget?: number;
  days?: "short" | "medium" | "long";
  verifiedOnly?: boolean;
  sort?: "recommended" | "budget" | "duration" | "name";
  month?: number;
}
export interface StayQuery {
  q?: string;
  destination?: string;
  kinds?: Stay["kind"][];
  maxPrice?: number;
  verifiedOnly?: boolean;
  sort?: "recommended" | "price-low" | "price-high";
}
export interface EventQuery {
  city?: string;
  category?: string;
  when?: "any" | "week" | "weekend" | "month";
  q?: string;
}
export interface NearbyQuery {
  city: string;
  maxCost?: number;
  maxHours?: number;
  interests?: Interest[];
}
export interface DatePlanInput {
  city: string;
  budget: number;
  date?: string;
  time: "afternoon" | "evening" | "night";
  vibe: "easy" | "romantic" | "playful" | "adventurous";
  food: "anything" | "vegetarian" | "vegan" | "seafood";
  transport: "walk" | "auto" | "car";
  likes?: Interest[];
  /** Change one of these to get a different suggestion for that part of the evening. */
  turn?: { start: number; food: number; end: number };
}
export interface DateStep {
  part: "start" | "food" | "end";
  time: string;
  title: string;
  note: string;
  cost: number;
  area?: string;
}
export interface DatePlan {
  id: string;
  title: string;
  steps: DateStep[];
  travel: number;
  total: number;
  budget: number;
}

/** What the planner knows besides the message itself. `taste` is only sent when personalising is switched on. */
export interface PlannerContext {
  trip?: Trip;
  homeCity?: string;
  language?: Preferences["language"];
  taste?: Pick<Preferences, "moods" | "tier" | "dna" | "tripBudget">;
}

/** The complete surface the UI needs from a backend. Swap the implementation in services/index.ts. */
export interface AvaraApi {
  destinations: {
    list(q?: DestinationQuery): Promise<Destination[]>;
    get(slug: string): Promise<Destination | undefined>;
  };
  stays: {
    list(q?: StayQuery): Promise<Stay[]>;
    get(slug: string): Promise<Stay | undefined>;
    availability(slug: string, from: string, to: string): Promise<Result<{ rooms: number }>>;
  };
  events: {
    list(q?: EventQuery): Promise<(AvaraEvent & { date: string })[]>;
    get(slug: string): Promise<AvaraEvent | undefined>;
  };
  nearby: { list(q: NearbyQuery): Promise<NearbyExperience[]>; cities(): Promise<City[]> };
  agencies: {
    list(serves?: string): Promise<Agency[]>;
    get(slug: string): Promise<Agency | undefined>;
    requestQuote(r: QuoteRequest): Promise<Result<QuoteRequest>>;
    sampleQuotes(r: QuoteRequest): Promise<Quotation[]>;
  };
  planner: {
    stream(r: PlanRequest, ctx: PlannerContext, signal?: AbortSignal): AsyncGenerator<PlannerEvent>;
    date(i: DatePlanInput): Promise<DatePlan>;
  };
  auth: {
    /** False until accounts are switched on. Screens then offer a demo profile, and nothing below is called. */
    connected: boolean;
    /** Fetch the code that signing in needs, so the first tap is quick. Contacts nobody. */
    prepare(): void;
    signIn(e: string, p: string): Promise<Result<User>>;
    signUp(i: { name: string; email: string; password: string }): Promise<Result<User>>;
    /** Opens Google's own window. */
    google(): Promise<Result<User>>;
    /** Whoever is signed in on this browser, checked with the service. Null when the session is over. */
    current(): Promise<Result<User | null>>;
    /** Reports the person now, and again whenever that changes, here or in another tab. Returns a way to stop. */
    watch(cb: (u: User | null) => void): () => void;
    signOut(): Promise<Result<null>>;
    rename(name: string): Promise<Result<User>>;
    /** Succeeds for any address, so nobody can use it to find out who has an account. */
    sendReset(email: string): Promise<Result<null>>;
    /** The address a reset link was sent to. */
    readReset(code: string): Promise<Result<string>>;
    finishReset(code: string, password: string): Promise<Result<null>>;
    sendConfirmation(): Promise<Result<null>>;
    confirmEmail(code: string): Promise<Result<null>>;
  };
  /** `who` is the signed-in person's id. Naming them in every call means one person's things can never land in another's account. */
  account: {
    /** When the account was opened. Null for someone who has signed in but not agreed to the terms yet. */
    opened(who: string): Promise<Result<{ since: string; paused?: boolean } | null>>;
    /** Opens it, and records in the same step that these terms were agreed to. */
    open(who: string, edition: string): Promise<Result<{ since: string }>>;
    details(who: string): Promise<Result<AccountDetails>>;
    consents(who: string): Promise<Result<ConsentRecord[]>>;
    /** Notes that they came by. Counts it only for someone who said yes, and forgets the rest for someone who said no. */
    visit(who: string, visit: Visit): Promise<Result<null>>;
    /** Everything noted about their visits, for the copy they can download. */
    visits(who: string): Promise<Result<ActivityDoc[]>>;
    /** Deletes everything in the account, then the sign-in itself. If it is cut off it can be run again. */
    remove(who: string, password?: string): Promise<Result<null>>;
    /** For someone who signed in but stopped before agreeing to the terms. Leaves nothing about them behind. */
    abandon(who: string): Promise<Result<null>>;
  };
  /**
   * What someone keeps in their account. `update` is given the copy held there now and returns what it should become.
   * Return the same object to leave it alone, or null to delete a trip. It can run more than once, when two devices write
   * at the same moment.
   */
  trips: {
    /** `unread` lists trips this version of the app can't make sense of. Leave those alone. */
    list(who: string): Promise<Result<{ trips: Trip[]; unread: string[] }>>;
    update(who: string, id: string, edit: (now: Trip | null) => Trip | null): Promise<Result<Trip | null>>;
  };
  shelf: {
    get(who: string): Promise<Result<Shelf | null>>;
    update(who: string, edit: (now: Shelf | null) => Shelf | null): Promise<Result<Shelf | null>>;
  };
  settings: {
    get(who: string): Promise<Result<Settings | null>>;
    /** Every privacy switch that changes is recorded with the account's consents. */
    update(who: string, edit: (now: Settings | null) => Settings | null): Promise<Result<Settings | null>>;
  };
  bookings: { confirm(b: BookingDraft): Promise<Result<BookingDraft>> };
  partners: {
    apply(i: {
      business: string;
      kind: string;
      city: string;
      email: string;
      about: string;
    }): Promise<Result<{ reference: string }>>;
  };
  safety: { report(i: { kind: string; details: string; contact?: string }): Promise<Result<{ reference: string }>> };
}
