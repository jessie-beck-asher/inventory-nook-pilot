<template>
  <button class="nook-mode" type="button" :aria-label="name" @click="flip">
    <span
      class="nook-icon"
      :class="isDark ? 'nook-icon--sun' : 'nook-icon--moon'"
    />
    <span class="nook-mode__name">{{ name }}</span>
  </button>
</template>

<script setup lang="ts">
/**
 * The button that switches between light and dark mode. Until someone presses it, the app matches their device.
 * picked: The mode they picked, remembered in a cookie for a year, so the server sends the page in the right colors.
 *   Empty means follow the device.
 * deviceIsDark: What the device is set to. The server can't know, so it starts as light and is read once the page shows.
 *   Only the icon waits for it; the colors follow the device by themselves.
 * name: What pressing the button switches to.
 * data-mode: Tells tokens.css which colors to use when someone picked for themselves.
 */
const picked = useCookie<"light" | "dark" | null>("nook_mode", {
  default: () => null,
  maxAge: 365 * 24 * 60 * 60,
});
const deviceIsDark = useState("deviceIsDark", () => false);
const isDark = computed(() =>
  picked.value ? picked.value === "dark" : deviceIsDark.value,
);
const name = computed(() => (isDark.value ? "Light mode" : "Dark mode"));
useHead({ htmlAttrs: { "data-mode": () => picked.value ?? undefined } });

/**
 * Switches to the other mode. If that's what the device is set to, the cookie is deleted and the app follows the device again.
 */
function flip() {
  const goDark = !isDark.value;
  if (goDark === deviceIsDark.value) picked.value = null;
  else picked.value = goDark ? "dark" : "light";
}

/**
 * Reads the device's setting, and keeps up if it changes, such as a phone that goes dark at night.
 */
onMounted(() => {
  const device = window.matchMedia("(prefers-color-scheme: dark)");
  const read = () => {
    deviceIsDark.value = device.matches;
  };
  read();
  device.addEventListener("change", read);
  onScopeDispose(() => device.removeEventListener("change", read));
});
</script>
