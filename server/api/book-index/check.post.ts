/**
 * Brings our copy of the store's books up to date with Square. Changes nothing in Square.
 * Anyone signed in can use it, so staff see fresh numbers too. The rule is in shared/settings.ts.
 * changed: Whether anything was different, so the page knows to load the list again.
 */
export default defineEventHandler(async (event) => ({
  changed: await updateBooks(event.context.user.storeId),
}));
