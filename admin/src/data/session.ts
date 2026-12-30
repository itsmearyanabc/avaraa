import { createContext, use } from "react";
import type { Role, Source, Staff } from "./types";

export const ROLES: Record<Role, { name: string; can: string }> = {
  owner: { name: "Owner", can: "Everything, including who is on the team." },
  support: { name: "Support", can: "People and reports. Can pause an account." },
  checker: { name: "Checker", can: "Business checks and reports. Can approve or turn down a business." },
  numbers: { name: "Numbers only", can: "Counts and charts. No names, no contact details." },
};

/** Which pages each role gets. The database enforces the same list, so hiding a page is only good manners. */
const PAGES = {
  today: ["owner", "support", "checker", "numbers"],
  people: ["owner", "support"],
  places: ["owner", "support", "checker", "numbers"],
  businesses: ["owner", "checker"],
  reports: ["owner", "support", "checker"],
  money: ["owner"],
  team: ["owner"],
  history: ["owner", "support", "checker"],
  connections: ["owner"],
} satisfies Record<string, Role[]>;
export type PageKey = keyof typeof PAGES;
export const maySee = (role: Role, page: PageKey) => (PAGES[page] as Role[]).includes(role);

export interface Session {
  me: Staff;
  source: Source;
  /** Today's date in India when the panel was opened or last refreshed. */ today: string;
  leave: () => void;
  /** Only in the sample version: look at the panel through a colleague's eyes. */ lookAs?: (role: Role) => void;
}
export const SessionContext = createContext<Session | null>(null);
export function useSession(): Session {
  const session = use(SessionContext);
  if (!session) throw new Error("Pages are only shown to someone who is signed in");
  return session;
}
