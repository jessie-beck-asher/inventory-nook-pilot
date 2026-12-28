import { generateId } from "better-auth";
import { settings } from "../../../shared/settings";
import { user, verification } from "../../database/auth-schema";

/**
 * Adds a staff member to the owner's store and makes their one-time link for picking a password.
 * Owner-only, because it has no rule in shared/settings.ts.
 * name, email: From the form. The email is saved in lowercase, the way sign-in looks it up.
 * storeId: Always the owner's own store. The role isn't set, so Postgres makes them staff.
 * onConflictDoNothing: If the email already has an account, nothing is added and no row comes back.
 * token: The secret part of the link. 32 random letters and numbers, so it can't be guessed.
 * identifier: The name Better Auth looks for when a password gets picked. It checks the expiry and deletes the row once used.
 * 400, 409: 400 means the name, email or the owner's store is missing. 409 means the email already has an account.
 */
export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const storeId = event.context.user.storeId;
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !storeId) {
    throw createError({
      statusCode: 400,
      statusMessage: "A name, an email and a store are needed",
    });
  }

  const [added] = await database
    .insert(user)
    .values({ id: generateId(), name, email, storeId })
    .onConflictDoNothing({ target: user.email })
    .returning({ id: user.id });
  if (!added) {
    throw createError({
      statusCode: 409,
      statusMessage: "That email already has an account",
    });
  }

  const token = generateId(32);
  await database.insert(verification).values({
    id: generateId(),
    identifier: `reset-password:${token}`,
    value: added.id,
    expiresAt: new Date(Date.now() + settings.linkDays * 24 * 60 * 60 * 1000),
  });
  return { token };
});
