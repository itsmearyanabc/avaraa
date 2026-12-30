# Working on Avara

A travel planner for India that looks like a paper scrapbook. It is a frontend on demonstration data. Read `FRONTEND_ARCHITECTURE.md` before changing how something works, and `DESIGN_SYSTEM.md` before changing how it looks.

## Never

- **Pretend.** No fake payments, bookings, sign-ins, reviews, statistics or live prices. Whatever isn't connected says so on screen.
- **Mark a sample as real.** Keep `provenance: "demo"` on invented records. Only `<Verified record={...}>` may draw a verification mark.
- **Promise safety.** A place is never "safe" or "risk-free".
- **Touch the logo.** Use `<AvaraLogo />`. Don't redraw it, recolour it or set the name in type.
- **Put a secret in this repository.** Everything here reaches the browser.
- **Contact another company's server.** A test fails if you do. The one exception is Firebase, and only once someone uses an account: the addresses are in `src/services/firebase/project.ts`.
- **Let a test or a script sign in to the live Firebase project.** Use the emulators. See `ACCOUNTS.md`.
- **Add a photograph without its credit.** The steps are at the end of `ASSET_CREDITS.md`.
- **Publish without being asked.** `npm run deploy` changes the public site on Firebase, `npm run deploy:rules` changes who can read people's data, and a push to `main` changes the copy on GitHub Pages.

## Always

- Get listings and accounts through `api` in `src/services`. Never import `src/services/mock` or `src/services/firebase` from a component.
- Keep everything working for someone who isn't signed in, and true in both builds: with accounts and without. `HAS_ACCOUNTS` in `src/lib/accounts.ts` says which one this is.
- Link to a trip with `tripHref(id)`, and wrap addresses in CSS, SVG images and plain forms in `asset()`. Otherwise the published version breaks.
- Lime means "do this" or "chosen". Decoration is stepped like stop motion, and controls are smooth. See `ANIMATION_GUIDELINES.md`.
- Set prices in DM Sans. The display face has no ₹.
- Give every list a loading, an empty and a failed state.
- Write like a friend with a good plan: short, specific, no slang for its own sake, no emoji.
- Treat `admin/` as a separate app. Read `admin/README.md` first and run its own checks. The two share `firestore.rules` and `src/lib/visits.ts`, so after changing either run the tests on both sides.

## Before you finish

```bash
npm run lint && npm run typecheck && npm run format:check
npm run build && npm test
```

If you touched addresses, pictures or trip pages, also check the static version:

```bash
npm run build:static && NEXT_PUBLIC_STATIC=1 PORT=3400 npm test
```

If you touched accounts, the store or `firestore.rules`, run the tests with the emulators as well:

```bash
NEXT_PUBLIC_FIREBASE_EMULATOR=1 npm run build && NEXT_PUBLIC_FIREBASE_EMULATOR=1 npm test
```

Then look at the page on a phone and a desktop. The tests can't tell whether it is ugly.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
