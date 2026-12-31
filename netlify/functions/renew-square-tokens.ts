import { eq, lt } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import { itemChanges, squareConnection } from "../../server/database/schema";
import { renewSquareTokens } from "../../server/utils/square-tokens";
import { settings } from "../../shared/settings";

/**
 * When Netlify runs this: Mondays at 10:00 UTC, which is early morning in the US. Only the live site runs it by itself.
 * On staging, it can be started by hand with "Run now" on Netlify's Functions page. It has no web address.
 */
export const config = { schedule: "0 10 * * 1" };

/**
 * The weekly job. Renews every store's Square token, so a store that hasn't opened the app in a while stays connected.
 * Then it deletes the copies we keep for undoing changes, once they're too old.
 * It's a backup: the app also renews a store's token when someone uses it. See getSquareToken in server/utils/square.ts.
 * process.env: Netlify runs this file by itself, without Nuxt, so there's no runtimeConfig to read from.
 * Promise.all: Renews the stores at the same time, because Netlify stops the job after 30 seconds and one slow store
 *   can take 8. With many more stores, check Square's limits first.
 * catch: One store failing doesn't stop the others. Owners see a message on the home page if it keeps failing.
 */
export default async function renewAll() {
  const database = drizzle(process.env.NUXT_DATABASE_URL ?? "");
  const app = {
    environment: process.env.NUXT_SQUARE_ENVIRONMENT ?? "",
    applicationId: process.env.NUXT_SQUARE_APPLICATION_ID ?? "",
    applicationSecret: process.env.NUXT_SQUARE_APPLICATION_SECRET ?? "",
    encryptionKey: process.env.NUXT_TOKEN_ENCRYPTION_KEY ?? "",
  };

  const connections = await database.select().from(squareConnection);
  let renewedCount = 0;
  await Promise.all(
    connections.map(async ({ storeId, refreshToken }) => {
      try {
        const renewed = await renewSquareTokens(app, refreshToken);
        await database
          .update(squareConnection)
          .set(renewed)
          .where(eq(squareConnection.storeId, storeId));
        renewedCount++;
      } catch {
        console.error("Couldn't renew the Square token for store", storeId);
      }
    }),
  );
  console.log(`Renewed ${renewedCount} of ${connections.length} Square tokens.`);

  const oldest = new Date(Date.now() - settings.undoDays * 24 * 60 * 60 * 1000);
  await database.delete(itemChanges).where(lt(itemChanges.changedAt, oldest));
}
