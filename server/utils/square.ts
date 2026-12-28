import { eq } from "drizzle-orm";
import { settings } from "../../shared/settings";
import { squareConnection } from "../database/schema";

/**
 * Everything that talks to Square goes through this file. Any file in server/ can use these without importing them.
 */

/**
 * Square's address for this environment. The sandbox is Square's practice area, with its own address and fake stores.
 * Only the exact word "production" reaches real stores, so a missing or mistyped value can't.
 */
export function squareAddress() {
  return useRuntimeConfig().squareEnvironment === "production"
    ? "https://connect.squareup.com"
    : "https://connect.squareupsandbox.com";
}

/**
 * The answer when an owner has to connect to Square again. Pages check for 409 to tell it apart from Square being slow or
 * down (502), which goes away by itself.
 */
const connectAgain = () =>
  createError({
    statusCode: 409,
    statusMessage: "Square needs to be connected again",
  });

/**
 * Sends one request to Square. If it fails, only Square's error codes are logged, so tokens and customer details stay
 * out of the logs. Then it throws a plain 502, or connectAgain when Square won't take the store's token.
 * lostAccess: 401 means the token ran out or access was removed. INSUFFICIENT_SCOPES means we need a permission the
 *   owner hasn't allowed yet.
 * Square-Version: Keeps Square's answers in the shape we built for, until we choose to change it in shared/settings.ts.
 * timeout: Gives up after 8 seconds, so the person waiting gets an answer.
 */
async function sendToSquare<Answer>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: Record<string, unknown>;
    token?: string;
  },
) {
  const { method, body, token } = options;
  try {
    return await $fetch<Answer>(`${squareAddress()}${path}`, {
      method,
      body,
      headers: {
        "Square-Version": settings.squareVersion,
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      timeout: 8000,
    });
  } catch (error) {
    const { statusCode, data } = error as {
      statusCode?: number;
      data?: { errors?: { code: string }[] };
    };
    const codes = data?.errors?.map(({ code }) => code).join(", ");
    console.error("Square failed:", codes || statusCode || "no answer");
    const lostAccess =
      statusCode === 401 || codes?.includes("INSUFFICIENT_SCOPES");
    if (token && lostAccess) throw connectAgain();
    throw createError({
      statusCode: 502,
      statusMessage: "Square didn't answer the way we expected",
    });
  }
}

/**
 * Asks Square for tokens, and gets them ready to save: encrypted, with the date the access token runs out.
 * grant: What we're trading for them. Either the one-time code from connecting, or the refresh token when renewing.
 */
export async function requestSquareTokens(
  grant:
    | { grant_type: "authorization_code"; code: string }
    | { grant_type: "refresh_token"; refresh_token: string },
) {
  const { squareApplicationId, squareApplicationSecret, tokenEncryptionKey } =
    useRuntimeConfig();
  const tokens = await sendToSquare<{
    access_token: string;
    refresh_token: string;
    expires_at: string;
    merchant_id: string;
  }>("/oauth2/token", {
    method: "POST",
    body: {
      client_id: squareApplicationId,
      client_secret: squareApplicationSecret,
      ...grant,
    },
  });
  return {
    merchantId: tokens.merchant_id,
    accessToken: await encrypt(tokens.access_token, tokenEncryptionKey),
    refreshToken: await encrypt(tokens.refresh_token, tokenEncryptionKey),
    expiresAt: new Date(tokens.expires_at),
  };
}

/**
 * Gets the Square token for one store, and renews it first if it's more than 7 days old. Square advises renewing that often.
 * daysLeft: Tokens last 30 days, so fewer than 23 left means it's more than 7 days old.
 * First catch: If renewing fails, the old token gets used. It's usually still good, and the next call tries to renew again.
 * Second catch: The saved token can't be unlocked, which happens if NUXT_TOKEN_ENCRYPTION_KEY changed.
 */
async function getSquareToken(storeId: number) {
  const { tokenEncryptionKey } = useRuntimeConfig();
  const inThisStore = eq(squareConnection.storeId, storeId);
  const [connection] = await database
    .select()
    .from(squareConnection)
    .where(inThisStore);
  if (!connection) throw connectAgain();

  let { accessToken } = connection;
  const daysLeft =
    (connection.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
  if (daysLeft < 23) {
    try {
      const renewed = await requestSquareTokens({
        grant_type: "refresh_token",
        refresh_token: await decrypt(
          connection.refreshToken,
          tokenEncryptionKey,
        ),
      });
      await database.update(squareConnection).set(renewed).where(inThisStore);
      accessToken = renewed.accessToken;
    } catch {
      console.error("Couldn't renew the Square token for store", storeId);
    }
  }
  try {
    return await decrypt(accessToken, tokenEncryptionKey);
  } catch {
    console.error("Couldn't unlock the Square token for store", storeId);
    throw connectAgain();
  }
}

/**
 * Makes one Square call for a store. This is the one to use everywhere else.
 * storeId: Whose Square account to use. Always the signed-in person's own store.
 * path: The part after Square's address, such as "/v2/merchants/me".
 * options: The method and body, when it isn't a plain GET.
 */
export async function callSquare<Answer>(
  storeId: number,
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: Record<string, unknown>;
  } = {},
) {
  const token = await getSquareToken(storeId);
  return sendToSquare<Answer>(path, { ...options, token });
}
