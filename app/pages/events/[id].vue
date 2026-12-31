<template>
  <NookScreen :title="event?.name ?? 'Event'">
    <NuxtLink class="nook-link" to="/events">Back to Events</NuxtLink>

    <p
      v-if="error?.statusCode === 409"
      class="nook-notice nook-notice--attention"
      role="alert"
    >
      Square isn't connected right now. A store owner can connect it from Home.
    </p>
    <p v-else-if="error?.statusCode === 404" class="nook-notice" role="alert">
      This event isn't in Square anymore.
    </p>
    <p v-else-if="error" class="nook-notice nook-notice--problem" role="alert">
      Couldn't get this event from Square. We'll try again in a minute.
    </p>
    <p v-else-if="!event" role="status">Getting this event from Square...</p>

    <template v-else>
      <p
        v-if="outOfDate"
        class="nook-notice nook-notice--attention"
        role="status"
      >
        Couldn't check Square just now, so this might be out of date.
      </p>
      <div class="details">
        <BookCover
          :book="{ coverUrl: event.pictureUrl, stock: null }"
          blank="No picture yet"
        />
        <div class="facts">
          <p class="sold">
            {{ ticketsSold(event) }}
            <span
              class="nook-status"
              :class="{
                'nook-status--out': noneLeft(event),
                'nook-status--strong': noneLeft(event) && !event.isPast,
              }"
            >
              {{ seatsLeft(event) }}
            </span>
          </p>
          <p>
            {{ eventTime(event) }}<template v-if="endTime"> to {{ endTime }}</template>
          </p>
          <p v-if="event.place">{{ event.place }}</p>
          <p v-if="event.description" class="description">
            {{ event.description }}
          </p>
        </div>
      </div>

      <section class="nook-section">
        <h2 class="nook-title-section">Who bought tickets</h2>
        <p v-if="event.buyers.length === 0">
          {{
            event.sold > 0
              ? "Square doesn't say who bought these tickets."
              : "No tickets sold yet."
          }}
        </p>
        <ul v-else class="nook-queue">
          <li v-for="buyer in event.buyers" :key="buyer.orderId" class="buyer">
            <div>
              <span class="nook-title-book">
                {{ buyer.name ?? "No name in Square" }}
              </span>
              <span v-if="buyer.email" class="nook-small">{{ buyer.email }}</span>
            </div>
            <div class="bought">
              <span class="nook-title-book">
                {{ buyer.tickets }} {{ buyer.tickets === 1 ? "ticket" : "tickets" }}
              </span>
              <span v-if="buyer.boughtAt" class="nook-small">
                Bought {{ day(buyer.boughtAt) }}
              </span>
            </div>
          </li>
        </ul>
      </section>
    </template>
  </NookScreen>
</template>

<script setup lang="ts">
/**
 * One event: its details, then who bought tickets. Straight from Square, so names and emails are never saved.
 * Loads in the browser after the page shows, so a slow answer can't hold up the page.
 */
const { id } = useRoute().params;
const load = () => $fetch(`/api/events/${id}`);
const event = ref<Awaited<ReturnType<typeof load>>>();
const { error, outOfDate } = useEventData(event, load);
useHead({ title: () => event.value?.name ?? "Event" });

/**
 * When the event ends, such as "9:00 PM". Has the date too if it ends on another day.
 */
const endTime = computed(() => {
  if (!event.value?.startsAt || !event.value.endsAt) return "";
  const { startsAt, endsAt, timeZone } = event.value;
  if (day(startsAt) !== day(endsAt)) {
    return eventTime({ startsAt: endsAt, timeZone });
  }
  return new Date(endsAt).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });
});

/**
 * A short date, such as "Feb 3, 2027", in the event's time zone.
 */
function day(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: event.value?.timeZone,
  });
}
</script>

<style scoped>
/**
 * The picture beside the facts. sold: The biggest text, the same as on the Events page. pre-line keeps the description's
 * line breaks.
 */
.details {
  display: grid;
  grid-template-columns: min(180px, 32%) minmax(0, 1fr);
  align-items: start;
  gap: var(--space-5);
}

.facts {
  display: grid;
  gap: var(--space-2);
  max-width: 40rem;
}

.facts p {
  margin: 0;
}

.sold {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-3);
  font-size: var(--text-open);
  font-weight: 800;
}

.sold .nook-status {
  font-size: var(--text-body);
}

.description {
  white-space: pre-line;
}

/**
 * One order: who bought it on the left, how many tickets on the right.
 */
.buyer {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) 6px;
}

.bought {
  flex: none;
  text-align: right;
}
</style>
