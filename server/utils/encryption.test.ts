import { describe, expect, it } from "vitest";
import { decrypt, encrypt } from "./encryption";

const key = btoa("a".repeat(32));
const otherKey = btoa("b".repeat(32));

describe("encryption", () => {
  it("turns scrambled text back into what it was", async () => {
    const saved = await encrypt("square-token", key);
    expect(saved).not.toContain("square-token");
    expect(await decrypt(saved, key)).toBe("square-token");
  });

  it("looks different every time", async () => {
    expect(await encrypt("same", key)).not.toBe(await encrypt("same", key));
  });

  it("can't be read with another key, or after being changed", async () => {
    const saved = await encrypt("square-token", key);
    await expect(decrypt(saved, otherKey)).rejects.toThrow();
    const other = await encrypt("something else", key);
    const mixed = `${saved.split(".")[0]}.${other.split(".")[1]}`;
    await expect(decrypt(mixed, key)).rejects.toThrow();
  });
});
