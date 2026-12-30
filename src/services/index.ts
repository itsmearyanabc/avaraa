import { firebaseApi } from "./firebase";
import { ACCOUNTS } from "./firebase/project";
import { mockApi } from "./mock";
import type { AvaraApi } from "./types";

/** Listings and the planner are demo data. Accounts are real once firebase/project.ts is filled in. See API_INTEGRATION.md. */
export const api: AvaraApi = ACCOUNTS === "off" ? mockApi : { ...mockApi, ...firebaseApi };
export type * from "./types";
