<template>
  <NookScreen title="Adding someone">
    <div class="nook-text">
      <p>This one is for store owners.</p>
      <ol>
        <li>Open <strong>Staff</strong> from the menu.</li>
        <li>Under <strong>Add team member</strong>, enter their name and email, then press <strong>Add</strong>.</li>
        <li>We email them a link. They open it, pick a password, then sign in with their email.</li>
      </ol>
      <p>The link works once, within {{ settings.linkDays }} days. New people can't change books and items until you <NuxtLink class="nook-link" to="/help/managing-staff">switch that on</NuxtLink>.</p>
      <h2 class="nook-title-section">If it doesn't work</h2>
      <ul>
        <li><strong>The email didn't come:</strong> ask them to check their spam folder. If their email is wrong in the list, <NuxtLink class="nook-link" to="/help/removing-staff">remove them</NuxtLink> and add them again.</li>
        <li><strong>"Couldn't send the email":</strong> nobody was added. Check the address, then try again.</li>
        <li><strong>"That email already has an account":</strong> they were already added. Check the list on the Staff page.</li>
        <li><strong>"This link is too old or was already used":</strong> they can press <strong>Forgot password?</strong> on the sign-in page to get a new one.</li>
      </ul>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
import { settings } from "../../../shared/settings";

useHead({ title: "Adding someone" });
</script>
