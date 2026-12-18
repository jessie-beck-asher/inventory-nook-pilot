<script setup lang="ts">
// appUrl is private, so only the server can read it.
// useState reads it once on the server and sends that one value to the browser with the page.
const appUrl = useState('appUrl', () => useRuntimeConfig().appUrl)
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <main>
      <h1>Inventory Nook</h1>
      <p v-if="appUrl">Running at {{ appUrl }}</p>
      <p v-else>NUXT_APP_URL isn't set.</p>
    </main>
  </div>
</template>
