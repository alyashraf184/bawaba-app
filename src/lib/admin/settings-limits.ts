/**
 * The same limits as the checks on public.compounds. No zod here: the
 * settings form (browser) imports them.
 */
export const PASS_DAYS = { min: 1, max: 365 } as const;
export const RETENTION_DAYS = { min: 7, max: 3650 } as const;
