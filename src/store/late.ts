/**
 * The code that saves to an account, fetched the first time somebody needs it. People without an account never download it.
 *
 * Every call here gets an answer, even when the code itself can't be fetched, so no button is left hanging on a bad connection.
 */
import { UNREACHABLE } from "@/lib/accounts";
import { useAvara } from ".";

const load = () => import("./sync");
/** How long to wait before fetching the code again. */
const AGAIN = 20_000;

/** Save what changes for as long as somebody is signed in. Returns a way to stop. */
export function keepInStep(who: string) {
  let stop = () => {},
    done = false,
    retry: ReturnType<typeof setTimeout> | undefined;
  const begin = () => {
    clearTimeout(retry);
    load().then(
      (m) => {
        if (done) return;
        window.removeEventListener("online", begin);
        stop();
        stop = m.start(who);
      },
      () => {
        if (done) return;
        useAvara.setState((s) => ({ sync: { ...s.sync, state: "offline" } }));
        // On a poor connection a browser may never notice that it was gone, so don't only wait to hear that it's back.
        retry = setTimeout(begin, AGAIN);
      },
    );
  };
  window.addEventListener("online", begin);
  begin();
  return () => {
    done = true;
    clearTimeout(retry);
    window.removeEventListener("online", begin);
    stop();
  };
}

/** Look for changes from other devices, and send whatever is waiting here. */
export const check = () =>
  load().then(
    (m) => m.check(),
    () => {},
  );
/** Sign out, unless something would be lost. Then nothing happens, and the answer says how much is waiting. */
export const signOut = (anyway?: boolean) =>
  load().then(
    (m) => m.signOut(anyway),
    () => UNREACHABLE,
  );
/** Delete the account and everything in it, here and there. */
export const removeAccount = (who: string, password?: string) =>
  load().then(
    (m) => m.removeAccount(who, password),
    () => UNREACHABLE,
  );
