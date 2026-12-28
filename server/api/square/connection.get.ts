import { eq } from "drizzle-orm";
import { squareConnection } from "../../database/schema";

/**
 * Says whether the owner's store is connected to Square. Never sends the tokens.
 * Owner-only, because it has no rule in shared/settings.ts.
 */
export default defineEventHandler(async (event) => {
  const [connection] = await database
    .select({ storeId: squareConnection.storeId })
    .from(squareConnection)
    .where(eq(squareConnection.storeId, event.context.user.storeId));
  return { connected: Boolean(connection) };
});
