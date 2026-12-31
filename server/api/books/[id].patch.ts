import { and, eq } from "drizzle-orm";
import { bookIndex, itemChanges } from "../../database/schema";

/**
 * Changes a book's title in Square. People who can edit books can use it. The rule is in shared/settings.ts.
 * [id] in the file name is the item's Square ID, from the end of the address.
 * title: The new one. 512 is the longest Square allows.
 * from: The title the person was looking at. The book is read again first, and if its title isn't that anymore, someone
 *   else just changed it, so nothing is saved. Square wouldn't catch this for us, because we send the version we just read.
 * itemChanges: Keeps a copy of how the book was, before anything is sent.
 * object: The whole book as Square gave it to us, with only the title different. Square clears anything that's left out.
 * idempotency_key: If Square gets the same request twice, it only counts once.
 * bookIndex: Our copy gets the title from Square's answer, so the Books list matches right away.
 * 400, 404, 412: 400 means there's no title. 404 means there's no such book in this store. 412 means the title already changed.
 */
export default defineEventHandler(async (event) => {
  const storeId = event.context.user.storeId;
  const id = getRouterParam(event, "id") ?? "";
  const body = await readBody(event);
  const title = String(body?.title ?? "").trim();
  if (!title || title.length > 512) {
    throw createError({ statusCode: 400, statusMessage: "A title is needed" });
  }

  const { objects } = await callSquare<{ objects?: SquareItem[] }>(
    storeId,
    "/v2/catalog/batch-retrieve",
    { method: "POST", body: { object_ids: [id] } },
  );
  const item = objects?.[0];
  if (!item || !toBook(item, new Map())) {
    throw createError({ statusCode: 404, statusMessage: "No book found" });
  }
  if (item.item_data?.name !== body.from) {
    throw createError({
      statusCode: 412,
      statusMessage: "The title already changed in Square",
    });
  }

  await database
    .insert(itemChanges)
    .values({ storeId, squareItemId: id, before: item });
  const { catalog_object: saved } = await callSquare<{
    catalog_object: SquareItem;
  }>(storeId, "/v2/catalog/object", {
    method: "POST",
    body: {
      idempotency_key: crypto.randomUUID(),
      object: { ...item, item_data: { ...item.item_data, name: title } },
    },
  });

  const savedTitle = saved.item_data?.name ?? title;
  await database
    .update(bookIndex)
    .set({ title: savedTitle, author: readAuthor(savedTitle) })
    .where(and(eq(bookIndex.storeId, storeId), eq(bookIndex.squareItemId, id)));
});
