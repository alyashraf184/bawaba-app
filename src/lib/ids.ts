import { z } from "zod";

/**
 * A database row id. Postgres accepts any 8-4-4-4-12 hex id, not only the
 * random "version 4" ids it makes itself (zod's stricter z.uuid() rejects
 * ids made other ways, such as the seed's units), so we check the same shape.
 */
export const idSchema = z.guid();
