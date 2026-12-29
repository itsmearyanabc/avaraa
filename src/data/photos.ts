import type { Photo } from "@/types";
import generated from "./photos.generated.json";

type Row = [width: number, height: number, alt: string, focus: string, blur: string];
const rows = generated as unknown as Record<string, Row>;
export const photo = (id: string): Photo => {
  const key = rows[id] ? id : "goa",
    [width, height, alt, focus, blur] = rows[key];
  return { id: key, src: `/photographs/${key}.jpg`, width, height, alt, focus, blur: `data:image/webp;base64,${blur}` };
};
