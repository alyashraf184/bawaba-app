import { z } from "zod";

/** The two kinds of email link this app sends: an invitation and a password reset. */
export const emailLinkSchema = z.object({
  token_hash: z.string().regex(/^[A-Za-z0-9_-]{10,128}$/),
  type: z.enum(["invite", "recovery"]),
});
