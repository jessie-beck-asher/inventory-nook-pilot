// The app's database tables, described in TypeScript.
// `pnpm db:generate` compares this file to the last migration and writes the difference as SQL.

import {
  bigint,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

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

/**
 * A copy of each store's books, so lists and searches don't have to ask Square. Only ever filled from Square.
 * storeId, squareItemId: Together they name one row, so a store can't have the same book twice.
 * squareVariationId: Square's ID for the version of the book that has the ISBN. Square counts stock by this one.
 * title: Exactly as it is in Square.
 * author: Read from titles like "Title by Author". Empty when the title doesn't have one.
 * isbn: The barcode in Square.
 * sku: The store's own code. Empty if there isn't one.
 * priceCents: The price in cents, so $18.99 is 1899. Empty if the price gets typed in at the register.
 * stock: How many the store has. Empty if Square has no count for it.
 * coverUrl: The address of the book's first picture in Square. Empty if there isn't one.
 * squareVersion: Square's number for this version of the item. It's a new one after every edit.
 */
export const bookIndex = pgTable(
  "book_index",
  {
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id),
    squareItemId: text("square_item_id").notNull(),
    squareVariationId: text("square_variation_id").notNull(),
    title: text("title").notNull(),
    author: text("author"),
    isbn: text("isbn").notNull(),
    sku: text("sku"),
    priceCents: integer("price_cents"),
    stock: integer("stock"),
    coverUrl: text("cover_url"),
    squareVersion: bigint("square_version", { mode: "number" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.storeId, table.squareItemId] })],
);
