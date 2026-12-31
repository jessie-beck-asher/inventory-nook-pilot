import { describe, expect, it } from "vitest";
import {
  categoryName,
  readAuthor,
  searchWords,
  toBook,
  toVersions,
  type SquareItem,
} from "./books";

describe("readAuthor", () => {
  it("reads the name after by, without the format", () => {
    expect(readAuthor("Moon Bakery by Ana Reed (Paperback)")).toBe("Ana Reed");
    expect(readAuthor("Moon Bakery (Signed) by Ana Reed")).toBe("Ana Reed");
  });

  it("uses the last by when the title has its own", () => {
    expect(readAuthor("Side by Side by Ana Reed")).toBe("Ana Reed");
  });

  it("finds nothing when there's no author", () => {
    expect(readAuthor("Moon Bakery")).toBeNull();
    expect(readAuthor("Moon Bakery by (Paperback)")).toBeNull();
  });
});

const covers = new Map([["picture-1", "https://example.com/cover.jpg"]]);
const item = (changes: SquareItem["item_data"] = {}): SquareItem => ({
  id: "item-1",
  item_data: {
    name: "Moon Bakery by Ana Reed (Paperback)",
    product_type: "REGULAR",
    image_ids: ["picture-1", "picture-2"],
    variations: [
      { id: "special-order", item_variation_data: { sku: "MB-SO" } },
      {
        id: "in-stock",
        item_variation_data: {
          upc: "9780000000002",
          sku: "MB",
          price_money: { amount: 1899 },
        },
      },
    ],
    ...changes,
  },
});

describe("toBook", () => {
  it("uses the variation that has the ISBN", () => {
    expect(toBook(item(), covers)).toEqual({
      squareItemId: "item-1",
      squareVariationId: "in-stock",
      title: "Moon Bakery by Ana Reed (Paperback)",
      author: "Ana Reed",
      isbn: "9780000000002",
      sku: "MB",
      priceCents: 1899,
      coverUrl: "https://example.com/cover.jpg",
    });
  });

  it("leaves blanks for what Square doesn't have", () => {
    const variations = [
      { id: "only", item_variation_data: { upc: "9790000000001" } },
    ];
    expect(toBook(item({ image_ids: [], variations }), covers)).toMatchObject({
      sku: null,
      priceCents: null,
      coverUrl: null,
    });
  });

  it("skips anything that isn't a book", () => {
    const candle = [
      { id: "candle", item_variation_data: { upc: "0850000000001" } },
    ];
    expect(toBook(item({ variations: candle }), covers)).toBeNull();
    expect(toBook(item({ variations: [] }), covers)).toBeNull();
  });

  it("skips events, and archived or deleted books", () => {
    expect(toBook(item({ product_type: "EVENT" }), covers)).toBeNull();
    expect(toBook(item({ is_archived: true }), covers)).toBeNull();
    expect(toBook({ ...item(), is_deleted: true }, covers)).toBeNull();
  });
});

describe("toVersions", () => {
  it("lists each one, with no count for the ones Square isn't counting", () => {
    expect(toVersions(item(), new Map([["in-stock", 0]]))).toEqual([
      { id: "special-order", name: "", priceCents: null, stock: null },
      { id: "in-stock", name: "", priceCents: 1899, stock: 0 },
    ]);
  });
});

describe("categoryName", () => {
  it("puts what it's inside of first, from the top down", () => {
    const path_to_root = [{ category_name: "Romance" }, { category_name: "Books" }];
    expect(categoryName({ category_data: { name: "Small Town", path_to_root } })).toBe(
      "Books › Romance › Small Town",
    );
  });

  it("is only the name when it isn't inside another", () => {
    expect(categoryName({ category_data: { name: "Books", path_to_root: [] } })).toBe("Books");
    expect(categoryName({ category_data: { name: "Books" } })).toBe("Books");
  });
});

describe("searchWords", () => {
  it("splits into lowercase words", () => {
    expect(searchWords("  Reed  MOON ")).toEqual(["reed", "moon"]);
    expect(searchWords("")).toEqual([]);
  });

  it("takes the dashes out of an ISBN, but not out of a title", () => {
    expect(searchWords("978-1-63557-556-9")).toEqual(["9781635575569"]);
    expect(searchWords("Catch-22")).toEqual(["catch-22"]);
  });

  it("straightens apostrophes, and treats % and _ as plain characters", () => {
    expect(searchWords("Collector’s")).toEqual(["collector's"]);
    expect(searchWords("100% my_sku")).toEqual(["100\\%", "my\\_sku"]);
  });
});
