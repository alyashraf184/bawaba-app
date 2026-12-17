/**
 * Two guards scanning the same pass at the same moment.
 *
 * This is the one thing the SQL tests can't check, because they run on a single
 * database connection. Here three real guard accounts log in through Supabase
 * (exactly as the app will) and fire their scans at the same time. The row lock
 * in validate_pass must make sure a pass is never used more times than allowed.
 *
 * Needs the local database with seed data: `npm run db:start` (and
 * `npm run db:reset` if the seed accounts were changed).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

import type { Database } from "@/types/database";

process.loadEnvFile(".env.local");

const SEED_PASSWORD = "Bawaba-dev-2026"; // local seed accounts only, see supabase/seed.sql

async function signIn(email: string): Promise<SupabaseClient<Database>> {
  const client = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await client.auth.signInWithPassword({ email, password: SEED_PASSWORD });
  if (error) throw new Error(`Could not sign in as ${email}: ${error.message}`);
  return client;
}

let resident: SupabaseClient<Database>;
let guards: SupabaseClient<Database>[];

beforeAll(async () => {
  resident = await signIn("resident1@demo.test");
  guards = await Promise.all(
    ["guard1@demo.test", "guard2@demo.test", "guard3@demo.test"].map(signIn),
  );
  // Make sure every guard is on shift (another test run may have ended one).
  const gateIds = [
    "b0000000-0000-4000-8000-000000000001",
    "b0000000-0000-4000-8000-000000000002",
    "b0000000-0000-4000-8000-000000000003",
  ];
  await Promise.all(guards.map((g, i) => g.rpc("start_shift", { p_gate_id: gateIds[i]! })));
});

async function createPass(args: { type: "single" | "multi"; maxUses?: number }): Promise<string> {
  const { data, error } = await resident.rpc("create_pass", {
    p_visitor_name: "Race Test Visitor",
    p_pass_type: args.type,
    p_valid_until: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    p_max_uses: args.maxUses,
  });
  if (error || !data?.[0]) throw new Error(`create_pass failed: ${error?.message}`);
  return data[0].token;
}

async function scan(guard: SupabaseClient<Database>, token: string) {
  const { data, error } = await guard.rpc("validate_pass", { p_token: token });
  if (error || !data?.[0]) throw new Error(`validate_pass failed: ${error?.message}`);
  return data[0];
}

describe("simultaneous scans", () => {
  it("a single-use pass scanned by two guards at once lets exactly one person in", async () => {
    for (let round = 0; round < 15; round++) {
      const token = await createPass({ type: "single" });
      const results = await Promise.all([scan(guards[0]!, token), scan(guards[1]!, token)]);

      expect(results.filter((r) => r.result === "granted")).toHaveLength(1);
      expect(results.filter((r) => r.deny_reason === "used")).toHaveLength(1);
    }
  });

  it("a multi-use pass with 5 uses, scanned 12 times at once, grants exactly 5", async () => {
    const token = await createPass({ type: "multi", maxUses: 5 });
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) => scan(guards[i % guards.length]!, token)),
    );

    expect(results.filter((r) => r.result === "granted")).toHaveLength(5);
    expect(results.filter((r) => r.deny_reason === "used")).toHaveLength(7);
  });
});
