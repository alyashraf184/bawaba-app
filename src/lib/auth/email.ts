import { z } from "zod";

/** An email address as people type it (254 characters is the most an address can have). */
export const emailSchema = z.email().max(254);
