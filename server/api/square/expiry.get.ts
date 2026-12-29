import { eq } from "drizzle-orm";
import { squareConnection } from "../../database/schema";

/**
 * Tells the home page if the store's Square connection is about to run out, and when. Null means there's nothing to say.
 * Owner-only, because it has no rule in shared/settings.ts.
 * getSquareToken: Renews the token first if it's due, so the message only shows when renewing really isn't working.
 * daysLeft: Tokens last 30 days and get renewed weekly, so 14 or fewer left means it has failed at least twice.
 */
export default defineEventHandler(async (event) => {
  const storeId = event.context.user.storeId;
  await getSquareToken(storeId).catch(() => null);
  const [connection] = await database
    .select({ expiresAt: squareConnection.expiresAt })
    .from(squareConnection)
    .where(eq(squareConnection.storeId, storeId));
  if (!connection) return { runsOutAt: null };

  const daysLeft =
    (connection.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
  return { runsOutAt: daysLeft <= 14 ? connection.expiresAt : null };
});
