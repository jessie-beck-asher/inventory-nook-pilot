import { and, eq } from "drizzle-orm";
import { user, verification } from "../../database/auth-schema";

/**
 * Removes a staff member for good. Owner-only, because it has no rule in shared/settings.ts.
 * [id] in the file name is the staff member's id, from the end of the address.
 * where: Only matches staff in the owner's own store, so another store's people, other owners and the owner themselves can't be removed.
 * Deleting the person also deletes their password and signs them out, because those tables are set to follow the user table.
 * verification: Links aren't tied to the user table that way, so any unused link is deleted here.
 * 404: Nobody matched, or they were already removed.
 */
export default defineEventHandler(async (event) => {
  const [removed] = await database
    .delete(user)
    .where(
      and(
        eq(user.id, getRouterParam(event, "id") ?? ""),
        eq(user.storeId, event.context.user.storeId),
        eq(user.role, "staff"),
      ),
    )
    .returning({ id: user.id });
  if (!removed) {
    throw createError({
      statusCode: 404,
      statusMessage: "No staff member found",
    });
  }
  await database.delete(verification).where(eq(verification.value, removed.id));
});
