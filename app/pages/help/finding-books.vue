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
      <p>Opening the home page checks Square for changes, and the list updates a moment later. If it's been open for a while, reload the page to check again.</p>
      <p>If a book still looks wrong, a store owner can press <strong>Get books from Square</strong> to bring them all in again.</p>
      <p>A book Square isn't counting shows as 0 on hand.</p>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Looking through your books" });
</script>
