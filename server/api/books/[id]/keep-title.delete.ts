import { and, eq } from "drizzle-orm";
import { keptTitles } from "../../../database/schema";

/**
 * Starts suggesting a title for one book again. People who can edit books can use it. The rule is in shared/settings.ts.
 */
export default defineEventHandler(async (event) => {
  await database
    .delete(keptTitles)
    .where(
      and(
        eq(keptTitles.storeId, event.context.user.storeId),
        eq(keptTitles.squareItemId, getRouterParam(event, "id") ?? ""),
      ),
    );
});
