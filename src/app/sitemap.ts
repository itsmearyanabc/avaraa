import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { api } from "@/services";

export const dynamic = "force-static";

/** Destinations are real places. Sample stays and events stay out, so invented listings never reach search results. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = [
    "",
    "/explore",
    "/plan",
    "/nearby",
    "/date-night",
    "/events",
    "/stays",
    "/agencies",
    "/safety",
    "/help",
    "/privacy",
    "/terms",
    "/credits",
  ];
  return [...pages, ...(await api.destinations.list()).map((d) => `/destinations/${d.slug}`)].map((p) => ({
    url: `${SITE_URL}${p}`,
  }));
}
