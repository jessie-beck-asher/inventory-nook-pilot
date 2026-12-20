import { defineConfig } from "drizzle-kit";

/**
 * The database to change. Drizzle loads .env itself, so local and staging come from there. Live is pasted in.
 * DB_TARGET: Set by each migrate command. "staging" uses STAGING_DATABASE_URL; "local" and "live" use NUXT_DATABASE_URL.
 */
const databaseUrl =
  process.env.DB_TARGET === "staging"
    ? process.env.STAGING_DATABASE_URL
    : process.env.NUXT_DATABASE_URL;

/**
 * Used only by the `pnpm db:` commands, never by the app.
 * dialect: Tells Drizzle to write Postgres SQL.
 * schema: Where the tables are described: ours, then Better Auth's.
 * out: Where the generated SQL files go.
 * dbCredentials: The address picked above. If it's missing, Drizzle stops with an error.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: ["./server/database/schema.ts", "./server/database/auth-schema.ts"],
  out: "./server/database/migrations",
  dbCredentials: { url: databaseUrl ?? "" },
});
