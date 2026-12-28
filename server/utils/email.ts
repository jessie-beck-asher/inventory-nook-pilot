import { settings } from "../../shared/settings";

/**
 * Sends one plain text email through Resend. Any file in server/ can use it without importing it.
 * Throws a 502 if Resend doesn't accept the email. "Accepted" doesn't promise it arrives; a mistyped address can still bounce.
 * from: Has to be an address at mail.inventorynook.com, the domain Resend has checked is ours.
 * timeout: Gives up after 8 seconds, so the person waiting gets an answer.
 * statusCode: The only part of a failed email that's logged, so the address and the Resend key stay out of the logs.
 */
export async function sendEmail(to: string, subject: string, text: string) {
  try {
    await $fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${useRuntimeConfig().resendApiKey}` },
      body: { from: settings.emailFrom, to, subject, text },
      timeout: 8000,
    });
  } catch (error) {
    const { statusCode } = error as { statusCode?: number };
    console.error("Email failed:", statusCode ?? "no answer");
    throw createError({
      statusCode: 502,
      statusMessage: "The email couldn't be sent",
    });
  }
}
