# Connecting a backend

Every list, detail page, form and planner reply comes from one object, `api`, typed as `AvaraApi` in `src/services/types.ts`. Today it points at `src/services/mock`. To go live, write a second implementation and change one line in `src/services/index.ts`:

```ts
import { liveApi } from "./live";
export const api: AvaraApi = liveApi;
```

You can move over one group at a time:

```ts
export const api: AvaraApi = { ...mockApi, destinations: liveApi.destinations, stays: liveApi.stays };
```

No component imports the mock adapter directly. Some do look records up in the sample catalogue, which is the second job: see [Lookups](#lookups).

## Where calls run

- **Server:** page files under `src/app` call `api` while a page is being built. List pages pass that first result to the browser as `initial`.
- **Browser:** the hooks in `src/hooks/use-api.ts` call `api` through TanStack Query, with a five-minute cache and one retry.

So a live adapter has to work in both places. Use absolute URLs, and keep secrets out of it: anything in this file ships to the browser. Calls that need an API key (maps, payments, a language model) belong behind your own endpoint or a Next.js route handler.

The static version has no server at all, so `next/image` resizing, route handlers and `revalidate` don't run there. Its adapter can only call an API on another address that allows the site's origin (CORS). Once you need private endpoints, use the server build.

`/events` is redrawn every hour (`revalidate = 3600`) because its first item depends on the date. Destination, stay, event and agency pages are built once from the current list, and unknown slugs return a 404 (`dynamicParams = false`). When listings start changing between deployments, set `dynamicParams` to `true` and add a `revalidate` to those pages.

## The contract

| Call | Used on | Returns now | What the backend must do |
| --- | --- | --- | --- |
| `destinations.list(query)`, `.get(slug)` | Explore, home, planner | Sample guide data | Search, filter and sort. Costs are per person per day, without travel |
| `stays.list(query)`, `.get(slug)` | Stays | Invented listings | Real listings with a `VerificationRecord` |
| `stays.availability(slug, from, to)` | Stay page | `not-connected` | Rooms free for those dates |
| `events.list(query)`, `.get(slug)` | Events, home | Invented events that repeat weekly | Return a real `date`. Drop `weekday` and `weekOffset` |
| `nearby.list(query)`, `.cities()` | Nearby, home | Sample ideas in seven cities | Ideas by city, time, money and interest |
| `agencies.list(destination)`, `.get(slug)` | Agencies, planner | Invented agencies | Real agencies with a `VerificationRecord` |
| `agencies.requestQuote(request)` | Quotation form | `not-connected` | Deliver to the chosen agencies, only with `consent.shareContact` true |
| `agencies.sampleQuotes(request)` | Comparison table | Made-up figures | Replace with received quotations |
| `planner.stream(request, context, signal)` | Planner | Rule-based demo planner | See below |
| `planner.date(input)` | Date night | Sample evening | A plan within `budget` |
| `auth.signIn`, `auth.signUp` | Sign in, sign up | `not-connected` | Set an HTTP-only session cookie and return the `User` |
| `bookings.confirm(booking)` | Checkout | `not-connected` | Take payment with a provider, then return `status: "confirmed"` |
| `partners.apply`, `safety.report` | Help, Safety | `not-connected` | Store it and return a `reference` |

Money is always whole rupees. Dates are `YYYY-MM-DD` with no time zone. Times are 24-hour `HH:mm`, India time.

### Lookups

Some code has to turn a slug into a record at once, without waiting for a request: a saved trip needs the name, photograph and daily cost behind `goa`. That code reads `src/data` directly.

| Catalogue | Who looks things up | When you go live |
| --- | --- | --- |
| `destinations` | The planner, budget, sharing, exports, cards and trip pages | Keep it as a local catalogue, written from your own records when the site is built. It changes rarely, and saved trips then still open when the API is down |
| `agencies` | `agencies-view`, `quote-form`, `quote-table` in `components/agencies`, and `planner/journal` | Use the list `useAgencies()` has already loaded |
| `stays` | The place filter in `components/stays/stays-view.tsx` | Build the options from the loaded list |
| `events` | The next date of a saved event, in `components/saved/pieces.tsx` | Save the date with the item |
| `nearby` | The edges of the little maps in `components/nearby/nearby-view.tsx` and `components/home/few-hours.tsx` | Use the unfiltered list from `useNearby({ city })` |

### Results

Anything that can fail for a reason the person should hear about returns a `Result`:

```ts
{ ok: true, data } | { ok: false, code: "not-connected" | "not-found" | "invalid" | "network", message }
```

`message` is shown as written, so make it a sentence a person can act on. Throwing is for unexpected faults: the screen then shows its own "try again" state.

The success paths are already built. When `bookings.confirm` returns `ok`, checkout shows a confirmed booking. When `requestQuote` does, the request is marked as sent.

## The planner

`planner.stream` is an async generator. The screen handles these events in any order:

| Event | Effect |
| --- | --- |
| `status` | One line under the travelling airplane |
| `text` | A piece of the reply, appended as it arrives |
| `trip` | Saves a complete `Trip` and opens it |
| `options` | Up to three places to choose from, with the understood `brief` |
| `compare` | A comparison table for two or three places |
| `chips` | Suggested replies |
| `error` | Ends the reply with an offer to try again |

To put a language model behind it, stream server-sent events from your own endpoint and turn each one into a `PlannerEvent`. Two rules:

- **Build trips from data, not prose.** Ask the model for structured output that matches `Trip`, then check it on the server: destinations must exist, activities must belong to them, coordinates must come from your records.
- **Only send a `status` for work that is happening.** "Checking availability" must mean a check is running.

`context.taste` is only filled when personal suggestions are switched on in privacy settings. If it is missing, don't infer it.

The itinerary editor (`src/lib/planner/edit.ts`) and the budget (`src/lib/budget.ts`) run in the browser and work on any valid `Trip`, whoever made it.

## Replacing local storage

Saved places, trips, chats, bookings, quotation requests and settings live in one Zustand store (`src/store/index.ts`), kept under `avara-demo` in the browser. The types already match what an API would return.

1. Add `trips`, `saved` and `preferences` groups to `AvaraApi`.
2. On sign-in, send what is on the device once, then load the account's copy.
3. Keep the store as the fast local copy and write changes through to the server.

Sharing works without a backend today: the whole plan is packed into the link after `#`, so it never reaches a server log. Notes and packing lists are left out. Links are off until someone turns them on in privacy settings.

## Sample data and verification

- Every record has `provenance: "demo" | "live"`. Sample labels appear wherever a record says `demo` and disappear when it says `live`. Never mark a sample as live.
- "Verified" marks are drawn from `VerificationRecord` and nothing else. Send the individual `checks` and `checkedOn`, because the page lists them.
- Reviews must come from completed bookings. The interface shows an honest empty state without them.

A few labels describe this build rather than a record, so remove them by hand as you connect each part: the notes in `settings/general.tsx`, `settings/integrations.tsx`, `home/trust-section.tsx` and `legal/legal-page.tsx` under `src/components`, and those on `/bookings` and `/safety`.

## Still needed before launch

1. Accounts and sessions, with server-side checks on every private call
2. Payments, refunds and booking records through a licensed provider
3. Verification: who checks a business, against what, and how often
4. Quotation delivery and agency replies
5. Live prices and availability. Everything shown now is an estimate
6. Trip storage and sync between devices
7. Notifications, connected calendars and connected mail
8. A staffed inbox for safety reports. The form says plainly that nothing is delivered yet
9. Consent records and data export or deletion on the server
10. Rate limits on search, sign-in and the planner
