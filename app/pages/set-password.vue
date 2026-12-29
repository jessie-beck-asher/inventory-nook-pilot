<template>
  <NookScreen title="Pick a password" signed-out>
    <div v-if="done" class="nook-text" role="status">
      <p>Your password is set.</p>
      <div class="nook-button-row">
        <NuxtLink class="nook-button nook-button--main" to="/sign-in">
          Sign in
        </NuxtLink>
      </div>
    </div>
    <form v-else class="nook-form" @submit.prevent="setPassword">
      <div class="nook-field">
        <label class="nook-field__label" for="password">Password</label>
        <input
          id="password"
          v-model="password"
          class="nook-input"
          type="password"
          autocomplete="new-password"
          aria-describedby="password-help"
          minlength="8"
          maxlength="128"
          required
        >
        <p id="password-help" class="nook-field__help">At least 8 characters.</p>
      </div>
      <div class="nook-field">
        <label class="nook-field__label" for="password-again">
          Password again
        </label>
        <input
          id="password-again"
          v-model="passwordAgain"
          class="nook-input"
          type="password"
          autocomplete="new-password"
          required
        >
      </div>
      <p
        v-if="errorMessage"
        class="nook-notice nook-notice--problem"
        role="alert"
      >
        {{ errorMessage }}
      </p>
      <button
        class="nook-button nook-button--main"
        type="submit"
        :disabled="saving"
      >
        {{ saving ? "Saving…" : "Save password" }}
      </button>
    </form>
    <NuxtLink v-if="!done" class="nook-link" to="/forgot-password">
      Get a new link
    </NuxtLink>
  </NookScreen>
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
