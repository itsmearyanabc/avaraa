/**
 * How Avara counts people without a server.
 *
 * Shared by the website, which writes these documents, and the panel in admin/, which counts them. firestore.rules works
 * every label out again, so change the two together.
 *
 * When someone who is signed in opens Avara, the site makes sure a few small documents exist under
 * users/{uid}/activity. Each one carries the labels it should be counted under, and the panel asks the database
 * how many documents carry a label. A person can have only one document per day, week and month, so counting
 * documents is counting people.
 *
 * Only people who switched on "Count my visits" are counted this way. For everyone else the site writes step_join and
 * nothing more, because the privacy settings promise that counting stays off until someone says yes.
 *
 *   document          labels                                            written
 *   day_2026-12-30    day:2026-12-30                                    first visit of the day
 *   week_2026-12-28   week:2026-12-28   week:2026-12-28|2026-12-07      first visit of the week
 *   month_2026-12     month:2026-12                                     first visit of the month
 *   last              counted   counted|2026-12-07                      first visit of the day
 *                     and a field seen: "2026-12-30"
 *   step_join         join   join|2026-12-07                            account made, for everyone
 *   step_save         save   save|2026-12-07                            first place saved
 *   step_plan         plan   plan|2026-12-07   soon   soon|2026-12-07   first plan saved ("soon" = within 7 days)
 *   step_went         went   went|2026-12-07                            first trip that happened
 *   trip_{id}         trip   made:2026-12-21   place:goa|2026-12        a plan was saved
 *                     happened:2026-12-28                               and the trip happened, once it has
 *
 * The date after "|" is the week that person joined. Weeks are named after their Monday.
 * Nothing here holds a name, an email address, a trip title or a note.
 */

const INDIA = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The calendar day in India, whatever the clock on the device says: "2026-12-30". */
export const dayOf = (at: Date) => INDIA.format(at);
export const addDays = (day: string, n: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
/** The Monday of that week. */
export const weekOf = (day: string) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
export const monthOf = (day: string) => day.slice(0, 7);
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};

export type Step = "join" | "save" | "plan" | "soon" | "went";

/** Every label the panel ever asks for is made here, so the site and the panel can't drift apart. */
export const label = {
  day: (day: string) => `day:${day}`,
  week: (week: string, joined?: string) => (joined ? `week:${week}|${joined}` : `week:${week}`),
  month: (month: string) => `month:${month}`,
  step: (step: Step, joined?: string) => (joined ? `${step}|${joined}` : step),
  /** Everyone who lets us count their visits. */
  counted: (joined?: string) => (joined ? `counted|${joined}` : "counted"),
  trip: "trip",
  made: (week: string) => `made:${week}`,
  happened: (week: string) => `happened:${week}`,
  place: (slug: string, month: string) => `place:${slug}|${month}`,
};

/** One small document under users/{uid}/activity. */
export interface ActivityDoc {
  id: string;
  labels: string[];
  /** Only on "last". */
  seen?: string;
  /** The day it was written. */
  day: string;
  /** Only on "trip_": the outline of a plan. The plan itself stays closed. */
  trip?: TripOutline;
}
export interface TripOutline {
  id: string;
  places: string[];
  start: string | null;
  nights: number;
  people: number;
  with: string;
  happened: boolean;
}

/** The documents one visit adds. Writing them again on the same day changes nothing. */
export function visitDocs(day: string, joined: string): ActivityDoc[] {
  const week = weekOf(day),
    since = weekOf(joined);
  return [
    { id: `day_${day}`, labels: [label.day(day)], day },
    { id: `week_${week}`, labels: [label.week(week), label.week(week, since)], day },
    { id: `month_${monthOf(day)}`, labels: [label.month(monthOf(day))], day },
    { id: "last", labels: [label.counted(), label.counted(since)], seen: day, day },
  ];
}

/** The document that marks the first time someone reaches a step. */
export function stepDoc(step: Exclude<Step, "soon">, day: string, joined: string): ActivityDoc {
  const since = weekOf(joined),
    labels = [label.step(step), label.step(step, since)];
  if (step === "plan" && daysBetween(joined, day) <= 7) labels.push(label.step("soon"), label.step("soon", since));
  return { id: `step_${step}`, labels, day };
}

/** The document that stands for one plan. Written when it is saved, and again when the trip has happened. */
export function tripDoc(trip: TripOutline, day: string): ActivityDoc {
  const labels = [
    label.trip,
    label.made(weekOf(day)),
    ...[...new Set(trip.places)].map((slug) => label.place(slug, monthOf(day))),
  ];
  if (trip.happened && trip.start) labels.push(label.happened(weekOf(addDays(trip.start, trip.nights))));
  return { id: `trip_${trip.id}`, labels, day, trip };
}

/** What the site hands over when someone comes by: enough to make the documents above, and nothing they wrote. */
export interface Visit {
  day: string;
  /** The day their account was opened. */
  joined: string;
  /** They said yes to counting. Otherwise only the week they joined is kept, and anything else is deleted. */
  counting: boolean;
  steps: Exclude<Step, "join" | "soon">[];
  trips: TripOutline[];
  /** Plans they have deleted since. */
  gone: string[];
}
