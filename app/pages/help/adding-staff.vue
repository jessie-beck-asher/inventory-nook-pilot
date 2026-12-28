<template>
  <main>
    <h1>Adding someone</h1>
    <p>This one is for store owners.</p>
    <ol>
      <li>On the home page, press <strong>Staff</strong>.</li>
      <li>Under <strong>Add someone</strong>, enter their name and email, then press <strong>Add and email them</strong>.</li>
      <li>They get an email with a link. They open it, pick a password, then sign in with their email.</li>
    </ol>
    <p>The link works once, within {{ settings.linkDays }} days. New people can't change books and items until you <NuxtLink to="/help/managing-staff">switch that on</NuxtLink>.</p>
    <h2>If it doesn't work</h2>
    <ul>
      <li><strong>The email didn't come:</strong> ask them to check their spam folder, and check that their email is right in the list.</li>
      <li><strong>"Couldn't send the email":</strong> nobody was added. Check the address, then try again.</li>
      <li><strong>"That email already has an account":</strong> they were already added. Check the list on the Staff page.</li>
      <li><strong>"This link is too old or was already used":</strong> if they already picked a password, they can sign in with it.</li>
    </ul>
    <NuxtLink to="/help">Back to Help</NuxtLink>
  </main>
</template>

<script setup lang="ts">
import { settings } from "../../../shared/settings";

useHead({ title: "Adding someone" });
</script>
