/**
 * Copies all of a store's books from Square again, replacing what was there. Changes nothing in Square.
 * Owner-only, because it has no rule in shared/settings.ts.
 * count: How many books were found, for the page to show.
 */
export default defineEventHandler(async (event) => ({
  count: await replaceBooks(event.context.user.storeId),
}));
