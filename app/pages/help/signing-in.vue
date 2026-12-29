<template>
  <NookScreen title="Signing in and out">
    <div class="nook-text">
      <p>Every page needs you to be signed in. If you aren't, you'll see the sign-in page first.</p>
      <ol>
        <li>Enter your email and password, then press <strong>Sign in</strong>.</li>
        <li>You'll go to the page you were trying to open.</li>
        <li>When you're done, press <strong>Sign out</strong> at the top of any page. Do this on any shared computer.</li>
      </ol>
      <h2 class="nook-title-section">If it doesn't work</h2>
      <ul>
        <li><strong>"That email and password don't match":</strong> check for typos, then try again.</li>
        <li><strong>"Too many tries":</strong> wait a moment before trying again. This stops strangers from guessing passwords.</li>
        <li><strong>Forgot your password:</strong> press <strong>Forgot password?</strong> on the sign-in page, enter your email, and we'll send you a link to pick a new one. Picking a new password signs you out everywhere else.</li>
      </ul>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: 'Signing in and out' })
</script>
