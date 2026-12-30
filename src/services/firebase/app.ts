/** Starts Firebase. Only reached through a dynamic import, so nobody downloads it before they use an account. */
import { initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
  type User as Person,
} from "firebase/auth";
import { nameFrom } from "@/lib/format";
import type { User } from "@/types";
import { NotThem } from "./fault";
import { ACCOUNTS, EMULATORS, PROJECT } from "./project";

export const app = initializeApp(PROJECT);
/** Google's window isn't set up here, because it contacts Google the moment it is. See google.ts. */
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
if (ACCOUNTS === "emulator")
  connectAuthEmulator(auth, `http://${EMULATORS.host}:${EMULATORS.auth}`, { disableWarnings: true });

export const toUser = (p: Person): User => ({
  id: p.uid,
  name: p.displayName?.trim() || nameFrom(p.email ?? ""),
  email: p.email ?? "",
  provenance: "live",
});

/** The person signed in on this browser. Fails unless it is the one the caller means. */
export async function person(who?: string): Promise<Person> {
  await auth.authStateReady();
  const p = auth.currentUser;
  if (!p || (who && p.uid !== who)) throw new NotThem();
  return p;
}
