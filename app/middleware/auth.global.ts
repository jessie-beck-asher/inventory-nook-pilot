/**
 * Runs before every page. Signed out, every page sends you to sign in; signed in, the sign-in page sends you home.
 * .global in the file name: Nuxt runs it for every page, so a new page is locked without anyone adding anything.
 * get-session: Asks the server who's signed in, fresh on every page change, so signing in or out shows up right away.
 * useRequestHeaders: On the first page load the server makes this check, so it passes along the browser's cookie.
 * redirect: The page you were headed to, so sign-in can take you back there.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const session = await $fetch("/api/auth/get-session", {
    headers: useRequestHeaders(["cookie"]),
  });
  const onSignIn = to.path === "/sign-in";

  if (!session && !onSignIn) {
    return navigateTo({ path: "/sign-in", query: { redirect: to.fullPath } });
  }
  if (session && onSignIn) {
    return navigateTo("/");
  }
});
