import { eq } from "drizzle-orm";
import { squareConnection } from "../../database/schema";

/**
 * Where Square sends the owner after they press Allow or Deny. Saves the connection, then shows the Square page.
 * Owner-only, because it has no rule in shared/settings.ts.
 * result: Tells the Square page which message to show. Each word matches one in app/pages/square.vue.
 * state: Has to match the one saved in connect.get.ts, for the same person. It only works once.
 * code: What Square sends when the owner allows it. It's traded for the tokens, works once and lasts 5 minutes.
 * statusCode, name: The only parts of a failure that are logged, so the secret and the tokens stay out of the logs.
 *   A name like DataError means NUXT_TOKEN_ENCRYPTION_KEY is missing or wrong.
 * onConflictDoUpdate: Connecting again replaces the old tokens, but only for the same Square account (setWhere).
 *   For a different one, nothing is saved and no row comes back, so two stores' books can't get mixed.
 */
export default defineEventHandler(async (event) => {
  const finish = (result: string) =>
    sendRedirect(event, `/square?result=${result}`);

  const query = getQuery(event);
  const savedState = getCookie(event, "square_state");
  deleteCookie(event, "square_state", { path: "/api/square" });
  if (savedState !== `${event.context.user.id}.${query.state}`) {
    return finish("expired");
  }
  if (!query.code) return finish("denied");

  const storeId = event.context.user.storeId;
  if (!storeId) return finish("failed");

  const { squareApplicationId, squareApplicationSecret, tokenEncryptionKey } =
    useRuntimeConfig();
  try {
    const tokens = await $fetch<{
      access_token: string;
      refresh_token: string;
      expires_at: string;
      merchant_id: string;
    }>(`${squareAddress()}/oauth2/token`, {
      method: "POST",
      body: {
        client_id: squareApplicationId,
        client_secret: squareApplicationSecret,
        grant_type: "authorization_code",
        code: query.code,
      },
      timeout: 8000,
    });
    const connection = {
      merchantId: tokens.merchant_id,
      accessToken: await encrypt(tokens.access_token, tokenEncryptionKey),
      refreshToken: await encrypt(tokens.refresh_token, tokenEncryptionKey),
      expiresAt: new Date(tokens.expires_at),
    };
    const [saved] = await database
      .insert(squareConnection)
      .values({ storeId, ...connection })
      .onConflictDoUpdate({
        target: squareConnection.storeId,
        set: connection,
        setWhere: eq(squareConnection.merchantId, tokens.merchant_id),
      })
      .returning({ storeId: squareConnection.storeId });
    return finish(saved ? "connected" : "different");
  } catch (error) {
    const { statusCode, name } = error as { statusCode?: number; name: string };
    console.error("Square connection failed:", statusCode ?? name);
    return finish("failed");
  }
});
