# Accounts

People can plan without an account. With one, their trips, saved places and preferences are on every device they sign in to. Firebase provides the sign-in and the database, on its free plan.

**Accounts are built and tested, and switched off.** They come on when the two blank values in `src/services/firebase/project.ts` are filled in. Until then the sign-in form offers a demo profile, and Firebase is never contacted.

## Switching accounts on

Do these in order. All of them are in the [Firebase console](https://console.firebase.google.com/project/avaraa), project `avaraa`, unless it says otherwise.

1. **Decide two things.** Accounts are for people who are 18 or over, because India's data protection law asks for a parent's consent below that age. And the privacy policy needs an address people can write to: put it in `CONTACT` in `src/data/legal.ts`. A test fails if accounts are live without one. Both pages should go past a lawyer.
2. **Create the database.** Firestore Database, then Create database. Choose the location `asia-south1` (Mumbai) and production mode. The location can never be changed, and the privacy policy says Mumbai.
3. **Publish the rules** with `npm run deploy:rules`. They decide who may read what, so they have to be there before anybody signs up.
4. **Turn on the two ways of signing in.** Security, Authentication, Sign-in method: Email/Password, and Google. Leave "Email link" off.
5. **Set the password length.** Authentication, Settings, Password policy: at least 10 characters, and require it. The form asks for the same.
6. **Allow the second address.** Authentication, Settings, Authorised domains: add `itsmearyanabc.github.io`. Google sign-in on the GitHub copy needs it.
7. **Point the emails at Avara.** Authentication, Templates, the pencil, then "customize action URL": `https://avaraa.web.app/email-link`. It applies to every email. Without it people land on a plain page of Firebase's own, which works too.
8. **Register the website.** Project settings, General, Your apps, Web. Copy `apiKey` and `appId` into `LIVE` in `src/services/firebase/project.ts`. They aren't secrets: every page that uses Firebase shows them, and the rules do the protecting.
9. **Publish** with `npm run deploy`. Then sign up with an address of your own, save a trip, find it on your phone, and delete the account.

To switch accounts off again, blank the two values and publish. Nothing in the database is touched, and what is in people's browsers stays there.

## Trying it on your computer

Firebase's emulators imitate the sign-in service and the database on your own machine. Nothing reaches the real project, and everyone in there is made up. They need Java 21 or newer.

```bash
npm run emulators
```

Leave that running. In a second terminal:

```bash
NEXT_PUBLIC_FIREBASE_EMULATOR=1 npm run dev
```

No email is sent. The links that would be in one are printed where the emulators are running, and the part after the `?` also works on `/email-link`. Everything is forgotten when the emulators stop.

`npm run dev` never reaches the live project, even once accounts are on. A practice build can't be published by accident either: `npm run deploy` refuses it.

### Tests

```bash
NEXT_PUBLIC_FIREBASE_EMULATOR=1 npm run build
NEXT_PUBLIC_FIREBASE_EMULATOR=1 npm test
```

That runs every other test too, and starts the emulators if they aren't running. Run it after any change to `firestore.rules`, `src/services/firebase` or `src/store`. GitHub doesn't run it.

## What an account holds

| Address in Firestore | Holds |
| --- | --- |
| `users/{id}` | Name, email, when the account was opened, when they last came by, and which edition of the terms was accepted |
| `users/{id}/trips/{trip}` | One trip, with its notes and packing list |
| `users/{id}/shelf/saved` | Saved places, collections, evenings and afternoons out |
| `users/{id}/shelf/preferences` | Travel preferences, permissions, notification choices |
| `users/{id}/consents/{record}` | One line for each thing agreed to or changed, with the time. Written once, never edited |
| `users/{id}/activity/{mark}` | The week they joined. For people who said yes to "Count my visits", also the days they came by and an outline of each trip. `src/lib/visits.ts` lists them |

Passwords are only in Firebase Authentication. Conversations, practice bookings and quotation requests never leave the browser.

**No other traveller can read or change what is someone's.** The team can see who someone is and, if they said yes, their visits. Trips and saved places open for one hour, after a colleague writes down why. The team's part of `firestore.rules` enforces that, and `admin/README.md` lists the roles. Owners of the Firebase project can see everything in the console. Change the rules, their tests and the privacy policy together.

**Counting is a choice.** People are asked when they open an account, and the box is never ticked for them. Switching it off deletes the notes. A yes left on in a browser doesn't carry over to whoever signs in next.

**A paused account** can be read, downloaded and deleted, but takes nothing new. Deleting it and opening it again doesn't lift the pause.

When the terms or the privacy policy change in a way that matters, add an edition to `src/data/legal.ts`. New accounts record it. People who already have an account aren't asked again yet.

## How saving works

The copy in the browser comes first. Screens never wait for the account, and losing the connection halfway through something loses nothing.

- **Changes go up by themselves,** a second or so after the last edit. Each one counts as sent only when the account has confirmed it, so a closed laptop or a lost connection leaves the rest waiting for next time.
- **Changes come down** when the site is opened, when someone returns to it after a minute, every five minutes while it is on screen, and with "Check now" in account settings. Two devices side by side don't update each other instantly.
- **A trip changed in two places at once is kept twice.** The second copy is called "(other version)". Nobody has to choose in a hurry.
- **Signing up brings along what is in the browser,** unless the person unticks it. What they leave out comes back when they sign out.
- **Signing out clears the browser.** If something hasn't reached the account yet, it says so first.
- **Deleting an account** asks for the password, or for Google. It empties the database first and then removes the sign-in.

`FRONTEND_ARCHITECTURE.md` says where the code is.

## Limits of the free plan

| | Allowed | In practice |
| --- | --- | --- |
| People signing in | 3,000 a day | And 50,000 a month |
| Database reads | 50,000 a day | Each check reads three documents and one more per trip. Someone with five trips who triggers four checks uses 32, so about 1,500 such visits a day |
| Database writes | 20,000 a day | One for each trip or list that changes, a moment after the last edit. One more a day for everyone who comes by, and about four for people who are counted |
| Storage | 1 GB | A trip takes a few kilobytes |
| Password reset emails | 150 a day | "Change my password" sends one too |
| Confirmation emails | 1,000 a day | One for each sign-up with an email address |
| New accounts from one network | 100 an hour | A college or an office can count as one network |

Past a daily limit, people see "Accounts are very busy right now". Their things stay in their browser and go up the next day. There are no automatic backups on this plan. The limits were read from Firebase's pages in December 2026, so check them before a big launch.

## Left for later

- **Protection against bots.** Firebase App Check can refuse calls that don't come from the site. Add it before advertising.
- **Changing an email address,** or adding a password to a Google account.
- **Asking people to accept new terms.**
- **Notifications.** The choices are saved, and nothing sends them.
