import { useAvara } from "@/store";
import { download } from "./export";
import { isoDay } from "./format";

/** Download everything held about someone as one readable file: this browser's copy, and what only the account knows. */
export async function takeOut() {
  const live = useAvara.getState().user?.provenance === "live";
  let account: unknown;
  if (live) {
    const id = useAvara.getState().user!.id;
    // Fetch the newest version first, so the file holds what other devices have saved as well.
    await (await import("@/store/sync")).check();
    const { api } = await import("@/services"),
      [details, agreed] = await Promise.all([api.account.details(id), api.account.consents(id)]);
    account =
      details.ok && agreed.ok
        ? {
            id,
            opened: useAvara.getState().account?.since,
            email: details.data.user.email,
            emailConfirmed: details.data.confirmed,
            signsInWith: details.data.ways,
            agreedTo: agreed.data,
          }
        : "We couldn't reach your account, so this file only holds what was in this browser.";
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
