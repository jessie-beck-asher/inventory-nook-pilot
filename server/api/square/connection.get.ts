import { eq } from "drizzle-orm";
import { squareConnection } from "../../database/schema";

/**
 * Says whether the owner's store has ever been connected to Square, so the home page knows what to show first.
 * Owner-only, because it has no rule in shared/settings.ts.
 * It only looks in our database, so it's quick. check.get.ts asks Square whether the connection still works.
 */
export default defineEventHandler(async (event) => {
  const [connection] = await database
    .select({ storeId: squareConnection.storeId })
    .from(squareConnection)
    .where(eq(squareConnection.storeId, event.context.user.storeId));
  return { connected: Boolean(connection) };
});
