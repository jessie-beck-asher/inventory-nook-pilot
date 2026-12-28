import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, eq, ne } from "drizzle-orm";
import { settings } from "../../shared/settings";
import * as authSchema from "../database/auth-schema";

const { appUrl, authSecret } = useRuntimeConfig();

/**
 * Better Auth's settings. Any file in server/ can use `auth` without importing it.
 * baseURL: This environment's own address, from NUXT_APP_URL. Sign-in only accepts requests from it.
 * secret: Signs the sign-in cookie so it can't be faked, from NUXT_AUTH_SECRET.
 * database: Our database, with the tables in auth-schema.ts.
 * emailAndPassword: Sign in with email and password. Sign-up is off; accounts come from the Staff page or `pnpm user:create`.
 * resetPasswordTokenExpiresIn: How long a "Forgot password?" link works, in seconds. The same as an invite.
 * revokeSessionsOnPasswordReset: Picking a new password signs that person out everywhere.
 * sendResetPassword: Emails the link, then deletes that person's earlier links, so only the newest one works.
 * additionalFields: Our own columns on the user, so they come back with the signed-in person.
 * input: Off, so nobody can set these from the browser, even on their own account.
 * rateLimit: Counts sign-in and new password tries in the rate_limit table, so every copy of the app shares one count.
 * enabled: Always on. Otherwise Better Auth only turns it on when the server says it's in production, which hosts don't all do.
 * ipAddressHeaders: Where Netlify puts the visitor's real address, so nobody can fake theirs to reset the count.
 */
export const auth = betterAuth({
  baseURL: appUrl,
  secret: authSecret,
  database: drizzleAdapter(database, { provider: "pg", schema: authSchema }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    resetPasswordTokenExpiresIn: settings.linkDays * 24 * 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, token }) => {
      await sendEmail(
        user.email,
        "Pick a new password for Inventory Nook",
        `Hi ${user.name},

Someone asked for a new password for your Inventory Nook account. If that was you, pick one here:

${appUrl}/set-password#${token}

The link works once, within ${settings.linkDays} days. If it wasn't you, you can ignore this email. Your password hasn't changed.`,
      );
      const links = authSchema.verification;
      await database
        .delete(links)
        .where(
          and(
            eq(links.value, user.id),
            ne(links.identifier, `reset-password:${token}`),
          ),
        );
    },
  },
  user: {
    additionalFields: {
      role: { type: ["staff", "owner"], input: false },
      storeId: { type: "number", required: false, input: false },
      canEditItems: { type: "boolean", input: false },
    },
  },
  rateLimit: { enabled: true, storage: "database" },
  advanced: {
    ipAddress: { ipAddressHeaders: ["x-nf-client-connection-ip"] },
  },
});
