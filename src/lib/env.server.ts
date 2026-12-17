import "server-only";

import { z } from "zod";

/**
 * SECURITY: secret settings. `server-only` makes the build fail if any
 * browser code imports this file, so the secret key can never be shipped.
 */
export const serverEnv = z
  .object({ SUPABASE_SECRET_KEY: z.string().min(1) })
  .parse({ SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY });
