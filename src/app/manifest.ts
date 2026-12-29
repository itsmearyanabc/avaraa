import type { MetadataRoute } from "next";
import { asset } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Avara: Life happens outside",
    short_name: "Avara",
    description: "Find somewhere to go, and plan it in one sentence.",
    start_url: asset("/"),
    display: "standalone",
    background_color: "#fef5d3",
    theme_color: "#014046",
    lang: "en-IN",
    categories: ["travel", "lifestyle"],
    icons: [
      { src: asset("/brand/icon-192.png"), sizes: "192x192", type: "image/png" },
      { src: asset("/brand/icon-512.png"), sizes: "512x512", type: "image/png" },
      { src: asset("/brand/icon-maskable.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
