/**
 * Turns what Square sends into our books. Plain functions with no Nuxt in them, so they can be tested on their own.
 */

/**
 * The parts of a Square item we read. Square sends more.
 * product_type: "EVENT" for club nights.
 * image_ids: The item's pictures, main one first.
 * upc: The barcode. Square's website calls it GTIN.
 * price_money: Missing when the price gets typed in at the register.
 */
export type SquareItem = {
  id: string;
  is_deleted?: boolean;
  item_data?: {
    name?: string;
    product_type?: string;
    is_archived?: boolean;
    image_ids?: string[];
    variations?: {
      id: string;
      item_variation_data?: {
        upc?: string;
        sku?: string;
        price_money?: { amount?: number };
      };
    }[];
  };
};

/**
 * One book, ready for book_index except for its stock.
 */
export type Book = NonNullable<ReturnType<typeof toBook>>;

/**
 * Finds the author in a title like "Title (Special Edition) by Author Name (Paperback)". Null if there isn't one.
 * lastIndexOf: Uses the last " by ", because some titles have their own, like "Stand by Me by Author Name".
 * split: Drops the format in parentheses after the name.
 */
export function readAuthor(title: string) {
  const start = title.lastIndexOf(" by ");
  if (start === -1) return null;
  return title.slice(start + 4).split("(")[0]?.trim() || null;
}

/**
 * Turns one Square item into a row for book_index, without its stock. Null if it isn't a book.
 * A book has a barcode that starts with 978 or 979, which is how ISBNs start. Events, and items that are
 * archived or deleted, are skipped.
 * covers: Every picture's address, by its Square ID.
 * book: The variation with the ISBN. Special Order variations don't have one.
 */
export function toBook(item: SquareItem, covers: Map<string, string>) {
  const details = item.item_data;
  if (!details || item.is_deleted || details.is_archived || details.product_type === "EVENT") {
    return null;
  }
  const book = details.variations?.find(({ item_variation_data }) =>
    /^97[89]/.test(item_variation_data?.upc ?? ""),
  );
  const isbn = book?.item_variation_data?.upc;
  if (!book || !isbn) return null;

  const title = details.name ?? "";
  return {
    squareItemId: item.id,
    squareVariationId: book.id,
    title,
    author: readAuthor(title),
    isbn,
    sku: book.item_variation_data?.sku || null,
    priceCents: book.item_variation_data?.price_money?.amount ?? null,
    coverUrl: covers.get(details.image_ids?.[0] ?? "") ?? null,
  };
}
