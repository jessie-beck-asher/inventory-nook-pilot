import { and, eq } from "drizzle-orm";
import { isAllowed } from "../../../shared/access";
import { settings } from "../../../shared/settings";
import { suggestTitle } from "../../../shared/title-rules";
import { readTitleFormat } from "../../../shared/titles";
import { keptTitles, stores } from "../../database/schema";

type BookAnswer = {
  objects?: SquareItem[];
  related_objects?: { id: string; image_data?: { url?: string } }[];
};

/**
 * One book with everything its page shows. Read from Square each time, so it's never out of date, and nothing is saved.
 * Anyone signed in can use it. The rule is in shared/settings.ts.
 * [id] in the file name is the item's Square ID, from the end of the address.
 * callSquare: Throws 409 if an owner has to connect again, 502 if Square is slow or down.
 * include_related_objects: Sends the pictures along with the book.
 * include_category_path_to_root: Sends the categories each one is inside of.
 * canEdit: Whether this person can edit books, so the page knows to show Edit. Saving is checked again on its own.
 * suggestedTitle: The title written the store's way, worked out fresh each time and never saved. Null if it's already right,
 *   if the store hasn't picked a format yet, or if this person can't edit books.
 * keepsTitle: They chose to keep this title, so the page doesn't show the suggestion.
 * 404: There's no book with that ID in this store, or it was deleted or archived.
 */
export default defineEventHandler(async (event) => {
  const { user } = event.context;
  const storeId = user.storeId;
  const answer = await callSquare<BookAnswer>(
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

  const covers = new Map<string, string>();
  for (const { id, image_data } of answer.related_objects ?? []) {
    if (image_data?.url) covers.set(id, image_data.url);
  }
  const item = answer.objects?.[0];
  const book = item && toBook(item, covers);
  if (!book) {
    throw createError({ statusCode: 404, statusMessage: "No book found" });
  }

  const details = item.item_data;
  const categoryIds = details?.categories?.map(({ id }) => id) ?? [];
  const [stock, [store], [kept], categories] = await Promise.all([
    getStock(storeId, details?.variations?.map(({ id }) => id) ?? []),
    database
      .select({ format: stores.titleFormat })
      .from(stores)
      .where(eq(stores.id, storeId)),
    database
      .select()
      .from(keptTitles)
      .where(
        and(
          eq(keptTitles.storeId, storeId),
          eq(keptTitles.squareItemId, item.id),
        ),
      ),
    categoryIds.length > 0
      ? callSquare<{ objects?: SquareCategory[] }>(
          storeId,
          "/v2/catalog/batch-retrieve",
          {
            method: "POST",
            body: {
              object_ids: categoryIds,
              include_category_path_to_root: true,
            },
          },
        )
      : { objects: [] },
  ]);

  const format = readTitleFormat(store?.format);
  const canEdit = isAllowed(user, "PATCH", "/api/books", settings.apiRules);
  const suggested = format && canEdit ? suggestTitle(book.title, format) : null;
  return {
    canEdit,
    title: book.title,
    suggestedTitle: suggested === book.title ? null : suggested,
    keepsTitle: Boolean(kept),
    isbn: book.isbn,
    coverUrl: book.coverUrl,
    description: details?.description_plaintext ?? "",
    categories: (categories.objects ?? []).map(categoryName).sort(),
    versions: toVersions(item, stock),
  };
});
