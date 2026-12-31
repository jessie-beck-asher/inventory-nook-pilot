<template>
  <NookScreen title="Book details">
    <NuxtLink class="nook-link" :to="backTo">Back to Books</NuxtLink>

    <p
      v-if="error?.statusCode === 409"
      class="nook-notice nook-notice--attention"
      role="alert"
    >
      Square isn't connected right now. A store owner can connect it from Home.
    </p>
    <p v-else-if="error?.statusCode === 403" class="nook-notice" role="alert">
      You don't have access to this. Ask a store owner.
    </p>
    <p v-else-if="error?.statusCode === 404" class="nook-notice" role="alert">
      This book isn't in Square anymore, or it was archived there.
    </p>
    <p v-else-if="error" class="nook-notice nook-notice--problem" role="alert">
      Couldn't get this book from Square.
      <button class="nook-link" type="button" @click="refresh()">
        Try again
      </button>
    </p>
    <p v-else-if="!book" role="status">Getting this book from Square...</p>

    <div v-else class="book">
      <BookCover :book="{ coverUrl: book.coverUrl, stock: null }" />
      <div class="about">
        <div
          v-if="book.suggestedTitle && !book.keepsTitle && !editing"
          class="suggestion"
        >
          <div class="suggestion__text">
            <p class="nook-small">
              Suggested change based on your title settings
            </p>
            <p class="suggestion__title">{{ book.suggestedTitle }}</p>
          </div>
          <div class="nook-button-row">
            <button
              class="nook-button nook-button--main nook-button--small"
              type="button"
              :disabled="saving"
              @click="save(book.suggestedTitle)"
            >
              Save to Square
            </button>
            <button
              class="nook-button nook-button--small"
              type="button"
              :disabled="saving"
              @click="edit(book.suggestedTitle)"
            >
              Edit first
            </button>
            <button
              class="nook-link nook-small keep"
              type="button"
              :disabled="saving"
              @click="keepTitle(true)"
            >
              Keep my title
            </button>
          </div>
        </div>
        <dl class="facts">
          <div>
            <dt>
              Title
              <button
                v-if="book.canEdit && !editing"
                ref="editButton"
                class="nook-link"
                type="button"
                aria-label="Edit title"
                :disabled="saving"
                @click="edit(book.title)"
              >
                Edit
              </button>
            </dt>
            <dd>
              <form v-if="editing" class="edit" @submit.prevent="save(newTitle, openedWith)">
                <input
                  ref="titleBox"
                  v-model="newTitle"
                  class="nook-input"
                  aria-label="Title"
                  required
                  maxlength="512"
                  :readonly="saving"
                  @keydown.esc.prevent="stopEditing"
                >
                <div class="nook-button-row">
                  <button
                    class="nook-button nook-button--main"
                    type="submit"
                    :disabled="saving"
                  >
                    Save to Square
                  </button>
                  <button
                    class="nook-button"
                    type="button"
                    :disabled="saving"
                    @click="stopEditing"
                  >
                    Cancel
                  </button>
                </div>
              </form>
              <template v-else>
                <span class="title">{{ book.title }}</span>
                <button
                  v-if="book.suggestedTitle && book.keepsTitle"
                  class="nook-link nook-small keep"
                  type="button"
                  :disabled="saving"
                  @click="keepTitle(false)"
                >
                  Suggest a title
                </button>
              </template>
              <p v-if="saveError" class="nook-notice nook-notice--problem" role="alert">
                {{ saveError }}
              </p>
            </dd>
          </div>
          <div>
            <dt>Categories</dt>
            <dd v-if="book.categories.length === 0">None</dd>
            <dd v-for="category in book.categories" :key="category">
              {{ category }}
            </dd>
          </div>
          <div>
            <dt>ISBN</dt>
            <dd class="nook-number">{{ book.isbn }}</dd>
          </div>
          <div>
            <dt>Versions</dt>
            <dd>
              <ul class="nook-queue">
                <li v-for="version in book.versions" :key="version.id" class="version">
                  <span>{{ version.name }}</span>
                  <span class="nook-number">{{ price(version.priceCents) }}</span>
                  <span class="nook-number on-hand">
                    {{
                      version.stock === null
                        ? "Not counted"
                        : `${version.stock} on hand`
                    }}
                  </span>
                </li>
              </ul>
            </dd>
          </div>
          <div>
            <dt>Description</dt>
            <dd class="description">{{ book.description || "None" }}</dd>
          </div>
        </dl>
      </div>
    </div>

    <dialog ref="leaveDialog" class="nook-dialog" aria-labelledby="leave-title">
      <h2 id="leave-title" class="nook-title-section">
        You have changes that aren't saved
      </h2>
      <p>The new title hasn't been sent to Square.</p>
      <form method="dialog" class="nook-button-row">
        <button class="nook-button" autofocus>Keep editing</button>
        <button class="nook-button nook-button--delete" value="leave">
          Leave without saving
        </button>
      </form>
    </dialog>

    <div role="status">
      <div v-if="undoTitle" class="nook-undo">
        <span>Title saved to Square</span>
        <button type="button" :disabled="saving" @click="save(undoTitle)">
          Undo
        </button>
        <button
          class="nook-undo__close"
          type="button"
          aria-label="Close"
          @click="undoTitle = ''"
        >
          ×
        </button>
      </div>
    </div>
  </NookScreen>
</template>

<script setup lang="ts">
/**
 * One book, as it is in Square right now. Only the title can be changed so far.
 * server: Off, so it loads in the browser after the page shows, and a slow answer from Square can't hold up the page.
 */
const { id } = useRoute().params;
const {
  data: book,
  error,
  refresh,
} = useFetch(`/api/books/${id}`, { server: false, lazy: true });
useHead({ title: () => book.value?.title ?? "Book details" });

/**
 * Changing the title right where it is.
 * newTitle: What's in the box.
 * startedWith: What was in the box when it opened: the book's title, or the suggestion. If it's still the same, there's
 *   nothing to lose.
 * openedWith: The book's title when the box opened. Saving checks Square against this one, so a newer title is never saved
 *   over by someone who hasn't seen it.
 * nextTick: Waits until the box is on the page, so the keyboard can go to it.
 */
const editing = ref(false);
const newTitle = ref("");
const startedWith = ref("");
const openedWith = ref("");
const hasChanges = computed(
  () => editing.value && newTitle.value.trim() !== startedWith.value,
);
const titleBox = useTemplateRef<HTMLInputElement>("titleBox");
const editButton = useTemplateRef<HTMLButtonElement>("editButton");
async function edit(title: string) {
  newTitle.value = title;
  startedWith.value = title;
  openedWith.value = book.value?.title ?? "";
  saveError.value = "";
  editing.value = true;
  await nextTick();
  titleBox.value?.focus();
}

/**
 * Closes the box without saving. If they changed something, it asks first.
 */
async function stopEditing() {
  if (saving.value) return;
  if (!(await canLeave())) return;
  editing.value = false;
  await nextTick();
  editButton.value?.focus();
}

/**
 * Asks before changes are lost. True means go ahead.
 * returnValue: "leave" if they pressed Leave without saving. Keep editing and Escape leave it empty.
 */
const leaveDialog = useTemplateRef<HTMLDialogElement>("leaveDialog");
function canLeave() {
  const dialog = leaveDialog.value;
  if (!hasChanges.value || !dialog) return true;
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise<boolean>((resolve) => {
    dialog.addEventListener(
      "close",
      () => resolve(dialog.returnValue === "leave"),
      { once: true },
    );
  });
}

/**
 * When to ask: going to another page in the app, and closing or reloading the tab. For a tab, the browser only lets us use
 * its own message.
 */
onBeforeRouteLeave(canLeave);
onMounted(() => {
  const ask = (event: BeforeUnloadEvent) => {
    if (hasChanges.value) event.preventDefault();
  };
  window.addEventListener("beforeunload", ask);
  onScopeDispose(() => window.removeEventListener("beforeunload", ask));
});

const saving = ref(false);
const saveError = ref("");
const undoTitle = ref("");
const noAccess = "You don't have access to this. Ask a store owner.";

/**
 * Saves a title to Square, then reads the book again, so the page always shows what's really there.
 * from: The title they were looking at. If Square has a different one by now, the server doesn't save over it (412).
 * undoTitle: The title from before, for the Undo bar. Undo saves that one, the same way.
 * Last message: It may still have saved, for example if Square was slow to answer.
 */
async function save(title: string, from = book.value?.title) {
  if (!from || saving.value) return;
  saveError.value = "";
  if (title.trim() === from) {
    editing.value = false;
    return;
  }
  saving.value = true;
  try {
    await $fetch(`/api/books/${id}`, { method: "PATCH", body: { title, from } });
    undoTitle.value = from;
    editing.value = false;
  } catch (caught) {
    undoTitle.value = "";
    const { statusCode } = caught as { statusCode?: number };
    const whereToLook = editing.value
      ? "Press Cancel to see what's in Square now."
      : "The page shows what's in Square now.";
    if (statusCode === 403) saveError.value = noAccess;
    else if (statusCode === 412) {
      saveError.value = `This title was just changed in Square, so we didn't save over it. ${whereToLook}`;
    } else {
      saveError.value = `Couldn't confirm that it saved. ${whereToLook}`;
    }
  } finally {
    await refresh();
    saving.value = false;
  }
}

/**
 * Turns the suggestion off for this book, or back on. Nothing changes in Square.
 */
async function keepTitle(keep: boolean) {
  saveError.value = "";
  saving.value = true;
  try {
    await $fetch(`/api/books/${id}/keep-title`, {
      method: keep ? "PUT" : "DELETE",
    });
    await refresh();
  } catch (caught) {
    const { statusCode } = caught as { statusCode?: number };
    saveError.value =
      statusCode === 403
        ? noAccess
        : "That didn't work. Try again in a minute.";
  } finally {
    saving.value = false;
  }
}

/**
 * Where Back to Books goes. If they came from the Books page, their search and filter are kept.
 * history.state.back: The address of the page before this one. Only the browser knows it.
 */
const backTo = ref("/books");
onMounted(() => {
  const last: unknown = window.history.state?.back;
  if (typeof last === "string" && /^\/books(\?|$)/.test(last)) {
    backTo.value = last;
  }
});

/**
 * Turns cents into a price, such as $18.99. Says so when there's no set price, because it gets typed in at the register.
 */
function price(cents: number | null) {
  return cents === null
    ? "No set price"
    : (cents / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
      });
}
</script>

<style scoped>
/**
 * The cover beside the facts. title: The biggest text, because it's what people check first. pre-line keeps the
 * description's line breaks.
 */
.book {
  display: grid;
  grid-template-columns: min(180px, 32%) minmax(0, 1fr);
  align-items: start;
  gap: var(--space-5);
}

.facts {
  display: grid;
  gap: 20px;
  max-width: 50rem;
  margin: 0;
  overflow-wrap: anywhere;
}

.facts dt {
  margin-bottom: 2px;
  font-size: var(--text-small);
  color: var(--ink-soft);
}

.facts dt .nook-link {
  margin-left: var(--space-2);
}

.facts dd {
  margin: 0;
}

/**
 * suggestion: A small speech bubble above the title, only when the title doesn't match the store's format. The buttons sit
 *   beside the words, and go under them when there's no room.
 * position: It floats on top of the page, above the facts, so nothing moves when it comes or goes. On small screens it
 *   would cover the book's cover, so there it takes its own space instead. See the end of this file.
 * border-radius: A pill when everything fits on one line. When it's taller, the corners stay this round, so they don't cut
 *   into the words.
 * ::after: Its foot, which points down at the title. A square turned on its corner, with the top half behind the bubble.
 * edit: The box that takes the title's place while someone changes it.
 */
.about {
  position: relative;
}

.suggestion {
  position: absolute;
  bottom: calc(100% + 10px);
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-5);
  width: fit-content;
  max-width: 100%;
  padding: var(--space-2) var(--space-5);
  border-radius: 32px;
  background: var(--main-tint);
}

.suggestion::after {
  content: "";
  position: absolute;
  bottom: -7px;
  left: calc(50% - 7px);
  width: 14px;
  height: 14px;
  background: inherit;
  transform: rotate(45deg);
}

.suggestion p {
  margin: 0;
}

.suggestion__text {
  flex: 1 1 16rem;
}

.suggestion__title {
  font-weight: 700;
}

.keep {
  color: var(--main);
}

.facts .nook-notice {
  margin-top: var(--space-2);
}

.edit {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-1);
}

.edit .nook-input {
  flex: 1 1 16rem;
  width: auto;
}

.title {
  display: block;
  font-size: var(--text-open);
  font-weight: 700;
  line-height: 1.3;
}

.description {
  max-width: 40rem;
  white-space: pre-line;
}

/**
 * One version of the book, such as In Stock or Special Order: its name, price, and how many are on hand.
 */
.version {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-4);
  padding: var(--space-2) 0;
}

.version :first-child {
  flex: 1 1 14rem;
}

.on-hand {
  min-width: 6rem;
  font-weight: 700;
  text-align: right;
}

/**
 * Computers. Room above the book, so the suggestion doesn't float over the band.
 */
@media (min-width: 60.01rem) {
  .book {
    margin-top: var(--space-4);
  }
}

/**
 * Tablets and phones. The suggestion stops floating.
 */
@media (max-width: 60rem) {
  .suggestion {
    position: relative;
    bottom: auto;
    margin-bottom: var(--space-4);
  }
}

/**
 * Phones. The cover goes above the facts, so the facts get the whole width.
 */
@media (max-width: 38rem) {
  .book {
    grid-template-columns: minmax(0, 1fr);
  }

  .book > .nook-cover {
    width: 104px;
  }
}
</style>
