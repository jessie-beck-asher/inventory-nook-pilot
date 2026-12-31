<template>
  <span v-if="event.left !== null" class="nook-label" :class="color">
    {{ seatsLeft(event) }}
  </span>
</template>

<script setup lang="ts">
/**
 * How full an event is, as a colored label. Shows nothing when Square isn't counting seats.
 * past: Turns it gray, because there's nothing left to do about an event that's over.
 * color: Green has seats left, yellow is sold out, red is oversold. The words say it too, for anyone who can't tell the
 *   colors apart.
 */
const props = defineProps<{ event: { left: number | null }; past: boolean }>();
const color = computed(() => {
  const left = props.event.left ?? 0;
  if (props.past) return "";
  if (left < 0) return "nook-label--red";
  return left === 0 ? "nook-label--yellow" : "nook-label--green";
});
</script>
