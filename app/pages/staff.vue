<template>
  <main>
    <h1>Staff</h1>
    <p v-if="error?.statusCode === 403">
      You don't have access to this. Ask a store owner.
    </p>
    <p v-else-if="error" role="alert">
      Couldn't load the staff list. Try again in a minute.
    </p>
    <template v-else>
      <p v-if="saveError" role="alert">{{ saveError }}</p>
      <ul>
        <li v-for="person in people" :key="person.id">
          <p :id="`name-${person.id}`">
            <strong>{{ person.name }}</strong> ({{ person.email }})
          </p>
          <p v-if="person.role === 'owner'">Owner: can do everything</p>
          <template v-else>
            <label>
              <input
                v-model="person.canEditItems"
                type="checkbox"
                :aria-describedby="`name-${person.id}`"
                :disabled="savingIds.has(person.id)"
                @change="saveToggle(person)"
              >
              Can edit books and items
            </label>
            <button
              type="button"
              :aria-label="`Remove ${person.name}`"
              :disabled="savingIds.has(person.id)"
              @click="removePerson(person)"
            >
              Remove
            </button>
          </template>
        </li>
      </ul>
    </template>
    <AddStaff v-if="error?.statusCode !== 403" @added="refresh()" />
    <NuxtLink to="/">Back to home</NuxtLink>
  </main>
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

const saveError = ref("");
const savingIds = ref(new Set<string>());

/**
 * Saves a toggle as soon as it's clicked, then reloads the list, so the page always shows what's really saved.
 * catch: The change may still have saved, for example if the internet dropped before the answer came back.
 * person: The staff member, with canEditItems already set to the new value by the checkbox.
 * savingIds: Who is being saved or removed. Their buttons can't be clicked again until that's finished.
 * refresh: Reloads the list. If that fails too, the page says it couldn't load instead of showing a guess.
 */
async function saveToggle(person: {
  id: string;
  name: string;
  canEditItems: boolean;
}) {
  saveError.value = "";
  savingIds.value.add(person.id);
  try {
    await $fetch(`/api/staff/${person.id}`, {
      method: "PATCH",
      body: { canEditItems: person.canEditItems },
    });
  } catch {
    saveError.value = `Couldn't confirm the change for ${person.name}. The list shows what's saved now.`;
  } finally {
    await refresh();
    savingIds.value.delete(person.id);
  }
}

/**
 * Asks first, then removes someone and reloads the list, so the page always shows who's really there.
 * confirm: The browser's own OK or Cancel question.
 * catch: They may still have been removed, for example if the internet dropped before the answer came back.
 */
async function removePerson(person: { id: string; name: string }) {
  if (
    !window.confirm(
      `Remove ${person.name}? They'll be signed out and can't sign in again.`,
    )
  ) {
    return;
  }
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
