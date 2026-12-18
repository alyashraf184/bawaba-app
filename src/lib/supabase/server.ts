import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

import { authCookieOptions } from "./cookie-options";
import { fetchWithTimeout } from "./fetch-timeout";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers,
 * acting as the signed-in user (so Row Level Security applies). Create a new
 * one per request; never share it.
 */
export type ServerClient = Awaited<ReturnType<typeof createClient>>;

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: authCookieOptions,
      global: { fetch: fetchWithTimeout },
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Components cannot set cookies. That is fine: proxy.ts
            // refreshes the session on every request before rendering.
          }
        },
      },
    },
  );
}
