import { generateId } from "better-auth";
import { settings } from "../../../shared/settings";

/**
 * Sends the owner to Square's own page, where they allow or deny the connection. Square sends them back to callback.get.ts.
 * Owner-only, because it has no rule in shared/settings.ts.
 * state: A random one-time code. It's kept in a cookie and sent to Square, and callback.get.ts checks that the same
 *   one comes back. Otherwise someone could trick an owner into connecting the wrong Square account.
 *   The cookie also holds who started, in case someone else signs in on this browser before Square sends them back.
 * sameSite: "lax" lets the cookie come along when Square sends the owner back.
 * client_id: Our app's ID. It isn't secret, and Square needs it in the address.
 * session: Off, so the owner always sees which Square account they're signed in to. Square requires it on live.
 */
export default defineEventHandler((event) => {
  const { appUrl } = useRuntimeConfig();
  const { environment, applicationId } = squareApp();
  const state = generateId(32);
  setCookie(event, "square_state", `${event.context.user.id}.${state}`, {
    httpOnly: true,
    secure: appUrl.startsWith("https"),
    sameSite: "lax",
    path: "/api/square",
    maxAge: 10 * 60,
  });
  const query = new URLSearchParams({
    client_id: applicationId,
    scope: settings.squarePermissions.join(" "),
    session: "false",
    state,
  });
  return sendRedirect(event, `${squareAddress(environment)}/oauth2/authorize?${query}`);
});
