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
              :disabled="savingId === person.id"
              @change="saveToggle(person)"
            >
            Can edit books and items
          </label>
        </li>
      </ul>
    </template>
    <NuxtLink to="/">Back to home</NuxtLink>
  </main>
</template>

<script setup lang="ts">
useHead({ title: "Staff" });

/**
 * Everyone in the store. The server only answers owners, so its 403 is what shows the no-access message.
 * deep: Lets the page notice when one person's toggle changes, not only when the whole list does.
 */
const { data: people, error } = await useFetch("/api/staff", { deep: true });

const saveError = ref("");
const savingId = ref("");

/**
 * Saves a toggle as soon as it's clicked. If saving fails, it flips back, so the page never shows something unsaved.
 * person: The staff member, with canEditItems already set to the new value by the checkbox.
 * savingId: Whose toggle is being saved. It can't be clicked again until that's finished.
 */
async function saveToggle(person: {
  id: string;
  name: string;
  canEditItems: boolean;
}) {
  saveError.value = "";
  savingId.value = person.id;
  try {
    await $fetch(`/api/staff/${person.id}`, {
      method: "PATCH",
      body: { canEditItems: person.canEditItems },
    });
  } catch {
    person.canEditItems = !person.canEditItems;
    saveError.value = `Couldn't save the change for ${person.name}. Try again in a minute.`;
  } finally {
    savingId.value = "";
  }
}
</script>
