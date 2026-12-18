/**
 * How long one Supabase request may take before we give up. Normal calls take
 * well under a second; these limits only matter when the database hangs.
 * They are generous on purpose: a call that gives up may still finish in the
 * database (an entry counted, an invitation sent), so give up only when
 * something is clearly broken.
 */
export const SUPABASE_TIMEOUT_MS = 20_000;
/** Auth admin calls send an email inside the request, so they get longer. */
export const SUPABASE_ADMIN_TIMEOUT_MS = 45_000;

/** fetch that fails once `ms` milliseconds pass (or the caller aborts). */
export function fetchWithLimit(ms: number): typeof fetch {
  return (input, init) => {
    const timeout = AbortSignal.timeout(ms);
    const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
    return fetch(input, { ...init, signal });
  };
}

/**
 * fetch for the Supabase clients. Without a limit, a database that hangs
 * (instead of failing) leaves the page loading forever; with it, the request
 * fails and the user sees the "Try again" page.
 */
export const fetchWithTimeout = fetchWithLimit(SUPABASE_TIMEOUT_MS);
export const fetchWithAdminTimeout = fetchWithLimit(SUPABASE_ADMIN_TIMEOUT_MS);
