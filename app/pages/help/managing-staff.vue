<template>
  <main>
    <h1>Choosing what staff can do</h1>
    <p>This one is for store owners. Everyone who signs in can look at everything. You choose who can make changes.</p>
    <ol>
      <li>On the home page, press <strong>Staff</strong>.</li>
      <li>Find the person's name.</li>
      <li>Check <strong>Can edit books and items</strong> to let them make changes. Uncheck it to stop them.</li>
    </ol>
    <p>It saves right away. They don't need to sign out.</p>
    <h2>If it doesn't work</h2>
    <ul>
      <li><strong>You don't see Staff on the home page:</strong> only owners can. Ask a store owner.</li>
      <li><strong>"Couldn't save the change":</strong> nothing was changed. Wait a minute, then try again.</li>
    </ul>
    <NuxtLink to="/help">Back to Help</NuxtLink>
  </main>
</template>

<script setup lang="ts">
useHead({ title: "Choosing what staff can do" });
</script>
