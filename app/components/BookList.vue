<template>
  <section class="nook-section">
    <div class="nook-bar">
      <p role="status">{{ total }} {{ total === 1 ? "book" : "books" }}</p>
      <button
        v-if="outOfStock > 0 || onlyOut"
        class="nook-chip"
        type="button"
        :aria-pressed="onlyOut"
        @click="onlyOut = !onlyOut"
      >
        <b>{{ outOfStock }}</b> Out of stock
      </button>
      <label>
        <span>Sort</span>
        <select v-model="sort" class="nook-input">
          <option value="title">Title</option>
          <option value="stock">Fewest on hand</option>
        </select>
      </label>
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
    </div>

    <p v-if="error" class="nook-notice nook-notice--problem" role="alert">
      Couldn't load your books. Reload the page to try again.
    </p>
    <p v-else-if="books.length === 0">
      {{ onlyOut ? "Nothing is out of stock." : "No books yet." }}
    </p>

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
const onlyOut = ref(false);

/**
 * The first batch of books. It loads again by itself when the sort or the filter changes.
 * key: One fixed name, so the old books stay on the page until the new ones arrive. The home page also uses it
 *   to load the list again after getting books from Square.
 */
const query = computed(() => ({ sort: sort.value, out: onlyOut.value }));
const { data: first, error } = await useFetch("/api/books", {
  key: "books",
  query,
});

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
const outOfStock = computed(() => first.value?.outOfStock ?? 0);
const total = computed(() =>
  onlyOut.value ? outOfStock.value : (first.value?.all ?? 0),
);

/**
 * Gets the next batch and adds it to the end.
 * startedWith: The list this batch belongs to. If the sort or filter changed while waiting, the batch is thrown away.
 */
const loading = ref(false);
async function loadMore() {
  if (loading.value) return;
  loading.value = true;
  moreError.value = false;
  const startedWith = first.value;
  try {
    const next = await $fetch("/api/books", {
      query: { ...query.value, offset: books.value.length },
    });
    if (first.value === startedWith) more.value.push(...next.books);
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
    [end, books, loading],
    () => {
      observer.disconnect();
      if (end.value && !loading.value && !moreError.value) {
        observer.observe(end.value);
      }
    },
    { immediate: true, flush: "post" },
  );
  onScopeDispose(() => observer.disconnect());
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
