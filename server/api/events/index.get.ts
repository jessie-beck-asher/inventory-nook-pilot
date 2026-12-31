/**
 * Lists the store's events with how many tickets are sold and left. Read from Square each time, and nothing is saved.
 * Anyone signed in can use it. The rule is in shared/settings.ts.
 * callSquare: Throws 409 if an owner has to connect again, 502 if Square is slow or down.
 * upcoming, past: Upcoming ones start with the soonest, past ones with the most recent.
 */
export default defineEventHandler(async (event) => {
  const storeId = event.context.user.storeId;
  const items = await getEvents(storeId);
  const ticketIds = items.flatMap(
    ({ item_data }) => item_data?.variations?.map(({ id }) => id) ?? [],
  );
  const [stock, changes, pictures] = await Promise.all([
    getStock(storeId, ticketIds),
    getStockChanges(storeId, ticketIds),
    getPictures(storeId, items),
  ]);
  const sold = countSold(changes);
  return splitEvents(
    items.map((item) => toEvent(item, stock, sold, pictures)),
    Date.now(),
  );
});

type EventsAnswer = { items?: SquareEvent[]; cursor?: string };

/**
 * Gets every event in the store. Archived ones are left out.
 * cursor: Square's bookmark for where the next batch starts. The last batch doesn't have one.
 */
async function getEvents(storeId: number) {
  const events: SquareEvent[] = [];
  let cursor: string | undefined;
  do {
    const answer: EventsAnswer = await callSquare<EventsAnswer>(
      storeId,
      "/v2/catalog/search-catalog-items",
      {
        method: "POST",
        body: {
          product_types: ["EVENT"],
          archived_state: "ARCHIVED_STATE_NOT_ARCHIVED",
          cursor,
        },
      },
    );
    events.push(...(answer.items ?? []));
    cursor = answer.cursor;
  } while (cursor);
  return events;
}

type PicturesAnswer = {
  objects?: { id: string; image_data?: { url?: string } }[];
};

/**
 * Gets the address of each event's main picture, by the picture's Square ID. The event search only sends the IDs.
 * 1000: The most Square sends in one request.
 */
async function getPictures(storeId: number, events: SquareEvent[]) {
  const ids = events.flatMap(({ item_data }) => item_data?.image_ids?.[0] ?? []);
  const pictures = new Map<string, string>();
  for (let start = 0; start < ids.length; start += 1000) {
    const answer = await callSquare<PicturesAnswer>(
      storeId,
      "/v2/catalog/batch-retrieve",
      { method: "POST", body: { object_ids: ids.slice(start, start + 1000) } },
    );
    for (const { id, image_data } of answer.objects ?? []) {
      if (image_data?.url) pictures.set(id, image_data.url);
    }
  }
  return pictures;
}

type ChangesAnswer = { changes?: StockChange[]; cursor?: string };

/**
 * Gets the stock history of these tickets: every sale and return. Quicker than orders, which can't be asked for by item.
 * 500: The most tickets Square takes in one request.
 * 1000: The most changes it sends back in one answer.
 * ADJUSTMENT: Sales, returns and added seats. Leaves out counts someone typed in.
 */
async function getStockChanges(storeId: number, ticketIds: string[]) {
  const changes: StockChange[] = [];
  for (let start = 0; start < ticketIds.length; start += 500) {
    let cursor: string | undefined;
    do {
      const answer: ChangesAnswer = await callSquare<ChangesAnswer>(
        storeId,
        "/v2/inventory/changes/batch-retrieve",
        {
          method: "POST",
          body: {
            catalog_object_ids: ticketIds.slice(start, start + 500),
            types: ["ADJUSTMENT"],
            limit: 1000,
            cursor,
          },
        },
      );
      changes.push(...(answer.changes ?? []));
      cursor = answer.cursor;
    } while (cursor);
  }
  return changes;
}
