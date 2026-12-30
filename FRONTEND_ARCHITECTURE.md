# Frontend architecture

Pages are drawn ahead of time from typed data, so they can be read before any script runs. Filters live in the address. Personal things live in the browser, and in an account as well for people who have one. Listings come through one `api` object that a real backend can replace.

## Tools

| Tool | What it does here |
| --- | --- |
| Next.js 16 (App Router), React 19, TypeScript | Pages, routing, builds |
| Tailwind CSS 4 | Layout and colour. Paper textures and movement are in `src/styles` |
| TanStack Query | Fetches and caches listings |
| Zustand | Keeps the visitor's own things in local storage |
| Firebase Authentication and Firestore | Accounts. Downloaded only when someone uses one |
| React Hook Form and Zod | Forms, validation, and checking anything that arrives from outside |
| Motion | Dragging activities in the itinerary, and nothing else |
| Lucide | Interface icons |
| Playwright and axe | Browser and accessibility tests |

There is no GSAP, Lenis, WebGL or canvas. CSS covered everything they would have been added for.

## Folders

```
src/
  app/            Pages. Each one gets its first data and hands it to a view
  components/
    brand/        Paper, tape, stamps, doodles, the airplane, the logo
    ui/           Buttons, fields, dialogs, tabs, menus, messages
    layout/       Navigation, footer, page headers, providers
    discovery/    Cards, maps and the save button, shared between pages
    ...           One folder per area: home, explore, planner, trips, stays, events and so on
  data/           Demonstration content as plain typed objects
  services/       The api contract (types.ts), the mock for listings, Firebase for accounts
  store/          The visitor's trips, saved places, settings, and keeping them in step with an account
  hooks/          Shared hooks for the interface, listings, planner and address
  lib/            Plain functions: budget, planner, sharing, exports, dates, validation
  styles/         brand.css for colour and type, paper.css for materials, motion.css for movement
  types/          The data model
admin/            The team's own panel. A separate app with its own README, build and tests
tests/e2e/        Browser tests
tests/unit/       Merging and syncing, without a browser
tests/accounts/   Accounts and the security rules, against Firebase's emulators
tools/            Static build, artwork scripts, asset credits
firestore.rules   Who may read and write what in an account
```

`lib`, `data` and `types` hold no React, so they can be tested or moved to a server as they are.

## How a page is put together

`/explore` shows the pattern the listing pages share:

1. `app/explore/page.tsx` runs at build time and calls `api.destinations.list()`.
2. It passes the result to `<ExploreView initial={...}>` inside `<UrlState>`.
3. The HTML therefore holds every place before scripts load.
4. In the browser, `useUrlState()` reads the filters and `useDestinations(query, initial)` fetches the filtered list.
5. Every list has loading, empty and failed states, from `components/ui/feedback.tsx`.

### When each page is made

| Pages | Made |
| --- | --- |
| `/events` | Once an hour, because the soonest event leads the page |
| `/trips/[id]` | On request. Any id is accepted, because trips exist only in the visitor's browser |
| Everything else, including each destination, stay, event and agency | When the site is built |

## Where things are kept

| Kind | Where | Why |
| --- | --- | --- |
| Filters, tabs, chosen city | The address, through `useUrlState` | A filtered page can be bookmarked, shared and reached with the back button |
| Trips, saved places, chats, bookings, settings | `useAvara` in `src/store`, saved as `avara-demo` | It has to survive a reload without an account |
| Trips, saved places, outings and settings of someone with an account | The same store, and Firestore | They have to be on every device |
| Listings | TanStack Query, five minutes | They belong to the backend |
| Open menus, half-typed text | The component | Nobody else needs it |

The store loads after the first paint (`skipHydration`), so the page never disagrees with the HTML it arrived as. Check `hydrated` before saying "you have no trips".

`<UrlState>` is there because calling `useSearchParams` directly in a page would leave that whole page out of the ready-made HTML.

## Accounts and sync

`ACCOUNTS.md` is about switching accounts on and living with them. This is about the code.

```
components                    read and write the store, and call api.auth and api.account
  -> store/index.ts           the browser's copy, and what it last agreed on with the account
  -> store/late.ts            fetches the next part when somebody signs in, and answers even if it can't
  -> store/sync.ts            decides what to send, what to take in, and when to try again
  -> lib/library.ts           takes the store apart, compares, merges. Plain functions
  -> services/firebase/       talks to Firebase, and turns its errors into sentences
  -> firestore.rules          refuses everything that isn't your own
```

- **Off unless switched on.** `HAS_ACCOUNTS` in `lib/accounts.ts` is false until `services/firebase/project.ts` is filled in. Every sentence about where things are kept has to be true both ways.
- **The browser's copy comes first.** Nothing on screen waits for the network. `sync.ts` only starts while someone is signed in, from `components/layout/providers.tsx`. Always reach it through `late.ts`, so a button still answers when the code itself can't be fetched.
- **Each piece carries a fingerprint of what was last agreed.** Comparing three things (here, there, last agreed) tells an edit from a deletion, and one side's change from a clash. A clash keeps both versions.
- **One tab does the sending.** Tabs share the store through local storage, and the tab where something changed sends it.
- **Firebase loads late.** `services/firebase/index.ts` holds only stubs. The sign-in code, the database code and Google's part are three separate downloads, and Google's servers are contacted only by the last.
- **What comes back is checked.** `shapes.ts` reads every document with Zod before it reaches the store, like a shared link. A trip it can't read stays in the account, and the page offers to reload.
- **A change to the shape of the data** needs a new `VERSION` in `shapes.ts`, a way to read the old one, and the same change in `firestore.rules`.

## The planner

```
one sentence
  -> lib/planner/parse.ts       place, days, money, people, mood (English, Hindi, Hinglish)
  -> services/mock/planner.ts   decides what was asked and streams events
  -> lib/planner/generate.ts    fills the days from the destination's activities
  -> lib/budget.ts              adds up travel, stay, food, getting around, activities
  -> hooks/use-planner.ts       shows the reply as it streams, then stores the trip
```

- **It follows rules. It isn't a language model.** `lib/planner/voice.ts` holds its replies in all three languages.
- **Edits are plain functions.** `editTrip` and `applyChatEdit` in `lib/planner/edit.ts` take a trip and return a new one. Chat and hand editing share them, and undo puts the previous trip back.
- **The budget is always calculated, never stored.** `computeBudget(trip)` runs wherever a total is shown, so the numbers can't drift apart.
- **Money decides the plan.** With a budget, the generator picks the nicest stay level that fits. If nothing does, the reply says what is costing the most and suggests somewhere similar that fits.

`API_INTEGRATION.md` explains how to put a real model behind the same events.

## Sharing and exports

A shared link carries the whole plan, compressed, after the `#`. Browsers don't send that part to a server. `unpackTrip` treats every link as untrusted: it limits the size, checks the shape with Zod, and only accepts places it knows. Notes, packing lists and the budget limit are left out.

Trips also export as a calendar file, as text for a group chat, and as a printed page.

## Trips so far

`/travels` shows finished trips, totals, tiers and badges. All of it is worked out from the trips themselves in `src/lib/travels.ts`, and nothing extra is stored, so it follows someone to every device their trips do. A trip counts once its last day has passed. Trips added afterwards have no items in their days, which is how the visit counter knows to leave them out.

Badges reward going, never spending. To add one, add it to `BADGES` with what it takes (`need`) and how to measure it (`have`).

Share cards are drawn on a canvas in the browser (`src/lib/share-card.ts`), so nobody's photo is uploaded. They carry the place, the month and the length of a trip, and never a home city, an exact date, a price or a note. Our own photographs carry their credit on the card, because their licences ask for it.

## Two builds

| | `npm run build` | `npm run build:static` |
| --- | --- | --- |
| For | A host that runs Node.js | A host that only serves files, such as Firebase Hosting or GitHub Pages |
| Pictures | Resized on request, AVIF or WebP | Made beforehand by `tools/build-static.mjs`, WebP |
| A trip's address | `/trips/abc` | `/trips/view?id=abc` |
| `/events` | Redrawn every hour | Drawn at build time, then corrected in the browser |
| Can live in a folder | No | Yes, with `NEXT_PUBLIC_BASE_PATH` |

Three helpers in `src/lib/site.ts` keep both working:

- `asset("/textures/grain.webp")` for addresses Next.js doesn't prefix itself: CSS, SVG images, plain forms, the manifest and preview images. `<Link>` and `<Image>` handle their own.
- `tripHref(id)` for every link to a trip. Never write `/trips/${id}` by hand.
- `IS_STATIC` when the two really have to differ. Use it rarely.

## Speed

- The drag library loads only with the planner and trip pages. The listing data and the query library stay out of pages that show no listings.
- Photographs always have a size, a description, a focus point and a blurred stand-in (`src/data/photos.ts`), so nothing jumps while loading.
- Artwork far down a page waits until the first load is finished (`.defer`).
- Fonts are served from the site. The Hindi and handwriting files are fetched only when a page uses them.
- Nothing is requested from another company's server, except Firebase for people who use an account. Two tests check this.

## Accessibility

- Controls are real buttons, links, inputs and `<dialog>` elements.
- Everything draggable can also be moved with buttons, and focus stays on the thing that moved.
- Moving artwork stops for `prefers-reduced-motion`, and from a switch in the footer and settings.
- Forms tie each error to its field and explain how to fix it.
- On a slow phone, text typed before scripts arrive is kept.

## Tests

| File in `tests/e2e` | Covers |
| --- | --- |
| `pages.spec.ts` | Every page opens without errors or broken pictures, and fits at eight widths from 360 to 1920 |
| `accessibility.spec.ts` | axe rules for WCAG 2.2 A and AA on every page and on open dialogs |
| `keyboard.spec.ts` | Keyboard use, focus, reduced motion, pausing artwork |
| `first-visit.spec.ts` | What works before scripts load, and typing while they do |
| `planning.spec.ts` | Making, editing, saving, sharing and exporting trips |
| `discovery.spec.ts` | Search, filters, maps, saving, nearby, date night |
| `market.spec.ts` | Stays, events, agencies, checkout, and that nothing claims to be real |
| `account.spec.ts` | The demo profile, settings, erasing data, forms, privacy |

Tests run against a finished build, in Chromium, as a desktop and as a phone. `fixture.ts` prepares a browser with trips, bookings and saved places, so used screens are checked as well as empty ones.

`tests/unit` runs with them. `sync.spec.ts` plays hundreds of random stories of three browsers sharing an account, with lost connections, closed pages and edits on both sides, and checks that nothing anybody made is ever lost.

With `NEXT_PUBLIC_FIREBASE_EMULATOR=1`, these run too:

| File in `tests/accounts` | Covers |
| --- | --- |
| `rules.spec.ts` | What the database refuses, asked directly and around the app |
| `signing-in.spec.ts` | Sign-up, sign-in, Google, password reset, confirming an email, sign-ups cut off halfway |
| `counting.spec.ts` | What is noted about visits, only after a yes, and paused accounts |
| `two-browsers.spec.ts` | A laptop and a phone with one account: saving, editing, deleting, both at once |
| `in-step.spec.ts` | Lost connections, moving in, signing out, a second person on the same browser |
| `leaving.spec.ts` | Download, consent records, deletion |
| `outside.spec.ts` | Which outside addresses are contacted, and when |
| `accessibility.spec.ts` | axe rules and small screens for everything only people with an account see |

## Common changes

**Add a destination.** Add an entry to `src/data/destinations.ts` and its three photographs (see the end of `ASSET_CREDITS.md`). The guide page, search, map, planner and sitemap pick it up.

**Add a page.** Create `src/app/<name>/page.tsx`, open it with `<PageHead>` and `<Sheet>`, and add the address to `ROUTES` in `tests/e2e/helpers.ts`. That puts it through the page, width and accessibility tests.

**Add something the visitor keeps.** Add the type to `src/types`, a field and actions to the store, and include it in the data download in `lib/take-out.ts`. To put it in the account as well, follow `outings` through `lib/library.ts`, `services/firebase/shapes.ts` and `firestore.rules`.
