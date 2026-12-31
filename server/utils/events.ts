/**
 * Turns what Square sends into our events. Plain functions with no Nuxt in them, so they can be tested on their own.
 */

/**
 * The parts of a Square event we read. Square sends more.
 * event: When and where it is. Square's docs don't list this part, so it might be missing.
 * image_ids: Its pictures, main one first.
 * variations: Its tickets. Usually one kind, but there can be more, such as a ticket with and without the book.
 */
export type SquareEvent = {
  id: string;
  is_deleted?: boolean;
  item_data?: {
    name?: string;
    product_type?: string;
    description_plaintext?: string;
    image_ids?: string[];
    event?: {
      start_at?: string;
      end_at?: string;
      event_location_time_zone?: string;
      event_location_name?: string;
    };
    variations?: { id: string }[];
  };
};

/**
 * One change to a stock count, such as a sale. from_state and to_state say what the tickets were, and what they became.
 * transaction_id: The order that caused it.
 */
export type StockChange = {
  adjustment?: {
    catalog_object_id?: string;
    from_state?: string;
    to_state?: string;
    quantity?: string;
    transaction_id?: string;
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

/**
 * An event is past once it ends. One without a date is never past, so it doesn't go missing.
 */
export function isPast(
  { startsAt, endsAt }: Pick<StoreEvent, "startsAt" | "endsAt">,
  now: number,
) {
  const end = endsAt ?? startsAt;
  return end !== null && Date.parse(end) < now;
}

type StoreEvent = ReturnType<typeof toEvent>;

/**
 * Splits events into upcoming, soonest first, and past, most recent first.
 * One without a date goes at the end of upcoming.
 */
export function splitEvents(events: StoreEvent[], now: number) {
  const starts = ({ startsAt }: StoreEvent) =>
    startsAt ? Date.parse(startsAt) : Number.MAX_SAFE_INTEGER;
  return {
    upcoming: events
      .filter((event) => !isPast(event, now))
      .sort((a, b) => starts(a) - starts(b)),
    past: events
      .filter((event) => isPast(event, now))
      .sort((a, b) => starts(b) - starts(a)),
  };
}

/**
 * The parts of a Square order we read. Square sends more.
 * returns: Only on the order Square makes for a refund. Says which order was refunded.
 * tenders: How it was paid. Older ones have no payment_id, and their own ID is the payment's.
 */
export type SquareOrder = {
  id: string;
  created_at?: string;
  customer_id?: string;
  returns?: { source_order_id?: string }[];
  tenders?: { id: string; payment_id?: string; customer_id?: string }[];
};

/**
 * Works out how many tickets each order still has, by order ID. Orders with none left, because they were refunded, are left out.
 * from: Where a returned ticket comes off. Square may file it under the refund's own order, so this finds the first one.
 */
export function countByOrder(changes: StockChange[], orders: SquareOrder[]) {
  const tickets = new Map<string, number>();
  const refunded = new Map(
    orders.map(({ id, returns }) => [id, returns?.[0]?.source_order_id]),
  );
  for (const { adjustment } of changes) {
    const id = adjustment?.transaction_id;
    if (!id) continue;
    const quantity = Number(adjustment.quantity);
    const from = refunded.get(id) ?? id;
    if (adjustment.to_state === "SOLD") {
      tickets.set(id, (tickets.get(id) ?? 0) + quantity);
    }
    if (adjustment.from_state === "SOLD") {
      tickets.set(from, (tickets.get(from) ?? 0) - quantity);
    }
  }
  return new Map([...tickets].filter(([, count]) => count > 0));
}
