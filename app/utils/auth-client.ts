import { createAuthClient } from "better-auth/vue";

/**
 * Lets pages use the sign-in routes in server/api/auth. Any file in app/ can use it without importing it.
 * No address is given, so it talks to the same site the page came from.
 */
export const authClient = createAuthClient();
