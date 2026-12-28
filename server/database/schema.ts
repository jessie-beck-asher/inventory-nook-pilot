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

/**
 * A store's connection to Square. One row per store, so a store can only have one Square account.
 * storeId: Which store it belongs to.
 * merchantId: Square's ID for the account, so connecting a different one later can be noticed.
 * accessToken, refreshToken: Encrypted. The first lets the app into the store, the second gets a new one when it runs out.
 * expiresAt: When the access token stops working. Square gives them 30 days.
 */
export const squareConnection = pgTable("square_connection", {
  storeId: integer("store_id")
    .primaryKey()
    .references(() => stores.id),
  merchantId: text("merchant_id").notNull(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
