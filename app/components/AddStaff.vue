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
        {{ adding ? "Adding…" : "Add and get a link" }}
      </button>
    </form>
    <div v-if="link" role="status">
      <p>
        {{ addedName }} was added. Text them this link so they can pick a
        password. It works once, within {{ settings.linkDays }} days, and won't
        be shown again.
      </p>
      <label>
        Link
        <input :value="link" readonly>
      </label>
      <button type="button" @click="copyLink">Copy link</button>
      <span>{{ copyMessage }}</span>
    </div>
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
const adding = ref(false);
const addedName = ref("");
const link = ref("");
const copyMessage = ref("");

/**
 * Adds the person and shows their link.
 * link: The secret part goes after a #, which browsers never send to a server, so it can't end up in Netlify's logs.
 * 409: The email already has an account.
 */
async function addPerson() {
  errorMessage.value = "";
  link.value = "";
  copyMessage.value = "";
  adding.value = true;
  try {
    const { token } = await $fetch("/api/staff", {
      method: "POST",
      body: { name: name.value, email: email.value },
    });
    link.value = `${window.location.origin}/set-password#${token}`;
    addedName.value = name.value;
    name.value = "";
    email.value = "";
    emit("added");
  } catch (error) {
    errorMessage.value =
      (error as { statusCode?: number }).statusCode === 409
        ? "That email already has an account."
        : "Something went wrong. Reload the page to see if they were added.";
  } finally {
    adding.value = false;
  }
}

/**
 * Copies the link. Some browsers don't allow it, so the message says to copy it by hand instead.
 */
async function copyLink() {
  try {
    await navigator.clipboard.writeText(link.value);
    copyMessage.value = "Copied";
  } catch {
    copyMessage.value = "Couldn't copy. Select the link and copy it instead.";
  }
}
</script>

<style scoped>
label {
  display: block;
  margin-bottom: 0.75rem;
}
</style>
