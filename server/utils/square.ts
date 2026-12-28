/**
 * Square's address for this environment. The sandbox is Square's practice area, with its own address and fake stores.
 * Only the exact word "production" reaches real stores, so a missing or mistyped value can't.
 */
export function squareAddress() {
  return useRuntimeConfig().squareEnvironment === "production"
    ? "https://connect.squareup.com"
    : "https://connect.squareupsandbox.com";
}
