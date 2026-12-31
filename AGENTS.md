# AGENTS.md

Instructions for any AI agent working in this repo. Keep this file short and current: rewrite lines in place, never add history.

## What this is

Inventory Nook: a web app that gives a small bookstore a friendlier layer on top of Square. It does two things:

- **Data cleanup:** keeps book and bookish-item data clean for Square Online website (titles, categories, covers, variations).
- **Book clubs:** a clear view of club nights, headcounts and attendees; later, check-in and gift card refunds.

It is not a POS and never runs on the register. Square is the source of truth. The people using it are not technical.

## How we work

- Jessie reviews every change as a small pull request, like work from another developer. Build one user flow at a time, end to end (screen, server, Square), small enough to review in one sitting.
- Before writing code for a flow, describe it in plain words: what the person does, what the app does, what changes in Square. Wait for agreement.
- Every pull request gets a plain description: what changed and why.
- A change is done when Jessie can explain each file, the checks pass, it works on staging, its help page is current, and any new environment variable is in `.env.example`, the only list of them.

## How to talk to Jessie

- Plain words. No jargon, no walls of text, no fluff. Explain one thing at a time.
- Before asking a question, check that the answer changes what gets built and that it isn't already in the code, this file or the plan. When you do ask, add one short line on why.
- Don't give orders. We're a team.

## Code rules

- Boring and simple beats clever. If a file, layer or setting can't be explained in one sentence, simplify it.
- Every new package needs a reason Jessie agrees with.
- No shared helper until something is used in three places.
- Only store what something uses today. Overwrite old values and delete what's gone: no history, no "might need it later" columns. The one planned exception is `item_changes`, for undo, which deletes itself after 90 days.
- Plain names and a flat folder layout.
- Comments go in one JSDoc-style block above the code, never inside it. Give each setting, column or parameter its own line, `name: what it does`. Only skip the obvious ones, like `name`.
- The exception is `nuxt.config.ts`: it's a long, growing list, so each setting gets a one-line comment right above it.
- Vue files go `<template>`, then `<script>`, then `<style>`. Lint enforces it.
- The look lives in `app/assets/css`. `tokens.css` has every color, each with a light and a dark value, and any size or space that's used in more than one place. A one-off size can stay in `nook.css`. `nook.css` also has the shared parts (the `nook-` classes). Pages use those by name and never set a color of their own. Every page sits inside `NookScreen`, which draws the band, the menu and the title.
- Every Square call uses `callSquare` in `server/utils/square.ts`. It gets the store's token, renews it when needed, and logs only Square's error codes. Never call Square another way. Only getting and renewing tokens is separate, in `server/utils/square-tokens.ts`, because the weekly job in `netlify/functions` shares it and runs without Nuxt. When it throws 409, the store has to connect again; 502 means Square is slow or down. Pages show a different message for each.
- Cleanup rules (title format, categories, variations, problem checks) are plain functions with no framework code, and have unit tests.
- Nothing named after a store in the code. Each store sets its own rules on the Settings page, and they're saved on its row in `stores`. Categories are read from Square, never hardcoded.

## Stack

- Nuxt (Vue) with TypeScript, hosted on Netlify.
- Neon Postgres with Drizzle. Table changes are migration files (plain SQL), reviewed in the pull request, and run by hand: local, then staging, then live, before deploying code that needs them.
- Better Auth: email and password, public sign-up off, optional passkeys. Two roles: staff and owner. Roles can't be set by the user.
- Google Books for book data, behind one swappable function. Gemini free tier for alt text, product photos only.
- Email goes through Resend, plain text, with one function: `sendEmail` in `server/utils/email.ts`.
- In-app help pages are plain Vue pages in `app/pages/help`: one short page per task.

## Environments

| Environment | Address                                                | Neon            | Square                           |
| ----------- | ------------------------------------------------------ | --------------- | -------------------------------- |
| Local       | `http://localhost:3000`                                | Local project   | Sandbox, Dev app, Dev store      |
| Staging     | `https://staging.inventorynook.com` (`staging` branch) | Staging project | Sandbox, Main app, Staging store |
| Live        | `https://inventorynook.com` (`main` branch)            | Live project    | Production, Main app, real store |

- A value is an environment variable only if it's secret or differs between environments. Everything else goes in the settings file.
- Variables start with `NUXT_` and are declared in `runtimeConfig` in `nuxt.config.ts` (none public). Better Auth gets its secret and address passed in from these. The exception is `STAGING_DATABASE_URL`, which only the staging migrate command uses.
- No deploy previews and no database branches. Exactly three environments.

## Safety rules

- **Never touch `.env`.** Don't open, read, search, print, create, edit or delete it, for any reason. Only Jessie does. If it needs a change, tell her which variable to add. `.env.example` is fine to edit.
- **Config values stay on the server.** Read `runtimeConfig` only in files under `server/`, never in pages, components or anything else under `app/`. Never send a config value to the browser or write one into a file. The one exception is the Square application ID: it isn't secret, and it has to be in the link to Square.
- **This repo is public.** Never commit keys, `.env` files, Square data, catalog exports, customer names or emails, or screenshots with real data.
- Never touch an item's price or custom attributes.
- Before changing an item, save a "before" copy in `item_changes`, then send Square the whole item with the version that was read, because it clears anything left out. Read the item again right before saving, and stop if the field being changed isn't what the person saw. Square only rejects a save when the same field changed since that version.
- Customer names and emails are read live from Square and never stored, logged, or sent to Gemini.
- `book_index` is a cache: only ever written from Square, never edited by the app.
- Every table we design has a `store_id` column, except `stores` itself. Of Better Auth's tables, only `user` has one.
- **Everything needs sign-in.** `app/middleware/auth.global.ts` locks every page and `server/middleware/auth.ts` locks every `/api/` route, so new ones are locked without extra code. Only `/sign-in`, `/set-password`, `/forgot-password` and `/api/auth/` are open. Never add an exception without Jessie agreeing.
- **Access is checked on the server.** Owners can do everything. For staff, each group of `/api/` routes needs a rule in `apiRules` in `shared/settings.ts`; without one it's owner-only. GET requests must never change a store's items, stock or anything else in Square, because viewing and changing have separate rules. Pages hide links people can't use (`useState("user")` holds who's signed in) and show "You don't have access to this" when the server answers 403.
- A gift card refund must never go out twice: use Square's duplicate-request key.

## Square facts that shape the code

- Access is through OAuth. Tokens are stored encrypted, renewed whenever they're more than 7 days old, with a weekly backup job on live (a standalone Netlify function).
- The app polls Square; no webhooks yet. Ask only for what changed since the last check, including deletions.
- Book club nights are items with `product_type` EVENT, created in Square (the API can't create them). Stock count = seats left. Tickets sold = sales in the stock history, not orders. Total seats = tickets sold + seats left. The date is in `item_data.event`, which Square's docs don't list.
- Shipping weight isn't in the API. Online-store visibility is read-only.
- Image alt text is the image's `caption` field.

## Commands

- Run locally: `pnpm dev`
- Lint / type check / tests: `pnpm lint`, `pnpm typecheck`, `pnpm test`
- Create a migration: `pnpm db:generate --name=what_changed`
- Apply migrations: `pnpm db:migrate` (local), `pnpm db:migrate:staging` (staging), `pnpm db:migrate:live` (live, asks for the address).
- Add a person who can sign in: `pnpm user:create` (local), `pnpm user:create:staging` (staging).
- Only Jessie runs the `db:` and `user:` commands. They open `.env` and change a real database.
