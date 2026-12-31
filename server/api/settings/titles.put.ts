import { eq } from "drizzle-orm";
import { readTitleFormat } from "../../../shared/titles";
import { stores } from "../../database/schema";

/**
 * Saves how the store wants its book titles to look, in place of the last one. Nothing changes in Square.
 * Owner-only, because it has no rule in shared/settings.ts.
 * where: Always the owner's own store.
 * 400, 404: 400 means it wasn't a title format we know. 404 means the owner has no store.
 */
export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const titleFormat = readTitleFormat(body?.format);
  if (!titleFormat) {
    throw createError({
      statusCode: 400,
      statusMessage: "That isn't a title format",
    });
  }

  const [saved] = await database
    .update(stores)
    .set({ titleFormat })
    .where(eq(stores.id, event.context.user.storeId))
    .returning({ id: stores.id });
  if (!saved) {
    throw createError({ statusCode: 404, statusMessage: "No store found" });
  }
});
