import {
  BedDouble,
  Coffee,
  Landmark,
  Mountain,
  Music,
  Route,
  Trees,
  UtensilsCrossed,
  Waves,
  type LucideIcon,
} from "lucide-react";
import type { ActivityKind, Slot } from "@/types";

/** Icon and paper colour for each kind of activity. */
export const KIND: Record<ActivityKind, { icon: LucideIcon; ink: string; label: string }> = {
  water: { icon: Waves, ink: "bg-ocean text-teal", label: "On the water" },
  nature: { icon: Trees, ink: "bg-[#b9d98a] text-teal", label: "Nature" },
  culture: { icon: Landmark, ink: "bg-sun text-teal", label: "Culture" },
  food: { icon: UtensilsCrossed, ink: "bg-[#ffa184] text-teal", label: "Food" },
  adventure: { icon: Mountain, ink: "bg-sky text-teal", label: "Adventure" },
  chill: { icon: Coffee, ink: "bg-sand text-teal", label: "Slow time" },
  nightlife: { icon: Music, ink: "bg-teal text-lime", label: "Nightlife" },
  transit: { icon: Route, ink: "bg-teal text-ivory", label: "Travel" },
  stay: { icon: BedDouble, ink: "bg-ocean text-teal", label: "Stay" },
};
export const SLOT_LABEL: Record<Slot, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
};
