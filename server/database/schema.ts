// The app's database tables, described in TypeScript.
// `pnpm db:generate` compares this file to the last migration and writes the difference as SQL.

import {
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { TitleFormat } from "../../shared/titles.ts";

/**
 * Represents a physical bookstore in the inventory system.
 * id: Postgres assigns this number, and refuses an insert that tries to pick its own.
 * createdAt: filled in by Postgres. Stored with a time zone
 * titleFormat: How the store wants its book titles to look. Set on the Settings page, and overwritten each time. Empty until then.
 */
export const stores = pgTable("stores", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  titleFormat: jsonb("title_format").$type<TitleFormat>(),
});

/**
 * A store's connection to Square. One row per store, so a store can only have one Square account.
 * storeId: Which store it belongs to.
 * merchantId: Square's ID for the account, so connecting a different one later can be noticed.
 * accessToken, refreshToken: Encrypted. The first lets the app into the store, the second gets a new one when it runs out.
 * expiresAt: When the access token stops working. Square gives them 30 days.
 * itemsCheckedAt, stockCheckedAt: Where the next check for changes starts. Overwritten each time. Empty means it was
 *   never checked, so the next check copies everything.
 */
export const squareConnection = pgTable("square_connection", {
  storeId: integer("store_id")
    .primaryKey()
    .references(() => stores.id),
  merchantId: text("merchant_id").notNull(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  itemsCheckedAt: timestamp("items_checked_at", { withTimezone: true }),
  stockCheckedAt: timestamp("stock_checked_at", { withTimezone: true }),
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
 * stock: How many the store has. 0 if Square has no count for it.
 * coverUrl: The address of the book's first picture in Square. Empty if there isn't one.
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
  },
  (table) => [primaryKey({ columns: [table.storeId, table.squareItemId] })],
);

/**
 * How an item was in Square right before the app changed it, so a change can be undone. Deleted after 90 days by the
 * weekly job in netlify/functions.
 * squareItemId: Which item. Not tied to book_index, because that's only a copy and can be made again.
 * before: The whole item, exactly as Square sent it.
 */
export const itemChanges = pgTable("item_changes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  storeId: integer("store_id")
    .notNull()
    .references(() => stores.id),
  squareItemId: text("square_item_id").notNull(),
  before: jsonb("before").notNull(),
  changedAt: timestamp("changed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Books whose title the store wants to keep, so the app stops suggesting another one. A row is deleted when they want
 * suggestions again, or when the book is gone from Square.
 */
export const keptTitles = pgTable(
  "kept_titles",
  {
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id),
    squareItemId: text("square_item_id").notNull(),
  },
  (table) => [primaryKey({ columns: [table.storeId, table.squareItemId] })],
);
