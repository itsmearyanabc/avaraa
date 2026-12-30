/** The moods people pick on the website, by the name it stores. A test compares this list with the site's own. */
const MOODS: Record<string, string> = {
  beach: "Beach",
  mountains: "Mountains",
  date: "Date night",
  wild: "The wild",
  party: "Parties",
  road: "Road trips",
  food: "Food",
  peace: "Peace and quiet",
};
export const MOOD_IDS = Object.keys(MOODS);
export const moodName = (id: string) => MOODS[id] ?? id;
