<template>
  <section>
    <h2>Add someone</h2>
    <form @submit.prevent="addPerson">
      <label>
        Name
        <input v-model="name" autocomplete="off" required>
      </label>
      <label>
        Email
        <input v-model="email" type="email" autocomplete="off" required>
      </label>
      <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
      <button type="submit" :disabled="adding">
        {{ adding ? "Adding…" : "Add and email them" }}
      </button>
    </form>
    <p role="status">{{ sentMessage }}</p>
  </section>
</template>

<script setup lang="ts">
import { settings } from "../../shared/settings";

/**
 * added: Tells the staff page someone new was added, so it can reload the list.
 */
const emit = defineEmits<{ added: [] }>();

const name = ref("");
const email = ref("");
const errorMessage = ref("");
const sentMessage = ref("");
const adding = ref(false);

/**
 * Adds the person. The server emails them a link to pick a password.
 * addingName: The name as it was when the button was pressed, in case the box changes while it's saving.
 * 409: The email already has an account.
 * 502: The email couldn't be sent, so nobody was added.
 */
async function addPerson() {
  const addingName = name.value;
  errorMessage.value = "";
  sentMessage.value = "";
  adding.value = true;
  try {
    await $fetch("/api/staff", {
      method: "POST",
      body: { name: addingName, email: email.value },
    });
    sentMessage.value = `We emailed ${addingName} a link to pick a password. It works once, within ${settings.linkDays} days.`;
    name.value = "";
    email.value = "";
    emit("added");
  } catch (error) {
    const { statusCode } = error as { statusCode?: number };
    if (statusCode === 409) {
      errorMessage.value = "That email already has an account.";
    } else if (statusCode === 502) {
      errorMessage.value =
        "Couldn't send the email, so nobody was added. Check the address, then try again.";
    } else {
      errorMessage.value =
        "Something went wrong. Reload the page to see if they were added.";
    }
  } finally {
    adding.value = false;
  }
}
</script>

<style scoped>
label {
  display: block;
  margin-bottom: 0.75rem;
}
</style>
