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

## Where the keys go

- **Local:** copy `.env.example` to `.env` and fill in the values. `.env` is git-ignored and never committed.
- **Staging and live:** set in Netlify's environment variable settings, with a Production value and a `staging` branch value.

| Variable | What it's for |
| -------- | ------------- |
| _None yet_ | |

## Environments

| Environment | Address | Branch |
| ----------- | ------- | ------ |
| Local | `http://localhost:3000` | any |
| Staging | `https://staging.inventorynook.com` | `staging` |
| Live | `https://inventorynook.com` | `main` |

## License

Copyright © 2026 Jessie Asher. All rights reserved. The code is public to read, but not licensed for reuse.
