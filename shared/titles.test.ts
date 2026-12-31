import { describe, expect, it } from "vitest";
import { readTitleFormat } from "./titles";

const title = { key: "title", look: "plain" };
const author = { key: "author", look: "by" };

describe("readTitleFormat", () => {
  it("keeps the parts in order", () => {
    const format = [title, { key: "series", look: "dash" }, author];
    expect(readTitleFormat(format)).toEqual(format);
  });

  it("drops anything extra", () => {
    expect(readTitleFormat([{ ...title, note: "hi" }])).toEqual([title]);
  });

  it("needs the book's own title first", () => {
    expect(readTitleFormat([author])).toBeNull();
    expect(readTitleFormat([author, title])).toBeNull();
    expect(readTitleFormat([])).toBeNull();
  });

  it("refuses the same part twice", () => {
    expect(readTitleFormat([title, author, author])).toBeNull();
  });

  it("refuses parts and looks that aren't on the lists", () => {
    expect(readTitleFormat([title, { key: "price", look: "plain" }])).toBeNull();
    expect(readTitleFormat([title, { key: "format", look: "by" }])).toBeNull();
    expect(readTitleFormat([title, { key: "author", look: "plain" }])).toBeNull();
    expect(readTitleFormat([title, { key: "toString", look: "by" }])).toBeNull();
  });

  it("refuses things that aren't a list of parts", () => {
    expect(readTitleFormat(undefined)).toBeNull();
    expect(readTitleFormat("title")).toBeNull();
    expect(readTitleFormat([null])).toBeNull();
  });
});
