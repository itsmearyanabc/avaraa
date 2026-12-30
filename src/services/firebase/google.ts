/** Kept apart from the rest because this part contacts Google's own servers as soon as it runs. */
import {
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  reauthenticateWithPopup,
  signInWithPopup,
  type User as Person,
} from "firebase/auth";
import type { AvaraApi } from "../types";
import { auth, toUser } from "./app";
import { attempt } from "./fault";

export const google: AvaraApi["auth"]["google"] = () =>
  attempt(async () => {
    const provider = new GoogleAuthProvider();
    // Always ask which account, so someone on a shared computer isn't signed in as the last person.
    provider.setCustomParameters({ prompt: "select_account" });
    return toUser((await signInWithPopup(auth, provider, browserPopupRedirectResolver)).user);
  });

/** Ask Google to confirm it's still the same person, before something that can't be undone. */
export const proveWithGoogle = (p: Person) =>
  reauthenticateWithPopup(p, new GoogleAuthProvider(), browserPopupRedirectResolver);
