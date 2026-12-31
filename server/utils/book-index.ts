import { and, eq, inArray, sql } from "drizzle-orm";
import { bookIndex, keptTitles, squareConnection } from "../database/schema";

/**
 * Keeps book_index matching Square. Any file in server/ can use updateBooks without importing it.
 * Each book has one row. Changes overwrite it, and books that are gone from Square are deleted, so nothing old is kept.
 */

/**
 * Copies every book from Square, replacing what was there. Only for a store that was never checked.
 * Everything is read from Square before anything is saved, so if Square fails partway, the old copy stays as it was.
 * batch: Saves everything together. If one part fails, none of it is saved.
 */
async function replaceBooks(storeId: number) {
  const startedAt = Date.now();
  const { items, checkedAt } = await getItems(storeId);
  const books = items.flatMap(({ book }) => book ?? []);
  const stock = await getStock(
    storeId,
    books.map((book) => book.squareVariationId),
  );
  await database.batch([
    saveCheckTimes(storeId, checkedAt, startedAt),
    database.delete(bookIndex).where(eq(bookIndex.storeId, storeId)),
    ...saveBooks(storeId, books, stock),
  ]);
}

/**
 * Asks Square what changed since the last check and updates only those books. Returns whether anything was different.
 * If the store was never checked, it copies everything instead.
 * gone: Items that aren't books anymore: deleted, archived, or without an ISBN. Other items are in here too, such as a
 *   candle someone edited. They have no row, so deleting them does nothing. Their kept titles go too.
 * recounted: Books whose stock count changed. A sale doesn't change the item itself, so this is a separate question.
 * stock: Asked for again by book, because Square only sends the locations that changed, and we need them all added up.
 * stopIfBeaten: Two people can open Home at once. If someone else's check saved first, ours may be older, so it's thrown
 *   away. Theirs is already saved, and anything it missed comes with the next check.
 */
export async function updateBooks(storeId: number) {
  const startedAt = Date.now();
  const [last] = await database
    .select({
      itemsCheckedAt: squareConnection.itemsCheckedAt,
      stockCheckedAt: squareConnection.stockCheckedAt,
    })
    .from(squareConnection)
    .where(eq(squareConnection.storeId, storeId));
  if (!last?.itemsCheckedAt || !last.stockCheckedAt) {
    await replaceBooks(storeId);
    return true;
  }

  const { items, checkedAt } = await getItems(storeId, last.itemsCheckedAt);
  const books = items.flatMap(({ book }) => book ?? []);
  const gone = items.filter(({ book }) => !book).map(({ id }) => id);

  const changedCounts = await getCounts(storeId, {
    updated_after: last.stockCheckedAt.toISOString(),
  });
  const recounted = await database
    .select({ id: bookIndex.squareVariationId, stock: bookIndex.stock })
    .from(bookIndex)
    .where(
      and(
        eq(bookIndex.storeId, storeId),
        inArray(bookIndex.squareVariationId, [...changedCounts.keys()]),
      ),
    );
  const stock = await getStock(storeId, [
    ...books.map((book) => book.squareVariationId),
    ...recounted.map(({ id }) => id),
  ]);
  const newCounts = recounted.filter(
    (book) => book.stock !== (stock.get(book.id) ?? 0),
  );

  const saving = database.batch([
    stopIfBeaten(storeId, last.stockCheckedAt),
    saveCheckTimes(storeId, checkedAt, startedAt),
    database
      .delete(bookIndex)
      .where(
        and(
          eq(bookIndex.storeId, storeId),
          inArray(bookIndex.squareItemId, gone),
        ),
      ),
    database
      .delete(keptTitles)
      .where(
        and(
          eq(keptTitles.storeId, storeId),
          inArray(keptTitles.squareItemId, gone),
        ),
      ),
    ...newCounts.map(({ id }) =>
      database
        .update(bookIndex)
        .set({ stock: stock.get(id) ?? 0 })
        .where(
          and(
            eq(bookIndex.storeId, storeId),
            eq(bookIndex.squareVariationId, id),
          ),
        ),
    ),
    ...saveBooks(storeId, books, stock),
  ]);
  try {
    await saving;
  } catch (error) {
    if (wasBeaten(error)) return true;
    throw error;
  }
  return items.length > 0 || newCounts.length > 0;
}

/**
 * Goes first in a check's batch, and cancels the whole batch if another check or full pull saved since ours started.
 * stockCheckedAt: The time we read when we started. Every save changes it, so a different one means someone was faster.
 * for update: Makes a second save wait for the first, so they can't both think they're first.
 * 1 / count(*): A batch only cancels on an error, so this divides by zero when the time doesn't match.
 */
function stopIfBeaten(storeId: number, stockCheckedAt: Date) {
  return database.execute(sql`
    select 1 / count(*) from (
      select 1 from ${squareConnection}
      where ${squareConnection.storeId} = ${storeId}
        and ${squareConnection.stockCheckedAt} = ${stockCheckedAt.toISOString()}
      for update
    ) as unchanged
  `);
}

/**
 * Whether saving failed because of stopIfBeaten. 22012 is Postgres's code for dividing by zero.
 */
function wasBeaten(error: unknown) {
  const { code, cause } = error as { code?: string; cause?: { code?: string } };
  return (code ?? cause?.code) === "22012";
}

/**
 * Writes books to the table, 1,000 at a time because Postgres limits how much one insert can hold.
 * onConflictDoUpdate: If the book already has a row, its values are overwritten. "excluded" is Postgres's word for the
 *   new values.
 * stock: 0 when Square has no count for a book.
 */
function saveBooks(storeId: number, books: Book[], stock: Map<string, number>) {
  const rows = books.map((book) => ({
    ...book,
    storeId,
    stock: stock.get(book.squareVariationId) ?? 0,
  }));
  const inserts = [];
  for (let start = 0; start < rows.length; start += 1000) {
    inserts.push(
      database
        .insert(bookIndex)
        .values(rows.slice(start, start + 1000))
        .onConflictDoUpdate({
          target: [bookIndex.storeId, bookIndex.squareItemId],
          set: {
            squareVariationId: sql`excluded.square_variation_id`,
            title: sql`excluded.title`,
            author: sql`excluded.author`,
            isbn: sql`excluded.isbn`,
            sku: sql`excluded.sku`,
            priceCents: sql`excluded.price_cents`,
            stock: sql`excluded.stock`,
            coverUrl: sql`excluded.cover_url`,
          },
        }),
    );
  }
  return inserts;
}

/**
 * Remembers where the next check starts, overwriting the last times.
 * itemsCheckedAt: Square's own time for its latest change. If Square didn't send one, the time we started.
 * stockCheckedAt: A minute before we started, in case our clock and Square's don't match. Seeing a change twice is fine.
 */
function saveCheckTimes(
  storeId: number,
  checkedAt: string | undefined,
  startedAt: number,
) {
  const aMinuteBefore = new Date(startedAt - 60 * 1000);
  return database
    .update(squareConnection)
    .set({
      itemsCheckedAt: checkedAt ? new Date(checkedAt) : aMinuteBefore,
      stockCheckedAt: aMinuteBefore,
    })
    .where(eq(squareConnection.storeId, storeId));
}

type ItemsAnswer = {
  objects?: SquareItem[];
  related_objects?: { id: string; image_data?: { url?: string } }[];
  cursor?: string;
  latest_time?: string;
};

/**
 * Gets the store's items, each with its book, or null if it isn't one. Square sends them in batches, so this keeps
 * asking until there are none left.
 * since: Only items changed after this time, including deleted ones. Leave it out to get everything.
 * cursor: Square's bookmark for where the next batch starts. The last batch doesn't have one.
 * include_related_objects: Sends the pictures along with the items, so covers don't need their own request.
 * limit: Items in each batch. Square allows 1,000, but callSquare gives up after 8 seconds, so this leaves some room.
 * checkedAt: From the first batch, so a change made while we're still reading gets picked up next time.
 */
async function getItems(storeId: number, since?: Date) {
  const items: { id: string; book: Book | null }[] = [];
  let checkedAt: string | undefined;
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
          include_deleted_objects: Boolean(since),
          begin_time: since?.toISOString(),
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
      items.push({ id: item.id, book: toBook(item, covers) });
    }
    checkedAt ??= answer.latest_time;
    cursor = answer.cursor;
  } while (cursor);
  return { items, checkedAt };
}

/**
 * Gets how many of each item are in stock, by variation ID. One Square has no count for is left out. Events use it too, for
 * their seats left.
 * 1000: The most items Square takes in one request.
 */
export async function getStock(storeId: number, variationIds: string[]) {
  const stock = new Map<string, number>();
  for (let start = 0; start < variationIds.length; start += 1000) {
    const counts = await getCounts(storeId, {
      catalog_object_ids: variationIds.slice(start, start + 1000),
    });
    for (const [id, count] of counts) stock.set(id, count);
  }
  return stock;
}

type CountsAnswer = {
  counts?: { catalog_object_id: string; quantity: string }[];
  cursor?: string;
};

/**
 * Asks Square for stock counts, by variation ID.
 * filter: Which ones: certain books, or any that changed after a time.
 * IN_STOCK: Only copies that can be sold, not ones marked as damaged or on the way.
 * limit: The most counts Square sends in one answer. Fewer trips to Square keeps this inside Netlify's 60 seconds.
 * counts: Square counts each location separately, so they're added up.
 */
async function getCounts(
  storeId: number,
  filter: { catalog_object_ids: string[] } | { updated_after: string },
) {
  const counts = new Map<string, number>();
  let cursor: string | undefined;
  do {
    const answer: CountsAnswer = await callSquare<CountsAnswer>(
      storeId,
      "/v2/inventory/counts/batch-retrieve",
      {
        method: "POST",
        body: { ...filter, states: ["IN_STOCK"], limit: 1000, cursor },
      },
    );
    for (const { catalog_object_id: id, quantity } of answer.counts ?? []) {
      counts.set(id, (counts.get(id) ?? 0) + Number(quantity));
    }
    cursor = answer.cursor;
  } while (cursor);
  return counts;
}
