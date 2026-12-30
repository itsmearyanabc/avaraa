/**
 * The Firebase project that holds accounts. None of this is secret: every page that uses Firebase carries it, and
 * firestore.rules decides who may read what.
 *
 * Accounts stay off while `apiKey` and `appId` are empty. ACCOUNTS.md lists what to do before pasting them here.
 */
const LIVE = { projectId: "avaraa", authDomain: "avaraa.firebaseapp.com", apiKey: "", appId: "" };

/** A project name that starts with "demo-" can only ever reach the emulators on this computer. */
const PRACTICE = { projectId: "demo-avara", authDomain: "demo-avara.firebaseapp.com", apiKey: "demo", appId: "demo" };
export const EMULATORS = { host: "127.0.0.1", auth: 9099, firestore: 8080 };

/**
 * - off: no accounts. The sign-in form offers a demo profile, and Firebase is never contacted.
 * - emulator: accounts that exist on this computer only. For development and tests.
 * - live: real accounts.
 *
 * `next dev` never reaches the live project, so trying things out can't touch anybody's account.
 */
export const ACCOUNTS: "off" | "emulator" | "live" =
  process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1"
    ? "emulator"
    : !LIVE.apiKey || !LIVE.appId
      ? "off"
      : process.env.NODE_ENV === "development"
        ? "emulator"
        : "live";

export const PROJECT = ACCOUNTS === "live" ? LIVE : PRACTICE;

/**
 * Every outside address the site may contact, and only once someone uses an account. Google's own are for people who
 * choose Google. A browser test fails if anything else is contacted, so change this list on purpose.
 */
export const ACCOUNT_HOSTS =
  ACCOUNTS === "emulator"
    ? [`${EMULATORS.host}:${EMULATORS.auth}`, `${EMULATORS.host}:${EMULATORS.firestore}`]
    : ["identitytoolkit.googleapis.com", "securetoken.googleapis.com", "firestore.googleapis.com"];
export const GOOGLE_HOSTS = ["apis.google.com", "accounts.google.com", PROJECT.authDomain];
