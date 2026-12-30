<template>
  <span class="nook-cover" :class="{ 'nook-cover--row': small }">
    <span class="nook-cover__art">
      <img v-if="book.coverUrl" :src="book.coverUrl" alt="" loading="lazy">
      <span v-else class="nook-cover__none" aria-hidden="true">
        No cover yet
      </span>
    </span>
    <span v-if="!small && book.stock <= 0" class="nook-sticker nook-sticker--out">
      Out
    </span>
  </span>
</template>

<script setup lang="ts">
/**
 * A book's cover, or a striped blank if Square has no picture.
 * small: The size for list rows. Leaves off the Out sticker, because the row already says how many are on hand.
 * alt: Empty on purpose. The title is right beside the cover, so a screen reader would say it twice.
 */
defineProps<{
  book: { coverUrl: string | null; stock: number };
  small?: boolean;
}>();
</script>
