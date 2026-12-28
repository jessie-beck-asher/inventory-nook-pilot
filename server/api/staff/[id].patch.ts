import { and, eq } from "drizzle-orm";
import { user } from "../../database/auth-schema";

/**
 * Switches one staff member's editing toggle on or off. Owner-only, because it has no rule in shared/settings.ts.
 * [id] in the file name is the staff member's id, from the end of the address.
 * canEditItems: The only thing this route changes. Anything else in the request is ignored.
 * where: Only matches staff in the owner's own store, so another store's people and other owners can't be changed.
 * 400, 404: 400 means the toggle wasn't on or off. 404 means nobody matched.
 */
export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const canEditItems = body?.canEditItems;
  if (typeof canEditItems !== "boolean") {
    throw createError({
      statusCode: 400,
      statusMessage: "canEditItems must be true or false",
    });
  }

  const [changed] = await database
    .update(user)
    .set({ canEditItems })
    .where(
      and(
        eq(user.id, getRouterParam(event, "id") ?? ""),
        eq(user.storeId, event.context.user.storeId),
        eq(user.role, "staff"),
      ),
    )
    .returning({ id: user.id, canEditItems: user.canEditItems });
  if (!changed) {
    throw createError({
      statusCode: 404,
      statusMessage: "No staff member found",
    });
  }
  return changed;
});
