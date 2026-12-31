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
        v-if="runsOutOn"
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
      <SquareCheck
        v-model:checking="checking"
        :reload="loadCounts"
        @disconnected="showConnect"
      />
      <section class="nook-section">
        <h2 class="nook-title-section">Your books</h2>
        <p v-if="countsError" class="nook-notice nook-notice--problem" role="alert">
          Couldn't load your books. Reload the page to try again.
        </p>
        <p v-else-if="checking && counts?.all === 0">
          Getting your books from Square...
        </p>
        <ul v-else class="nook-queue">
          <li>
            <NuxtLink to="/books">
              <b class="count">{{ counts?.all.toLocaleString("en-US") }}</b>
              In your store
            </NuxtLink>
          </li>
          <li>
            <NuxtLink to="/books?filter=out">
              <b class="count">
                {{ counts?.outOfStock.toLocaleString("en-US") }}
              </b>
              Out of stock
            </NuxtLink>
          </li>
        </ul>
      </section>
      <p>We're still building the rest of this page.</p>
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
 * What to say after a trip to Square. The words come from server/api/square/callback.get.ts. When it worked, there's
 * nothing to say: the books start coming in.
 */
const messages: Record<string, string> = {
  denied: "Square wasn't connected, because the request was denied.",
  expired: "That took too long or was already used. Try connecting again.",
  different:
    "That's a different Square account from the one this store uses. Nothing was changed.",
  failed: "Something went wrong with Square. Try connecting again in a minute.",
};
const message = messages[String(useRoute().query.result)];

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
const { data: check, error: checkError } = useFetch("/api/square/check", {
  immediate: connection.value?.connected === true,
  lazy: true,
  server: false,
});

/**
 * neverConnected: Connecting is the first and only thing to do.
 * disconnected: SquareCheck found out Square won't let the app in anymore. Only set for owners, in showConnect.
 * lostConnection: Either check found that out (409 from the one above), so an owner has to connect again.
 */
const neverConnected = computed(() => connection.value?.connected === false);
const disconnected = ref(false);
const lostConnection = computed(
  () => disconnected.value || checkError.value?.statusCode === 409,
);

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

/**
 * How many books there are, and how many are out of stock. Loads again when something changed in Square.
 * pick: Keeps only the two numbers. The same address also sends the first books, which this page doesn't show.
 */
const checking = ref(false);
const {
  data: counts,
  error: countsError,
  refresh: loadCounts,
} = await useFetch("/api/books", {
  key: "book-counts",
  pick: ["all", "outOfStock"],
});

/**
 * Runs when Square won't let the app in anymore. Makes the page ask an owner to connect right away.
 * Staff can't connect, so SquareCheck tells them who to ask.
 */
function showConnect() {
  if (user.value?.role === "owner") disconnected.value = true;
}
</script>

<style scoped>
/**
 * A number in front of what it counts. Wide enough for a big store, so the words line up.
 */
.count {
  min-width: 2.75rem;
  font-size: var(--text-section);
  font-feature-settings: "tnum";
}
</style>
