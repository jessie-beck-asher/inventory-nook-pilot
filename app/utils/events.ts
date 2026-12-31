/**
 * How events are worded, for the Events page and each event's own page. Any file in app/ can use these without importing them.
 */

/**
 * A date and time, such as "Wed, Feb 24, 2027, 7:00 PM", in the time zone where the event happens.
 */
export function eventTime(event: { startsAt: string | null; timeZone: string }) {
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
export function ticketsSold(event: { sold: number; total: number | null }) {
  return event.total === null
    ? `${event.sold} sold`
    : `${event.sold} of ${event.total} sold`;
}

/**
 * Seats left. Tiles use it for their sticker, which only shows when there are none left.
 * null: Square isn't counting seats, so there's nothing to say.
 * Oversold: Square's count goes below zero when more tickets are sold than there are seats.
 */
export function seatsLeft(event: { left: number | null }) {
  if (event.left === null) return "";
  if (event.left < 0) return "Oversold";
  return event.left === 0 ? "Sold out" : `${event.left} left`;
}

/**
 * Whether an event is sold out or oversold. Not when Square isn't counting seats, because then nobody knows.
 */
export function noneLeft(event: { left: number | null }) {
  return event.left !== null && event.left <= 0;
}
