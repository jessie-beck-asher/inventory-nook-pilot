/**
 * Sends every request under /api/auth/ to Better Auth: signing in, signing out, checking who's signed in.
 * [...all] in the file name matches anything after /api/auth/, so Better Auth sorts out which action it is.
 * toWebRequest: Turns Nuxt's request into the standard kind Better Auth reads.
 */
export default defineEventHandler((event) => auth.handler(toWebRequest(event)));
