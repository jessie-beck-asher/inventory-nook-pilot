import { settings } from "../../shared/settings";

/**
 * Sends one plain text email through Resend. Any file in server/ can use it without importing it.
 * Throws if Resend doesn't accept the email. "Accepted" doesn't promise it arrives; a mistyped address can still bounce.
 * from: Has to be an address at mail.inventorynook.com, the domain Resend has checked is ours.
 * timeout: Gives up after 8 seconds, so the person waiting gets an answer.
 */
export async function sendEmail(to: string, subject: string, text: string) {
  await $fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${useRuntimeConfig().resendApiKey}` },
    body: { from: settings.emailFrom, to, subject, text },
    timeout: 8000,
  });
}
