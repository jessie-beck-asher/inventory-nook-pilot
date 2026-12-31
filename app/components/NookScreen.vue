<template>
  <div>
    <header class="nook-top">
      <div class="nook-top__inner">
        <div v-if="signedOut" class="nook-nav">
          <p class="nook-nav__name">Inventory Nook</p>
          <NookMode />
        </div>
        <nav v-else class="nook-nav" aria-label="Main">
          <p class="nook-nav__name">Inventory Nook</p>
          <button
            class="nook-nav__open"
            type="button"
            popovertarget="menu"
          >
            Menu
            <span class="nook-bars" />
          </button>
          <div id="menu" ref="menu" class="nook-nav__menu" popover>
            <ul @click="menu?.hidePopover()">
              <li v-for="link in links" :key="link.to">
                <NuxtLink
                  :to="link.to"
                  :aria-current="isOpen(link.to) ? 'page' : undefined"
                >
                  {{ link.name }}
                </NuxtLink>
              </li>
            </ul>
            <button type="button" @click="signOut">Sign out</button>
            <NookMode />
          </div>
        </nav>
        <div
          class="nook-top__title"
          :class="{ 'nook-top__title--in-menu': titleInMenu }"
        >
          <h1 class="nook-title-page">{{ title }}</h1>
        </div>
      </div>
    </header>
    <main class="nook-screen">
      <p
        v-if="signOutError"
        class="nook-notice nook-notice--problem"
        role="alert"
      >
        {{ signOutError }}
      </p>
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
/**
 * The frame around every page: the band with the menu and title, then the white page below it.
 * title: The page's title, shown in the band.
 * signedOut: Leaves out the menu, for the pages people open before they can sign in.
 */
const props = defineProps<{ title: string; signedOut?: boolean }>();

/**
 * Who's signed in, saved by app/middleware/auth.global.ts. Only used to hide links; the server does the real check.
 */
const user = useState<{ role: string } | null>("user");

/**
 * The menu. Staff and Settings only show for owners.
 * popover: On phones, the browser opens and closes it from the menu button, and closes it on Escape or a tap outside.
 *   Wider screens always show it, so nook.css ignores the popover there.
 * hidePopover: Closes it after picking a link, for when someone picks the page they're already on.
 */
const menu = useTemplateRef<HTMLElement>("menu");
const links = computed(() => [
  { name: "Home", to: "/" },
  { name: "Books", to: "/books" },
  { name: "Bookish", to: "/bookish" },
  { name: "Events", to: "/events" },
  ...(user.value?.role === "owner"
    ? [
        { name: "Staff", to: "/staff" },
        { name: "Settings", to: "/settings" },
      ]
    : []),
  { name: "Help", to: "/help" },
]);

const route = useRoute();

/**
 * Says if a menu link is the page someone is on. Help stays marked while they read one of the help pages.
 * to: Where the link goes. Every address starts with /, so home has to match exactly.
 */
function isOpen(to: string) {
  return to === "/" ? route.path === "/" : route.path.startsWith(to);
}

/**
 * Whether the highlighted menu link already says the page's title. Wide screens leave the title out then. A help article
 * or "Let's connect to Square" isn't in the menu, so those keep theirs.
 */
const titleInMenu = computed(() =>
  links.value.some(
    (link) => link.to === route.path && props.title.startsWith(link.name),
  ),
);

const signOutError = ref("");

/**
 * Signs out, then goes to the sign-in page. If it didn't work, says so and stays here.
 * catch: A request that never got an answer, for example when the internet drops, counts as not working.
 */
async function signOut() {
  signOutError.value = "";
  const result = await authClient.signOut().catch(() => null);
  if (result && !result.error) {
    await navigateTo("/sign-in");
    return;
  }
  menu.value?.hidePopover();
  signOutError.value = "Couldn't sign out. Try again in a minute.";
}
</script>
