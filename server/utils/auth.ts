import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import * as authSchema from "../database/auth-schema";

const { appUrl, authSecret } = useRuntimeConfig();

/**
 * Better Auth's settings. Any file in server/ can use `auth` without importing it.
 * baseURL: This environment's own address, from NUXT_APP_URL. Sign-in only accepts requests from it.
 * secret: Signs the sign-in cookie so it can't be faked, from NUXT_AUTH_SECRET.
 * database: Our database, with the tables in auth-schema.ts.
 * emailAndPassword: Sign in with email and password. Sign-up is off; accounts come from `pnpm user:create`.
 * additionalFields: Our own columns on the user, so they come back with the signed-in person.
 * input: Off, so nobody can set these from the browser, even on their own account.
 * rateLimit: Counts sign-in tries in the rate_limit table, so every copy of the app shares one count.
 * ipAddressHeaders: Where Netlify puts the visitor's real address, so nobody can fake theirs to reset the count.
 */
export const auth = betterAuth({
  baseURL: appUrl,
  secret: authSecret,
  database: drizzleAdapter(database, { provider: "pg", schema: authSchema }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  user: {
    additionalFields: {
      role: { type: ["staff", "owner"], input: false },
      storeId: { type: "number", required: false, input: false },
      canEditItems: { type: "boolean", input: false },
    },
  },
  rateLimit: { storage: "database" },
  advanced: {
    ipAddress: { ipAddressHeaders: ["x-nf-client-connection-ip"] },
  },
});
