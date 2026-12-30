# Avara admin

The team's own panel. Every morning it answers three questions: is anyone stuck, does anyone feel unsafe, and are plans turning into trips?

It is separate from the website. It has its own address and its own build, so travellers never download any of it.

## Look at it

```bash
npm install
npm run dev
```

Open http://localhost:3300. Everyone in it is invented, and a yellow strip says so. "See it as" shows the panel through each role. Whatever you change is gone after a reload.

## Where it stands

It isn't published. The website is ready for it: with accounts switched on, it writes down everything this panel reads about people. All of it has been tested against a copy of Firebase on this computer.

Before it can show real people:

1. Switch accounts on, following `ACCOUNTS.md`. Publishing the rules there covers the panel too, because there is one `firestore.rules` for both.
2. Publish the indexes with `npx firebase-tools deploy --only firestore:indexes --project avaraa` from the main folder.
3. Give the panel its own address: a second site called `avaraa-admin` in Firebase Hosting, added under Authentication, Settings, Authorised domains. Then publish it (below).
4. Add the first owner by hand. Open the panel, sign in with Google and copy the id it shows. In the Firebase console, add a document to `admins` with that id and the fields `name`, `email`, `role` ("owner") and `since` (now). Owners add everyone else from the panel.

Not connected yet: the safety form doesn't write to `reports`, and there is no portal for businesses to fill `businesses`. Those two pages stay empty until they do.

## What the numbers mean

| Number                     | How it is counted                                                                               |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| Trips that happened        | Plans whose dates have passed and whose owner said they went, by the week the trip ended        |
| DAU, WAU, MAU              | Different people who came by yesterday, in the last 7 days, and in the last 30 days             |
| Stickiness                 | The average day of the last 30, divided by MAU                                                  |
| Everyone, New              | All accounts, including people who aren't counted otherwise                                     |
| Saved a plan within a week | Of the people who joined in the last eight weeks, how many saved a first plan within seven days |
| Do they come back?         | Of the people who joined in one week, how many came by in each week after it                    |

Days, weeks and months are India's. Everything about coming by is about people who let us count them, and the Today page says how many that is. Numbers can go down a little later, because deleting an account deletes its history as well.

Google Analytics will count something else: visitors without an account, and what brought them. The two never match, and that is normal.

## Who may do what

| Role         | Sees                                  | Can                                                                |
| ------------ | ------------------------------------- | ------------------------------------------------------------------ |
| Owner        | Everything                            | Everything, except change their own role                           |
| Support      | Numbers, people, reports, history     | Pause an account, open someone's trips for an hour, handle reports |
| Checker      | Numbers, businesses, reports, history | Do the four checks, approve or turn down, handle reports           |
| Numbers only | Numbers and places                    | Nothing else. No names and no contact details                      |

The database enforces this, not the page. It also refuses:

- a change that doesn't arrive together with its line in the history
- editing or deleting a line of the history, for owners too
- a traveller's name in the history. The panel looks names up when it shows a line, so they disappear with the account
- reading someone's trips or saved places without writing down why, and for longer than an hour
- approving a business before all four checks have passed, or approving your own
- anyone who signed in with a password. The panel only opens with Google, and only for people on the team list

## How it fits together

| Path                                   | What it is                                                           |
| -------------------------------------- | -------------------------------------------------------------------- |
| `../src/lib/visits.ts`                 | How people are counted without a server. Start here                  |
| `src/data/metrics.ts`                  | Turns counts into the numbers on the pages                           |
| `src/data/types.ts`                    | `Source`: everything a page can ask for or change                    |
| `src/data/live.ts`, `src/data/sample/` | The two versions of `Source`: the real database, and invented people |
| `src/pages/`, `src/ui/`                | The pages, and the pieces they are made of                           |
| `../firestore.rules`                   | The team's part of the database rules                                |
| `../src/styles/brand.css`, `paper.css` | Colours, type and buttons, shared with the website                   |

Opening Today costs about 170 reads while Avara is small, out of the 50,000 a day that are free. Answers are kept for five minutes, and "Count again" asks anew. Each counted person costs two or three writes a day, and 20,000 a day are free.

## Before you finish

```bash
npm run lint && npm run typecheck && npm run format:check
npm test
npm run test:browser
npm run test:database
```

`test:database` starts a copy of Firebase on this computer and needs Java 21 or newer. It never touches the real project.

## Publishing

Only when an owner asks, and only after the list above is done:

```bash
npx firebase-tools deploy --only hosting --project avaraa
```

Then sign in and open every page once. `firebase.json` limits what the panel may contact, and Google's real sign-in window can only be tried at the real address.
