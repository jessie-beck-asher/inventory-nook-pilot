type EventAnswer = {
  objects?: SquareEvent[];
  related_objects?: { id: string; image_data?: { url?: string } }[];
};

/**
 * One event with its details and who bought tickets. Read from Square each time, and nothing is saved.
 * Anyone signed in can use it. The rule is in shared/settings.ts.
 * [id] in the file name is the event's Square ID, from the end of the address.
 * callSquare: Throws 409 if an owner has to connect again, 502 if Square is slow or down.
 * include_related_objects: Sends the pictures along with the event.
 * 404: There's no event with that ID in this store, or it was deleted.
 */
export default defineEventHandler(async (event) => {
  const storeId = event.context.user.storeId;
  const answer = await callSquare<EventAnswer>(
    storeId,
    "/v2/catalog/batch-retrieve",
    {
      method: "POST",
      body: {
        object_ids: [getRouterParam(event, "id")],
        include_related_objects: true,
      },
    },
  );
  const item = answer.objects?.[0];
  if (item?.item_data?.product_type !== "EVENT" || item.is_deleted) {
    throw createError({ statusCode: 404, statusMessage: "No event found" });
  }

  const pictures = new Map<string, string>();
  for (const { id, image_data } of answer.related_objects ?? []) {
    if (image_data?.url) pictures.set(id, image_data.url);
  }
  const ticketIds = item.item_data.variations?.map(({ id }) => id) ?? [];
  const [stock, changes] = await Promise.all([
    getStock(storeId, ticketIds),
    getStockChanges(storeId, ticketIds),
  ]);
  const details = toEvent(item, stock, countSold(changes), pictures);
  return {
    ...details,
    isPast: isPast(details, Date.now()),
    place: item.item_data.event?.event_location_name ?? null,
    description: item.item_data.description_plaintext ?? "",
    buyers: await getBuyers(storeId, changes),
  };
});
