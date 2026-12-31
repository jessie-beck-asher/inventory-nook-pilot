import { describe, expect, it } from "vitest";
import { readTitle, suggestTitle, writeTitle } from "./title-rules";
import { parts, type PartKey, type TitleFormat } from "./titles";

/**
 * Title (Special Edition) by Author Name (Paperback)
 */
const brackets: TitleFormat = [
  { key: "title", look: "plain" },
  { key: "edition", look: "brackets" },
  { key: "author", look: "by" },
  { key: "format", look: "brackets" },
];

/**
 * Title - Author Name (Series #2) - Paperback
 */
const dashes: TitleFormat = [
  { key: "title", look: "plain" },
  { key: "author", look: "dash" },
  { key: "series", look: "brackets" },
  { key: "format", look: "dash" },
];

/**
 * Every format a store can build: the title first, then any of the other parts, in any order, written any way.
 */
function everyFormat(format: TitleFormat = [{ key: "title", look: "plain" }]): TitleFormat[] {
  const unused = (Object.keys(parts) as PartKey[]).filter(
    (key) => !format.some((part) => part.key === key),
  );
  return [
    format,
    ...unused.flatMap((key) =>
      parts[key].looks.flatMap((look) => everyFormat([...format, { key, look }])),
    ),
  ];
}

describe("suggestTitle", () => {
  it.each([
    ["LOVE HYPOTHESIS", "Love Hypothesis"],
    ["iron flame", "Iron Flame"],
    ["Red white & royal blue", "Red White & Royal Blue"],
    ["Twisted love: a novel", "Twisted Love: A Novel"],
    ["Tales And Tides Of The Sea", "Tales and Tides of the Sea"],
    ["The Shore I Dreamed Of", "The Shore I Dreamed Of"],
    ["Catch-22 by JOSEPH HELLER", "Catch-22 by Joseph Heller"],
    ["moon bakery by ana reed", "Moon Bakery by Ana Reed"],
    ["Moon Bakery by REED, ANA", "Moon Bakery by Ana Reed"],
    ["Moon Bakery by TJ REED", "Moon Bakery by TJ Reed"],
    ["İİİİ Moon by REED, ANA", "İİİİ Moon by Ana Reed"],
    ["Moon Bakery by A.J. REED", "Moon Bakery by A.J. Reed"],
    ["Moon Bakery By Ana Reed (MASS MARKET PAPERBACK)", "Moon Bakery by Ana Reed (Paperback)"],
    ["Moon Bakery Paperback by Ana Reed", "Moon Bakery by Ana Reed (Paperback)"],
    ["Moon Bakery - Hardback", "Moon Bakery (Hardcover)"],
    ["Moon Bakery by Ana Reed (Paperback) - Signed", "Moon Bakery (Signed) by Ana Reed (Paperback)"],
    ["Moon Bakery 10th Anniversary Edition by Ana Reed", "Moon Bakery (10th Anniversary Edition) by Ana Reed"],
    ["Moon Bakery: Book 2 of the Moon Duet by Ana Reed", "Moon Bakery by Ana Reed"],
  ])("cleans up %s", (before, after) => {
    expect(suggestTitle(before, brackets)).toBe(after);
  });

  it.each([
    "Moon Bakery",
    "Moon Bakery (Deluxe Collector's Edition) by Ana Reed (Hardcover)",
    "Moon Bakery (Special Edition) (Signed) by Ana Reed",
    "Moon Bakery (Large Print) by Ana Reed (Paperback)",
    "Moon Bakery (Movie Tie-In) by Ana Reed (Paperback)",
    "Moon Bakery by Daphne du Reed and Sam Lee",
    "Moon Bakery by Ana Reed, Sam Lee",
    "Side by Side by Ana Reed",
    "Stand by Me",
    "Paperback Writer by Ana Reed",
    "Dune: Part Two",
    "1984",
  ])("leaves %s alone", (title) => {
    expect(suggestTitle(title, brackets)).toBe(title);
  });

  it("only takes an author after a dash if the store writes them that way", () => {
    const title = "Moon Bakery - Ana Reed";
    expect(readTitle(title, dashes).author).toBe("Ana Reed");
    expect(readTitle(title, brackets).author).toBeNull();
    expect(suggestTitle(title, brackets)).toBe(title);
  });

  it("changes one store's format to another's, and then leaves it alone", () => {
    const title = "Moon Bakery - Ana Reed (Moon Duet #2) - Paperback";
    expect(suggestTitle("Moon Bakery (Moon Duet, Book Two) by Ana Reed (Paperback)", dashes)).toBe(title);
    expect(suggestTitle(title, dashes)).toBe(title);
  });

  it("never changes a title that's already right, in any format a store can build", () => {
    for (const start of [
      "Moon Bakery (Special Edition) by Ana Reed (Moon Duet #2) (Hardcover)",
      "Moon Bakery (Special Edition) (Signed) by Ana Reed",
      "Moon Bakery - Special Edition (Signed) by Ana Reed (Hardcover) (Paperback)",
      "Moon Bakery (Moon Duet #2) (Sun Saga #1) by Ana Reed",
    ]) {
      for (const format of everyFormat()) {
        const title = suggestTitle(start, format);
        expect(suggestTitle(title, format)).toBe(title);
      }
    }
  });

  it("keeps the whole title if it's only a cover or an edition", () => {
    expect(suggestTitle("(Paperback)", brackets)).toBe("(Paperback)");
    expect(suggestTitle("", brackets)).toBe("");
  });
});

describe("readTitle", () => {
  it.each([
    ["Moon Bakery (Moon Duet, Book 2)", "Moon Duet #2"],
    ["Moon Bakery (Moon Series #2.5)", "Moon #2.5"],
    ["Moon Bakery (Book Two of the Moon Duet)", "Moon Duet #2"],
    ["Moon Bakery: Volume 3 of the Moon Saga", "Moon Saga #3"],
    ["Moon Bakery (The Moon Trilogy)", "The Moon Trilogy"],
    ["Moon Bakery (Moon Series, 1)", "Moon #1"],
    ["Moon Bakery (Part of the Moon Series)", "Moon Series"],
    ["Moon Bakery: The Moon Trilogy", "The Moon Trilogy"],
    ["Moon Bakery: The Moon Trilogy, Book 1 by Ana Reed", "Moon Trilogy #1"],
    ["Moon Bakery, A Moon Series Novel", "Moon Series"],
    ["Moon Bakery - Moon Duology by Ana Reed", "Moon Duology"],
    ["Moon Bakery (Movie Tie-In)", null],
    ["Moon Bakery: A Novel", null],
    ["The Moon Trilogy", null],
    ["A Series of Small Moons", null],
  ])("finds the series in %s", (title, series) => {
    expect(readTitle(title, brackets).series).toBe(series);
  });
});

describe("writeTitle", () => {
  it("skips a missing part, along with its by or brackets", () => {
    const book = { title: "Moon Bakery", author: null, format: "Paperback", edition: null, series: null };
    expect(writeTitle(book, brackets)).toBe("Moon Bakery (Paperback)");
  });
});
