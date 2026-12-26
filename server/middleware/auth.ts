import { isAllowed } from "../../shared/access";
import { settings } from "../../shared/settings";

/**
 * Runs before every request to the server. Anything under /api/ needs someone signed in, except sign-in itself.
 * Then it checks that this person is allowed to do what they're asking.
 * Nuxt runs every file in server/middleware/, so a new server route is locked without anyone adding anything.
 * /api/auth/: Better Auth's routes. They have to stay open, or nobody could sign in.
 * returnHeaders: Once a session is a day old, the check renews it and makes a fresh cookie. It's passed on to the
 *   browser, or the browser's copy runs out even though the session was renewed.
 * isAllowed: Checks the person against the rules in shared/settings.ts. A route with no rule is owner-only.
 * 401, 403: 401 means nobody is signed in. 403 means they are, but this isn't theirs to do.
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
  if (!isAllowed(session.user, event.method, path, settings.apiRules)) {
    throw createError({
      statusCode: 403,
      statusMessage: "You don't have access to this",
    });
  }
  event.context.user = session.user;
});
