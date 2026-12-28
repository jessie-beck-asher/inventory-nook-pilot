<template>
  <main>
    <h1>Square</h1>
    <p v-if="error?.statusCode === 403">
      You don't have access to this. Ask a store owner.
    </p>
    <template v-else>
      <p v-if="message" role="alert">{{ message }}</p>
      <template v-if="error?.statusCode === 409">
        <p role="alert">
          Square needs to be connected again. Until then, Inventory Nook can't
          see your store.
        </p>
        <NuxtLink to="/api/square/connect" external>
          Connect your Square account
        </NuxtLink>
      </template>
      <p v-else-if="error" role="alert">
        Couldn't reach your store in Square. Try again in a minute.
      </p>
      <template v-else-if="connection?.connected">
        <p>Connected to {{ connection.name || "Square" }}.</p>
        <NuxtLink to="/api/square/connect" external>Connect again</NuxtLink>
      </template>
      <template v-else>
        <p>
          Inventory Nook needs your permission to see your store in Square.
          You'll go to Square to allow it, then come back here.
        </p>
        <NuxtLink to="/api/square/connect" external>
          Connect your Square account
        </NuxtLink>
      </template>
    </template>
    <p><NuxtLink to="/">Back to home</NuxtLink></p>
  </main>
</template>

<script setup lang="ts">
useHead({ title: "Square" });

/**
 * What to say after a trip to Square that didn't work. The words come from server/api/square/callback.get.ts.
 * A trip that worked has no message, because the page already says it's connected.
 */
const messages: Record<string, string> = {
  denied: "Square wasn't connected, because the request was denied.",
  expired: "That took too long or was already used. Try connecting again.",
  different:
    "That's a different Square account from the one this store uses. Nothing was changed.",
  failed: "Something went wrong with Square. Try connecting again in a minute.",
};
const message = messages[String(useRoute().query.result)];

const { data: connection, error } = await useFetch("/api/square/connection");
</script>
