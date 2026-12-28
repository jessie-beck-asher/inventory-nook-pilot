import { asc, eq } from "drizzle-orm";
import { user } from "../../database/auth-schema";

/**
 * Lists everyone in the signed-in owner's store, by name. Owner-only, because it has no rule in shared/settings.ts.
 * select: Only what the staff page shows.
 * where: Keeps the list to the owner's own store.
 */
export default defineEventHandler((event) =>
  database
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      canEditItems: user.canEditItems,
    })
    .from(user)
    .where(eq(user.storeId, event.context.user.storeId))
    .orderBy(asc(user.name)),
);
