import { asc, count, eq, sql } from "drizzle-orm";
import { bookIndex } from "../../database/schema";

/**
 * Lists the store's books, 48 at a time unless the page asks for more, from our own copy. Doesn't ask Square.
 * Anyone signed in can use it. The rule is in shared/settings.ts.
 * sort: "stock" puts the fewest on hand first. Anything else sorts by title.
 * out: "true" lists only the books that are out of stock.
 * limit: How many to send, when the page is loading a longer list again. Never fewer than 48.
 * offset: How many books the page already has, so the next ones start after those.
 * stock: Books saved before we started writing 0 can still have an empty count, so empty is read as 0.
 * orderBy: Capital letters don't matter. The title, then the ID, settle ties, so the order never changes between batches.
 * all, outOfStock: How many books there are in total, not only the ones sent.
 */
export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const inThisStore = eq(bookIndex.storeId, event.context.user.storeId);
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
      .where(query.out === "true" ? sql`${inThisStore} and ${isOut}` : inThisStore)
      .orderBy(
        ...(query.sort === "stock" ? [asc(stock)] : []),
        asc(title),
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
      .where(inThisStore),
  ]);
  return { books, all: totals?.all ?? 0, outOfStock: totals?.outOfStock ?? 0 };
});
