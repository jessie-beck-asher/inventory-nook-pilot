<template>
  <NookScreen title="Looking through your books">
    <div class="nook-text">
      <p><strong>Books</strong> in the menu shows every book in your store. Keep scrolling and more will load.</p>
      <ul>
        <li><strong>Search:</strong> type part of a title, author, ISBN or SKU, in any order. The books change as you type. A barcode scanner works too: click in the box, then scan.</li>
        <li><strong>Covers or List:</strong> Covers shows big pictures. List also shows the ISBN and price. Inventory Nook remembers which one you picked on this device.</li>
        <li><strong>Sort:</strong> by title, A to Z or Z to A.</li>
        <li><strong>Filter:</strong> pick <strong>Out of stock</strong> to see only the books with none left. Pick <strong>All books</strong> to see everything again.</li>
      </ul>
      <h2 class="nook-title-section">Looking at one book</h2>
      <p>Click a book to see its title, categories, ISBN, price, description and how many are on hand. It comes straight from Square each time you open it.</p>
      <h2 class="nook-title-section">If something looks out of date</h2>
      <p>Inventory Nook checks Square for changes when you open Home or Books, when you come back to them, and every hour while they're open.</p>
      <p>To check right now, reload the page.</p>
      <p>A book Square isn't counting shows as 0 on hand.</p>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Looking through your books" });
</script>
