<template>
  <form class="nook-search" role="search" @submit.prevent="finish">
    <span class="nook-icon nook-icon--search" />
    <input
      ref="box"
      v-model="typed"
      class="nook-input"
      type="search"
      autocomplete="off"
      enterkeyhint="search"
      aria-label="Search books"
      placeholder="Search by title, author, ISBN or SKU"
      @keydown.esc.prevent="clear"
    >
    <button v-if="typed" class="nook-link" type="button" @click="clear">
      Clear
    </button>
  </form>
</template>

<script setup lang="ts">
/**
 * The search box above the books. The list changes as someone types, so there's no search button.
 * search: What to look for. The page reads and sets it with v-model.
 * typed: What's in the box. It goes to search a moment after the last key, so the list doesn't load on every letter.
 */
const search = defineModel<string>({ required: true });
const typed = ref(search.value);
const box = useTemplateRef("box");

/**
 * Passes on what was typed, after a quarter of a second without another key.
 * sent: The last thing this box passed on.
 */
let sent = search.value;
let waiting: ReturnType<typeof setTimeout> | undefined;
function send() {
  clearTimeout(waiting);
  sent = typed.value.trim();
  if (sent !== search.value) search.value = sent;
}
watch(typed, () => {
  clearTimeout(waiting);
  waiting = setTimeout(send, 250);
});
onBeforeUnmount(() => clearTimeout(waiting));

/**
 * Empties the box when the search is cleared somewhere else, such as pressing Books in the menu. Ignores its own changes,
 * so letters typed in the meantime aren't lost.
 */
watch(search, (value) => {
  if (value === sent) return;
  sent = value;
  typed.value = value;
});

/**
 * Empties the box and shows every book again. The Clear button and Escape both use it.
 * focus: Pressing Clear hides the button, so the cursor goes back to the box.
 */
function clear() {
  typed.value = "";
  send();
  box.value?.focus();
}

/**
 * Enter searches right away. A barcode scanner presses it after every ISBN.
 * coarse: On a phone, this puts the keyboard away. On a computer, it selects the text, so the next scan replaces it.
 */
function finish() {
  send();
  if (window.matchMedia("(pointer: coarse)").matches) box.value?.blur();
  else box.value?.select();
}
</script>
