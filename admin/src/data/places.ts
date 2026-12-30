/** The places on the website, in its order. A test compares this list with the site's own. */
export const PLACES = [
  { slug: "goa", name: "Goa" },
  { slug: "manali", name: "Manali" },
  { slug: "kasol", name: "Kasol" },
  { slug: "rishikesh", name: "Rishikesh" },
  { slug: "udaipur", name: "Udaipur" },
  { slug: "varkala", name: "Varkala" },
  { slug: "gokarna", name: "Gokarna" },
  { slug: "coorg", name: "Coorg" },
  { slug: "meghalaya", name: "Meghalaya" },
  { slug: "ladakh", name: "Ladakh" },
  { slug: "pondicherry", name: "Pondicherry" },
  { slug: "andaman", name: "Andaman Islands" },
  { slug: "hampi", name: "Hampi" },
  { slug: "darjeeling", name: "Darjeeling" },
  { slug: "alibaug", name: "Alibaug" },
] as const;
export const placeName = (slug: string) => PLACES.find((p) => p.slug === slug)?.name ?? slug;
