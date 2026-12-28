<template>
  <main>
    <h1>Help</h1>
    <ul>
      <li><NuxtLink to="/help/getting-help">Getting help</NuxtLink></li>
      <li><NuxtLink to="/help/signing-in">Signing in and out</NuxtLink></li>
      <li><NuxtLink to="/help/connecting-square">Connecting Square</NuxtLink></li>
      <li><NuxtLink to="/help/adding-staff">Adding someone</NuxtLink></li>
      <li><NuxtLink to="/help/managing-staff">Choosing what staff can do</NuxtLink></li>
      <li><NuxtLink to="/help/removing-staff">Removing someone</NuxtLink></li>
    </ul>
    <NuxtLink to="/">Back to home</NuxtLink>
  </main>
</template>

<script setup lang="ts">
useHead({ title: 'Help' })
</script>
