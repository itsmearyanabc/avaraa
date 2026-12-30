import {
  applyActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as endSession,
  updateProfile,
  verifyPasswordResetCode,
} from "firebase/auth";
import type { AvaraApi } from "../types";
import { auth, person, toUser } from "./app";
import { attempt } from "./fault";

type Auth = AvaraApi["auth"];

export const signIn: Auth["signIn"] = (email, password) =>
  attempt(async () => toUser((await signInWithEmailAndPassword(auth, email, password)).user));

export const signUp: Auth["signUp"] = ({ name, email, password }) =>
  attempt(async () => {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    // The account exists from here on. If the name or the email fails to go through, both can be done later.
    await updateProfile(user, { displayName: name }).catch(() => {});
    void sendEmailVerification(user).catch(() => {});
    return { ...toUser(user), name };
  });

export const current: Auth["current"] = () =>
  attempt(async () => {
    await auth.authStateReady();
    if (!auth.currentUser) return null;
    try {
      await reload(auth.currentUser);
    } catch (e) {
      // Deleted, switched off or signed out elsewhere: Firebase has just ended the session here too.
      if (!auth.currentUser) return null;
      throw e;
    }
    return toUser(auth.currentUser);
  });

export const watch: Auth["watch"] = (cb) => onAuthStateChanged(auth, (p) => cb(p && toUser(p)));

export const signOut: Auth["signOut"] = () =>
  attempt(async () => {
    await endSession(auth);
    return null;
  });

export const rename: Auth["rename"] = (name) =>
  attempt(async () => {
    const p = await person();
    await updateProfile(p, { displayName: name });
    return toUser(p);
  });

export const sendReset: Auth["sendReset"] = (email) =>
  attempt(async () => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (e) {
      if ((e as { code?: string }).code !== "auth/user-not-found") throw e;
    }
    return null;
  });

export const readReset: Auth["readReset"] = (code) => attempt(() => verifyPasswordResetCode(auth, code));

export const finishReset: Auth["finishReset"] = (code, password) =>
  attempt(async () => {
    await confirmPasswordReset(auth, code, password);
    return null;
  });

export const sendConfirmation: Auth["sendConfirmation"] = () =>
  attempt(async () => {
    await sendEmailVerification(await person());
    return null;
  });

export const confirmEmail: Auth["confirmEmail"] = (code) =>
  attempt(async () => {
    await applyActionCode(auth, code);
    await auth.authStateReady();
    // The link may have been opened in another browser, where nobody is signed in.
    if (auth.currentUser) await reload(auth.currentUser).catch(() => {});
    return null;
  });
