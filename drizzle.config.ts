import { defineConfig } from "drizzle-kit";

/**
 * The database to change. Drizzle loads .env itself, so both addresses come from there.
 * DB_TARGET: Set to "staging" by `pnpm db:migrate:staging`. Without it, the local database is used.
 */
const databaseUrl =
  process.env.DB_TARGET === "staging"
    ? process.env.STAGING_DATABASE_URL
    : process.env.NUXT_DATABASE_URL;

/**
 * Used only by the `pnpm db:` commands, never by the app.
 * dialect: Tells Drizzle to write Postgres SQL.
 * schema: Where the tables are described.
 * out: Where the generated SQL files go.
 * dbCredentials: The address picked above. If it's missing, Drizzle stops with an error.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./server/database/schema.ts",
  out: "./server/database/migrations",
  dbCredentials: { url: databaseUrl ?? "" },
});
