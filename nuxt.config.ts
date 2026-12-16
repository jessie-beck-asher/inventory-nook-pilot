// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // Locks Nuxt's default behavior to this date, so upgrades don't change it silently.
  compatibilityDate: '2025-07-15',

  // Nuxt's in-browser dev tools; only runs on `pnpm dev`, never in a deployed build.
  devtools: { enabled: true },

  // Secrets and values that differ between local, staging and live.
  // Each one is filled from a NUXT_ environment variable (.env locally, Netlify for staging and live).
  // None are public, so none reach the browser. Each slice adds its own.
  runtimeConfig: {},
})
