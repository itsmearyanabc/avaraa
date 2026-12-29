import type { Interest } from "@/types";
import type { DatePlanInput } from "@/services/types";

/* Building blocks for an evening out. Costs are for two people and always scaled to the budget. */
type Vibe = DatePlanInput["vibe"];
type Diet = DatePlanInput["food"];
export interface Idea {
  title: string;
  note: string;
  /** Share of what is left after the first stop and travel. */ share: number;
  cap: number;
}

export const dinners: Record<Diet, Idea[]> = {
  anything: [
    { title: "Dinner somewhere with small tables", note: "Book ahead and ask for a corner", share: 0.7, cap: 4200 },
    { title: "Share plates, not one main each", note: "More to talk about", share: 0.6, cap: 3000 },
    {
      title: "The old restaurant your parents went to",
      note: "Order what the next table ordered",
      share: 0.5,
      cap: 1800,
    },
    { title: "Street food crawl, three stops", note: "One savoury, one strange, one sweet", share: 0.35, cap: 700 },
  ],
  vegetarian: [
    { title: "Regional thali for two", note: "Unlimited refills, unlimited conversation", share: 0.55, cap: 1800 },
    { title: "Dosas and filter coffee, late", note: "The best dates are unfussy", share: 0.35, cap: 700 },
    { title: "Wood-fired pizza, half and half", note: "Negotiating toppings is a test", share: 0.65, cap: 2400 },
    { title: "Chaat for dinner", note: "Nobody has ever been sad holding a pani puri", share: 0.3, cap: 500 },
  ],
  vegan: [
    { title: "Plant-based café dinner", note: "Ask about the chef's special", share: 0.6, cap: 2400 },
    { title: "South Indian tiffin, coconut everything", note: "Ask them to skip the ghee", share: 0.35, cap: 700 },
    { title: "Ethiopian or Lebanese, eaten by hand", note: "Tear, scoop, share", share: 0.6, cap: 2600 },
  ],
  seafood: [
    { title: "Coastal dinner", note: "Order the crab. Commit to the mess", share: 0.75, cap: 4200 },
    { title: "Fried fish and lime soda", note: "Eat with your hands", share: 0.45, cap: 1200 },
    { title: "Malvani thali", note: "Solkadhi first, questions later", share: 0.5, cap: 1500 },
  ],
};

export const openers: Record<Vibe, Interest[]> = {
  easy: ["slow", "nature"],
  romantic: ["nature", "culture", "slow"],
  playful: ["music", "food", "active"],
  adventurous: ["active", "nature"],
};
export const fallbackOpeners: Idea[] = [
  { title: "Meet at a bookshop", note: "Pick a book for each other", share: 0.2, cap: 900 },
  { title: "Walk somewhere neither of you lives", note: "Turn left whenever you can't decide", share: 0, cap: 0 },
];

export const endings: Record<Vibe, Idea[]> = {
  easy: [
    { title: "Walk it off with kulfi", note: "Take the long way back", share: 0.12, cap: 200 },
    { title: "One last coffee you don't need", note: "It was never about the coffee", share: 0.18, cap: 450 },
  ],
  romantic: [
    { title: "Chai somewhere with a view", note: "Phones face down", share: 0.12, cap: 250 },
    { title: "Dessert, two spoons", note: "Fight fairly", share: 0.22, cap: 700 },
    { title: "Gajra from the signal, then a slow walk", note: "Old school works", share: 0.06, cap: 100 },
  ],
  playful: [
    { title: "Arcade round, loser buys dessert", note: "Best of three. Then best of five", share: 0.3, cap: 900 },
    { title: "Karaoke, one duet each", note: "Commitment matters more than pitch", share: 0.35, cap: 1200 },
  ],
  adventurous: [
    { title: "Night drive with a shared playlist", note: "One song each, no skipping", share: 0.2, cap: 500 },
    { title: "Find the highest public place still open", note: "Name five lights", share: 0.05, cap: 100 },
  ],
};
export const titles: Record<Vibe, string> = {
  easy: "Easy does it",
  romantic: "Good shirt, good light",
  playful: "Bring your competitive side",
  adventurous: "Shoes you can move in",
};
