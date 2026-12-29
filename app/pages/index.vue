<template>
  <main>
    <h1>Inventory Nook</h1>
    <p v-if="runsOutOn" role="alert">
      <template v-if="hasRunOut">
        Inventory Nook lost its connection to Square. Connect again
      </template>
      <template v-else>
        Inventory Nook is losing its connection to Square. Connect again before
        {{ runsOutOn }}
      </template>
      on the <NuxtLink to="/square">Square page</NuxtLink>.
    </p>
    <NuxtLink v-if="user?.role === 'owner'" to="/staff">Staff</NuxtLink>
    <NuxtLink v-if="user?.role === 'owner'" to="/square">Square</NuxtLink>
    <NuxtLink to="/help">Help</NuxtLink>
    <button type="button" @click="signOut">Sign out</button>
    <p v-if="signOutError" role="alert">{{ signOutError }}</p>
  </main>
</template>

<script setup lang="ts">
useHead({ title: 'Inventory Nook' })

/**
 * Who's signed in, saved by app/middleware/auth.global.ts. Only used to hide links; the server does the real check.
 */
const user = useState<{ role: string } | null>('user')

/**
 * Warns owners when the Square connection is about to run out. Only owners ask, because the server turns staff away.
 * lazy, server: Checked in the browser after the page shows, so a slow answer from Square can't hold up the page.
 * runsOutOn: The date, such as "January 20". Empty when there's nothing to warn about, or if checking didn't work.
 * hasRunOut: The date has already passed.
 * timeZone: Fixed, so the server and the browser always write the same date.
 */
const { data: expiry } = useFetch('/api/square/expiry', {
  immediate: user.value?.role === 'owner',
  lazy: true,
  server: false,
})
const runsOutOn = computed(() =>
  expiry.value?.runsOutAt
    ? new Date(expiry.value.runsOutAt).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      })
    : '',
)

const hasRunOut = computed(
  () => new Date(expiry.value?.runsOutAt ?? Infinity).getTime() < Date.now(),
)

const signOutError = ref('')

/**
 * Signs out, then goes to the sign-in page. If it didn't work, says so and stays here.
 * catch: A request that never got an answer, for example when the internet drops, counts as not working.
 */
async function signOut() {
  signOutError.value = ''
  const result = await authClient.signOut().catch(() => null)
  if (result && !result.error) {
    await navigateTo('/sign-in')
    return
  }
  signOutError.value = "Couldn't sign out. Try again in a minute."
}
</script>
