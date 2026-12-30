<template>
  <NookScreen title="Removing someone">
    <div class="nook-text">
      <p>This one is for store owners.</p>
      <ol>
        <li>Open <strong>Staff</strong> from the menu.</li>
        <li>Find the person and press the arrow on the right of their name.</li>
        <li>Press <strong>Remove</strong> and their name.</li>
        <li>Check the name in the question, then press <strong>Remove them</strong>.</li>
      </ol>
      <p>They're signed out right away and can't sign in again. If you need them back, add them again like someone new.</p>
      <p>The list only shows staff, so owners can't be removed here.</p>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Removing someone" });
</script>
