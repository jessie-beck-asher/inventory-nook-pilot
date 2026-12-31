<template>
  <NookScreen title="Light and dark mode">
    <div class="nook-text">
      <p>Inventory Nook starts out matching your computer or phone. You can switch it any time.</p>
      <ul>
        <li><strong>On a computer:</strong> press the moon or sun at the top right.</li>
        <li><strong>On a phone:</strong> open <strong>Menu</strong>, then press <strong>Dark mode</strong> or <strong>Light mode</strong>.</li>
      </ul>
      <p>Inventory Nook remembers what you picked on this device. Other devices keep their own. Switch back, and it matches your device again.</p>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Light and dark mode" });
</script>
