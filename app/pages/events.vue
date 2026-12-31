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
      Couldn't get your events from Square. Wait a minute, then reload the page.
    </p>
    <p v-else-if="!events" role="status">Getting your events from Square...</p>
    <template v-else>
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

        <ul v-else-if="view === 'tiles'" class="nook-grid">
          <li v-for="event in part.events" :key="event.id" class="nook-book">
            <BookCover
              :book="{ coverUrl: event.pictureUrl, stock: event.left }"
              :sticker="left(event)"
              blank="No picture yet"
            />
            <span class="nook-title-book">{{ event.name }}</span>
            <span class="nook-book__facts">{{ when(event) }}</span>
            <span class="nook-book__facts sold">{{ sold(event) }}</span>
          </li>
        </ul>

        <ul v-else class="nook-list">
          <li v-for="event in part.events" :key="event.id" class="nook-row row">
            <BookCover
              :book="{ coverUrl: event.pictureUrl, stock: event.left }"
              blank="No picture yet"
              small
            />
            <div>
              <span class="nook-title-book">{{ event.name }}</span>
              <span class="nook-small">{{ when(event) }}</span>
            </div>
            <span class="nook-number sold">{{ sold(event) }}</span>
            <span
              class="nook-number"
              :class="{ 'nook-status nook-status--out': event.left !== null && event.left <= 0 }"
            >
              {{ left(event) }}
            </span>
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
 */
const { data: events, error } = useFetch("/api/events", {
  lazy: true,
  server: false,
});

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
const parts = computed(() => [
  {
    name: "Upcoming",
    events: events.value?.upcoming ?? [],
    empty: "No upcoming events. New ones are made in Square.",
  },
  {
    name: "Past",
    events: events.value?.past ?? [],
    empty: "No past events yet.",
  },
]);

/**
 * The date and time an event starts, such as "Wed, Feb 24, 2027, 7:00 PM", in the time zone where it happens.
 */
function when(event: { startsAt: string | null; timeZone: string }) {
  if (!event.startsAt) return "No date in Square";
  return new Date(event.startsAt).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: event.timeZone,
  });
}

/**
 * Tickets sold, such as "1 of 10 sold". total is null when Square isn't counting seats.
 */
function sold(event: { sold: number; total: number | null }) {
  return event.total === null
    ? `${event.sold} sold`
    : `${event.sold} of ${event.total} sold`;
}

/**
 * Seats left, for the list. Tiles use it for their sticker, which only shows when there are none left.
 * null: Square isn't counting seats, so there's nothing to say.
 * Oversold: Square's count goes below zero when more tickets are sold than there are seats.
 */
function left(event: { left: number | null }) {
  if (event.left === null) return "";
  if (event.left < 0) return "Oversold";
  return event.left === 0 ? "Full" : `${event.left} left`;
}
</script>

<style scoped>
/**
 * Upcoming and Past. Bigger than other section headings, so they stand out from the event names below them.
 */
.heading {
  font-size: var(--text-open);
  font-weight: 800;
}

/**
 * Tickets sold. The number people look for first, so it's the biggest text on an event.
 */
.sold {
  font-size: 1.0625rem;
  font-weight: 800;
  line-height: 1.3;
}

/**
 * One event in the list. On wide screens, tickets sold gets more room than a book's price does.
 */
@media (min-width: 38.01rem) {
  .row {
    grid-template-columns: var(--cover-row) minmax(0, 1fr) 8rem 90px;
  }
}
</style>
