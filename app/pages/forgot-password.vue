<template>
  <NookScreen title="Forgot password" signed-out>
    <div v-if="done" class="nook-text" role="status">
      <p>
        If that email has an account, we sent it a link to pick a new password.
        If it doesn't come in a few minutes, check your spam folder or try again.
      </p>
    </div>
    <form v-else class="nook-form" @submit.prevent="requestLink">
      <div class="nook-field">
        <label class="nook-field__label" for="email">Email</label>
        <input
          id="email"
          v-model="email"
          class="nook-input"
          type="email"
          autocomplete="username"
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
        :disabled="sending"
      >
        {{ sending ? "Sending…" : "Email me a link" }}
      </button>
    </form>
    <NuxtLink class="nook-link" to="/sign-in">Back to sign in</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Forgot password" });

const email = ref("");
const errorMessage = ref("");
const sending = ref(false);
const done = ref(false);

/**
 * Asks for a new link. This page opens without signing in, so the message is the same whether or not the email has
 * an account. Otherwise a stranger could use it to find out who works here.
 * error.status: 429 is too many tries in a minute.
 * catch: The request never got an answer, for example the internet dropped.
 */
async function requestLink() {
  errorMessage.value = "";
  sending.value = true;
  const result = await authClient
    .requestPasswordReset({ email: email.value })
    .catch(() => null);
  if (result && !result.error) {
    done.value = true;
  } else if (result?.error?.status === 429) {
    errorMessage.value = "Too many tries. Wait a minute and try again.";
  } else {
    errorMessage.value = "Something went wrong. Try again in a minute.";
  }
  sending.value = false;
}
</script>
