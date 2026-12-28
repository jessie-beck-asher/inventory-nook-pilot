<template>
  <main>
    <h1>Connecting Square</h1>
    <p>This one is for store owners. It only needs doing once.</p>
    <ol>
      <li>On the home page, press <strong>Square</strong>.</li>
      <li>Press <strong>Connect your Square account</strong>.</li>
      <li>Sign in to Square if it asks, then press <strong>Allow</strong>.</li>
      <li>You'll come back here, and it'll say <strong>Connected to</strong> and your store's name.</li>
    </ol>
    <h2>If it doesn't work</h2>
    <ul>
      <li><strong>"The request was denied":</strong> Deny was pressed in Square. Start again and press Allow.</li>
      <li><strong>"That took too long":</strong> press <strong>Connect your Square account</strong> to start again.</li>
      <li><strong>"That's a different Square account":</strong> sign out of Square, then connect with the account your store uses.</li>
      <li><strong>"Couldn't reach your store in Square":</strong> wait a minute and reload the page. If it keeps happening, press <strong>Connect again</strong>.</li>
    </ul>
    <NuxtLink to="/help">Back to Help</NuxtLink>
  </main>
</template>

<script setup lang="ts">
useHead({ title: "Connecting Square" });
</script>
