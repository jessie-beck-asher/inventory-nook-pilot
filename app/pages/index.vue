<template>
  <NookScreen :title="title">
    <p v-if="message" class="nook-notice nook-notice--problem" role="alert">
      {{ message }}
    </p>

    <p
      v-if="connectionError"
      class="nook-notice nook-notice--problem"
      role="alert"
    >
      Something went wrong. Reload the page to try again.
    </p>

    <div v-else-if="neverConnected || lostConnection" class="nook-empty">
      <p v-if="lostConnection">
        Square stopped letting Inventory Nook in, so we can't see your store.
        Connect with the same account as before. Nothing is lost.
      </p>
      <p v-else>
        Inventory Nook needs your permission to see your store in Square. You'll
        go to Square to allow it, then come back here.
      </p>
      <NuxtLink
        class="nook-button nook-button--main"
        to="/api/square/connect"
        external
      >
        Connect your Square account
      </NuxtLink>
    </div>

    <template v-else>
      <p
        v-if="checkError"
        class="nook-notice nook-notice--problem"
        role="alert"
      >
        Couldn't reach your store in Square. Try again in a minute.
      </p>
      <p
        v-else-if="runsOutOn"
        class="nook-notice nook-notice--attention"
        role="alert"
      >
        <span>
          Inventory Nook is losing its connection to Square. Connect again
          before {{ runsOutOn }}.
        </span>
        <NuxtLink class="nook-link" to="/api/square/connect" external>
          Connect again
        </NuxtLink>
      </p>
      <p
        v-if="changesMessage && !checkError"
        class="nook-notice nook-notice--attention"
        role="status"
      >
        {{ changesMessage }}
      </p>
      <div v-if="connection?.connected" class="nook-button-row">
        <button
          class="nook-button"
          type="button"
          :disabled="gettingBooks"
          @click="getBooks"
        >
          {{ gettingBooks ? "Getting your books..." : "Get books from Square" }}
        </button>
        <span role="status">{{ booksMessage }}</span>
      </div>
      <BookList />
    </template>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Inventory Nook" });

/**
 * Who's signed in, saved by app/middleware/auth.global.ts. Only used to decide what to ask for; the server does the real check.
 */
const user = useState<{ role: string } | null>("user");

/**
 * What to say after a trip to Square. The words come from server/api/square/callback.get.ts.
 * justConnected: It worked, so the page gets the store's books right away.
 */
const messages: Record<string, string> = {
  denied: "Square wasn't connected, because the request was denied.",
  expired: "That took too long or was already used. Try connecting again.",
  different:
    "That's a different Square account from the one this store uses. Nothing was changed.",
  failed: "Something went wrong with Square. Try connecting again in a minute.",
};
const result = String(useRoute().query.result);
const message = messages[result];
const justConnected = result === "connected";

/**
 * Whether the store has ever been connected. Quick, because it only looks in our database, so the page can wait for it.
 * Only owners ask, because the server turns staff away.
 */
const { data: connection, error: connectionError } = await useFetch(
  "/api/square/connection",
  { immediate: user.value?.role === "owner" },
);

/**
 * Whether the connection still works. Asks Square, so it runs in the browser after the page shows. That way a slow answer
 * can't hold up the page.
 */
const {
  data: check,
  error: checkError,
  refresh: checkAgain,
} = useFetch("/api/square/check", {
  immediate: connection.value?.connected === true,
  lazy: true,
  server: false,
});

/**
 * neverConnected: Connecting is the first and only thing to do.
 * lostConnection: Square won't let the app in anymore (409), so an owner has to connect again.
 */
const neverConnected = computed(() => connection.value?.connected === false);
const lostConnection = computed(() => checkError.value?.statusCode === 409);

const title = computed(() => {
  if (neverConnected.value) return "Let's connect to Square";
  if (lostConnection.value) return "Let's connect to Square again";
  return "Home";
});

/**
 * The date the connection runs out, such as "January 20". Empty when there's nothing to warn about.
 * timeZone: Fixed, so everyone sees the same date.
 */
const runsOutOn = computed(() =>
  check.value?.runsOutAt
    ? new Date(check.value.runsOutAt).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : "",
);

const gettingBooks = ref(false);
const booksMessage = ref("");

/**
 * Copies the store's books from Square into our database, then loads the list again. Runs by itself right after connecting, or from the button.
 * 403: They aren't an owner anymore. Their role changed while the page was open.
 * 409: Square won't let the app in anymore. Checking the connection again makes the page ask the owner to connect.
 */
async function getBooks() {
  gettingBooks.value = true;
  booksMessage.value = "";
  try {
    const { count } = await $fetch("/api/book-index", { method: "POST" });
    booksMessage.value = `Found ${count} ${count === 1 ? "book" : "books"} in Square.`;
    await refreshNuxtData("books");
  } catch (error) {
    const { statusCode } = error as { statusCode?: number };
    booksMessage.value =
      statusCode === 403
        ? "You don't have access to this. Ask a store owner."
        : "Couldn't get your books from Square. Try again in a minute.";
    if (statusCode === 409) await checkAgain();
  } finally {
    gettingBooks.value = false;
  }
}

/**
 * Looks for changes in Square after the page shows, then loads the list again if there were any. The saved list shows
 * right away, so nobody waits for this.
 * 409: The store isn't connected. Owners already get their own message about that.
 */
const changesMessage = ref("");
async function checkForChanges() {
  try {
    const { changed } = await $fetch("/api/book-index/check", {
      method: "POST",
    });
    if (changed) await refreshNuxtData("books");
  } catch (error) {
    changesMessage.value =
      (error as { statusCode?: number }).statusCode === 409
        ? "Square isn't connected right now. Ask a store owner to connect it again."
        : "Couldn't check Square for changes, so this list might be out of date.";
  }
}

/**
 * Right after connecting, gets every book. Any other time, only looks for changes. An owner who never connected has
 * nothing to check.
 */
onMounted(() => {
  if (neverConnected.value) return;
  if (justConnected) getBooks();
  else checkForChanges();
});
</script>
