import { initializeApp, type FirebaseOptions } from "firebase/app";
import {
  browserPopupRedirectResolver,
  browserSessionPersistence,
  connectAuthEmulator,
  GoogleAuthProvider,
  initializeAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const LOCAL = import.meta.env.MODE === "emulator";

/** Firebase Hosting serves the project's settings itself at this address, so no key has to be written down here. */
async function settings(): Promise<FirebaseOptions> {
  if (LOCAL) return { projectId: "demo-avara", apiKey: "demo", authDomain: "demo-avara.firebaseapp.com" };
  const answer = await fetch("/__/firebase/init.json");
  if (!answer.ok || !answer.headers.get("content-type")?.includes("json")) throw new Error("not-hosted");
  return answer.json();
}

export async function connect() {
  const app = initializeApp(await settings()),
    // Closing the browser signs you out: this panel opens onto other people's details.
    auth = initializeAuth(app, {
      persistence: browserSessionPersistence,
      popupRedirectResolver: browserPopupRedirectResolver,
    }),
    db = getFirestore(app);
  if (LOCAL) {
    connectAuthEmulator(auth, "http://127.0.0.1:9199", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8180);
  }
  const google = new GoogleAuthProvider();
  google.setCustomParameters({ prompt: "select_account" });
  return {
    db,
    watch: (tell: (user: User | null) => void) => onAuthStateChanged(auth, tell),
    signIn: () => signInWithPopup(auth, google),
    signOut: () => signOut(auth),
  };
}
export type Connection = Awaited<ReturnType<typeof connect>>;
