import { defineConfig } from "drizzle-kit";

/**
 * Used only by the `pnpm db:` commands, never by the app.
 * dialect: Tells Drizzle to write Postgres SQL.
 * schema: Where the tables are described.
 * out: Where the generated SQL files go.
 * dbCredentials: Drizzle loads .env itself, so this is the local database by default.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./server/database/schema.ts",
  out: "./server/database/migrations",
  dbCredentials: { url: process.env.NUXT_DATABASE_URL ?? "" },
});
