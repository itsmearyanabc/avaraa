/**
 * Every edition of the terms and the privacy policy that has been on the site, oldest first. Accounts record the edition
 * someone agreed to, so add a line whenever either page changes in a way that matters to them. Never remove one.
 */
export const EDITIONS: Record<string, string> = { "2026-12": "December 2026" };

/**
 * Where people can write about their data. The privacy policy has to show one before accounts are switched on, and a test
 * fails if it doesn't. Use an address that belongs to Avara, not to a person.
 */
export const CONTACT = "";

export const EDITION = Object.keys(EDITIONS).at(-1)!;
export const EDITED = EDITIONS[EDITION];
