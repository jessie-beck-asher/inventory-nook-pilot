<template>
  <NookScreen title="Choosing what staff can do">
    <div class="nook-text">
      <p>This one is for store owners. You choose which staff can change books and items.</p>
      <ol>
        <li>Open <strong>Staff</strong> from the menu.</li>
        <li>Find the person's name.</li>
        <li>Switch on <strong>Can edit books and items</strong> to let them make changes. Switch it off to stop them.</li>
      </ol>
      <p>It saves right away. If it was a mistake, press <strong>Undo</strong> at the bottom. Press the X to close that message. They don't need to sign out.</p>
      <h2 class="nook-title-section">If it doesn't work</h2>
      <ul>
        <li><strong>You don't see Staff in the menu:</strong> only owners can. Ask a store owner.</li>
        <li><strong>"Couldn't confirm the change":</strong> it may or may not have saved. The switch shows what's saved now. If the list doesn't load, reload the page to see it.</li>
      </ul>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Choosing what staff can do" });
</script>
