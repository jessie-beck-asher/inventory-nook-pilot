import { generateId } from "better-auth";
import { eq } from "drizzle-orm";
import { settings } from "../../../shared/settings";
import { user, verification } from "../../database/auth-schema";

/**
 * Adds a staff member to the owner's store and emails them a one-time link for picking a password.
 * Owner-only, because it has no rule in shared/settings.ts.
 * name, email: From the form. The email is saved in lowercase, the way sign-in looks it up.
 * storeId: Always the owner's own store. The role isn't set, so Postgres makes them staff.
 * token: The secret part of the link. 32 random letters and numbers, so it can't be guessed. It goes after a #,
 *   which browsers never send to a server, so it can't end up in Netlify's logs.
 * sendEmail: Runs before anything is saved, so if the email fails, nobody is added and the owner can just try again.
 * statusCode: The only part of a failed email that's logged, so the address and the Resend key stay out of the logs.
 * batch: Saves the person and their link together. If either fails, neither is saved.
 * identifier: The name Better Auth looks for when a password gets picked. It checks the expiry and deletes the row once used.
 * 400, 409, 502: 400 means the name, email or the owner's store is missing. 409 means the email already has an account.
 *   502 means the email couldn't be sent.
 */
export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const owner = event.context.user;
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !owner.storeId) {
    throw createError({
      statusCode: 400,
      statusMessage: "A name, an email and a store are needed",
    });
  }

  const [existing] = await database
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email));
  if (existing) {
    throw createError({
      statusCode: 409,
      statusMessage: "That email already has an account",
    });
  }

  const token = generateId(32);
  const link = `${useRuntimeConfig().appUrl}/set-password#${token}`;
  try {
    await sendEmail(
      email,
      "You've been added to Inventory Nook",
      `Hi ${name},

${owner.name} added you to Inventory Nook. Pick a password to get started:

${link}

The link works once, within ${settings.linkDays} days.`,
    );
  } catch (error) {
    const { statusCode } = error as { statusCode?: number };
    console.error("Invite email failed:", statusCode ?? "no answer");
    throw createError({
      statusCode: 502,
      statusMessage: "The email couldn't be sent",
    });
  }

  const userId = generateId();
  await database.batch([
    database
      .insert(user)
      .values({ id: userId, name, email, storeId: owner.storeId }),
    database.insert(verification).values({
      id: generateId(),
      identifier: `reset-password:${token}`,
      value: userId,
      expiresAt: new Date(Date.now() + settings.linkDays * 24 * 60 * 60 * 1000),
    }),
  ]);
});
