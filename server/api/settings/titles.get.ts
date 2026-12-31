import { eq } from "drizzle-orm";
import { readTitleFormat } from "../../../shared/titles";
import { stores } from "../../database/schema";

/**
 * Gets how the store wants its book titles to look. Owner-only, because it has no rule in shared/settings.ts.
 * format: Null if the store hasn't saved one yet, or saved one with a choice we've since taken away. Then they start fresh.
 */
export default defineEventHandler(async (event) => {
  const [store] = await database
    .select({ format: stores.titleFormat })
    .from(stores)
    .where(eq(stores.id, event.context.user.storeId));
  return { format: readTitleFormat(store?.format) };
});
