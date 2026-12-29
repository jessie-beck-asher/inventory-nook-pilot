// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // Locks Nuxt's default behavior to this date, so upgrades don't change it silently.
  compatibilityDate: '2025-07-15',

  // Nuxt's in-browser dev tools; only runs on `pnpm dev`, never in a deployed build.
  devtools: { enabled: true },

  // Nuxt's ESLint setup; it writes a lint config that knows about this project's files and auto-imports.
  modules: ['@nuxt/eslint'],

  // Styles every page gets. tokens.css holds the colors and sizes, nook.css uses them, so tokens.css goes first.
  css: ['~/assets/css/tokens.css', '~/assets/css/nook.css'],

  // Secrets and values that differ between local, staging and live.
  // Each one is filled from a NUXT_ environment variable (.env locally, Netlify for staging and live).
  // None are public, so only the server can read them. Each slice adds its own.
  runtimeConfig: {
    // This environment's own web address, from NUXT_APP_URL. Empty here so a missing value is easy to spot.
    appUrl: '',

    // How to reach this environment's own Neon database, from NUXT_DATABASE_URL. Secret.
    databaseUrl: '',

    // Signs sign-in cookies so they can't be faked, from NUXT_AUTH_SECRET. Secret.
    authSecret: '',

    // Lets the app send email through Resend, from NUXT_RESEND_API_KEY. Secret.
    resendApiKey: '',

    // Which Square to use, from NUXT_SQUARE_ENVIRONMENT: sandbox, or production on live.
    squareEnvironment: '',

    // Our app's ID with Square, from NUXT_SQUARE_APPLICATION_ID. Not secret: it shows in the address when an owner connects.
    squareApplicationId: '',

    // Proves to Square that it's really our app, from NUXT_SQUARE_APPLICATION_SECRET. Secret.
    squareApplicationSecret: '',

    // Encrypts the Square tokens in the database, from NUXT_TOKEN_ENCRYPTION_KEY. Secret.
    tokenEncryptionKey: '',
  },
})
