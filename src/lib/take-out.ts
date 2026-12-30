import { useAvara } from "@/store";
import { check } from "@/store/late";
import { download } from "./export";
import { isoDay } from "./format";

/** How long to wait for an account. After that, the copy in this browser is better than nothing. */
const PATIENCE = 10_000;

/** What only the account knows. Null when it can't be reached. */
async function fromAccount(id: string) {
  // Fetch the newest version first, so the file holds what other devices have saved as well.
  await check();
  const { api } = await import("@/services"),
    [details, agreed, visits] = await Promise.all([
      api.account.details(id),
      api.account.consents(id),
      api.account.visits(id),
    ]);
  return details.ok && agreed.ok && visits.ok
    ? {
        id,
        opened: useAvara.getState().account?.since,
        email: details.data.user.email,
        emailConfirmed: details.data.confirmed,
        signsInWith: details.data.ways,
        agreedTo: agreed.data,
        visits: visits.data,
      }
    : null;
}

/** Download everything held about someone as one readable file: this browser's copy, and what only the account knows. */
export async function takeOut() {
  const me = useAvara.getState().user;
  let account: unknown;
  if (me?.provenance === "live") {
    const enough = new Promise<null>((done) => setTimeout(done, PATIENCE, null));
    account =
      (await Promise.race([fromAccount(me.id).catch(() => null), enough])) ??
      "We couldn't reach your account, so this file only holds what was in this browser.";
  }
  const s = useAvara.getState();
  const { user, prefs, privacy, notifications, still, saved, collections } = s,
    { trips, chat, history, outings, quotes, bookings } = s;
  const all = { user, prefs, privacy, notifications, still, saved, collections };
  download(
    `avara-data-${isoDay(new Date())}.json`,
    JSON.stringify(
      { exportedAt: new Date().toISOString(), account, ...all, trips, chat, history, outings, quotes, bookings },
      null,
      2,
    ),
    "application/json",
  );
}
