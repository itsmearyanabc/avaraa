import type { City } from "@/types";

export const cities: City[] = [
  { id: "delhi", name: "Delhi", coords: [28.61, 77.21] },
  { id: "mumbai", name: "Mumbai", coords: [19.08, 72.88] },
  { id: "bengaluru", name: "Bengaluru", coords: [12.97, 77.59] },
  { id: "hyderabad", name: "Hyderabad", coords: [17.39, 78.49] },
  { id: "pune", name: "Pune", coords: [18.52, 73.86] },
  { id: "chennai", name: "Chennai", coords: [13.08, 80.27] },
  { id: "kolkata", name: "Kolkata", coords: [22.57, 88.36] },
];
/** Where trips start from until someone picks their own city. */
export const DEFAULT_CITY = "delhi";
export const cityById = (id: string) => cities.find((c) => c.id === id) ?? cities[0];
