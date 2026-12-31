import { and, eq } from "drizzle-orm";
import { bookIndex, keptTitles } from "../../../database/schema";

/**
 * Stops suggesting a title for one book, because the store likes the one it has. Nothing changes in Square.
 * People who can edit books can use it. The rule is in shared/settings.ts.
 * onConflictDoNothing: Pressing it twice is fine.
 * 404: There's no such book in this store.
 */
export default defineEventHandler(async (event) => {
  const [book] = await database
    .select({
      storeId: bookIndex.storeId,
      squareItemId: bookIndex.squareItemId,
    })
    .from(bookIndex)
    .where(
      and(
        eq(bookIndex.storeId, event.context.user.storeId),
        eq(bookIndex.squareItemId, getRouterParam(event, "id") ?? ""),
      ),
    );
  if (!book) {
    throw createError({ statusCode: 404, statusMessage: "No book found" });
  }
  await database.insert(keptTitles).values(book).onConflictDoNothing();
});
