// Settings that aren't secret and are the same in every environment.
// Secrets and anything that differs between local, staging and live go in
// runtimeConfig (nuxt.config.ts) and .env instead.
//
// This is a plain file, not Nuxt's app.config, so the cleanup rules and their
// unit tests can import it without Nuxt running.
//
// Every setting gets a one-line comment saying why it's there.

import type { ApiRule } from './access'

export const settings = {
  // Who can use each group of server routes. A route that isn't listed is owner-only. Empty until the first routes arrive.
  apiRules: [] as ApiRule[],
} as const
