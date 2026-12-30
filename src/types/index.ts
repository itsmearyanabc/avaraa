/** Domain models shared by the UI and the service layer. Money is always whole INR. */
export type INR = number;
export type LatLng = [lat: number, lng: number];

/** "demo" records are sample content. The UI must label them and never treat them as bookable. */
export type Provenance = "demo" | "live";

export type Mood = "beach" | "mountains" | "date" | "wild" | "party" | "road" | "food" | "peace";
export type TripType = "solo" | "couple" | "friends" | "family" | "group" | "agency" | "surprise";
export type Slot = "morning" | "afternoon" | "evening" | "night";
export type ActivityKind =
  "water" | "nature" | "culture" | "food" | "adventure" | "chill" | "nightlife" | "transit" | "stay";
export type StayTier = "budget" | "mid" | "comfort";

export interface VerificationRecord {
  status: "verified" | "pending" | "unverified";
  provenance: Provenance;
  checks: { label: string; passed: boolean }[];
  checkedOn?: string;
}

export interface Photo {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  blur: string;
  focus?: string;
}
export interface Credit {
  title: string;
  author: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
}

export interface Activity {
  id: string;
  title: string;
  kind: ActivityKind;
  slot: Slot;
  hours: number;
  cost: INR;
  coords: LatLng;
  note: string;
}
export interface FoodPick {
  dish: string;
  where: string;
  cost: INR;
}
export interface TransportOption {
  mode: "flight" | "train" | "bus" | "road" | "ferry";
  detail: string;
}

export interface Destination {
  slug: string;
  name: string;
  state: string;
  coords: LatLng;
  aliases: string[];
  line: string;
  overview: string;
  note: string;
  moods: Mood[];
  tags: string[];
  bestMonths: number[];
  bestTime: string;
  days: [min: number, max: number];
  /** Indicative per-person spend for one day on the ground, excluding travel to the destination. */
  perDay: { budget: INR; mid: INR; comfort: INR };
  photos: string[];
  activities: Activity[];
  food: FoodPick[];
  transport: TransportOption[];
  safety: string[];
  provenance: Provenance;
}

export interface City {
  id: string;
  name: string;
  coords: LatLng;
}

export interface Stay {
  slug: string;
  name: string;
  destination: string;
  area: string;
  kind: "Hostel" | "Homestay" | "Boutique hotel" | "Resort" | "Heritage stay" | "Camp";
  tier: StayTier;
  pricePerNight: INR;
  sleeps: number;
  photos: string[];
  about: string;
  amenities: string[];
  policies: { label: string; value: string }[];
  rooms: { name: string; sleeps: number; price: INR }[];
  reviews: Review[];
  verification: VerificationRecord;
  provenance: Provenance;
  coords: LatLng;
}
export interface Review {
  id: string;
  author: string;
  rating: number;
  text: string;
  provenance: Provenance;
}

export type EventCategory = "Concert" | "Live music" | "Comedy" | "Festival" | "Workshop" | "Nightlife";
export interface AvaraEvent {
  slug: string;
  title: string;
  category: EventCategory;
  city: string;
  venue: string;
  area: string;
  coords: LatLng;
  photo: string;
  about: string;
  /** Demo events repeat weekly so date filters always have something to show. 0 = Sunday. */
  weekday: number;
  weekOffset: number;
  start: string;
  end: string;
  ageLimit?: string;
  tickets: { name: string; price: INR; state: "available" | "few" | "sold-out" }[];
  organiser: { name: string; verification: VerificationRecord };
  provenance: Provenance;
}

export interface NearbyExperience {
  id: string;
  title: string;
  city: string;
  area: string;
  hours: number;
  cost: INR;
  interests: Interest[];
  slot: Slot;
  note: string;
  coords: LatLng;
}
export type Interest = "food" | "nature" | "culture" | "music" | "active" | "slow";

export interface Agency {
  slug: string;
  name: string;
  base: string;
  photo: string;
  about: string;
  specialities: string[];
  serves: string[];
  since: number;
  packages: {
    id: string;
    title: string;
    destination: string;
    days: number;
    perPerson: INR;
    includes: string[];
    excludes: string[];
  }[];
  verification: VerificationRecord;
  provenance: Provenance;
  reviews: Review[];
}
export interface QuoteRequest {
  id: string;
  agencySlugs: string[];
  tripId?: string;
  destination: string;
  startDate: string;
  days: number;
  travellers: number;
  budget: INR;
  notes: string;
  contact: { name: string; email?: string; phone?: string };
  consent: { shareContact: boolean; followUps: boolean; at: string };
  createdAt: string;
  status: "draft-local" | "sent";
}
export interface Quotation {
  id: string;
  agencySlug: string;
  requestId: string;
  total: INR;
  stay: string;
  transport: string;
  meals: string;
  cancellation: string;
  validDays: number;
  provenance: Provenance;
}

export interface ItineraryItem {
  id: string;
  activityId?: string;
  title: string;
  kind: ActivityKind;
  slot: Slot;
  hours: number;
  cost: INR;
  note: string;
  coords?: LatLng;
}
export interface ItineraryDay {
  id: string;
  destination: string;
  title: string;
  items: ItineraryItem[];
}
export interface TripNote {
  id: string;
  text: string;
  at: string;
}
export interface Trip {
  id: string;
  title: string;
  from: string;
  destinations: string[];
  startDate?: string;
  travellers: number;
  type: TripType;
  budget?: INR;
  tier: StayTier;
  days: ItineraryDay[];
  notes: TripNote[];
  packed: string[];
  status: "draft" | "saved" | "upcoming" | "completed";
  shared: boolean;
  /** Opened from a link somebody sent. */ fromLink?: boolean;
  provenance: Provenance;
  createdAt: string;
  updatedAt: string;
}
/** A few hours out, from the date planner or the nearby page. */
export interface Outing {
  id: string;
  kind: "date" | "nearby";
  title: string;
  city: string;
  date?: string;
  steps: { time?: string; title: string; note: string; cost: INR; area?: string }[];
  total: INR;
  people: number;
  createdAt: string;
}
export interface BudgetLine {
  key: "travel" | "stay" | "food" | "local" | "activities";
  label: string;
  amount: INR;
  basis: string;
}
export interface Budget {
  lines: BudgetLine[];
  total: INR;
  perPerson: INR;
  limit?: INR;
  left?: INR;
}

export interface PlanRequest {
  prompt: string;
  from?: string;
  destination?: string;
  budget?: INR;
  startDate?: string;
  days?: number;
  travellers?: number;
  type?: TripType;
  moods?: Mood[];
}
export interface ChatMessage {
  id: string;
  role: "user" | "avara";
  text: string;
  options?: { slug: string; reason: string; estimate: INR }[];
  /** What the planner understood, so picking an option keeps the budget, days and people. */ brief?: Omit<
    PlanRequest,
    "prompt"
  >;
  compare?: string[];
  tripId?: string;
  chips?: string[];
  at: string;
}
/** A finished conversation, kept so it can be reopened. */
export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  tripId: string | null;
  at: string;
}
export type PlannerEvent =
  | { type: "status"; text: string }
  | { type: "text"; delta: string }
  | { type: "trip"; trip: Trip }
  | { type: "options"; options: NonNullable<ChatMessage["options"]>; brief: NonNullable<ChatMessage["brief"]> }
  | { type: "compare"; slugs: string[] }
  | { type: "chips"; chips: string[] }
  | { type: "error"; text: string }
  | { type: "done" };

export type SavedKind = "destination" | "stay" | "food" | "experience" | "event" | "inspiration";
export interface SavedItem {
  key: string;
  kind: SavedKind;
  ref: string;
  title: string;
  sub: string;
  photo?: string;
  href: string;
  collection?: string;
  at: string;
}

export interface Guest {
  name: string;
  email: string;
  phone: string;
}
/** "held-demo" is kept on this device only. "confirmed" may only be set from a real booking response. */
export interface BookingDraft {
  id: string;
  kind: "stay" | "event";
  ref: string;
  title: string;
  sub: string;
  photo?: string;
  amount: INR;
  qty: number;
  date?: string;
  until?: string;
  lines: { label: string; amount: INR }[];
  guest?: Guest;
  status: "draft" | "held-demo" | "confirmed" | "cancelled";
  createdAt: string;
}

export interface TravelDNA {
  pace: number;
  crowd: number;
  comfort: number;
  planning: number;
}
export interface Preferences {
  homeCity: string;
  moods: Mood[];
  tier: StayTier;
  /** Usual spend per person for a trip. 0 means they have not said. */ tripBudget: INR;
  food: string[];
  dna: TravelDNA;
  language: "English" | "Hindi" | "Hinglish";
}
export interface User {
  id: string;
  name: string;
  email: string;
  provenance: Provenance;
}
export interface PrivacySettings {
  personalise: boolean;
  shareTripsByLink: boolean;
  agencyContact: boolean;
  analytics: boolean;
  location: boolean;
}
export interface NotificationSettings {
  tripReminders: boolean;
  weekendIdeas: boolean;
  priceNotes: boolean;
  safety: boolean;
}

/** What someone keeps besides trips. */
export interface Shelf {
  items: SavedItem[];
  collections: string[];
  outings: Outing[];
}
/** How someone likes things, and what they allow. */
export interface Settings {
  prefs: Preferences;
  privacy: PrivacySettings;
  notifications: NotificationSettings;
}
export interface AccountDetails {
  user: User;
  /** They have shown the address is theirs, by following a link sent to it or by coming in with Google. */
  confirmed: boolean;
  /** How they can sign in. */
  ways: ("password" | "google")[];
}
/** One answer, as it was recorded when it was given. */
export interface ConsentRecord {
  id: string;
  about: "terms" | keyof PrivacySettings;
  given: boolean;
  /** Which edition of the terms and privacy policy was in force. */
  edition: string;
  at: string;
}

/**
 * Every service call resolves to this shape so screens handle failure the same way.
 * "busy" means the service asked us to come back later. "signed-out" means the session has ended.
 */
export type Result<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      code: "not-connected" | "not-found" | "invalid" | "network" | "busy" | "signed-out";
      message: string;
    };
