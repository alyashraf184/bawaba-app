/**
 * Password guessing in a burst: many sign-in attempts for one email at the
 * same moment. The SQL tests run on one connection, so only a test like this
 * can show that the lock in sign_in_begin lets exactly 6 through, never more.
 *
 * Needs the local database: `npm run db:start`.
 */
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import type { Database } from "@/types/database";

process.loadEnvFile(".env.local");

const server = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const browser = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

describe("sign-in throttle", () => {
  it("lets exactly 6 of 25 simultaneous attempts for one email through", async () => {
    const email = `burst-${Date.now()}@example.test`;
    const results = await Promise.all(
      Array.from({ length: 25 }, (_, i) =>
        server.rpc("sign_in_begin", { p_email: email, p_ip: `198.51.100.${i}` }),
      ),
    );
    for (const r of results) expect(r.error).toBeNull();
    expect(results.filter((r) => r.data === 0)).toHaveLength(6);
    await server.rpc("sign_in_succeeded", { p_email: email });
  });

  it("cannot be reached with the browser key", async () => {
    const { error } = await browser.rpc("sign_in_succeeded", { p_email: "x@example.test" });
    expect(error?.code).toBe("42501");
  });
});
