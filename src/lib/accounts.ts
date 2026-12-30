import { ACCOUNTS } from "@/services/firebase/project";
import type { Result } from "@/types";

/** True in a build with real accounts switched on. For wording, and for screens that make no sense without them. */
export const HAS_ACCOUNTS = ACCOUNTS !== "off";

/** The answer when an account can't be reached, or when the code that would reach it can't be fetched. */
export const UNREACHABLE: Extract<Result<never>, { ok: false }> = {
  ok: false,
  code: "network",
  message: "We couldn't reach your account. Check your connection, then have another go.",
};
