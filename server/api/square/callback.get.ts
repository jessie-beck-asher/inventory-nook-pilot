import { eq } from "drizzle-orm";
import { squareConnection } from "../../database/schema";

/**
 * Where Square sends the owner after they press Allow or Deny. Saves the connection, then shows the home page.
 * Owner-only, because it has no rule in shared/settings.ts.
 * result: Tells the home page which message to show. Each word matches one in app/pages/index.vue, except "connected",
 *   which needs no message.
 * state: Has to match the one saved in connect.get.ts, for the same person. It only works once.
 * code: What Square sends when the owner allows it. It's traded for the tokens, works once and lasts 5 minutes.
 * name: The only part of a failure that's logged, so the secret and the tokens stay out of the logs.
 *   DataError means NUXT_TOKEN_ENCRYPTION_KEY is missing or wrong.
 * onConflictDoUpdate: Connecting again replaces the old tokens, but only for the same Square account (setWhere).
 *   For a different one, nothing is saved and no row comes back, so two stores' books can't get mixed.
 */
export default defineEventHandler(async (event) => {
  const finish = (result: string) =>
    sendRedirect(event, `/?result=${result}`);

  const query = getQuery(event);
  const savedState = getCookie(event, "square_state");
  deleteCookie(event, "square_state", { path: "/api/square" });
  if (savedState !== `${event.context.user.id}.${query.state}`) {
    return finish("expired");
  }
  if (!query.code) return finish("denied");

  const storeId = event.context.user.storeId;
  if (!storeId) return finish("failed");

  try {
    const connection = await requestSquareTokens(squareApp(), {
      grant_type: "authorization_code",
      code: String(query.code),
    });
    const [saved] = await database
      .insert(squareConnection)
      .values({ storeId, ...connection })
      .onConflictDoUpdate({
        target: squareConnection.storeId,
        set: connection,
        setWhere: eq(squareConnection.merchantId, connection.merchantId),
      })
      .returning({ storeId: squareConnection.storeId });
    return finish(saved ? "connected" : "different");
  } catch (error) {
    console.error("Square connection failed:", (error as Error).name);
    return finish("failed");
  }
});
