import type { LatLng } from "@/types";
const R = 6371,
  rad = (d: number) => (d * Math.PI) / 180;
export function km([a, b]: LatLng, [c, d]: LatLng) {
  const h = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/** Straight-line distance stretched to approximate Indian road distance, rounded to 10 km. */
export const roadKm = (a: LatLng, b: LatLng) => Math.max(10, Math.round((km(a, b) * 1.32) / 10) * 10);

/** Opens a spot in Google Maps. Only used when someone taps the link. */
export const mapsUrl = ([lat, lng]: LatLng) => `https://www.google.com/maps/search/?api=1&query=${lat}%2C${lng}`;
