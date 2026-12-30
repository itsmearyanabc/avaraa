import { ACCOUNTS } from "@/services/firebase/project";

/** True in a build with real accounts switched on. For wording, and for screens that make no sense without them. */
export const HAS_ACCOUNTS = ACCOUNTS !== "off";
