/**
 * Turns what Square sends into our events. Plain functions with no Nuxt in them, so they can be tested on their own.
 */

/**
 * The parts of a Square event we read. Square sends more.
 * event: When it is. Square's docs don't list this part, so it might be missing.
 * image_ids: Its pictures, main one first.
 * variations: Its tickets. Usually one kind, but there can be more, such as a ticket with and without the book.
 */
export type SquareEvent = {
  id: string;
  item_data?: {
    name?: string;
    image_ids?: string[];
    event?: {
      start_at?: string;
      end_at?: string;
      event_location_time_zone?: string;
    };
    variations?: { id: string }[];
  };
};

/**
 * One change to a stock count, such as a sale. from_state and to_state say what the tickets were, and what they became.
 */
export type StockChange = {
  adjustment?: {
    catalog_object_id?: string;
    from_state?: string;
    to_state?: string;
    quantity?: string;
  };
};

/**
 * Adds up how many of each ticket were sold, by variation ID.
 * from_state: A ticket that goes from sold back to something else was returned, so it comes off again.
 */
export function countSold(changes: StockChange[]) {
  const sold = new Map<string, number>();
  for (const { adjustment } of changes) {
    const id = adjustment?.catalog_object_id;
    if (!id) continue;
    const quantity = Number(adjustment.quantity);
    const before = sold.get(id) ?? 0;
    if (adjustment.to_state === "SOLD") sold.set(id, before + quantity);
    if (adjustment.from_state === "SOLD") sold.set(id, before - quantity);
  }
  return sold;
}

/**
 * Turns one Square event into what the Events page shows.
 * stock, sold: Seats left and tickets sold, by variation ID. Added up when there's more than one kind of ticket.
 * pictures: Every picture's address, by its Square ID.
 * left, total: Null when Square isn't counting seats, so the page doesn't call it full.
 * timeZone: Where the event is, so its time is right wherever someone looks at it.
 */
export function toEvent(
  item: SquareEvent,
  stock: Map<string, number>,
  sold: Map<string, number>,
  pictures: Map<string, string>,
) {
  const details = item.item_data;
  const ids = details?.variations?.map(({ id }) => id) ?? [];
  const add = (counts: Map<string, number>) =>
    ids.reduce((sum, id) => sum + (counts.get(id) ?? 0), 0);
  const left = ids.some((id) => stock.has(id)) ? add(stock) : null;
  return {
    id: item.id,
    name: details?.name ?? "",
    pictureUrl: pictures.get(details?.image_ids?.[0] ?? "") ?? null,
    startsAt: details?.event?.start_at ?? null,
    endsAt: details?.event?.end_at ?? null,
    timeZone: details?.event?.event_location_time_zone ?? "UTC",
    sold: add(sold),
    left,
    total: left === null ? null : add(sold) + left,
  };
}

type StoreEvent = ReturnType<typeof toEvent>;

/**
 * Splits events into upcoming, soonest first, and past, most recent first.
 * An event is past once it ends. One without a date stays in upcoming, at the end, so it doesn't go missing.
 */
export function splitEvents(events: StoreEvent[], now: number) {
  const starts = ({ startsAt }: StoreEvent) =>
    startsAt ? Date.parse(startsAt) : Number.MAX_SAFE_INTEGER;
  const isPast = ({ startsAt, endsAt }: StoreEvent) => {
    const end = endsAt ?? startsAt;
    return end !== null && Date.parse(end) < now;
  };
  return {
    upcoming: events
      .filter((event) => !isPast(event))
      .sort((a, b) => starts(a) - starts(b)),
    past: events.filter(isPast).sort((a, b) => starts(b) - starts(a)),
  };
}
