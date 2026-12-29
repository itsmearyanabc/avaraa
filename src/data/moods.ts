import type { Mood } from "@/types";

export const moods: { id: Mood; label: string; noun: string; line: string; art: string; prompt: string }[] = [
  {
    id: "beach",
    label: "Beach, please",
    noun: "the beach",
    line: "Salt hair, no plans",
    art: "umbrella",
    prompt: "Take me to the beach for 3 days",
  },
  {
    id: "mountains",
    label: "Mountain therapy",
    noun: "mountains",
    line: "Cold air, clear head",
    art: "mountains",
    prompt: "I want mountains, 4 days",
  },
  {
    id: "date",
    label: "Date night",
    noun: "date nights",
    line: "Someone worth dressing up for",
    art: "date",
    prompt: "Plan a date for ₹2,000",
  },
  {
    id: "wild",
    label: "Into the wild",
    noun: "the wild",
    line: "Where the signal drops",
    art: "wild",
    prompt: "Take me into the wild for 4 days",
  },
  {
    id: "party",
    label: "Party mode",
    noun: "a party",
    line: "Sleep is for Monday",
    art: "party",
    prompt: "A party weekend with friends",
  },
  {
    id: "road",
    label: "Road trip",
    noun: "road trips",
    line: "Windows down, playlist up",
    art: "road",
    prompt: "Plan a road trip with friends, 4 days",
  },
  {
    id: "food",
    label: "Food hunt",
    noun: "good food",
    line: "Travel by appetite",
    art: "food",
    prompt: "A food trip for 3 days",
  },
  {
    id: "peace",
    label: "A little peace",
    noun: "some peace",
    line: "Do nothing, beautifully",
    art: "peace",
    prompt: "I need a break from everything",
  },
];
export const moodById = (id: Mood) => moods.find((m) => m.id === id)!;
