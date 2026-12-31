<template>
  <NookScreen title="Help documentation">
    <ul class="nook-queue">
      <li><NuxtLink class="nook-title-book" to="/help/getting-help">Getting help</NuxtLink></li>
      <li><NuxtLink class="nook-title-book" to="/help/signing-in">Signing in and out</NuxtLink></li>
      <li><NuxtLink class="nook-title-book" to="/help/light-and-dark">Light and dark mode</NuxtLink></li>
      <li><NuxtLink class="nook-title-book" to="/help/finding-books">Looking through your books</NuxtLink></li>
      <li><NuxtLink class="nook-title-book" to="/help/viewing-book-clubs">Viewing your book clubs</NuxtLink></li>
      <li><NuxtLink class="nook-title-book" to="/help/connecting-square">Connecting Square</NuxtLink></li>
      <li><NuxtLink class="nook-title-book" to="/help/adding-staff">Adding someone</NuxtLink></li>
      <li><NuxtLink class="nook-title-book" to="/help/managing-staff">Choosing what staff can do</NuxtLink></li>
      <li><NuxtLink class="nook-title-book" to="/help/removing-staff">Removing someone</NuxtLink></li>
    </ul>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: 'Help' })
</script>
