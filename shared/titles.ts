/**
 * How a store wants its book titles to look. No Nuxt code in here, so the page, the server and the unit tests can all use it.
 */

/**
 * The ways a part can be written in the title. Only the book's own title is plain. Everything else needs something that
 * sets it apart, or nobody could tell where one part ends and the next starts.
 */
export const looks = {
  plain: (text: string) => text,
  by: (text: string) => `by ${text}`,
  brackets: (text: string) => `(${text})`,
  dash: (text: string) => `- ${text}`,
};
type Look = keyof typeof looks;

/**
 * Everything a title can be made of.
 * name: What people see.
 * looks: The ways this part can be written. The first one is used when it's added.
 */
export const parts = {
  title: { name: "Title", looks: ["plain"] },
  author: { name: "Author", looks: ["by", "dash"] },
  format: { name: "Cover type", looks: ["brackets", "dash"] },
  edition: { name: "Special edition", looks: ["brackets", "dash"] },
  series: { name: "Series", looks: ["brackets", "dash"] },
} satisfies Record<string, { name: string; looks: Look[] }>;
export type PartKey = keyof typeof parts;

/**
 * A store's title format: its parts in order, and how each one is written. The book's own title is always first.
 */
export type TitleFormat = { key: PartKey; look: Look }[];

/**
 * Checks a title format before it's saved, because a request could hold anything. Gives back a clean copy with nothing
 * extra in it, or null if it isn't one.
 * Every part and look has to be on the lists above, no part can be there twice, and the book's own title has to be first.
 */
export function readTitleFormat(value: unknown): TitleFormat | null {
  if (!Array.isArray(value)) return null;
  const format: TitleFormat = [];
  for (const item of value) {
    const key = (Object.keys(parts) as PartKey[]).find(
      (key) => key === item?.key,
    );
    const look = key && parts[key].looks.find((look) => look === item.look);
    if (!key || !look || format.some((part) => part.key === key)) return null;
    format.push({ key, look });
  }
  return format[0]?.key === "title" ? format : null;
}
