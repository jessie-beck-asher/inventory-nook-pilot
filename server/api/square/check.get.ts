import { eq } from "drizzle-orm";
import { squareConnection } from "../../database/schema";

/**
 * Checks that the store's Square connection still works, and warns if it's about to run out.
 * Owner-only, because it has no rule in shared/settings.ts.
 * callSquare: Renews the token first if it's due. Throws 409 if an owner has to connect again, 502 if Square is slow or down.
 * /v2/merchants/me: Asks about the store itself. The answer isn't used, but getting one proves the connection works.
 * runsOutAt: When the connection runs out, or null when there's nothing to warn about.
 * daysLeft: Tokens last 30 days and get renewed weekly, so 14 or fewer left means it has failed at least twice.
 */
export default defineEventHandler(async (event) => {
  const storeId = event.context.user.storeId;
  await callSquare(storeId, "/v2/merchants/me");

  const [connection] = await database
    .select({ expiresAt: squareConnection.expiresAt })
    .from(squareConnection)
    .where(eq(squareConnection.storeId, storeId));
  const daysLeft = (date: Date) =>
    (date.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
  const runsOutSoon = connection && daysLeft(connection.expiresAt) <= 14;
  return { runsOutAt: runsOutSoon ? connection.expiresAt : null };
});
