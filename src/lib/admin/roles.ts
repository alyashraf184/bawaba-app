/** The three kinds of account. No zod here: the invite form (browser) imports it. */
export const ROLES = ["resident", "guard", "admin"] as const;
export type PersonRole = (typeof ROLES)[number];
