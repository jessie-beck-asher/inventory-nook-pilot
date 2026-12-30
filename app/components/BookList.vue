<template>
  <section class="nook-section">
    <div class="nook-bar">
      <p role="status">{{ total }} {{ total === 1 ? "book" : "books" }}</p>
      <div class="nook-pick" role="group" aria-label="Show as">
        <button
          type="button"
          :aria-pressed="view === 'covers'"
          @click="view = 'covers'"
        >
          Covers
        </button>
        <button
          type="button"
          :aria-pressed="view === 'list'"
          @click="view = 'list'"
        >
          List
        </button>
      </div>
      <NookChoice
        v-model="sort"
        label="Sort"
        :options="[
          { value: 'title', name: 'Title' },
          { value: 'stock', name: 'Fewest on hand' },
        ]"
      />
      <NookChoice
        v-model="filter"
        label="Filter"
        :options="[
          { value: 'all', name: 'All books' },
          { value: 'out', name: `Out of stock (${outOfStock})` },
        ]"
      />
    </div>

    <p
      v-if="checkMessage"
      class="nook-notice nook-notice--attention"
      role="status"
    >
      {{ checkMessage }}
    </p>
    <p v-if="error" class="nook-notice nook-notice--problem" role="alert">
      Couldn't load your books. Reload the page to try again.
    </p>
    <p v-else-if="books.length === 0">{{ emptyMessage }}</p>

    <ul v-else-if="view === 'covers'" class="nook-grid">
      <li v-for="book in books" :key="book.id" class="nook-book">
        <BookCover :book="book" />
        <span class="nook-title-book">{{ book.title }}</span>
        <span class="nook-book__facts">{{ book.stock }} on hand</span>
      </li>
    </ul>

    <ul v-else class="nook-list">
      <li v-for="book in books" :key="book.id" class="nook-row">
        <BookCover :book="book" small />
        <div>
          <span class="nook-title-book">{{ book.title }}</span>
          <span class="nook-small nook-number">ISBN {{ book.isbn }}</span>
        </div>
        <span class="nook-number">{{ price(book.priceCents) }}</span>
        <span
          class="nook-number"
          :class="{ 'nook-status nook-status--out': book.stock <= 0 }"
        >
          {{ book.stock }} on hand
        </span>
      </li>
    </ul>

    <p v-if="moreError" class="nook-notice nook-notice--problem" role="alert">
      Couldn't load more books.
      <button class="nook-link" type="button" @click="loadMore">
        Try again
      </button>
    </p>
    <div v-if="books.length < total" ref="end" />
  </section>
</template>

<script setup lang="ts">
/**
 * Every book in the store, as covers or as a list. More load by themselves near the bottom of the page.
 * view: Remembered in a cookie for a year, so the server knows it too and the page doesn't start as covers and then switch.
 */
const view = useCookie<"covers" | "list">("nook_view", {
  default: () => "covers",
  maxAge: 365 * 24 * 60 * 60,
});
const sort = ref<"title" | "stock">("title");
const filter = ref<"all" | "out">("all");

/**
 * The first batch of books. It loads again by itself when the sort or the filter changes.
 * key: One fixed name, so the old books stay on the page until the new ones arrive.
 */
const query = computed(() => ({ sort: sort.value, out: filter.value === "out" }));
const {
  data: first,
  error,
  status,
  refresh,
} = await useFetch("/api/books", { key: "books", query });

/**
 * more: The batches after the first. Emptied whenever the first one changes, because the order may be different.
 */
type Book = NonNullable<typeof first.value>["books"][number];
const more = ref<Book[]>([]);
const moreError = ref(false);
watch(first, () => {
  more.value = [];
  moreError.value = false;
});

const books = computed(() => [...(first.value?.books ?? []), ...more.value]);
const emptyMessage = computed(() => {
  if (filter.value === "out") return "Nothing is out of stock.";
  return checking.value ? "Getting your books from Square..." : "No books yet.";
});
const outOfStock = computed(() => first.value?.outOfStock ?? 0);
const total = computed(() =>
  filter.value === "out" ? outOfStock.value : (first.value?.all ?? 0),
);

/**
 * Gets the next batch and adds it to the end.
 * startedWith: The list this batch belongs to. If the sort or filter changed while waiting, the batch is thrown away.
 * reloading: The whole list is being loaded again, so this waits, and a batch that was already on its way is thrown away.
 */
const loading = ref(false);
const reloading = ref(false);
async function loadMore() {
  if (loading.value || reloading.value) return;
  loading.value = true;
  moreError.value = false;
  const startedWith = first.value;
  try {
    const next = await $fetch("/api/books", {
      query: { ...query.value, offset: books.value.length },
    });
    if (first.value === startedWith && !reloading.value) {
      more.value.push(...next.books);
    }
  } catch {
    if (first.value === startedWith) moreError.value = true;
  } finally {
    loading.value = false;
  }
}

/**
 * Loads more when the end of the list gets close to the screen.
 * end: An empty element after the last book. It's only there while there are more to load.
 * rootMargin: Starts 800 pixels early, so the next books are usually there before anyone reaches the bottom.
 * watch: Starts watching again after each batch, even one that was thrown away. Otherwise a tall screen that still shows
 *   the end would never load more. After an error it waits for Try again, so it doesn't keep asking over and over.
 */
const end = ref<HTMLElement | null>(null);
onMounted(() => {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.at(-1)?.isIntersecting) loadMore();
    },
    { rootMargin: "800px" },
  );
  watch(
    [end, books, loading, reloading],
    () => {
      observer.disconnect();
      if (
        end.value &&
        !loading.value &&
        !reloading.value &&
        !moreError.value
      ) {
        observer.observe(end.value);
      }
    },
    { immediate: true, flush: "post" },
  );
  onScopeDispose(() => observer.disconnect());
});

/**
 * disconnected: Tells the home page Square won't let the app in, so it can ask an owner to connect again.
 */
const emit = defineEmits<{ disconnected: [] }>();

/**
 * Asks the server to look for changes in Square, and loads the list again if there were any. The books already on the
 * page stay there while it checks.
 * triedAt: When the last check started, whether it worked or not.
 * 409: The store isn't connected.
 */
const checking = ref(false);
const checkMessage = ref("");
let triedAt = 0;
async function checkForChanges() {
  if (checking.value) return;
  checking.value = true;
  triedAt = Date.now();
  try {
    const { changed } = await $fetch("/api/book-index/check", {
      method: "POST",
    });
    if (changed) await loadAgain();
    checkMessage.value = "";
  } catch (error) {
    const disconnected = (error as { statusCode?: number }).statusCode === 409;
    checkMessage.value = disconnected
      ? "Square isn't connected right now. Ask a store owner to connect it again."
      : "Couldn't check Square for changes, so this list might be out of date.";
    if (disconnected) emit("disconnected");
  } finally {
    checking.value = false;
  }
}

/**
 * Loads the list again with as many books as it has now, so nobody loses their place.
 * pending: A new sort or filter is still loading. It may have started before the update, so this waits for it to finish.
 * startedWith: If the sort or filter changed after that, this one is thrown away, because the new list is already fresh.
 */
async function loadAgain() {
  if (status.value === "pending") await refresh({ dedupe: "defer" });
  const startedWith = first.value;
  reloading.value = true;
  try {
    const fresh = await $fetch("/api/books", {
      query: { ...query.value, limit: books.value.length },
    });
    if (first.value === startedWith && status.value !== "pending") {
      first.value = fresh;
    }
  } finally {
    reloading.value = false;
  }
}

/**
 * When to check: as soon as the page shows, every hour while it's open, and when someone comes back to it.
 * hidden: The page is in a tab nobody is looking at. The hourly check skips it, and coming back checks instead.
 * comeBack: Waits at least a minute between checks, so switching back and forth doesn't ask Square every time.
 * visibilitychange, focus: Coming back from another tab, and from another window.
 */
const minute = 60 * 1000;
function comeBack() {
  if (!document.hidden && Date.now() - triedAt >= minute) checkForChanges();
}
onMounted(() => {
  checkForChanges();
  const hourly = setInterval(() => {
    if (!document.hidden) checkForChanges();
  }, 60 * minute);
  document.addEventListener("visibilitychange", comeBack);
  window.addEventListener("focus", comeBack);
  onScopeDispose(() => {
    clearInterval(hourly);
    document.removeEventListener("visibilitychange", comeBack);
    window.removeEventListener("focus", comeBack);
  });
});

/**
 * Turns cents into a price, such as $18.99. Empty when the price gets typed in at the register.
 */
function price(cents: number | null) {
  return cents === null
    ? ""
    : (cents / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
      });
}
</script>
