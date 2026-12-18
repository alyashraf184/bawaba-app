import { z } from "zod";

/**
 * Password rules for new passwords. 8 is the minimum Supabase enforces too
 * (supabase/config.jsonc); 72 bytes is the most bcrypt hashes, so longer
 * passwords would be silently cut.
 */
export const newPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "tooShort")
      .refine((p) => new TextEncoder().encode(p).length <= 72, "tooLong"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "mismatch", path: ["confirm"] });

export type PasswordProblem = "tooShort" | "tooLong" | "mismatch";
