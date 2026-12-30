import { eq } from "drizzle-orm";
import { bookIndex } from "../database/schema";

/**
 * Copies all of a store's books from Square into book_index, replacing what was there. Changes nothing in Square.
 * Owner-only, because it has no rule in shared/settings.ts.
 * Everything is read from Square before anything is saved, so if Square fails partway, the old copy stays as it was.
 * batch: Deletes the old rows and adds the new ones together. If either fails, neither happens.
 * stock: 0 when Square has no count for a book.
 * rowsAtOnce: How many books go in one insert, because Postgres limits how much one can hold.
 * count: How many books were found, for the page to show.
 */
export default defineEventHandler(async (event) => {
  const storeId = event.context.user.storeId;
  const books = await getBooks(storeId);
  const stock = await getStock(
    storeId,
    books.map((book) => book.squareVariationId),
  );
  const rows = books.map((book) => ({
    ...book,
    storeId,
    stock: stock.get(book.squareVariationId) ?? 0,
  }));

  const rowsAtOnce = 1000;
  const inserts = [];
  for (let start = 0; start < rows.length; start += rowsAtOnce) {
    inserts.push(
      database.insert(bookIndex).values(rows.slice(start, start + rowsAtOnce)),
    );
  }
  await database.batch([
    database.delete(bookIndex).where(eq(bookIndex.storeId, storeId)),
    ...inserts,
  ]);
  return { count: rows.length };
});

type ItemsAnswer = {
  objects?: SquareItem[];
  related_objects?: {
    id: string;
    type: string;
    image_data?: { url?: string };
  }[];
  cursor?: string;
};

/**
 * Gets every book in the store. Square sends items in batches, so this keeps asking until there are none left.
 * cursor: Square's bookmark for where the next batch starts. The last batch doesn't have one.
 * include_related_objects: Sends the pictures along with the items, so covers don't need their own request.
 * limit: Items in each batch. Square allows 1,000, but callSquare gives up after 8 seconds, so this leaves some room.
 */
async function getBooks(storeId: number) {
  const books = [];
  let cursor: string | undefined;
  do {
    const answer: ItemsAnswer = await callSquare<ItemsAnswer>(
      storeId,
      "/v2/catalog/search",
      {
        method: "POST",
        body: {
          object_types: ["ITEM"],
          include_related_objects: true,
          limit: 500,
          cursor,
        },
      },
    );
    const covers = new Map<string, string>();
    for (const { id, image_data } of answer.related_objects ?? []) {
      if (image_data?.url) covers.set(id, image_data.url);
    }
    for (const item of answer.objects ?? []) {
      const book = toBook(item, covers);
      if (book) books.push(book);
    }
    cursor = answer.cursor;
  } while (cursor);
  return books;
}

type CountsAnswer = {
  counts?: { catalog_object_id: string; quantity: string }[];
  cursor?: string;
};

/**
 * Gets how many of each book are in stock, by variation ID. A book Square has no count for is left out.
 * idsAtOnce: The most books Square takes in one request.
 * limit: The most counts Square sends in one answer. Fewer trips to Square keeps this inside Netlify's 60 seconds.
 * IN_STOCK: Only copies that can be sold, not ones marked as damaged or on the way.
 * counts: Square counts each location separately, so they're added up.
 */
async function getStock(storeId: number, variationIds: string[]) {
  const stock = new Map<string, number>();
  const idsAtOnce = 1000;
  for (let start = 0; start < variationIds.length; start += idsAtOnce) {
    let cursor: string | undefined;
    do {
      const answer: CountsAnswer = await callSquare<CountsAnswer>(
        storeId,
        "/v2/inventory/counts/batch-retrieve",
        {
          method: "POST",
          body: {
            catalog_object_ids: variationIds.slice(start, start + idsAtOnce),
            states: ["IN_STOCK"],
            limit: 1000,
            cursor,
          },
        },
      );
      for (const { catalog_object_id: id, quantity } of answer.counts ?? []) {
        stock.set(id, (stock.get(id) ?? 0) + Number(quantity));
      }
      cursor = answer.cursor;
    } while (cursor);
  }
  return stock;
}
