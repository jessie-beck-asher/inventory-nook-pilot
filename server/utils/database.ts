import { drizzle } from "drizzle-orm/neon-http";

/**
 * The app's connection to its database. Any file in server/ can use it without importing it.
 * Each query is one short web request to Neon, so no connection stays open between them.
 */
export const database = drizzle(useRuntimeConfig().databaseUrl);
