import type { Result } from "@/types";

type Failure = Extract<Result<never>, { ok: false }>;
const no = (code: Failure["code"], message: string): Failure => ({ ok: false, code, message });

export const UNREACHABLE = no(
  "network",
  "We couldn't reach your account. Check your connection, then have another go.",
);
const MISMATCH = no(
    "invalid",
    "That email and password don't go together. Check both, or ask for a link to reset the password.",
  ),
  CLOSED = no("invalid", "Google's window closed before you finished. Nothing has changed."),
  SPENT = no("invalid", "That link has been used already, or it has run out. Ask for a new one."),
  OVER = no("signed-out", "You've been signed out. Sign in again to carry on."),
  NOT_READY = no("invalid", "That way of signing in isn't switched on here yet.");

/** Firebase's own codes, in words someone can act on. */
const SAY: Record<string, Failure> = {
  "auth/invalid-credential": MISMATCH,
  "auth/wrong-password": MISMATCH,
  "auth/user-not-found": MISMATCH,
  "auth/email-already-in-use": no(
    "invalid",
    "There's already an account with that email. Sign in instead, or reset the password.",
  ),
  "auth/account-exists-with-different-credential": no(
    "invalid",
    "You already have an account with that email and a password. Use those to sign in.",
  ),
  "auth/invalid-email": no("invalid", "That doesn't look like an email address."),
  "auth/weak-password": no("invalid", "That password is too easy to guess. Try a longer one."),
  "auth/password-does-not-meet-requirements": no("invalid", "That password is too easy to guess. Try a longer one."),
  "auth/user-disabled": no("invalid", "This account has been switched off."),
  "auth/user-mismatch": no("invalid", "That's a different Google account. Pick the one you use here."),
  "auth/popup-blocked": no(
    "invalid",
    "Your browser held Google's window back. Try that once more, or allow pop-up windows for this site.",
  ),
  "auth/popup-closed-by-user": CLOSED,
  "auth/cancelled-popup-request": CLOSED,
  "auth/web-storage-unsupported": no(
    "invalid",
    "This browser blocks what Google's window needs. Allow cookies for this site, or use an email and password.",
  ),
  "auth/expired-action-code": SPENT,
  "auth/invalid-action-code": SPENT,
  "auth/user-token-expired": OVER,
  "auth/invalid-user-token": OVER,
  "auth/requires-recent-login": OVER,
  "auth/null-user": OVER,
  unauthenticated: OVER,
  "auth/too-many-requests": no("busy", "That's a lot of tries. Wait a few minutes, then have another go."),
  "auth/quota-exceeded": no("busy", "Too many people at once. Wait a few minutes, then have another go."),
  "resource-exhausted": no("busy", "Accounts are very busy today. Your things stay in this browser until it eases."),
  "auth/operation-not-allowed": NOT_READY,
  "auth/unauthorized-domain": NOT_READY,
  "auth/configuration-not-found": NOT_READY,
  "not-found": no("busy", "Accounts aren't ready here yet. Your things stay in this browser."),
  "permission-denied": no("invalid", "Your account couldn't take that."),
  "invalid-argument": no("invalid", "That's too big for your account to hold."),
};

/** Something in the account that this version of the app can't make sense of. */
export class Unreadable extends Error {
  constructor() {
    super("Unreadable");
  }
}
/** The person named in the call isn't the one signed in on this browser. */
export class NotThem extends Error {
  constructor() {
    super("Not signed in");
  }
}

/** A refusal that already says what to do. */
export class Refusal extends Error {}

export function fault(e: unknown): Failure {
  if (e instanceof Refusal) return no("invalid", e.message);
  if (e instanceof Unreadable)
    return no("invalid", "A newer version of Avara saved this. Reload the page, then have another go.");
  if (e instanceof NotThem) return OVER;
  const said = SAY[(e as { code?: string } | null)?.code ?? ""];
  if (!said || said === NOT_READY) console.error("Accounts:", e);
  return said ?? UNREACHABLE;
}
export async function attempt<T>(job: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await job() };
  } catch (e) {
    return fault(e);
  }
}
