# Inventory Nook

A web app that gives a small bookstore a friendlier layer on top of Square:

- **Data cleanup:** keeps book and bookish-item data clean for the store's Square Online website.
- **Book clubs:** a clear view of club nights, headcounts and attendees.

Square stays the source of truth. The app never runs on the register.

This is a pilot for one store. Working rules for anyone (or any AI agent) changing the code are in [`AGENTS.md`](AGENTS.md).

## Run it locally

You need Node 26, the version in `.nvmrc` (with nvm, run `nvm use`), and [pnpm](https://pnpm.io). The `user:create` commands need Node 22.18 or newer, which runs TypeScript files directly.

```bash
pnpm install
pnpm dev
```

The app runs at `http://localhost:3000`.

## Change the database

Tables are described in `server/database/schema.ts`. After changing that file, write the change as a SQL file:

```bash
pnpm db:generate --name=what_changed
```

Read the new file in `server/database/migrations`. If it looks right, run it on your local database:

```bash
pnpm db:migrate
```

Run migrations in this order, always before the code that needs them is deployed:

1. **Local:** `pnpm db:migrate`, while building the change.
2. **Staging:** `pnpm db:migrate:staging`, before merging the pull request into `staging`.
3. **Live:** `pnpm db:migrate:live`, before merging `staging` into `main`.

All of them run from your computer and never use Netlify's variables. Local and staging use the addresses in `.env`.

Live asks for the address each time, so it can't change anything by accident. Copy it from the live project in Neon, with connection pooling off, and paste it without quotes. Nothing shows as you paste, and it isn't saved anywhere.

Once a migration has run anywhere, leave its file alone and make a new one for the next change.

## Accounts

There's no sign-up page. Owners add staff from the Staff page, which emails each new person a one-time link to pick a password. To add someone without an owner, such as the first one:

```bash
pnpm user:create            # local
pnpm user:create:staging    # staging
```

It asks for a name, email and password, and tells you which database it's adding to. Passwords don't show as you type. There's no command for live yet; it gets added before live needs its first owner.

New people start as staff with no store.

**Forgot a password on local or staging?** In that project's SQL Editor in Neon, delete the person, then run the command again. Their sign-ins are deleted with them, and they come back as staff with no store, so an owner needs the update below again.

```sql
delete from "user" where email = 'person@example.com';
```

### The first owner

Each new database needs its first owner set up by hand. Run the migrations and add the person's account first. Then, in that database's SQL editor in Neon:

1. Add the store. This returns its `id`:

   ```sql
   insert into stores (name) values ('Store name') returning id;
   ```

2. Make the person an owner of it, using that `id` for `store_id`. This returns the saved row:

   ```sql
   update "user" set role = 'owner', store_id = 1 where email = 'person@example.com'
   returning email, role, store_id;
   ```

Check that the row shows `owner` and the right `store_id`. No row means the email didn't match anyone.

To check the app sees it too, sign in and open `/api/test`. That route doesn't exist, so an owner gets a 404. A 403 means they're still staff.

### Who can do what

Every page, including Help, needs sign-in, except the page where new people pick a password. So does every server route under `/api/`, except `/api/auth/`, which handles signing in.

Owners can do everything. What staff can do on each server route is set in `shared/settings.ts`, and a route that isn't listed there is owner-only.

## Where the keys go

- **Local:** copy `.env.example` to `.env` and fill in the values. `.env` is git-ignored and never committed.
- **Staging and live:** set in Netlify's environment variable settings, with a Production value and a `staging` branch value.

## Environments

| Environment | Address | Branch |
| ----------- | ------- | ------ |
| Local | `http://localhost:3000` | any |
| Staging | `https://staging.inventorynook.com` | `staging` |
| Live | `https://inventorynook.com` | `main` |

## License

Copyright © 2026 Jessie Asher. All rights reserved. The code is public to read, but not licensed for reuse.
