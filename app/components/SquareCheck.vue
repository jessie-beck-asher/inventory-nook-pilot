<template>
  <p v-if="message" class="nook-notice nook-notice--attention" role="status">
    <span>{{ message }}</span>
    <NuxtLink v-if="canConnect" class="nook-link" to="/">
      Go to Home to connect it
    </NuxtLink>
  </p>
</template>

<script setup lang="ts">
/**
 * Keeps a page's numbers matching Square. Put it on any page that shows books. It only shows something when it can't check.
 * reload: What the page does when something changed, such as loading its list again.
 * checking: Whether it's asking Square right now, for a page that wants to say so. The page reads it with v-model.
 * disconnected: Tells the page Square won't let the app in anymore.
 */
const props = defineProps<{ reload: () => Promise<void> }>();
const checking = defineModel<boolean>("checking");
const emit = defineEmits<{ disconnected: [] }>();

/**
 * Who's signed in, saved by app/middleware/auth.global.ts. Only owners can connect Square, so only they get the link.
 */
const user = useState<{ role: string } | null>("user");
const message = ref("");
const canConnect = ref(false);

/**
 * Asks the server to look for changes in Square, and has the page load again if there were any. What's already on the
 * page stays there while it checks.
 * triedAt: When the last check started, whether it worked or not.
 * 409: The store isn't connected.
 */
let triedAt = 0;
async function checkForChanges() {
  if (checking.value) return;
  checking.value = true;
  triedAt = Date.now();
  try {
    const { changed } = await $fetch("/api/book-index/check", {
      method: "POST",
    });
    if (changed) await props.reload();
    message.value = "";
    canConnect.value = false;
  } catch (error) {
    const disconnected = (error as { statusCode?: number }).statusCode === 409;
    canConnect.value = disconnected && user.value?.role === "owner";
    if (canConnect.value) {
      message.value = "Square isn't connected right now.";
    } else if (disconnected) {
      message.value =
        "Square isn't connected right now. Ask a store owner to connect it again.";
    } else {
      message.value =
        "Couldn't check Square for changes, so this might be out of date.";
    }
    if (disconnected) emit("disconnected");
  } finally {
    checking.value = false;
  }
}

/**
 * When to check: as soon as the page shows, every hour while it's open, and when someone comes back to it.
 * hidden: The page is in a tab nobody is looking at. The hourly check skips it, and coming back checks instead.
 * comeBack: Waits at least a minute between checks, so switching back and forth doesn't ask Square every time.
 * visibilitychange, focus: Coming back from another tab, and from another window.
 */
const minute = 60 * 1000;
function comeBack() {
  if (!document.hidden && Date.now() - triedAt >= minute) checkForChanges();
}
onMounted(() => {
  checkForChanges();
  const hourly = setInterval(() => {
    if (!document.hidden) checkForChanges();
  }, 60 * minute);
  document.addEventListener("visibilitychange", comeBack);
  window.addEventListener("focus", comeBack);
  onScopeDispose(() => {
    clearInterval(hourly);
    document.removeEventListener("visibilitychange", comeBack);
    window.removeEventListener("focus", comeBack);
  });
});
</script>
