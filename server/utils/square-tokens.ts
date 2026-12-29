import { settings } from "../../shared/settings";
import { decrypt, encrypt } from "./encryption";

/**
 * Getting and renewing Square tokens. Nothing from Nuxt in here, because two things use it: the app, through square.ts,
 * and the weekly job in netlify/functions, which runs without Nuxt.
 */

/**
 * The values from the environment variables that these need. The app and the job each read them their own way.
 * encryptionKey: Locks the tokens before they're saved, and unlocks them.
 */
export type SquareApp = {
  environment: string;
  applicationId: string;
  applicationSecret: string;
  encryptionKey: string;
};

/**
 * Square's address for this environment. The sandbox is Square's practice area, with its own address and fake stores.
 * Only the exact word "production" reaches real stores, so a missing or mistyped value can't.
 */
export const squareAddress = (environment: string) =>
  environment === "production"
    ? "https://connect.squareup.com"
    : "https://connect.squareupsandbox.com";

/**
 * Asks Square for tokens, and gets them ready to save: encrypted, with the date the access token runs out.
 * grant: What we're trading for them. Either the one-time code from connecting, or the refresh token when renewing.
 * If it fails, only Square's error codes are logged, so the secret and the tokens stay out of the logs.
 * AbortSignal.timeout: Gives up after 8 seconds.
 */
export async function requestSquareTokens(
  app: SquareApp,
  grant:
    | { grant_type: "authorization_code"; code: string }
    | { grant_type: "refresh_token"; refresh_token: string },
) {
  const response = await fetch(`${squareAddress(app.environment)}/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Square-Version": settings.squareVersion,
    },
    body: JSON.stringify({
      client_id: app.applicationId,
      client_secret: app.applicationSecret,
      ...grant,
    }),
    signal: AbortSignal.timeout(8000),
  });
  const answer = await response.json();
  if (!response.ok) {
    const codes = answer.errors?.map((error: { code: string }) => error.code);
    console.error("Square refused a token:", codes?.join(", ") || response.status);
    throw new Error("Square refused a token");
  }
  return {
    merchantId: String(answer.merchant_id),
    accessToken: await encrypt(answer.access_token, app.encryptionKey),
    refreshToken: await encrypt(answer.refresh_token, app.encryptionKey),
    expiresAt: new Date(answer.expires_at),
  };
}

/**
 * Trades a store's saved refresh token for fresh tokens, good for another 30 days. The caller saves them.
 */
export async function renewSquareTokens(app: SquareApp, savedRefreshToken: string) {
  return requestSquareTokens(app, {
    grant_type: "refresh_token",
    refresh_token: await decrypt(savedRefreshToken, app.encryptionKey),
  });
}
