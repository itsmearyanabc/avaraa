/** Invented businesses, reports and colleagues for the sample version. None of them exist. */
import type { Business, CheckKey, CheckState, Report, Staff } from "../types";

const HOURS = 3_600_000;
type Row = [state: CheckState, note?: string];
const checks = (registration: Row, place: Row, owner: Row, safety: Row) =>
  Object.fromEntries(
    Object.entries({ registration, place, owner, safety }).map(([key, [state, note = ""]]) => [key, { state, note }]),
  ) as Business["checks"];
const todo: Row = ["todo"],
  passed: Row = ["passed"];

export function sampleBusinesses(now: Date): Business[] {
  const make = (
    id: string,
    name: string,
    kind: string,
    place: string,
    person: string,
    hoursAgo: number,
    status: Business["status"],
    about: string,
    done: Record<CheckKey, { state: CheckState; note: string }>,
  ): Business => ({
    id,
    name,
    kind,
    place,
    contact: { name: person, email: `${id}@example.com`, phone: "+91 00000 00000" },
    owner: `sample-owner-${id}`,
    status,
    sent: new Date(now.getTime() - hoursAgo * HOURS),
    about,
    checks: done,
  });
  return [
    make(
      "kadal-homestay",
      "Kadal Homestay",
      "Homestay",
      "varkala",
      "Latha S",
      77,
      "waiting",
      "Four rooms above the family home, ten minutes from the north cliff.",
      checks(passed, ["problem", "Two photos show another building. Asked for new ones."], passed, todo),
    ),
    make(
      "salt-silt-surf",
      "Salt & Silt Surf School",
      "Activity",
      "gokarna",
      "Naveen G",
      52,
      "waiting",
      "Beginner lessons on Main Beach. Two instructors, boards included.",
      checks(passed, passed, passed, todo),
    ),
    make(
      "pahadi-bus",
      "Pahadi Bus Co.",
      "Travel agency",
      "manali",
      "Rinchen T",
      20,
      "waiting",
      "Weekend group trips from Delhi and Chandigarh, up to 26 people.",
      checks(passed, todo, todo, todo),
    ),
    make(
      "tamarind-yard",
      "Tamarind Yard",
      "Restaurant",
      "goa",
      "Maria F",
      6,
      "waiting",
      "Goan lunch in a garden in Assagao. Closed on Mondays.",
      checks(todo, todo, todo, todo),
    ),
    make(
      "laterite-house",
      "Laterite House",
      "Boutique hotel",
      "goa",
      "Savio P",
      24 * 34,
      "approved",
      "Nine rooms in a restored house near Chandor.",
      checks(passed, passed, passed, passed),
    ),
    make(
      "ganga-rest",
      "Ganga Rest",
      "Hostel",
      "rishikesh",
      "Mohit B",
      24 * 41,
      "approved",
      "Dorms and four private rooms, a short walk from the bridge.",
      checks(passed, passed, passed, passed),
    ),
    make(
      "lakeside-haveli",
      "Lakeside Haveli",
      "Heritage stay",
      "udaipur",
      "Kavita R",
      24 * 58,
      "approved",
      "Six rooms and a roof with a view of the water.",
      checks(passed, passed, passed, passed),
    ),
    make(
      "party-boat-goa",
      "Party Boat Goa 24x7",
      "Activity",
      "goa",
      "No name given",
      24 * 12,
      "declined",
      "Boat parties every night.",
      checks(["problem", "The number belongs to another company."], todo, todo, ["problem", "No boat licence."]),
    ),
  ];
}

export function sampleReports(now: Date): Report[] {
  const ago = (hours: number) => new Date(now.getTime() - hours * HOURS);
  return [
    {
      id: "r-1042",
      kind: "Someone made me feel unsafe",
      details:
        "The caretaker kept knocking on our door after midnight and wouldn't say why. We left early in the morning. Please look at this place before you send anyone else.",
      contact: "guest1042@example.com",
      about: "A homestay in Kasol",
      status: "new",
      sent: ago(41),
      answered: null,
      closed: null,
    },
    {
      id: "r-1044",
      kind: "I was asked to pay outside the app",
      details:
        "They said the room was held only if I sent half the money to a personal UPI number. I didn't pay. I have the messages if you want them.",
      contact: "guest1044@example.com",
      about: "Pahadi Bus Co.",
      status: "open",
      sent: ago(30),
      answered: ago(22),
      closed: null,
      holder: "Nadia Fernandes",
    },
    {
      id: "r-1047",
      kind: "Wrong or outdated information",
      details:
        "The page says the fort opens at 8 but the gate opened at 9:30. We waited in the sun with my grandmother.",
      contact: "",
      about: "A morning walk in Goa",
      status: "new",
      sent: ago(5),
      answered: null,
      closed: null,
    },
    {
      id: "r-1031",
      kind: "A listing isn't what it said",
      details: "Sea view was a car park view. Everything else was fine and the owner was kind about it.",
      contact: "guest1031@example.com",
      about: "A guesthouse in Varkala",
      status: "closed",
      sent: ago(24 * 9),
      answered: ago(24 * 8.4),
      closed: ago(24 * 6),
      holder: "Nadia Fernandes",
      outcome: "Owner changed the photos and the title. Told the guest.",
    },
  ];
}

export function sampleStaff(now: Date): Staff[] {
  const since = (days: number) => new Date(now.getTime() - days * 24 * HOURS);
  return [
    { uid: "sample-you", name: "You", email: "you@example.com", role: "owner", since: since(131) },
    { uid: "sample-nadia", name: "Nadia Fernandes", email: "nadia@example.com", role: "support", since: since(74) },
    { uid: "sample-tenzin", name: "Tenzin Dolma", email: "tenzin@example.com", role: "checker", since: since(52) },
    { uid: "sample-arvind", name: "Arvind Menon", email: "arvind@example.com", role: "numbers", since: since(20) },
  ];
}
