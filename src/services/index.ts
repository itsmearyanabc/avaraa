import type { AvaraApi } from "./types";
import { mockApi } from "./mock";

/** Single switch between demo data and a real backend. See API_INTEGRATION.md. */
export const api: AvaraApi = mockApi;
export type * from "./types";
