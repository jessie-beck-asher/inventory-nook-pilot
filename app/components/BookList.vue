<template>
  <section class="nook-section">
    <BookSearch v-model="search" />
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
          { value: 'a-z', name: 'A to Z' },
          { value: 'z-a', name: 'Z to A' },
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

    <SquareCheck v-model:checking="checking" :reload="loadAgain" />
    <p v-if="error" class="nook-notice nook-notice--problem" role="alert">
      Couldn't load your books. Reload the page to try again.
    </p>
    <p v-else-if="books.length === 0">{{ emptyMessage }}</p>

    <ul v-else-if="view === 'covers'" class="nook-grid">
      <li v-for="book in books" :key="book.id" class="nook-book">
        <BookCover :book="book" />
        <span class="nook-book__facts on-hand">{{ book.stock }} on hand</span>
        <NuxtLink class="nook-title-book title" :to="`/books/${book.id}`">
          {{ book.title }}
        </NuxtLink>
      </li>
    </ul>

    <ul v-else class="nook-list">
      <li v-for="book in books" :key="book.id" class="nook-row">
        <BookCover :book="book" small />
        <div>
          <NuxtLink class="nook-title-book title" :to="`/books/${book.id}`">
            {{ book.title }}
          </NuxtLink>
          <span class="nook-small nook-number">ISBN {{ book.isbn }}</span>
        </div>
        <span class="nook-number">{{ price(book.priceCents) }}</span>
        <span
          class="nook-number on-hand"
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
 * checking: Whether SquareCheck is asking Square for changes right now.
 * view: Remembered in a cookie for a year, so the server knows it too and the page doesn't start as covers and then switch.
 */
const view = useCookie<"covers" | "list">("nook_view", {
  default: () => "covers",
  maxAge: 365 * 24 * 60 * 60,
});
const sort = ref<"a-z" | "z-a">("a-z");
const checking = ref(false);

/**
 * Which books to show. Both are part of the page's address, so Home can link straight to the ones that are out of stock,
 * and a search is still there after a reload.
 * replace: Changing them doesn't add steps to the Back button.
 */
const route = useRoute();
const filter = computed<"all" | "out">({
  get: () => (route.query.filter === "out" ? "out" : "all"),
  set: (value) => changeAddress({ filter: value === "out" ? "out" : undefined }),
});
const search = computed<string>({
  get: () => String(route.query.search ?? ""),
  set: (value) => changeAddress({ search: value || undefined }),
});
function changeAddress(change: { filter?: string; search?: string }) {
  navigateTo({ query: { ...route.query, ...change } }, { replace: true });
}

/**
 * The first batch of books. It loads again by itself when the sort, the filter or the search changes.
 * key: One fixed name, so the old books stay on the page until the new ones arrive.
 */
const query = computed(() => ({
  sort: sort.value,
  out: filter.value === "out",
  search: search.value,
}));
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
  if (search.value && filter.value === "out") {
    return `Nothing out of stock matches "${search.value}".`;
  }
  if (search.value) return `No books match "${search.value}".`;
  if (filter.value === "out") return "Nothing is out of stock.";
  return checking.value ? "Getting your books from Square..." : "No books yet.";
});
const outOfStock = computed(() => first.value?.outOfStock ?? 0);
const total = computed(() =>
  filter.value === "out" ? outOfStock.value : (first.value?.all ?? 0),
);

/**
 * Gets the next batch and adds it to the end.
 * startedWith: The list this batch belongs to. If the sort, filter or search changed while waiting, the batch is thrown away.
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
 * Loads the list again with as many books as it has now, so nobody loses their place.
 * pending: A new sort, filter or search is still loading. It may have started before the update, so this waits for it to finish.
 * startedWith: If the sort, filter or search changed after that, this one is thrown away, because the new list is already fresh.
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

<style scoped>
/**
 * A book's title is plain and how many are on hand is bold, because the count is what people scan for.
 * title: The link to the book's page. ::after stretches it over the whole book, so all of it can be pressed.
 */
.nook-book,
.nook-row {
  position: relative;
}

.title {
  font-weight: 400;
}

.title::after {
  content: "";
  position: absolute;
  inset: 0;
}

.on-hand {
  font-weight: 700;
}
</style>
