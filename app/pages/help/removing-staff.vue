<template>
  <NookScreen title="Removing someone">
    <div class="nook-text">
      <p>This one is for store owners.</p>
      <ol>
        <li>At the top of any page, press <strong>Staff</strong>.</li>
        <li>Find the person's name and press <strong>Remove</strong>.</li>
        <li>Check the name in the question, then press <strong>Remove them</strong>.</li>
      </ol>
      <p>They're signed out right away and can't sign in again. If you need them back, add them again like someone new.</p>
      <p>Owners can't be removed here.</p>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Removing someone" });
</script>
