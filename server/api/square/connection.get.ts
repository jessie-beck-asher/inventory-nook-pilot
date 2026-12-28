import { eq } from "drizzle-orm";
import { squareConnection } from "../../database/schema";

/**
 * Says whether the owner's store is connected to Square, and its name there. Never sends the tokens.
 * Owner-only, because it has no rule in shared/settings.ts.
 * name: Read live from Square, so getting one proves the connection works.
 */
export default defineEventHandler(async (event) => {
  const storeId = event.context.user.storeId;
  const [connection] = await database
    .select({ storeId: squareConnection.storeId })
    .from(squareConnection)
    .where(eq(squareConnection.storeId, storeId));
  if (!connection) return { connected: false, name: "" };

  const { merchant } = await callSquare<{
    merchant: { business_name?: string };
  }>(storeId, "/v2/merchants/me");
  return { connected: true, name: merchant.business_name ?? "" };
});
