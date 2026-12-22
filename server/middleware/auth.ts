/**
 * Runs before every request to the server. Anything under /api/ needs someone signed in, except sign-in itself.
 * Nuxt runs every file in server/middleware/, so a new server route is locked without anyone adding anything.
 * /api/auth/: Better Auth's routes. They have to stay open, or nobody could sign in.
 * event.context.user: Who's signed in, for later routes to use without asking Better Auth again.
 */
export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname;
  if (!path.startsWith("/api/") || path.startsWith("/api/auth/")) {
    return;
  }

  const session = await auth.api.getSession({ headers: event.headers });
  if (!session) {
    throw createError({ statusCode: 401, statusMessage: "Sign in first" });
  }
  event.context.user = session.user;
});
