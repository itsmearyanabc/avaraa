"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULTS, FIRST_COLLECTIONS } from "@/data/defaults";
import { uid } from "@/lib/format";
import { printAll, takeApart, unsent, type Library, type Seen } from "@/lib/library";
import type {
  BookingDraft,
  ChatMessage,
  Conversation,
  NotificationSettings,
  Outing,
  Preferences,
  PrivacySettings,
  QuoteRequest,
  SavedItem,
  Trip,
  User,
} from "@/types";

/** The account this browser holds a copy of, and what the two last agreed on. */
export interface AccountLink {
  id: string;
  name: string;
  since: string;
  seen: Seen;
  /** What this browser has already noted about visits, so nothing is written twice. See visits.ts. */
  noted?: Record<string, string>;
}
export interface SyncStatus {
  /** The account has been read since this page was opened, so an empty list really is empty. */
  ready: boolean;
  /**
   * - saving: changes are on their way.
   * - offline, busy: they are waiting here, and will be tried again.
   * - refused: the account wouldn't take some of them.
   * - paused: the team has paused the account, so it takes nothing new.
   * - closed: the account needs setting up again before it can hold anything.
   */
  state: "opening" | "saved" | "saving" | "offline" | "busy" | "refused" | "paused" | "closed";
  /** Changes that haven't reached the account yet. */
  waiting: number;
  /** Trips saved by a newer version of the app, which this one can't show. */
  unread: number;
}

/** Everything that belongs to whoever is using the browser. The rest belongs to the device. */
const OWN = [
  "user",
  "account",
  "prefs",
  "privacy",
  "notifications",
  "saved",
  "collections",
  "trips",
  "activeTripId",
  "chat",
  "history",
  "outings",
  "quotes",
  "bookings",
  "aside",
] as const;
type Own = Pick<AvaraState, (typeof OWN)[number]>;

export interface AvaraState {
  hydrated: boolean;
  user: User | null;
  /** Set while someone is signed in to a real account. It outlives the session only if changes were still waiting to go up. */
  account: AccountLink | null;
  /** What was here before someone signed in and left it out of their account. It comes back when they sign out. */
  aside: Own | null;
  sync: SyncStatus;
  prefs: Preferences;
  privacy: PrivacySettings;
  notifications: NotificationSettings;
  /** The visitor paused the waves, clouds and other moving artwork. */
  still: boolean;
  saved: SavedItem[];
  collections: string[];
  trips: Trip[];
  activeTripId: string | null;
  chat: ChatMessage[];
  history: Conversation[];
  outings: Outing[];
  quotes: QuoteRequest[];
  bookings: BookingDraft[];
  toasts: { id: string; text: string; action?: { label: string; run: () => void } }[];
  toast(text: string, action?: { label: string; run: () => void }): void;
  dismissToast(id: string): void;
  toggleSave(i: Omit<SavedItem, "at">): void;
  moveSaved(key: string, collection?: string): void;
  addCollection(n: string): void;
  removeCollection(n: string): void;
  upsertTrip(t: Trip): void;
  deleteTrip(id: string): void;
  duplicateTrip(id: string): string | null;
  setActiveTrip(id: string | null): void;
  pushChat(m: ChatMessage): void;
  patchChat(id: string, p: Partial<ChatMessage>): void;
  newChat(): void;
  openChat(id: string): void;
  dropChat(id: string): void;
  setPrefs(p: Partial<Preferences>): void;
  setPrivacy(p: Partial<PrivacySettings>): void;
  setNotifications(p: Partial<NotificationSettings>): void;
  setStill(still: boolean): void;
  setUser(u: User | null): void;
  /**
   * Someone has signed in. `bring` moves what is in this browser into their account. `count` is their answer about counting
   * visits, given when an account is opened. Without it, whatever their account says stays as it is.
   */
  join(u: User, since: string, bring: boolean, count?: boolean): void;
  /** Take the account's copy out of this browser. `tidy` also takes what was only ever kept here, such as conversations. */
  leave(tidy: boolean): void;
  keepOuting(o: Outing): void;
  dropOuting(id: string): void;
  addQuote(q: QuoteRequest): void;
  dropQuote(id: string): void;
  upsertBooking(b: BookingDraft): void;
  dropBooking(id: string): void;
  eraseEverything(): void;
}
/** Where all of this is kept in the browser. */
export const STORAGE = "avara-demo";

/** What an account starts with. */
export const BLANK: Library = { ...DEFAULTS, trips: [], saved: [], collections: FIRST_COLLECTIONS, outings: [] };
/** With nothing agreed on yet, an untouched browser and an untouched account count as the same. */
export const START = printAll(takeApart(BLANK));
const OPENING: SyncStatus = { ready: false, state: "opening", waiting: 0, unread: 0 };

const initial = {
  ...BLANK,
  user: null,
  account: null,
  aside: null,
  activeTripId: null,
  chat: [],
  history: [],
  quotes: [],
  bookings: [],
  still: false,
};

/** How many changes haven't reached the account yet. */
export const waitingIn = (s: AvaraState) => (s.account ? unsent(takeApart(s), s.account.seen).length : 0);

/** The history list with the current conversation added to the top, if it holds anything worth keeping. */
function shelve(s: Pick<AvaraState, "chat" | "history" | "activeTripId">): Conversation[] {
  const first = s.chat.find((m) => m.role === "user");
  return first
    ? [
        {
          id: uid("chat"),
          title: first.text.slice(0, 80),
          messages: s.chat,
          tripId: s.activeTripId,
          at: new Date().toISOString(),
        },
        ...s.history,
      ].slice(0, 12)
    : s.history;
}

let disk: Storage | undefined;
/** What this tab last wrote to the browser's storage, or read from it. */
let latest: string | null = null;

export const useAvara = create<AvaraState>()(
  persist(
    (set, get) => ({
      ...initial,
      hydrated: false,
      sync: OPENING,
      toasts: [],
      toast(text, action) {
        const id = uid("t");
        set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, action }] }));
        setTimeout(() => get().dismissToast(id), action ? 7000 : 4200);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      toggleSave(i) {
        const on = get().saved.some((x) => x.key === i.key);
        set((s) => ({
          saved: on ? s.saved.filter((x) => x.key !== i.key) : [{ ...i, at: new Date().toISOString() }, ...s.saved],
        }));
        get().toast(
          on ? `${i.title} removed from saved` : `${i.title} saved to your scrapbook`,
          on ? { label: "Undo", run: () => get().toggleSave(i) } : undefined,
        );
      },
      moveSaved: (key, collection) =>
        set((s) => ({ saved: s.saved.map((x) => (x.key === key ? { ...x, collection } : x)) })),
      addCollection: (n) => set((s) => (s.collections.includes(n) ? s : { collections: [...s.collections, n] })),
      removeCollection: (n) =>
        set((s) => ({
          collections: s.collections.filter((c) => c !== n),
          saved: s.saved.map((x) => (x.collection === n ? { ...x, collection: undefined } : x)),
        })),
      upsertTrip: (t) =>
        set((s) => ({
          trips: s.trips.some((x) => x.id === t.id) ? s.trips.map((x) => (x.id === t.id ? t : x)) : [t, ...s.trips],
        })),
      deleteTrip: (id) =>
        set((s) => ({
          trips: s.trips.filter((t) => t.id !== id),
          activeTripId: s.activeTripId === id ? null : s.activeTripId,
        })),
      duplicateTrip(id) {
        const t = get().trips.find((x) => x.id === id);
        if (!t) return null;
        const n = uid("trip"),
          now = new Date().toISOString();
        set((s) => ({
          trips: [
            { ...t, id: n, title: `${t.title} (copy)`, status: "draft", shared: false, createdAt: now, updatedAt: now },
            ...s.trips,
          ],
        }));
        return n;
      },
      setActiveTrip: (activeTripId) => set({ activeTripId }),
      pushChat: (m) => set((s) => ({ chat: [...s.chat.slice(-59), m] })),
      patchChat: (id, p) => set((s) => ({ chat: s.chat.map((m) => (m.id === id ? { ...m, ...p } : m)) })),
      /** Put the current conversation away (keeping the last twelve) and start a clean page. */
      newChat: () => set((s) => ({ chat: [], activeTripId: null, history: shelve(s) })),
      openChat: (id) =>
        set((s) => {
          const c = s.history.find((x) => x.id === id);
          return c
            ? {
                chat: c.messages,
                activeTripId: s.trips.some((t) => t.id === c.tripId) ? c.tripId : null,
                history: shelve(s).filter((x) => x.id !== id),
              }
            : s;
        }),
      dropChat: (id) => set((s) => ({ history: s.history.filter((x) => x.id !== id) })),
      setPrefs: (p) => set((s) => ({ prefs: { ...s.prefs, ...p } })),
      setPrivacy: (p) => set((s) => ({ privacy: { ...s.privacy, ...p } })),
      setNotifications: (p) => set((s) => ({ notifications: { ...s.notifications, ...p } })),
      setStill: (still) => set({ still }),
      setUser: (user) => set({ user }),
      join: (user, since, bring, count) =>
        set((s) => {
          const back = s.account?.id === user.id,
            // Another person's things never go into this account. They wait here until this person has signed out.
            apart = !back && (!bring || !!s.account);
          return {
            ...(apart && {
              ...initial,
              still: s.still,
              aside: Object.fromEntries(OWN.map((k) => [k, s[k]])) as unknown as Own,
            }),
            // Agreeing to be counted is up to each person, so a switch left on in this browser never comes along.
            privacy: {
              ...(apart ? initial : s).privacy,
              analytics: count ?? (back && s.privacy.analytics),
            },
            user,
            sync: OPENING,
            account: {
              id: user.id,
              name: user.name,
              since,
              seen: back && s.account!.since === since ? s.account!.seen : START,
            },
          };
        }),
      leave: (tidy) =>
        set((s) => ({
          ...initial,
          still: s.still,
          sync: OPENING,
          ...(s.aside ?? (tidy ? {} : { chat: s.chat, history: s.history, quotes: s.quotes, bookings: s.bookings })),
        })),
      keepOuting: (o) => set((s) => ({ outings: [o, ...s.outings.filter((x) => x.id !== o.id)] })),
      dropOuting: (id) => set((s) => ({ outings: s.outings.filter((x) => x.id !== id) })),
      addQuote: (q) => set((s) => ({ quotes: [q, ...s.quotes] })),
      dropQuote: (id) => set((s) => ({ quotes: s.quotes.filter((q) => q.id !== id) })),
      upsertBooking: (b) =>
        set((s) => ({
          bookings: s.bookings.some((x) => x.id === b.id)
            ? s.bookings.map((x) => (x.id === b.id ? b : x))
            : [b, ...s.bookings],
        })),
      dropBooking: (id) => set((s) => ({ bookings: s.bookings.filter((b) => b.id !== id) })),
      eraseEverything: () => set({ ...initial }),
    }),
    {
      name: STORAGE,
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => {
        // This throws where the browser blocks storage. The app then carries on without keeping anything.
        const real = (disk = localStorage);
        return {
          getItem: (k) => (latest = real.getItem(k)),
          setItem: (k, v) => real.setItem(k, (latest = v)),
          removeItem: (k) => real.removeItem(k),
        };
      }),
      partialize: ({ hydrated: _h, toasts: _t, sync: _s, ...s }) => {
        void _h;
        void _t;
        void _s;
        return Object.fromEntries(
          Object.entries(s).filter(([, v]) => typeof v !== "function"),
        ) as unknown as AvaraState;
      },
      // Only the first time. Setting anything writes to storage, and another tab may have written something newer by then.
      onRehydrateStorage: () => () => {
        if (!useAvara.getState().hydrated) useAvara.setState({ hydrated: true });
      },
    },
  ),
);

/** Read what this browser has kept, once the page is on screen. */
export function restore() {
  if (disk) void useAvara.persist.rehydrate();
  else useAvara.setState({ hydrated: true });
}

let catching = false;
/** True while a change comes from another tab, which looks after sending it to the account. */
export const isCatchingUp = () => catching;
/** Take in what another tab has saved, so this one never writes an older copy over it. */
export function catchUp() {
  if (!disk || disk.getItem(STORAGE) === latest) return;
  catching = true;
  try {
    void useAvara.persist.rehydrate();
  } finally {
    catching = false;
  }
}
/** Keep every open tab showing the same thing. Returns a way to stop. */
export function followTabs() {
  const other = (e: StorageEvent) => {
      if (e.key === STORAGE) catchUp();
    },
    // A page that was put to sleep, or kept for the back button, hears nothing until it wakes.
    wake = () => {
      if (document.visibilityState === "visible") catchUp();
    };
  window.addEventListener("storage", other);
  window.addEventListener("pageshow", wake);
  document.addEventListener("visibilitychange", wake);
  return () => {
    window.removeEventListener("storage", other);
    window.removeEventListener("pageshow", wake);
    document.removeEventListener("visibilitychange", wake);
  };
}
