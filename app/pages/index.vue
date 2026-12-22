<template>
  <main>
    <h1>Inventory Nook</h1>
    <NuxtLink to="/help">Help</NuxtLink>
    <button type="button" @click="signOut">Sign out</button>
  </main>
</template>

<script setup lang="ts">
useHead({ title: 'Inventory Nook' })

/**
 * Signs out, then goes to the sign-in page.
 */
async function signOut() {
  await authClient.signOut()
  await navigateTo('/sign-in')
}
</script>
