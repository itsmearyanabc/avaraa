import { UNREACHABLE } from "@/lib/accounts";
import type { Result } from "@/types";
import type { AvaraApi } from "../types";

/*
 * Accounts on Firebase. Nothing here is loaded until it is needed, so people who never go near an account don't download
 * Firebase, and nobody contacts it before they sign in.
 */
const signing = () => import("./auth"),
  google = () => import("./google"),
  library = () => import("./library");

/** Fetch the code, then make the call. If the code can't be fetched, that is a connection problem like any other. */
const late =
  <M, A extends unknown[], T>(load: () => Promise<M>, pick: (m: M) => (...a: A) => Promise<Result<T>>) =>
  async (...a: A): Promise<Result<T>> => {
    let m: M;
    try {
      m = await load();
    } catch {
      return UNREACHABLE;
    }
    return pick(m)(...a);
  };

export const firebaseApi: Pick<AvaraApi, "auth" | "account" | "trips" | "shelf" | "settings"> = {
  auth: {
    connected: true,
    prepare() {
      // Only a head start. If it fails, the real call says so.
      for (const load of [signing, google, library]) load().catch(() => {});
    },
    signIn: late(signing, (m) => m.signIn),
    signUp: late(signing, (m) => m.signUp),
    google: late(google, (m) => m.google),
    current: late(signing, (m) => m.current),
    watch(cb) {
      let stop: (() => void) | undefined,
        stopped = false;
      signing().then(
        (m) => {
          if (!stopped) stop = m.watch(cb);
        },
        () => {},
      );
      return () => {
        stopped = true;
        stop?.();
      };
    },
    signOut: late(signing, (m) => m.signOut),
    rename: late(signing, (m) => m.rename),
    sendReset: late(signing, (m) => m.sendReset),
    readReset: late(signing, (m) => m.readReset),
    finishReset: late(signing, (m) => m.finishReset),
    sendConfirmation: late(signing, (m) => m.sendConfirmation),
    confirmEmail: late(signing, (m) => m.confirmEmail),
  },
  account: {
    opened: late(library, (m) => m.account.opened),
    open: late(library, (m) => m.account.open),
    details: late(library, (m) => m.account.details),
    consents: late(library, (m) => m.account.consents),
    visit: late(library, (m) => m.account.visit),
    visits: late(library, (m) => m.account.visits),
    remove: late(library, (m) => m.account.remove),
    abandon: late(library, (m) => m.account.abandon),
  },
  trips: { list: late(library, (m) => m.trips.list), update: late(library, (m) => m.trips.update) },
  shelf: { get: late(library, (m) => m.shelf.get), update: late(library, (m) => m.shelf.update) },
  settings: { get: late(library, (m) => m.settings.get), update: late(library, (m) => m.settings.update) },
};
