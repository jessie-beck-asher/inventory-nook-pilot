import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { bookIndex } from "../../database/schema";

/**
 * Lists the store's books, 48 at a time unless the page asks for more, from our own copy. Doesn't ask Square.
 * Anyone signed in can use it. The rule is in shared/settings.ts.
 * sort: "z-a" sorts titles backwards. Anything else is A to Z.
 * out: "true" lists only the books that are out of stock.
 * search: Only books that have every word somewhere in the title, author, ISBN or SKU. Capital letters don't matter.
 * words: What gets searched. The SKU is in there twice, with and without dashes, because searchWords takes the dashes out of
 *   long numbers.
 * limit: How many to send, when the page is loading a longer list again. Never fewer than 48.
 * offset: How many books the page already has, so the next ones start after those.
 * stock: Books saved before we started writing 0 can still have an empty count, so empty is read as 0.
 * orderBy: Capital letters don't matter. The ID settles ties, so the order never changes between batches.
 * all, outOfStock: How many books match the search in total, not only the ones sent. Without a search, that's every book.
 */
export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const words = sql`concat_ws(' ', ${bookIndex.title}, ${bookIndex.author}, ${bookIndex.isbn}, ${bookIndex.sku}, replace(${bookIndex.sku}, '-', ''))`;
  const matches = and(
    eq(bookIndex.storeId, event.context.user.storeId),
    ...searchWords(String(query.search ?? "")).map(
      (word) => sql`lower(replace(${words}, ${"’"}, ${"'"})) like ${`%${word}%`}`,
    ),
  );
  const stock = sql<number>`coalesce(${bookIndex.stock}, 0)`;
  const isOut = sql`${stock} <= 0`;
  const title = sql`lower(${bookIndex.title})`;

  const [books, [totals]] = await Promise.all([
    database
      .select({
        id: bookIndex.squareItemId,
        title: bookIndex.title,
        isbn: bookIndex.isbn,
        priceCents: bookIndex.priceCents,
        stock,
        coverUrl: bookIndex.coverUrl,
      })
      .from(bookIndex)
      .where(query.out === "true" ? and(matches, isOut) : matches)
      .orderBy(
        query.sort === "z-a" ? desc(title) : asc(title),
        asc(bookIndex.squareItemId),
      )
      .limit(Math.max(48, Number.parseInt(String(query.limit)) || 0))
      .offset(Math.max(0, Number.parseInt(String(query.offset)) || 0)),
    database
      .select({
        all: count(),
        outOfStock: sql`count(*) filter (where ${isOut})`.mapWith(Number),
      })
      .from(bookIndex)
      .where(matches),
  ]);
  return { books, all: totals?.all ?? 0, outOfStock: totals?.outOfStock ?? 0 };
});
