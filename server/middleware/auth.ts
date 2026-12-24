/**
 * Runs before every request to the server. Anything under /api/ needs someone signed in, except sign-in itself.
 * Nuxt runs every file in server/middleware/, so a new server route is locked without anyone adding anything.
 * /api/auth/: Better Auth's routes. They have to stay open, or nobody could sign in.
 * returnHeaders: Once a session is a day old, the check renews it and makes a fresh cookie. It's passed on to the
 *   browser, or the browser's copy runs out even though the session was renewed.
 * event.context.user: Who's signed in, for later routes to use without asking Better Auth again.
 */
export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname;
  if (!path.startsWith("/api/") || path.startsWith("/api/auth/")) {
    return;
  }

  const { headers, response: session } = await auth.api.getSession({
    headers: event.headers,
    returnHeaders: true,
  });
  for (const cookie of headers.getSetCookie()) {
    appendResponseHeader(event, "set-cookie", cookie);
  }

  if (!session) {
    throw createError({ statusCode: 401, statusMessage: "Sign in first" });
  }
  event.context.user = session.user;
});
