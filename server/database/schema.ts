// The app's database tables, described in TypeScript.
// `pnpm db:generate` compares this file to the last migration and writes the difference as SQL.

import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Represents a physical bookstore in the inventory system.
 * id: Postgres assigns this number, and refuses an insert that tries to pick its own.
 * createdAt: filled in by Postgres. Stored with a time zone
 */
export const stores = pgTable("stores", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
