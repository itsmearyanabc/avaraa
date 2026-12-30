import { agencies, agencyBySlug, sampleQuotes } from "@/data/agencies";
import { cities } from "@/data/cities";
import { destinationBySlug, destinations } from "@/data/destinations";
import { eventBySlug, events } from "@/data/events";
import { nearby } from "@/data/nearby";
import { stayBySlug, stays } from "@/data/stays";
import { indiaToday, nextEventDate } from "@/lib/event-date";
import { addDays, isoDay } from "@/lib/format";
import type { AvaraApi } from "../types";
import { planDate } from "./date-plan";
import { streamPlan } from "./planner";

const wait = (ms = 260) => new Promise<void>((r) => setTimeout(r, typeof window === "undefined" ? 0 : ms));
/** Every word has to appear somewhere. A trailing "s" is forgiven, so "waterfalls" finds a waterfall. */
const has = (q: string | undefined, ...t: string[]) => {
  const text = t.join(" ").toLowerCase();
  return (q ?? "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => text.includes(w) || (w.length > 3 && w.endsWith("s") && text.includes(w.slice(0, -1))));
};
const notConnected = (message: string) => ({ ok: false as const, code: "not-connected" as const, message });
const noAccounts = async () => {
  await wait(500);
  return notConnected("Accounts aren't connected in this build, so nothing was sent.");
};

export const mockApi: AvaraApi = {
  destinations: {
    async list(q = {}) {
      await wait();
      const month = q.month ?? new Date().getMonth() + 1;
      const out = destinations.filter(
        (d) =>
          has(
            q.q,
            d.name,
            d.state,
            d.tags.join(" "),
            d.moods.join(" "),
            d.line,
            d.aliases.join(" "),
            d.activities.map((a) => a.title).join(" "),
            d.food.map((f) => f.dish).join(" "),
          ) &&
          (!q.moods?.length || q.moods.some((m) => d.moods.includes(m))) &&
          (!q.maxBudget || d.perDay.budget * d.days[0] <= q.maxBudget) &&
          (!q.days ||
            (q.days === "short"
              ? d.days[0] <= 2
              : q.days === "medium"
                ? d.days[0] <= 4 && d.days[1] >= 3
                : d.days[1] >= 5)) &&
          (!q.verifiedOnly || stays.some((s) => s.destination === d.slug && s.verification.status === "verified")),
      );
      const s = q.sort ?? "recommended",
        lead = (d: (typeof out)[number]) =>
          (q.moods?.length
            ? Math.min(
                ...q.moods.map((m) => {
                  const i = d.moods.indexOf(m);
                  return i < 0 ? 9 : i;
                }),
              )
            : 0) + (d.bestMonths.includes(month) ? 0 : 2);
      return [...out].sort((a, b) =>
        s === "budget"
          ? a.perDay.budget - b.perDay.budget
          : s === "duration"
            ? a.days[0] - b.days[0]
            : s === "name"
              ? a.name.localeCompare(b.name)
              : lead(a) - lead(b),
      );
    },
    async get(slug) {
      return destinationBySlug(slug);
    },
  },
  stays: {
    async list(q = {}) {
      await wait();
      const out = stays.filter(
        (s) =>
          has(q.q, s.name, s.area, s.kind, destinationBySlug(s.destination)!.name, s.amenities.join(" ")) &&
          (!q.destination || s.destination === q.destination) &&
          (!q.kinds?.length || q.kinds.includes(s.kind)) &&
          (!q.maxPrice || s.pricePerNight <= q.maxPrice) &&
          (!q.verifiedOnly || s.verification.status === "verified"),
      );
      return q.sort === "price-low"
        ? out.sort((a, b) => a.pricePerNight - b.pricePerNight)
        : q.sort === "price-high"
          ? out.sort((a, b) => b.pricePerNight - a.pricePerNight)
          : out;
    },
    async get(slug) {
      return stayBySlug(slug);
    },
    async availability() {
      await wait(500);
      return notConnected("Live availability isn't connected yet. You can keep these dates as a demo booking.");
    },
  },
  events: {
    async list(q = {}) {
      await wait();
      const today = indiaToday(),
        limit = q.when === "week" ? 7 : q.when === "month" ? 30 : 400;
      return events
        .map((e) => ({ ...e, date: isoDay(nextEventDate(e, today)) }))
        .filter((e) => {
          const d = nextEventDate(e, today),
            diff = Math.round((+d - +addDays(today, 0)) / 864e5);
          return (
            (!q.city || e.city === q.city) &&
            (!q.category || e.category === q.category) &&
            has(q.q, e.title, e.venue, e.category) &&
            diff < limit &&
            (q.when !== "weekend" || (diff < 7 && [0, 5, 6].includes(d.getDay())))
          );
        })
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    async get(slug) {
      return eventBySlug(slug);
    },
  },
  nearby: {
    async list(q) {
      await wait(180);
      return nearby.filter(
        (n) =>
          n.city === q.city &&
          (!q.maxCost || n.cost <= q.maxCost) &&
          (!q.maxHours || n.hours <= q.maxHours) &&
          (!q.interests?.length || q.interests.some((i) => n.interests.includes(i))),
      );
    },
    async cities() {
      return cities;
    },
  },
  agencies: {
    async list(serves) {
      await wait();
      return agencies.filter((a) => !serves || a.serves.includes(serves));
    },
    async get(slug) {
      return agencyBySlug(slug);
    },
    async requestQuote() {
      await wait(600);
      return notConnected("Your request is saved on this device. Sending it to agencies needs the Avara backend.");
    },
    async sampleQuotes(r) {
      await wait(400);
      return sampleQuotes(r.id, r.agencySlugs, r.budget);
    },
  },
  planner: {
    stream: streamPlan,
    async date(i) {
      await wait(900);
      return planDate(i);
    },
  },
  auth: {
    connected: false,
    prepare() {},
    signIn: noAccounts,
    signUp: noAccounts,
    async google() {
      return notConnected("Google sign-in isn't switched on yet, so nothing was sent. The form below still works.");
    },
    current: noAccounts,
    watch: () => () => {},
    signOut: noAccounts,
    rename: noAccounts,
    sendReset: noAccounts,
    readReset: noAccounts,
    finishReset: noAccounts,
    sendConfirmation: noAccounts,
    confirmEmail: noAccounts,
  },
  account: {
    opened: noAccounts,
    open: noAccounts,
    details: noAccounts,
    consents: noAccounts,
    visit: noAccounts,
    visits: noAccounts,
    remove: noAccounts,
    abandon: noAccounts,
  },
  trips: { list: noAccounts, update: noAccounts },
  shelf: { get: noAccounts, update: noAccounts },
  settings: { get: noAccounts, update: noAccounts },
  bookings: {
    async confirm() {
      await wait(700);
      return notConnected("Payments aren't connected. No money has moved and no reservation was made.");
    },
  },
  partners: {
    async apply() {
      await wait(600);
      return notConnected("We can't receive applications from this demo build. Keep a copy of what you wrote.");
    },
  },
  safety: {
    async report() {
      await wait(600);
      return notConnected("Reports can't be delivered from this demo build. In an emergency in India, call 112.");
    },
  },
};
