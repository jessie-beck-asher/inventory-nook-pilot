<template>
  <main>
    <h1>Sign in</h1>
    <form @submit.prevent="signIn">
      <label>
        Email
        <input
          v-model="email"
          type="email"
          autocomplete="username"
          required
        >
      </label>
      <label>
        Password
        <input
          v-model="password"
          type="password"
          autocomplete="current-password"
          required
        >
      </label>
      <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
      <button type="submit" :disabled="signingIn">
        {{ signingIn ? "Signing in…" : "Sign in" }}
      </button>
    </form>
    <NuxtLink to="/forgot-password">Forgot password?</NuxtLink>
  </main>
</template>

<script setup lang="ts">
useHead({ title: "Sign in" });

const route = useRoute();
const email = ref("");
const password = ref("");
const errorMessage = ref("");
const signingIn = ref(false);

/**
 * Signs in, then goes to the page the person was trying to reach.
 * error.status: 401 is a wrong email or password, 429 is too many tries in a few seconds.
 * catch: The request never got an answer, for example the internet dropped. It gets the general message.
 * finally: Turns the button back on whatever happened, so they can try again.
 * redirect: Where they were headed. Only a path on this site is used, so a link can't send them to another site.
 */
async function signIn() {
  errorMessage.value = "";
  signingIn.value = true;
  let error;
  try {
    ({ error } = await authClient.signIn.email({
      email: email.value,
      password: password.value,
    }));
  } catch {
    errorMessage.value = "Something went wrong. Try again in a minute.";
    return;
  } finally {
    signingIn.value = false;
  }

  if (error) {
    if (error.status === 401) {
      errorMessage.value = "That email and password don't match.";
    } else if (error.status === 429) {
      errorMessage.value = "Too many tries. Wait a moment and try again.";
    } else {
      errorMessage.value = "Something went wrong. Try again in a minute.";
    }
    return;
  }

  const redirect = route.query.redirect;
  const isOnThisSite =
    typeof redirect === "string" && /^\/(?![/\\])/.test(redirect);
  await navigateTo(isOnThisSite ? redirect : "/");
}
</script>

<style scoped>
label {
  display: block;
  margin-bottom: 0.75rem;
}
</style>
