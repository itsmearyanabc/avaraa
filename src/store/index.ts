"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_CITY } from "@/data/cities";
import { uid } from "@/lib/format";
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

export interface AvaraState {
  hydrated: boolean;
  user: User | null;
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
  keepOuting(o: Outing): void;
  dropOuting(id: string): void;
  addQuote(q: QuoteRequest): void;
  dropQuote(id: string): void;
  upsertBooking(b: BookingDraft): void;
  dropBooking(id: string): void;
  eraseEverything(): void;
}
const initial = {
  user: null,
  saved: [],
  collections: ["Someday", "With friends"],
  trips: [],
  activeTripId: null,
  chat: [],
  history: [],
  outings: [],
  quotes: [],
  bookings: [],
  prefs: {
    homeCity: DEFAULT_CITY,
    moods: [],
    tier: "mid",
    tripBudget: 0,
    food: [],
    dna: { pace: 40, crowd: 35, comfort: 50, planning: 45 },
    language: "English",
  } as Preferences,
  privacy: {
    personalise: true,
    shareTripsByLink: false,
    agencyContact: false,
    analytics: false,
    location: false,
  } as PrivacySettings,
  notifications: { tripReminders: true, weekendIdeas: false, priceNotes: false, safety: true } as NotificationSettings,
  still: false,
};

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

export const useAvara = create<AvaraState>()(
  persist(
    (set, get) => ({
      ...initial,
      hydrated: false,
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
      name: "avara-demo",
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ hydrated: _h, toasts: _t, ...s }) => {
        void _h;
        void _t;
        return Object.fromEntries(
          Object.entries(s).filter(([, v]) => typeof v !== "function"),
        ) as unknown as AvaraState;
      },
      onRehydrateStorage: () => () => useAvara.setState({ hydrated: true }),
    },
  ),
);
