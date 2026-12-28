import { eq } from "drizzle-orm";
import { squareConnection } from "../../database/schema";

/**
 * Where Square sends the owner after they press Allow or Deny. Saves the connection, then shows the Square page.
 * Owner-only, because it has no rule in shared/settings.ts.
 * result: Tells the Square page which message to show. Each word matches one in app/pages/square.vue.
 * state: Has to match the one saved in connect.get.ts. It only works once.
 * code: What Square sends when the owner allows it. It's traded for the tokens, works once and lasts 5 minutes.
 * different: This store is already connected to another Square account. Nothing is saved, so two stores' books can't get mixed.
 * statusCode, name: The only parts of a failure that are logged, so the secret and the tokens stay out of the logs.
 *   A name like DataError means NUXT_TOKEN_ENCRYPTION_KEY is missing or wrong.
 * onConflictDoUpdate: Connecting the same account again replaces the old tokens.
 */
export default defineEventHandler(async (event) => {
  const finish = (result: string) =>
    sendRedirect(event, `/square?result=${result}`);

  const query = getQuery(event);
  const savedState = getCookie(event, "square_state");
  deleteCookie(event, "square_state", { path: "/api/square" });
  if (!savedState || query.state !== savedState) return finish("expired");
  if (!query.code) return finish("denied");

  const storeId = event.context.user.storeId;
  if (!storeId) return finish("failed");

  const { squareApplicationId, squareApplicationSecret, tokenEncryptionKey } =
    useRuntimeConfig();
  let tokens, encrypted;
  try {
    tokens = await $fetch<{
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
    encrypted = {
      accessToken: await encrypt(tokens.access_token, tokenEncryptionKey),
      refreshToken: await encrypt(tokens.refresh_token, tokenEncryptionKey),
    };
  } catch (error) {
    const { statusCode, name } = error as { statusCode?: number; name: string };
    console.error("Square connection failed:", statusCode ?? name);
    return finish("failed");
  }

  const [existing] = await database
    .select({ merchantId: squareConnection.merchantId })
    .from(squareConnection)
    .where(eq(squareConnection.storeId, storeId));
  if (existing && existing.merchantId !== tokens.merchant_id) {
    return finish("different");
  }

  const connection = {
    merchantId: tokens.merchant_id,
    ...encrypted,
    expiresAt: new Date(tokens.expires_at),
  };
  await database
    .insert(squareConnection)
    .values({ storeId, ...connection })
    .onConflictDoUpdate({ target: squareConnection.storeId, set: connection });
  return finish("connected");
});
