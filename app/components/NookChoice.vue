<template>
  <div class="nook-choice">
    <span :id="`${id}-label`">{{ label }}</span>
    <button
      :id="`${id}-button`"
      class="nook-input"
      type="button"
      :popovertarget="`${id}-menu`"
      :aria-labelledby="`${id}-label ${id}-button`"
    >
      {{ options.find((option) => option.value === chosen)?.name }}
      <span class="nook-icon nook-icon--caret" />
    </button>
    <ul :id="`${id}-menu`" class="nook-menu" popover @beforetoggle="placeMenu">
      <li v-for="option in options" :key="option.value">
        <button
          type="button"
          :aria-current="option.value === chosen"
          :popovertarget="`${id}-menu`"
          popovertargetaction="hide"
          @click="chosen = option.value"
        >
          {{ option.name }}
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts" generic="Value extends string">
/**
 * A dropdown that opens our own menu, because the computer draws the list in a normal one and we can't style it.
 * label: The word beside it, such as Sort.
 * options: The choices. value is what the page gets, name is what people see.
 * chosen: The value that's picked. The page reads and sets it with v-model.
 * id: A unique name, so the button can find its own menu when there are several on a page.
 * popover: The browser opens and closes the menu, and closes it on Escape, a click outside, or picking something.
 */
defineProps<{ label: string; options: { value: Value; name: string }[] }>();
const chosen = defineModel<Value>({ required: true });
const id = useId();

/**
 * Puts the menu right under its button and at least as wide, just before it opens.
 * onLeft: The button is closer to the left side of the screen, so the menu lines up on that side. Otherwise a menu wider
 *   than its button could run off the screen.
 * scrollY: Measured from the top of the page, so the menu scrolls along with the button.
 */
function placeMenu(event: Event) {
  const menu = event.target as HTMLElement;
  const button = menu.previousElementSibling!.getBoundingClientRect();
  menu.style.top = `${button.bottom + window.scrollY + 4}px`;
  const pageWidth = document.documentElement.clientWidth;
  const onLeft = button.left < pageWidth - button.right;
  menu.style.left = onLeft ? `${button.left}px` : "auto";
  menu.style.right = onLeft ? "auto" : `${pageWidth - button.right}px`;
  menu.style.minWidth = `${button.width}px`;
}
</script>
