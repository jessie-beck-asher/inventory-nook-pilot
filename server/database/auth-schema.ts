import {
  bigint,
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { stores } from "./schema.ts";

/**
 * Better Auth's tables. Better Auth decides the columns, so changes come from its generator, not by hand.
 * The exceptions are role, storeId and canEditItems on the user table, which are ours.
 */

/**
 * The only two roles. Postgres refuses anything else, so a typo in a hand-written SQL update can't get saved.
 */
export const userRole = pgEnum("user_role", ["staff", "owner"]);

/**
 * One row per person who can sign in.
 * emailVerified: Not used yet. Better Auth needs the column.
 * image: Not used. Better Auth needs the column.
 * updatedAt: Drizzle sets this to the current time on every change.
 * role: Owners can do everything. Staff can view everything, and do what's switched on for them. New people start as staff.
 * storeId: The store they belong to. Empty until it's set, since accounts are made first. A store with people can't be deleted.
 * canEditItems: Whether a staff member can edit books and bookish items. Off until an owner switches it on.
 */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  role: userRole("role").default("staff").notNull(),
  storeId: integer("store_id").references(() => stores.id),
  canEditItems: boolean("can_edit_items").default(false).notNull(),
});

/**
 * One row per signed-in browser. Signing out deletes it.
 * expiresAt: When the person has to sign in again.
 * token: Matches this row to the cookie in the browser.
 * ipAddress, userAgent: Where the sign-in came from, and which browser.
 * userId: Whose session it is. Deleting the person deletes their sessions.
 * session_userId_idx: Makes finding one person's sessions fast.
 */
export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

/**
 * How a person signs in. One row per person, for their email and password.
 * accountId: The same as userId for email and password.
 * providerId: The kind of sign-in. Always "credential" for email and password.
 * userId: Whose account it is. Deleting the person deletes it.
 * accessToken through scope: Only for "Sign in with Google" and similar, so they stay empty.
 * password: The scrambled password, never the real one.
 * account_userId_idx: Makes finding one person's account fast.
 */
export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

/**
 * One-time links, used for invites and password resets (S3.6).
 * identifier: What the link is for.
 * value: What the link points to.
 * verification_identifier_idx: Makes finding a link fast.
 */
export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

/**
 * Counts recent tries, so passwords can't be guessed quickly.
 * key: The IP address plus the action, such as signing in.
 * count: Tries in the current time window.
 * lastRequest: When the last try happened, in milliseconds.
 */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});
