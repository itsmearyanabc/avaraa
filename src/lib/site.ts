/** Public address of the site, used for metadata, the sitemap and robots.txt. Set NEXT_PUBLIC_SITE_URL when deploying. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** The folder the site is served from, such as "/avaraa" on GitHub Pages. Empty when it has a domain to itself. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** An address inside the site, for the places Next.js doesn't prefix itself: CSS, SVG, plain forms and the manifest. */
export const asset = (path: string) => `${BASE_PATH}${path}`;

/** True in the build made for static hosting, where no server can answer for a trip it has never heard of. */
export const IS_STATIC = process.env.NEXT_PUBLIC_STATIC === "1";

export const tripHref = (id: string) => (IS_STATIC ? `/trips/view?id=${id}` : `/trips/${id}`);
