/**
 * Loads event numbers from Square in the browser, then keeps them fresh. The Events page and each event's page use it.
 * data: Where the page keeps the answer. If something is already in it, that stays on the page while this loads.
 * load: Asks the server.
 * error: The first load didn't work, so there's nothing to show. Also set when the event is gone from Square (404), even
 *   if it was already on the page.
 * outOfDate: A later check didn't work. What was already on the page stays there.
 * every: A minute, so staff see a sale soon after it happens.
 * wait: Only five seconds, so selling a ticket in Square and coming right back shows it.
 */
export function useEventData<Answer>(
  data: Ref<Answer | undefined>,
  load: () => Promise<Answer>,
) {
  const error = ref<{ statusCode?: number }>();
  const outOfDate = ref(false);
  let checking = false;
  async function check() {
    if (checking) return;
    checking = true;
    try {
      data.value = await load();
      error.value = undefined;
      outOfDate.value = false;
    } catch (caught) {
      const problem = caught as { statusCode?: number };
      if (data.value && problem.statusCode !== 404) outOfDate.value = true;
      else error.value = problem;
    } finally {
      checking = false;
    }
  }
  onMounted(check);
  useKeepFresh(check, { every: 60 * 1000, wait: 5 * 1000 });
  return { error, outOfDate };
}
