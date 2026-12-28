<template>
  <main>
    <h1>Removing someone</h1>
    <p>This one is for store owners.</p>
    <ol>
      <li>On the home page, press <strong>Staff</strong>.</li>
      <li>Find the person's name and press <strong>Remove</strong>.</li>
      <li>Check the name in the question, then press <strong>OK</strong>.</li>
    </ol>
    <p>They're signed out right away and can't sign in again. If you need them back, add them again like someone new.</p>
    <p>Owners can't be removed here.</p>
    <NuxtLink to="/help">Back to Help</NuxtLink>
  </main>
</template>

<script setup lang="ts">
useHead({ title: "Removing someone" });
</script>
