<template>
  <span class="nook-cover" :class="{ 'nook-cover--row': small }">
    <span class="nook-cover__art">
      <img v-if="book.coverUrl" :src="book.coverUrl" alt="" loading="lazy">
      <span v-else class="nook-cover__none" aria-hidden="true">
        {{ blank }}
      </span>
    </span>
    <span v-if="!small && book.stock !== null && book.stock <= 0" class="nook-sticker nook-sticker--out" :class="{ 'nook-sticker--strong': strong }">
      {{ sticker }}
    </span>
  </span>
</template>

<script setup lang="ts">
/**
 * A book's cover, or a striped blank if Square has no picture. Events use it for their pictures too.
 * stock: How many are left. Null when Square isn't counting, so it never gets the sticker.
 * small: The size for list rows. Leaves off the sticker, because the row already says how many are on hand.
 * sticker: The word on the corner when there are none left.
 * strong: Fills the sticker in, for one people need to notice.
 * blank: What it says when there's no picture.
 * alt: Empty on purpose. The title is right beside the cover, so a screen reader would say it twice.
 */
const { sticker = "Out", blank = "No cover yet" } = defineProps<{
  book: { coverUrl: string | null; stock: number | null };
  small?: boolean;
  sticker?: string;
  strong?: boolean;
  blank?: string;
}>();
</script>
