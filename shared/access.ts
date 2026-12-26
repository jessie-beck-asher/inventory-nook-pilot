/**
 * Who can do something: anyone signed in, staff with the editing toggle on, or owners only.
 * Owners pass all three.
 */
type Access = "everyone" | "canEditItems" | "owner";

/**
 * The rule for one group of server routes. The list is in shared/settings.ts.
 * path: Where the group starts. "/api/books" also covers "/api/books/12".
 * view: Who can read (GET requests).
 * change: Who can add, edit or delete (every other kind of request).
 */
export type ApiRule = { path: string; view: Access; change: Access };

/**
 * Decides whether a person can make a request. A route with no rule is owner-only, so a forgotten rule can't let staff in.
 * user: The signed-in person.
 * method: The kind of request, such as GET or POST.
 * path: The route they're asking for.
 * rules: The list to check.
 */
export function isAllowed(
  user: { role?: string | null; canEditItems?: boolean | null },
  method: string,
  path: string,
  rules: readonly ApiRule[],
) {
  if (user.role === "owner") return true;

  const rule = rules.find(
    (rule) => path === rule.path || path.startsWith(`${rule.path}/`),
  );
  const needed = method === "GET" ? rule?.view : rule?.change;

  if (needed === "everyone") return true;
  return needed === "canEditItems" && user.canEditItems === true;
}
