<template>
  <main>
    <h1>Pick a password</h1>
    <div v-if="done" role="status">
      <p>Your password is set.</p>
      <NuxtLink to="/sign-in">Sign in</NuxtLink>
    </div>
    <form v-else @submit.prevent="setPassword">
      <label>
        Password (at least 8 characters)
        <input
          v-model="password"
          type="password"
          autocomplete="new-password"
          minlength="8"
          maxlength="128"
          required
        >
      </label>
      <label>
        Password again
        <input
          v-model="passwordAgain"
          type="password"
          autocomplete="new-password"
          required
        >
      </label>
      <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
      <button type="submit" :disabled="saving">
        {{ saving ? "Saving…" : "Save password" }}
      </button>
    </form>
    <NuxtLink v-if="!done" to="/forgot-password">Get a new link</NuxtLink>
  </main>
</template>

<script setup lang="ts">
useHead({ title: "Pick a password" });

const route = useRoute();
const password = ref("");
const passwordAgain = ref("");
const errorMessage = ref("");
const saving = ref(false);
const done = ref(false);

/**
 * Saves the password. This page opens without signing in, but nothing gets saved without a working link.
 * token: The secret part of the link, after the #. Better Auth checks it, and it only works once.
 * INVALID_TOKEN: The link is wrong, too old or already used.
 * signOut: If someone else is signed in on this browser, such as the owner, signs them out so the new person can sign in.
 * catch: The request never got an answer, for example the internet dropped.
 */
async function setPassword() {
  errorMessage.value = "";
  if (password.value !== passwordAgain.value) {
    errorMessage.value = "The passwords don't match.";
    return;
  }

  saving.value = true;
  const result = await authClient
    .resetPassword({
      newPassword: password.value,
      token: route.hash.slice(1),
    })
    .catch(() => null);
  if (result && !result.error) {
    await authClient.signOut().catch(() => null);
    done.value = true;
  } else if (result?.error?.code === "INVALID_TOKEN") {
    errorMessage.value =
      "This link is too old or was already used. Get a new one below.";
  } else {
    errorMessage.value = "Something went wrong. Try again in a minute.";
  }
  saving.value = false;
}
</script>

<style scoped>
label {
  display: block;
  margin-bottom: 0.75rem;
}
</style>
