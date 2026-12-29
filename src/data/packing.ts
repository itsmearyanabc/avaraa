import type { ArtName } from "@/components/brand/art";
import type { Mood } from "@/types";

/** Each packed item adds its own sticker to the suitcase. `spot` is where the sticker lands, in percent of the case. */
export interface PackItem {
  id: string;
  label: string;
  art: ArtName;
  for?: Mood[];
  spot: [x: number, y: number, size: number, tilt: number];
}
export const packing: PackItem[] = [
  { id: "id", label: "ID, tickets, a little cash", art: "plane", spot: [49, 43, 20, -8] },
  { id: "charger", label: "Phone, charger, power bank", art: "camera", spot: [64, 72, 19, 9] },
  { id: "water", label: "A water bottle you'll refill", art: "coconut", spot: [36, 72, 14, -7] },
  { id: "maps", label: "Maps saved offline", art: "compass", spot: [67, 42, 13, 12] },
  { id: "swim", label: "Swimwear and a quick-dry towel", art: "starfish", for: ["beach"], spot: [10, 47, 13, -14] },
  { id: "sun", label: "Sunscreen and sunglasses", art: "sun", for: ["beach", "road", "peace"], spot: [88, 44, 14, 8] },
  { id: "layers", label: "Warm layers and thick socks", art: "mountains", for: ["mountains"], spot: [50, 72, 18, -4] },
  {
    id: "rain",
    label: "Something for the rain",
    art: "umbrella",
    for: ["wild", "mountains", "road"],
    spot: [89, 74, 13, -10],
  },
  { id: "torch", label: "A torch and spare batteries", art: "tent", for: ["wild", "mountains"], spot: [10, 73, 15, 7] },
  {
    id: "shoes",
    label: "Shoes you've already broken in",
    art: "backpack",
    for: ["wild", "mountains", "road", "food"],
    spot: [34, 42, 12, 10],
  },
  { id: "outfit", label: "One good outfit", art: "moon", for: ["party", "date"], spot: [10, 72, 12, -6] },
  { id: "book", label: "A book you won't finish", art: "palm", for: ["peace", "beach", "date"], spot: [50, 72, 12, 5] },
];
export const packingFor = (moods: Mood[]) => packing.filter((p) => !p.for || p.for.some((m) => moods.includes(m)));
