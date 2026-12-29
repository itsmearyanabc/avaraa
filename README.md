# Avara

**Life happens outside.** Avara helps people in India find somewhere to go, from a free evening nearby to a week in the mountains, and plans it with them.

**See it live: <https://itsmearyanabc.github.io/avaraa/>**

This is the website people use. It runs on demonstration data: you can search, plan, edit, save and share, but nothing can be booked or paid for yet.

![The Avara homepage: a paper-collage beach with the headline Life happens outside](src/app/opengraph-image.jpg)

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.13 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The page updates as you edit.

To see it at full speed, the way visitors do:

```bash
npm run build
npm start
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build`, then `npm start` | Finished build, and a server for it |
| `npm run build:static`, then `npm run start:static` | The version for hosts that only serve files, such as GitHub Pages |
| `npm test` | Browser tests against the finished build. Run `npm run test:install` once first |
| `npm run lint`, `npm run typecheck` | Code checks |
| `npm run format` | Tidies code style |

## Settings

All optional. Copy `.env.example` to `.env.local` to change them, then build again.

| Variable | Default | Use |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | The site's public address, without a slash at the end. Used for link previews and the sitemap |
| `NEXT_PUBLIC_BASE_PATH` | empty | Static version only: the folder it is served from, such as `/avaraa` |
| `NEXT_PUBLIC_STATIC` | empty | Set to `1` by `build:static`. Set it yourself only when testing that version |

These values are visible to anyone who opens the site. Never put a password or key in one.

## Pages

| Area | Addresses |
| --- | --- |
| Home | `/` |
| Explore and destination guides | `/explore`, `/destinations/[slug]` |
| Trip planner | `/plan` |
| Trips | `/my-trips`, `/trips/[id]`, `/trips/shared` |
| Close to home | `/nearby`, `/date-night` |
| Stays | `/stays`, `/stays/[slug]` |
| Events | `/events`, `/events/[slug]` |
| Travel agencies and quotations | `/agencies`, `/agencies/[slug]` |
| Bookings | `/bookings`, `/checkout` |
| Saved scrapbook | `/saved` |
| Account | `/sign-in`, `/sign-up`, `/profile`, `/settings`, `/settings/privacy`, `/settings/integrations` |
| Support and legal | `/safety`, `/help`, `/privacy`, `/terms`, `/credits` |

Every page is built. None is a placeholder. The partner and administration portals are separate projects.

## What is real and what isn't

**Works now**

- Search, filters, maps and saved places
- Planning from a sentence in English, Hindi or Hinglish
- Changing a trip by chat, by hand or by dragging, with undo
- Budgets that add up from the plan itself
- Sharing a trip as a link, a calendar file, text or a printed page
- Settings, privacy choices, data download and erase

**Sample, or not connected yet**

- The 14 stays, 11 events and 7 agencies are invented, and labelled that way.
- The planner follows rules. It isn't a language model.
- Costs are estimates, not live prices.
- Sign-in, payments, bookings, quotations, safety reports and partner forms check what you type, then say that nothing was sent.
- Reviews stay empty until real guests write some.
- Everything is kept in one browser and doesn't follow you to another device.

The 15 destinations are real, and the 47 city ideas use real public places. Their descriptions and costs were written for this demo, so have them checked before launch. The emergency numbers on `/safety` are real.

## Publishing

### GitHub Pages

Every push to `main` checks the code, builds the static version and publishes it, through `.github/workflows/pages.yml`. A failed check leaves the live site as it was.

Two things differ there, because no server is running: trips open at `/trips/view?id=...`, and `/events` corrects its dates in the browser after loading.

### Production

Any host that runs Node.js will do:

```bash
npm ci
NEXT_PUBLIC_SITE_URL=https://your-domain.example npm run build
npm start
```

Put it behind HTTPS. For a static host with its own domain, run `npm run build:static` with the same variable and upload `out/`.

## Test results

Run on 29 December 2026, on a Mac.

| Check | Result |
| --- | --- |
| Browser tests, server version | 363 of 363 passed |
| Browser tests, static version | 363 of 363 passed |
| Every page and link under `/avaraa`, as on GitHub Pages | 47 pages, 160 links, no errors |
| Automated accessibility rules (WCAG 2.2 A and AA) | No violations on any page, on a phone or a desktop |
| Widths from 360 to 1920 pixels | No sideways scrolling, nothing overlapping a page title |
| Safari engine (WebKit on macOS) | 28 screens opened and looked over, no errors. No real iPhone was used |
| Scrolling the homepage with the processor slowed four times | 60 frames a second |

Speed, measured with Lighthouse on a slowed-down phone over slow 4G. These figures were taken shortly before the last small changes and not repeated:

| Page | Score | Main content visible |
| --- | --- | --- |
| Home | 98 | 1.9 s |
| Explore | 95 | 2.7 s |
| Destination guide | 96 | 2.3 s |
| Planner | 99 | 1.8 s |
| Events | 98 | 2.1 s |
| Date night | 98 | 1.8 s |

The browser tests use Chromium. GitHub checks code style, types and the build, but doesn't run them, so run them yourself before pushing.

## Known limitations

- **A tight budget can be too tight.** The sample prompt "3-day Goa trip under ₹15,000" comes to about ₹18,400 from Delhi, because the flights alone are about ₹11,600. Avara says so and suggests somewhere that fits.
- **Accessibility tools catch only part of the problems.** Nobody has yet used the site with a screen reader day to day.
- **The privacy policy and terms are drafts.** A lawyer should review them.
- **Instagram, YouTube and X in the footer are names, not links,** until the accounts exist.
- **Photographs are openly licensed.** That covers the picture, not the people in it. Use pictures with signed releases for advertising.
- **`robots.txt` has no effect in a folder.** On GitHub Pages, personal and sample pages are kept out of search by their own `noindex` tags instead.

## Before a real launch

`API_INTEGRATION.md` has the full list. The big ones are accounts, payments through a licensed provider, live prices and availability, checking the businesses, delivering quotations, storing trips on a server, and a staffed inbox for safety reports.

## More documents

| Document | For |
| --- | --- |
| [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) | How the code is organised |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Colour, type, paper, components, voice |
| [ANIMATION_GUIDELINES.md](ANIMATION_GUIDELINES.md) | How things move |
| [API_INTEGRATION.md](API_INTEGRATION.md) | Connecting a backend |
| [ASSET_CREDITS.md](ASSET_CREDITS.md) | Photographs, fonts and their licences |
| [AGENTS.md](AGENTS.md) | Rules for AI coding tools |

## Licence

The code has no open-source licence, so others may read it here but not reuse it. The logo belongs to Avara. Photographs, fonts and icons keep their own licences.
