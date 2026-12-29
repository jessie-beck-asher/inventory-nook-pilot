<template>
  <NookScreen title="Staff">
    <p v-if="error?.statusCode === 403" class="nook-notice">
      You don't have access to this. Ask a store owner.
    </p>
    <div v-else class="nook-columns">
      <p v-if="error" class="nook-notice nook-notice--problem" role="alert">
        Couldn't load the staff list. Try again in a minute.
      </p>
      <section v-else class="nook-section">
        <h2 class="nook-title-section">Your team</h2>
        <p
          v-if="saveError"
          class="nook-notice nook-notice--problem"
          role="alert"
        >
          {{ saveError }}
        </p>
        <ul class="nook-queue">
          <li v-for="person in people" :key="person.id" class="person">
            <div :id="`name-${person.id}`">
              <span class="nook-title-book">{{ person.name }}</span>
              <span class="nook-small">{{ person.email }}</span>
            </div>
            <span v-if="person.role === 'owner'" class="person__access">
              Owner: can do everything
            </span>
            <template v-else>
              <button
                class="nook-button"
                type="button"
                :aria-label="`Remove ${person.name}`"
                :disabled="savingIds.has(person.id)"
                @click="askToRemove(person)"
              >
                Remove
              </button>
              <label class="nook-line person__access">
                <span>Can edit books and items</span>
                <input
                  v-model="person.canEditItems"
                  class="nook-switch"
                  type="checkbox"
                  role="switch"
                  :aria-describedby="`name-${person.id}`"
                  :disabled="savingIds.has(person.id)"
                  @change="saveToggle(person)"
                >
              </label>
            </template>
          </li>
        </ul>
      </section>
      <AddStaff @added="refresh()" />
    </div>

    <div role="status">
      <div v-if="undo" class="nook-undo">
        <span>
          {{ undo.name }} {{ undo.canEditItems ? "can" : "can't" }} edit books
          and items now
        </span>
        <button
          type="button"
          @click="saveToggle({ ...undo, canEditItems: !undo.canEditItems })"
        >
          Undo
        </button>
      </div>
    </div>

    <dialog ref="removeDialog" class="nook-dialog" aria-labelledby="remove-title">
      <h2 id="remove-title" class="nook-title-section">
        Remove {{ removing?.name }}?
      </h2>
      <p>They'll be signed out and can't sign in again.</p>
      <div class="nook-button-row">
        <button
          class="nook-button nook-button--delete"
          type="button"
          @click="removePerson"
        >
          Remove them
        </button>
        <button
          class="nook-button"
          type="button"
          autofocus
          @click="removeDialog?.close()"
        >
          Keep them
        </button>
      </div>
    </dialog>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Staff" });

/**
 * Everyone in the store. The server only answers owners, so its 403 is what shows the no-access message.
 * AddStaff stays on the page if reloading the list fails, so the message about the person just added isn't lost.
 * deep: Lets the page notice when one person's toggle changes, not only when the whole list does.
 */
const {
  data: people,
  error,
  refresh,
} = await useFetch("/api/staff", { deep: true });

type Person = { id: string; name: string; canEditItems: boolean };

const saveError = ref("");
const savingIds = ref(new Set<string>());
const undo = ref<Person | null>(null);

/**
 * Saves a switch as soon as it's flipped, then reloads the list, so the page always shows what's really saved.
 * catch: The change may still have saved, for example if the internet dropped before the answer came back.
 * person: The staff member, with canEditItems already set to the new value.
 * savingIds: Who is being saved or removed. Their buttons and Undo do nothing until that's finished.
 * undo: The last change that saved, for the Undo bar. Undo runs this again with the opposite value.
 * refresh: Reloads the list. If that fails too, the page says it couldn't load instead of showing a guess.
 */
async function saveToggle(person: Person) {
  if (savingIds.value.has(person.id)) return;
  saveError.value = "";
  savingIds.value.add(person.id);
  try {
    await $fetch(`/api/staff/${person.id}`, {
      method: "PATCH",
      body: { canEditItems: person.canEditItems },
    });
    undo.value = { ...person };
  } catch {
    undo.value = null;
    saveError.value = `Couldn't confirm the change for ${person.name}. The list shows what's saved now.`;
  } finally {
    await refresh();
    savingIds.value.delete(person.id);
  }
}

const removeDialog = ref<HTMLDialogElement | null>(null);
const removing = ref<Person | null>(null);

/**
 * Opens the question before removing someone. Escape or Keep them closes it, and nothing happens.
 * removing: Who the question is about.
 * nextTick: Waits until their name is in the question, so a screen reader doesn't read the last person's.
 */
async function askToRemove(person: Person) {
  removing.value = person;
  await nextTick();
  removeDialog.value?.showModal();
}

/**
 * Removes the person from the question, then reloads the list, so the page always shows who's really there.
 * catch: They may still have been removed, for example if the internet dropped before the answer came back.
 */
async function removePerson() {
  const person = removing.value;
  if (!person) return;
  removeDialog.value?.close();
  undo.value = null;
  saveError.value = "";
  savingIds.value.add(person.id);
  try {
    await $fetch(`/api/staff/${person.id}`, { method: "DELETE" });
  } catch {
    saveError.value = `Couldn't confirm that ${person.name} was removed. The list shows who's there now.`;
  } finally {
    await refresh();
    savingIds.value.delete(person.id);
  }
}
</script>

<style scoped>
/**
 * One person in the list: their name with Remove beside it, and what they can do below.
 */
.person {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-1) var(--space-4);
  padding: var(--space-3) 6px;
}

.person__access {
  grid-column: 1 / -1;
  max-width: 28rem;
}
</style>
