# Inventory Nook

A web app that gives a small bookstore a friendlier layer on top of Square:

- **Data cleanup:** keeps book and bookish-item data clean for the store's Square Online website.
- **Book clubs:** a clear view of club nights, headcounts and attendees.

Square stays the source of truth. The app never runs on the register.

This is a pilot for one store. Working rules for anyone (or any AI agent) changing the code are in [`AGENTS.md`](AGENTS.md).

## Run it locally

You need Node 20 or newer and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev
```

The app runs at `http://localhost:3000`.

## Change the database

Tables are described in `server/database/schema.ts`. After changing that file:

```bash
pnpm db:generate --name=what_changed
pnpm db:migrate
```

- `db:generate` writes the change as a SQL file in `server/database/migrations`. Read it before going further.
- `db:migrate` runs any new SQL files on the database in `NUXT_DATABASE_URL`, which is the local one by default.

Run migrations in this order, always before the code that needs them is deployed:

1. **Local:** while building the change.
2. **Staging:** before merging the pull request into `staging`.
3. **Live:** before merging `staging` into `main`.

Once a migration has run anywhere, leave its file alone and make a new one for the next change.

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
