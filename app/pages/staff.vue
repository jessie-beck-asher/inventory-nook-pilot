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
          <label v-else>
            <input
              v-model="person.canEditItems"
              type="checkbox"
              :aria-describedby="`name-${person.id}`"
              :disabled="savingIds.has(person.id)"
              @change="saveToggle(person)"
            >
            Can edit books and items
          </label>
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
 * savingIds: Whose toggles are being saved. Each can't be clicked again until its own save is finished.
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
</script>
