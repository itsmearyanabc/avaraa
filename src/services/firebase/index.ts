import type { Result } from "@/types";
import type { AvaraApi } from "../types";
import { UNREACHABLE } from "./fault";

/*
 * Accounts on Firebase. Nothing here is loaded until the first time it is called, so people who never sign in don't download
 * Firebase and never contact it.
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
    remove: late(library, (m) => m.account.remove),
  },
  trips: { list: late(library, (m) => m.trips.list), update: late(library, (m) => m.trips.update) },
  shelf: { get: late(library, (m) => m.shelf.get), update: late(library, (m) => m.shelf.update) },
  settings: { get: late(library, (m) => m.settings.get), update: late(library, (m) => m.settings.update) },
};
