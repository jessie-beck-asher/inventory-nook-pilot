<template>
  <NookScreen title="Settings">
    <p v-if="error?.statusCode === 403" class="nook-notice">
      You don't have access to this. Ask a store owner.
    </p>
    <p v-else-if="error" class="nook-notice nook-notice--problem" role="alert">
      Couldn't load your settings. Try again in a minute.
    </p>
    <section v-else class="nook-section builder" aria-labelledby="titles">
      <h2 id="titles" class="nook-title-section">
        How should your titles look?
      </h2>
      <p>Add what you want below, then drag the parts into order.</p>
      <div ref="titleRow" class="builder__title">
        <div
          v-for="(part, index) in chosen"
          :key="part.key"
          class="builder__part"
          :class="{
            'builder__part--held': drag?.moved && drag.from === index,
            'builder__part--line-before': lineBefore === index,
            'builder__part--line-after': lineAfter === index,
          }"
          :style="
            drag?.moved &&
            drag.from === index && {
              transform: `translate(${drag.x}px, ${drag.y - 30}px)`,
            }
          "
        >
          <span
            :id="`text-${part.key}`"
            class="builder__words"
            :class="{ 'builder__words--fixed': index === 0 || chosen.length < 3 }"
            @pointerdown="pickUp($event, index)"
            @pointermove="carry"
            @pointerup="drop"
            @pointercancel="drag = null"
          >
            {{ looks[part.look](example[part.key]) }}
          </span>
          <template v-if="part.key !== 'title'">
            <svg
              class="builder__brace"
              viewBox="0 0 100 12"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0 0C0 6 3 6 8 6H42C47 6 50 7 50 12C50 7 53 6 58 6H92C97 6 100 6 100 0"
              />
            </svg>
            <button
              :id="`change-${part.key}`"
              class="builder__change"
              type="button"
              :popovertarget="`menu-${part.key}`"
              :aria-describedby="`text-${part.key}`"
            >
              {{ parts[part.key].name }}
              <span class="nook-icon nook-icon--caret" />
            </button>
            <ul
              :id="`menu-${part.key}`"
              class="nook-menu"
              popover
              @beforetoggle="placeMenu"
            >
              <li v-for="look in parts[part.key].looks" :key="look">
                <button
                  type="button"
                  :aria-current="look === part.look"
                  :popovertarget="`menu-${part.key}`"
                  popovertargetaction="hide"
                  @click="part.look = look"
                >
                  {{ looks[look](example[part.key]) }}
                </button>
              </li>
              <li>
                <button
                  class="nook-menu__delete"
                  type="button"
                  @click="remove(part.key)"
                >
                  Remove {{ parts[part.key].name.toLowerCase() }}
                </button>
              </li>
            </ul>
          </template>
        </div>
      </div>

      <template v-if="unused.length > 0">
        <p class="nook-small">Add to the title</p>
        <div class="nook-button-row">
          <button
            v-for="key in unused"
            :id="`add-${key}`"
            :key="key"
            class="nook-button"
            type="button"
            @click="add(key)"
          >
            + {{ parts[key].name }}
          </button>
        </div>
      </template>

      <p v-if="saveError" class="nook-notice nook-notice--problem" role="alert">
        {{ saveError }}
      </p>
      <div class="nook-button-row builder__save">
        <button
          id="save"
          class="nook-button nook-button--main"
          type="button"
          :disabled="saving"
          @click="save"
        >
          Save
        </button>
        <button
          v-if="chosen.length > 1"
          class="nook-button"
          type="button"
          @click="clear"
        >
          Clear
        </button>
        <span class="builder__saved" role="status">
          {{ isSaved ? "Saved" : "" }}
        </span>
      </div>
    </section>
  </NookScreen>
</template>

<script setup lang="ts">
import {
  looks,
  parts,
  type PartKey,
  type TitleFormat,
} from "../../shared/titles";

useHead({ title: "Settings" });

/**
 * What each part says for the made-up book, until this uses one of the store's own books.
 */
const example: Record<PartKey, string> = {
  title: "The Salt Road",
  author: "Mara Quill",
  format: "Hardcover",
  edition: "Special Edition",
  series: "Hollow Coast #2",
};

/**
 * The format the store has saved. The server only answers owners, so its 403 is what shows the no-access message.
 * If it can't load, the builder stays hidden, so nobody saves over a format they can't see.
 */
const { data, error } = await useFetch("/api/settings/titles");

/**
 * chosen: The parts in the title, in order, and how each one is written. The book's own title is always first.
 * unused: The parts that can still be added.
 */
const justTitle = (): TitleFormat => [{ key: "title", look: "plain" }];
const chosen = ref<TitleFormat>(data.value?.format ?? justTitle());
const unused = computed(() =>
  (Object.keys(parts) as PartKey[]).filter(
    (key) => !chosen.value.some((part) => part.key === key),
  ),
);

/**
 * Adds a part to the end of the title.
 * focus: The button that was pressed is gone now, so the keyboard goes to the new part instead.
 * nextTick: Waits until the new part is on the page.
 */
async function add(key: PartKey) {
  chosen.value.push({ key, look: parts[key].looks[0]! });
  await nextTick();
  document.getElementById(`change-${key}`)?.focus();
}

/**
 * Takes a part out of the title. The keyboard goes to the button that adds it back.
 */
async function remove(key: PartKey) {
  chosen.value = chosen.value.filter((part) => part.key !== key);
  await nextTick();
  document.getElementById(`add-${key}`)?.focus();
}

/**
 * Goes back to only the book's title. The store's saved format stays the same until they press Save.
 */
function clear() {
  chosen.value = justTitle();
  document.getElementById("save")?.focus();
}

const saving = ref(false);
const saveError = ref("");

/**
 * lastSaved: The format as it was when Save last worked, as text so it's easy to compare.
 * isSaved: Shows the word Saved, until something changes.
 */
const lastSaved = ref("");
const isSaved = computed(() => lastSaved.value === JSON.stringify(chosen.value));

/**
 * Saves the format for the whole store. No books change.
 * format: The format as it was when the button was pressed, in case something changes while it's saving.
 */
async function save() {
  const format = JSON.stringify(chosen.value);
  saveError.value = "";
  saving.value = true;
  try {
    await $fetch("/api/settings/titles", {
      method: "PUT",
      body: { format: JSON.parse(format) },
    });
    lastSaved.value = format;
  } catch {
    saveError.value = "Couldn't save that. Try again in a minute.";
  } finally {
    saving.value = false;
  }
}

/**
 * The part being dragged, with a mouse or a finger. The book's own title can't be, because it always goes first. The others stay put until it's dropped, so nothing jumps around.
 * key: Which part it is.
 * from: Where the part was in the title.
 * to: Where it lands if it's dropped now.
 * startX, startY: Where the pointer was when it picked the part up.
 * x, y: How far it has been dragged since. It floats 30px above the pointer, so people can still read the title and see
 *   the line where it will land.
 * moved: It has been dragged far enough to count. A plain click, or a shaky one, doesn't lift anything.
 */
const drag = ref<{
  key: PartKey;
  from: number;
  to: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
} | null>(null);
const titleRow = useTemplateRef<HTMLElement>("titleRow");

/**
 * Which part shows the line that marks where the dragged one will land. The line goes before a part, or after the last
 * one. There's no line when the dragged part would land back where it was.
 */
const lineBefore = computed(() => {
  if (!drag.value || drag.value.to === drag.value.from) return -1;
  const { from, to } = drag.value;
  return to < from ? to : to + 1;
});
const lineAfter = computed(() =>
  lineBefore.value === chosen.value.length ? chosen.value.length - 1 : -1,
);

/**
 * Starts dragging a part.
 * button: 0 is the main mouse button or a finger. A right click doesn't drag.
 * index, length: The title stays first, and one part by itself has nowhere else to go.
 * setPointerCapture: Keeps sending us the pointer's moves after it leaves the words.
 */
function pickUp(event: PointerEvent, index: number) {
  if (event.button !== 0 || index === 0 || chosen.value.length < 3) return;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  drag.value = {
    key: chosen.value[index]!.key,
    from: index,
    to: index,
    startX: event.clientX,
    startY: event.clientY,
    x: 0,
    y: 0,
    moved: false,
  };
}

/**
 * Moves the dragged part with the pointer, and works out where it would land.
 * others: Where the rest of the parts are on the screen.
 * line: The top of the closest line of the title, because a long title wraps on a phone.
 * to: How many of the others come before the pointer: the ones on earlier lines, and the ones on this line whose middle
 *   is to the left of it. At least 1, so nothing lands before the book's own title.
 */
function carry(event: PointerEvent) {
  if (!drag.value || !titleRow.value) return;
  const { from, startX, startY } = drag.value;
  drag.value.x = event.clientX - startX;
  drag.value.y = event.clientY - startY;
  if (Math.hypot(drag.value.x, drag.value.y) > 4) drag.value.moved = true;
  if (!drag.value.moved) return;

  const others = [...titleRow.value.children]
    .filter((_, index) => index !== from)
    .map((part) => part.getBoundingClientRect());
  const line = others.reduce((closest, box) =>
    Math.abs(box.top - event.clientY) < Math.abs(closest.top - event.clientY)
      ? box
      : closest,
  ).top;
  const before = others.filter(
    (box) =>
      box.top < line ||
      (box.top === line && event.clientX > box.left + box.width / 2),
  );
  drag.value.to = Math.max(1, before.length);
}

/**
 * Puts the dragged part in its new place. If it was removed while it was being dragged, there's nothing to put back.
 */
function drop() {
  if (!drag.value) return;
  const { key, to } = drag.value;
  const part = chosen.value.find((part) => part.key === key);
  if (part) {
    chosen.value.splice(chosen.value.indexOf(part), 1);
    chosen.value.splice(to, 0, part);
  }
  drag.value = null;
}
</script>

<style scoped>
/**
 * The title builder.
 * builder__title: The title as it will look. Has room for a brace from the start, so the page doesn't jump when the
 *   first part is added.
 * builder__part: One part of the title, with its brace and name under it. --held is the one being dragged, and only its
 *   words show until it's dropped. --line-before and --line-after show the line where it will land.
 * builder__words: The words of a part. What people drag.
 * touch-action: Lets a finger drag the words instead of scrolling the page.
 * hover: Only for a mouse. On a phone the highlight would stay on after the finger lifts.
 * builder__words--fixed: Words that can't be dragged, so they don't look like it.
 * builder__brace: The curly line that ties a name to its words. It stretches to fit them.
 * vector-effect: Keeps the line the same thickness when it stretches.
 * builder__change: The part's name. Opens the menu with the ways to write it.
 * builder__save: Save and Clear, set apart from the buttons that add parts.
 */
.builder {
  gap: var(--space-3);
}

.builder__title {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-3) 0.28em;
  min-height: 84px;
  font-size: var(--text-open);
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.builder__part {
  position: relative;
  display: grid;
  justify-items: center;
}

.builder__part--held {
  z-index: 1;
}

.builder__part--held > :not(.builder__words) {
  visibility: hidden;
}

.builder__part--held .builder__words {
  background: var(--main-tint);
  cursor: grabbing;
}

.builder__part:is(.builder__part--line-before, .builder__part--line-after)::before {
  content: "";
  position: absolute;
  top: 0;
  left: -5px;
  width: 3px;
  height: 1.3em;
  background: var(--main);
}

.builder__part.builder__part--line-after::before {
  right: -5px;
  left: auto;
}

.builder__words {
  border-radius: var(--radius);
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

@media (hover: hover) {
  .builder__words:hover {
    background: var(--main-tint);
  }
}

.builder__words.builder__words--fixed {
  background: none;
  cursor: auto;
  touch-action: auto;
}

.builder__brace {
  width: 100%;
  height: 12px;
  margin-top: 2px;
  fill: none;
  stroke: var(--edge);
  stroke-width: 1.5px;
}

.builder__brace path {
  vector-effect: non-scaling-stroke;
}

.builder__change {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: var(--control);
  padding: 0 var(--space-2);
  border: 0;
  border-radius: var(--radius-round);
  background: none;
  color: var(--main);
  font: 400 var(--text-body) / 1.2 var(--font-sans);
  white-space: nowrap;
  cursor: pointer;
}

.builder__change:hover {
  background: var(--panel);
}

.builder__change .nook-icon {
  width: 14px;
  height: 14px;
}

.builder__save {
  margin-top: var(--space-3);
}

.builder__saved {
  color: var(--good);
  font-weight: 700;
}

.builder .nook-menu {
  font-size: var(--text-body);
  font-weight: 400;
}

.builder > p {
  margin: 0;
}
</style>
