<template>
  <NookScreen title="Connecting Square">
    <div class="nook-text">
      <p>This one is for store owners. You'll usually only do it once, and then the button goes away.</p>
      <ol>
        <li>On the home page, press <strong>Connect your Square account</strong>.</li>
        <li>Sign in to Square if it asks, then press <strong>Allow</strong>.</li>
        <li>You'll come back to the home page, and it'll say <strong>Connected to</strong> and your store's name.</li>
        <li>Your books start coming in from Square by themselves. When it's done, the page says how many it found.</li>
      </ol>
      <h2 class="nook-title-section">Getting your books again</h2>
      <p>On the home page, press <strong>Get books from Square</strong>. It replaces Inventory Nook's copy of your books with what's in Square right now. Nothing in Square changes.</p>
      <h2 class="nook-title-section">If a book is missing</h2>
      <p>Inventory Nook knows something is a book by its ISBN. In Square, check that the ISBN is in the item's <strong>GTIN</strong> box and starts with 978 or 979. Archived items are left out too. After fixing it, press <strong>Get books from Square</strong>.</p>
      <h2 class="nook-title-section">If it doesn't work</h2>
      <ul>
        <li><strong>"The request was denied":</strong> Deny was pressed in Square. Start again and press Allow.</li>
        <li><strong>"That took too long":</strong> press <strong>Connect your Square account</strong> to start again.</li>
        <li><strong>"That's a different Square account":</strong> sign out of Square, then connect with the account your store uses.</li>
        <li><strong>"Couldn't reach your store in Square":</strong> Square is slow or down. Wait a minute, then reload the page.</li>
        <li><strong>"Couldn't get your books from Square":</strong> wait a minute, then press <strong>Get books from Square</strong>.</li>
        <li><strong>"Let's connect to Square again":</strong> Square stopped letting Inventory Nook in. Press <strong>Connect your Square account</strong>, using the same account as before. Nothing in your store is lost.</li>
        <li><strong>"Losing its connection to Square":</strong> press <strong>Connect again</strong> in the message, before the date it gives.</li>
      </ul>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Connecting Square" });
</script>
