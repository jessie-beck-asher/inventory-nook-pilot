<template>
  <NookScreen title="Looking through your books">
    <div class="nook-text">
      <p>The home page shows every book in your store. Keep scrolling and more will load.</p>
      <ul>
        <li><strong>Covers or List:</strong> Covers shows big pictures. List also shows the ISBN and price. Inventory Nook remembers which one you picked on this device.</li>
        <li><strong>Sort:</strong> pick <strong>Fewest on hand</strong> to put the books you're running out of first.</li>
        <li><strong>Filter:</strong> pick <strong>Out of stock</strong> to see only the books with none left. Pick <strong>All books</strong> to see everything again.</li>
      </ul>
      <h2 class="nook-title-section">If something looks out of date</h2>
      <p>Inventory Nook checks Square for changes when you open the home page, when you come back to it, and every hour while it's open.</p>
      <p>To check right now, reload the page.</p>
      <p>A book Square isn't counting shows as 0 on hand.</p>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Looking through your books" });
</script>
