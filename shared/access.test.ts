import { describe, expect, it } from "vitest";
import { isAllowed, type ApiRule } from "./access";

const rules: ApiRule[] = [
  { path: "/api/books", view: "everyone", change: "canEditItems" },
  { path: "/api/staff", view: "owner", change: "owner" },
];
const owner = { role: "owner", canEditItems: false };
const staff = { role: "staff", canEditItems: false };
const editor = { role: "staff", canEditItems: true };

describe("isAllowed", () => {
  it("lets owners do everything, even with the toggle off", () => {
    expect(isAllowed(owner, "POST", "/api/books/12", rules)).toBe(true);
    expect(isAllowed(owner, "DELETE", "/api/staff/3", rules)).toBe(true);
    expect(isAllowed(owner, "GET", "/api/no-rule", rules)).toBe(true);
  });

  it("lets all staff view, but only staff with the toggle edit", () => {
    expect(isAllowed(staff, "GET", "/api/books", rules)).toBe(true);
    expect(isAllowed(staff, "POST", "/api/books/12", rules)).toBe(false);
    expect(isAllowed(editor, "POST", "/api/books/12", rules)).toBe(true);
  });

  it("keeps staff out of owner-only routes, even with the toggle on", () => {
    expect(isAllowed(editor, "GET", "/api/staff", rules)).toBe(false);
    expect(isAllowed(editor, "POST", "/api/staff", rules)).toBe(false);
  });

  it("treats a route with no rule as owner-only", () => {
    expect(isAllowed(editor, "GET", "/api/no-rule", rules)).toBe(false);
    expect(isAllowed(editor, "GET", "/api/books-export", rules)).toBe(false);
  });
});
