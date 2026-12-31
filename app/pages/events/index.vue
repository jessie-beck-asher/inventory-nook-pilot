<template>
  <NookScreen title="Events">
    <p
      v-if="error?.statusCode === 409"
      class="nook-notice nook-notice--attention"
      role="alert"
    >
      Square isn't connected right now. A store owner can connect it from Home.
    </p>
    <p v-else-if="error" class="nook-notice nook-notice--problem" role="alert">
      Couldn't get your events from Square. We'll try again in a minute.
    </p>
    <p v-else-if="!events" role="status">Getting your events from Square...</p>
    <template v-else>
      <p
        v-if="outOfDate"
        class="nook-notice nook-notice--attention"
        role="status"
      >
        Couldn't check Square just now, so this might be out of date.
      </p>
      <div class="nook-bar">
        <p>{{ count }} {{ count === 1 ? "event" : "events" }}</p>
        <div class="nook-pick" role="group" aria-label="Show as">
          <button
            type="button"
            :aria-pressed="view === 'tiles'"
            @click="view = 'tiles'"
          >
            Tiles
          </button>
          <button
            type="button"
            :aria-pressed="view === 'list'"
            @click="view = 'list'"
          >
            List
          </button>
        </div>
      </div>

      <section v-for="part in parts" :key="part.name" class="nook-section">
        <h2 class="nook-title-section heading">{{ part.name }}</h2>
        <p v-if="part.events.length === 0">{{ part.empty }}</p>

        <ul v-else-if="view === 'tiles'" class="tiles">
          <li v-for="event in part.events" :key="event.id" class="tile event">
            <div class="tile__top">
              <h3 class="tile__name">{{ event.name }}</h3>
              <EventStatus :event="event" :past="part.past" />
            </div>
            <p class="tile__sold">{{ ticketsSold(event) }}</p>
            <p class="nook-small">{{ eventTime(event) }}</p>
            <NuxtLink
              class="tile__link open"
              :to="`/events/${event.id}`"
              :aria-label="`View event details: ${event.name}`"
            >
              View event details
            </NuxtLink>
          </li>
        </ul>

        <ul v-else class="nook-list">
          <li v-for="event in part.events" :key="event.id" class="nook-row row event">
            <BookCover
              :book="{ coverUrl: event.pictureUrl, stock: event.left }"
              blank="No picture yet"
              small
            />
            <div>
              <NuxtLink class="nook-title-book open" :to="`/events/${event.id}`">
                {{ event.name }}
              </NuxtLink>
              <span class="nook-small">{{ eventTime(event) }}</span>
            </div>
            <span class="nook-number sold">{{ ticketsSold(event) }}</span>
            <EventStatus :event="event" :past="part.past" class="status" />
          </li>
        </ul>
      </section>
    </template>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Events" });

/**
 * The store's events, straight from Square. Loads in the browser after the page shows, so a slow answer can't hold up the page.
 * useState: Remembers the list while the app is open, so coming back to this page shows it right away.
 * id: Each person has their own, so if someone else signs in on this browser, they never see the last person's list.
 */
const user = useState<{ id: string } | null>("user");
const load = () => $fetch("/api/events");
const events = useState<Awaited<ReturnType<typeof load>> | undefined>(
  `events-${user.value?.id}`,
);
const { error, outOfDate } = useEventData(events, load);

/**
 * view: Remembered in a cookie for a year, separately from the one on Books.
 */
const view = useCookie<"tiles" | "list">("nook_events_view", {
  default: () => "tiles",
  maxAge: 365 * 24 * 60 * 60,
});

const count = computed(
  () => (events.value?.upcoming.length ?? 0) + (events.value?.past.length ?? 0),
);

/**
 * past: Turns the status label gray.
 */
const parts = computed(() => [
  {
    name: "Upcoming",
    past: false,
    events: events.value?.upcoming ?? [],
    empty: "No upcoming events. New ones are made in Square.",
  },
  {
    name: "Past",
    past: true,
    events: events.value?.past ?? [],
    empty: "No past events yet.",
  },
]);
</script>

<style scoped>
/**
 * Upcoming and Past. Bigger than other section headings, so they stand out from the event names below them.
 */
.heading {
  font-size: var(--text-open);
  font-weight: 700;
}

/**
 * One event as a tile: its name and status, tickets sold, the date, then the link at the bottom.
 * tiles: As many across as fit, at least 17rem wide each.
 * tile__link: Pushed to the bottom, so the links line up when names take a different number of lines.
 */
.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.tile {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4) 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
}

.tile:hover {
  border-color: var(--edge);
}

.tile p {
  margin: 0;
}

.tile__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.tile__name {
  margin: 0;
  font-size: var(--text-body);
  font-weight: 700;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.tile__sold {
  font-size: 1.625rem;
  font-weight: 700;
  line-height: 1.2;
}

.tile__link {
  margin-top: auto;
  padding-top: var(--space-4);
  color: var(--main);
  font-weight: 700;
  text-decoration: none;
}

.tile:hover .tile__link {
  text-decoration: underline;
  text-underline-offset: 3px;
}

/**
 * open: The link to an event's page. ::after stretches it over the whole tile or row, so all of it can be pressed.
 */
.event {
  position: relative;
}

.open::after {
  content: "";
  position: absolute;
  inset: 0;
}

/**
 * Tickets sold, in the list. The number people look for first, so it's the biggest text in a row.
 */
.sold {
  font-size: 1.0625rem;
  font-weight: 700;
  line-height: 1.3;
}

/**
 * One event in the list. On wide screens, tickets sold gets more room than a book's price does.
 * status: The label, lined up on the right.
 */
.status {
  justify-self: end;
}

@media (min-width: 38.01rem) {
  .row {
    grid-template-columns: var(--cover-row) minmax(0, 1fr) 8rem 90px;
  }
}
</style>
