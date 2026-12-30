import { and, asc, eq } from "drizzle-orm";
import { user } from "../../database/auth-schema";

/**
 * Lists the staff in the signed-in owner's store, by name. Owner-only, because it has no rule in shared/settings.ts.
 * select: Only what the staff page shows.
 * where: Keeps the list to the owner's own store, and leaves out owners.
 */
export default defineEventHandler((event) =>
  database
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      canEditItems: user.canEditItems,
    })
    .from(user)
    .where(
      and(
        eq(user.storeId, event.context.user.storeId),
        eq(user.role, "staff"),
      ),
    )
    .orderBy(asc(user.name)),
);
