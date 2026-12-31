/**
 * Runs before every page. Signed out, every page sends you to sign in; signed in, the sign-in page sends you home.
 * .global in the file name: Nuxt runs it for every page, so a new page is locked without anyone adding anything.
 * get-session: Asks the server who's signed in, fresh on every page change, so signing in or out shows up right away.
 * to.path === from.path: Only the search or filter changed, so it's the same page and there's nothing to check again. Waiting
 *   here would also make Nuxt ignore the next change, such as pressing Clear. The server still checks every request.
 * useRequestHeaders: On the first page load the server makes this check, so it passes along the browser's cookie.
 * set-cookie: Once a session is a day old, the check renews it and sends a fresh cookie. On the first page load
 *   that cookie comes back to the server, so it's added to the page's response; otherwise the browser's copy runs out.
 *   In the browser, the browser saves the fresh cookie by itself.
 * useState("user"): Saves who's signed in, so pages can hide links that person can't use.
 * /set-password, /forgot-password: Open for anyone, signed in or not, because the people who need them can't sign in yet.
 * redirect: The page you were headed to, so sign-in can take you back there.
 */
export default defineNuxtRouteMiddleware(async (to, from) => {
  if (import.meta.client && to.path === from.path) return;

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
  const isOpen = ["/set-password", "/forgot-password"].includes(to.path);

  if (!session && !onSignIn && !isOpen) {
    return navigateTo({ path: "/sign-in", query: { redirect: to.fullPath } });
  }
  if (session && onSignIn) {
    return navigateTo("/");
  }
});
