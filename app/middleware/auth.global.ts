/**
 * Runs before every page. Signed out, every page sends you to sign in; signed in, the sign-in page sends you home.
 * .global in the file name: Nuxt runs it for every page, so a new page is locked without anyone adding anything.
 * get-session: Asks the server who's signed in, fresh on every page change, so signing in or out shows up right away.
 * useRequestHeaders: On the first page load the server makes this check, so it passes along the browser's cookie.
 * set-cookie: Once a session is a day old, the check renews it and sends a fresh cookie. On the first page load
 *   that cookie comes back to the server, so it's added to the page's response; otherwise the browser's copy runs out.
 *   In the browser, the browser saves the fresh cookie by itself.
 * useState("user"): Saves who's signed in, so pages can hide links that person can't use.
 * /set-password: Opens for anyone, signed in or not, because new people can't sign in yet. It needs a working link to do anything.
 * redirect: The page you were headed to, so sign-in can take you back there.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const response = await $fetch.raw<{ user: { role: string } } | null>(
    "/api/auth/get-session",
    { headers: useRequestHeaders(["cookie"]) },
  );
  const freshCookies = response.headers.getSetCookie();
  if (import.meta.server && freshCookies.length > 0) {
    useResponseHeader("set-cookie").value = freshCookies;
  }

  const session = response._data;
  useState("user").value = session?.user ?? null;
  const onSignIn = to.path === "/sign-in";

  if (!session && !onSignIn && to.path !== "/set-password") {
    return navigateTo({ path: "/sign-in", query: { redirect: to.fullPath } });
  }
  if (session && onSignIn) {
    return navigateTo("/");
  }
});
