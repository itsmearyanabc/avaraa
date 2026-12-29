import type {
  Agency,
  AvaraEvent,
  BookingDraft,
  City,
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
  Stay,
  Trip,
  User,
} from "@/types";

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
    signIn(e: string, p: string): Promise<Result<User>>;
    signUp(i: { name: string; email: string; password: string }): Promise<Result<User>>;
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
