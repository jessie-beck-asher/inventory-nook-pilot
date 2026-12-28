<template>
  <main>
    <h1>Inventory Nook</h1>
    <NuxtLink v-if="user?.role === 'owner'" to="/staff">Staff</NuxtLink>
    <NuxtLink v-if="user?.role === 'owner'" to="/square">Square</NuxtLink>
    <NuxtLink to="/help">Help</NuxtLink>
    <button type="button" @click="signOut">Sign out</button>
    <p v-if="signOutError" role="alert">{{ signOutError }}</p>
  </main>
</template>

<script setup lang="ts">
useHead({ title: 'Inventory Nook' })

/**
 * Who's signed in, saved by app/middleware/auth.global.ts. Only used to hide links; the server does the real check.
 */
const user = useState<{ role: string } | null>('user')

const signOutError = ref('')

/**
 * Signs out, then goes to the sign-in page. If it didn't work, says so and stays here.
 * catch: A request that never got an answer, for example when the internet drops, counts as not working.
 */
async function signOut() {
  signOutError.value = ''
  const result = await authClient.signOut().catch(() => null)
  if (result && !result.error) {
    await navigateTo('/sign-in')
    return
  }
  signOutError.value = "Couldn't sign out. Try again in a minute."
}
</script>
