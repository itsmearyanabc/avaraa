# Frontend architecture

Pages are drawn ahead of time from typed data, so they can be read before any script runs. Filters live in the address, personal things live in the browser, and listings come through one `api` object that a real backend can replace.

## Tools

| Tool | What it does here |
| --- | --- |
| Next.js 16 (App Router), React 19, TypeScript | Pages, routing, builds |
| Tailwind CSS 4 | Layout and colour. Paper textures and movement are in `src/styles` |
| TanStack Query | Fetches and caches listings |
| Zustand | Keeps the visitor's own things in local storage |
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
  services/       The api contract (types.ts) and the mock behind it
  store/          The visitor's trips, saved places, settings
  hooks/          Shared hooks for the interface, listings, planner and address
  lib/            Plain functions: budget, planner, sharing, exports, dates, validation
  styles/         paper.css for materials, motion.css for movement
  types/          The data model
tests/e2e/        Browser tests
tools/            Static build, artwork scripts, asset credits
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
| Listings | TanStack Query, five minutes | They belong to the backend |
| Open menus, half-typed text | The component | Nobody else needs it |

The store loads after the first paint (`skipHydration`), so the page never disagrees with the HTML it arrived as. Check `hydrated` before saying "you have no trips".

`<UrlState>` is there because calling `useSearchParams` directly in a page would leave that whole page out of the ready-made HTML.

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
- Nothing is requested from another company's server. A test checks this.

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
| `account.spec.ts` | Sign-in, settings, erasing data, forms, privacy |

Tests run against a finished build, in Chromium, as a desktop and as a phone. `fixture.ts` prepares a browser with trips, bookings and saved places, so used screens are checked as well as empty ones.

## Common changes

**Add a destination.** Add an entry to `src/data/destinations.ts` and its three photographs (see the end of `ASSET_CREDITS.md`). The guide page, search, map, planner and sitemap pick it up.

**Add a page.** Create `src/app/<name>/page.tsx`, open it with `<PageHead>` and `<Sheet>`, and add the address to `ROUTES` in `tests/e2e/helpers.ts`. That puts it through the page, width and accessibility tests.

**Add something the visitor keeps.** Add the type to `src/types`, a field and actions to the store, and include it in the data download in `components/settings/general.tsx`.
