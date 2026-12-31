/**
 * Checks again on a timer, and when someone comes back to the page. The page does its own first check.
 * check: What to run.
 * every: How long between checks while the page is open, in milliseconds.
 * wait: The shortest time between two checks when someone comes back, so switching back and forth doesn't ask every time.
 * triedAt: When the last check started, whether it worked or not.
 * hidden: The page is in a tab nobody is looking at. The timer skips it, and coming back checks instead.
 * visibilitychange, focus: Coming back from another tab, and from another window.
 */
export function useKeepFresh(
  check: () => Promise<void>,
  { every, wait }: { every: number; wait: number },
) {
  let triedAt = 0;
  function run() {
    if (document.hidden) return;
    triedAt = Date.now();
    check();
  }
  function comeBack() {
    if (Date.now() - triedAt >= wait) run();
  }
  onMounted(() => {
    triedAt = Date.now();
    const timer = setInterval(run, every);
    document.addEventListener("visibilitychange", comeBack);
    window.addEventListener("focus", comeBack);
    onScopeDispose(() => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", comeBack);
      window.removeEventListener("focus", comeBack);
    });
  });
}
