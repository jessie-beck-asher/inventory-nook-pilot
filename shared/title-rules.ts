import { looks, type PartKey, type TitleFormat } from "./titles";

/**
 * Turns the title a book has in Square into the title the store wants. It only suggests: nothing is saved here.
 * Anything it doesn't recognize stays in the book's title, so nothing gets lost without someone seeing it.
 */

/**
 * What a title says about a book. A part is null when the title doesn't mention it.
 */
export type TitleParts = Record<PartKey, string | null>;

/**
 * Words the rules look for. Upper and lower case both count.
 * COVER: The kinds of cover. Paperback and hardcover have other names, which coverName turns into those two.
 * SPECIAL: Words that make an edition special. "Deluxe Collector's" is two of them.
 * NUMBERS: Numbers people spell out. The place in the list is the number.
 * BOOK_NUMBER: A book's number in its series, like 2, 2.5 or two.
 * SERIES_NAME: Words a series name often ends with.
 */
const COVER =
  "(?:(?:mass[ -]market|trade) )?(?:paperback|hardcover|hardback|hardbound|softcover)|mass[ -]market|board book";
const SPECIAL =
  "special|deluxe|illustrated|signed|limited|exclusive|large print|collector['’]?s|(?:[\\w-]+(?:st|nd|rd|th) )?anniversary";
const NUMBERS = "zero|one|two|three|four|five|six|seven|eight|nine|ten".split("|");
const BOOK_NUMBER = `\\d+(?:\\.\\d+)?|${NUMBERS.join("|")}`;
const SERIES_NAME = "series|saga|trilogy|duology|duet|quartet|chronicles";

/**
 * Suggests a title: reads what the current one says, then writes it the store's way.
 */
export function suggestTitle(title: string, format: TitleFormat) {
  return writeTitle(readTitle(title, format), format);
}

/**
 * Puts the parts together in the store's order. A missing part is skipped, along with its brackets, dash or "by".
 */
export function writeTitle(book: TitleParts, format: TitleFormat) {
  return format
    .flatMap(({ key, look }) => (book[key] ? looks[look](book[key]) : []))
    .join(" ");
}

/**
 * Finds the parts in a title from Square. Each one is taken out as it's found, and what's left is the book's own title.
 * 1. Words in brackets or after a dash, which could be a cover, an edition or a series.
 * 2. The same things on their own: "Deluxe Edition", "Book 2 of the Moon Duet", and a cover at the end or before "by".
 * 3. A series after a colon or comma, like "Moon Bakery: The Moon Trilogy".
 * 4. The author, last, so nothing else is stuck to their name. After "by", or after a dash if that's how this store
 *    writes authors. For other stores, words after a dash could be anything, so they stay in the title.
 * If nothing is left for the title, the whole thing is the title.
 * take: Looks from the end of the title to the start, and takes out what it can use. If there are two different ones of a
 *   kind, like "(Special Edition) (Signed)", only the last is taken and the other stays in the title. Going from the end
 *   means a title that's already right doesn't get its parts swapped around. If the store doesn't use that part, all of
 *   them come out, or the ones left would come out the next time.
 */
export function readTitle(squareTitle: string, format: TitleFormat): TitleParts {
  const book: TitleParts = {
    title: null,
    author: null,
    format: null,
    edition: null,
    series: null,
  };
  let rest = squareTitle.replace(/\s+/g, " ");

  function take(search: RegExp, read: (words: string) => Partial<TitleParts>) {
    for (const found of [...rest.matchAll(search)].reverse()) {
      const [part] = Object.entries(read(tidy(found[1] ?? found[2] ?? found[0])));
      if (!part) continue;
      const [key, value] = part as [PartKey, string];
      const isUsed = format.some((part) => part.key === key);
      if (isUsed && book[key] && book[key] !== value) continue;
      book[key] = value;
      rest = `${rest.slice(0, found.index)} ${rest.slice(found.index + found[0].length)}`;
    }
  }

  take(
    /[([]([^()[\]]+)[)\]]|(?<= )[-–—] ([^()[\]]+?)(?= [-–—([]| by |\s*$)/gi,
    readExtra,
  );
  take(find(`\\b(?:(?:${SPECIAL}) )+edition\\b`), readExtra);
  take(
    find(
      `(?<=\\S )(?:book|volume|vol\\.?|part) (?:${BOOK_NUMBER}) (?:of|in) .+?(?= by |\\s*$)`,
    ),
    readExtra,
  );
  take(find(`(?<=\\S )(?:${COVER})(?=\\s*$| by )`), readExtra);
  take(/(?<=\S)[:,] ([^()[\]]+?)(?= by |\s*$)/gi, (words) => {
    const series = readSeries(words);
    return series ? { series } : {};
  });

  rest = tidy(rest);
  const dash = format.some(({ key, look }) => key === "author" && look === "dash");
  for (const before of dash ? [/ by(?= )/gi, / -(?= )/g] : [/ by(?= )/gi]) {
    const last = [...rest.matchAll(before)].at(-1);
    if (!last) continue;
    const start = last.index;
    const author = readAuthorName(tidy(rest.slice(start + last[0].length)));
    if (!author) continue;
    book.author = author;
    rest = tidy(rest.slice(0, start));
    break;
  }

  if (!rest) {
    return {
      title: tidy(squareTitle),
      author: null,
      format: null,
      edition: null,
      series: null,
    };
  }
  return { ...book, title: capitalize(rest) };
}

/**
 * Says if some words are a cover, an edition or a series. Empty if they're none of those.
 */
function readExtra(words: string): Partial<TitleParts> {
  if (matches(COVER, words)) return { format: coverName(words) };
  if (matches(`.+ edition|${SPECIAL}`, words)) {
    return { edition: capitalize(words) };
  }
  const series = readSeries(words);
  return series ? { series } : {};
}

/**
 * Makes a search that finds words anywhere in a title. matches checks the whole text instead.
 */
function find(words: string) {
  return new RegExp(words, "gi");
}
function matches(words: string, text: string) {
  return new RegExp(`^(?:${words})$`, "i").test(text);
}

/**
 * Cleans up after a part is taken out: extra spaces, and dashes, colons or commas left hanging at either end.
 */
function tidy(text: string) {
  return text
    .replace(/\s+/g, " ")
    .replace(/^[\s:,|–—-]+|[\s:,|–—-]+$/g, "");
}

/**
 * Gives a cover its usual name. Every kind of paperback is Paperback and every kind of hardcover is Hardcover.
 */
function coverName(text: string) {
  if (/paperback|softcover|mass/i.test(text)) return "Paperback";
  if (/hard/i.test(text)) return "Hardcover";
  return capitalize(text);
}

/**
 * Reads a series, written as "Moon Duet #2", or without the number if there isn't one. Null if it isn't a series.
 * "Book 2 of the Moon Duet", "Moon Duet, Book 2" and "Moon Duet #2" all mean the same thing. A name with no number only
 * counts if it ends in a word like Duet or Series. Otherwise "(Movie Tie-In)" would look like a series.
 * text: Without the words around the name, so "Part of the Moon Series" and "A Moon Series Novel" are both "Moon Series".
 */
function readSeries(words: string) {
  const text = words
    .replace(/^part of (?:the )?/i, "")
    .replace(/^an? (.+?)(?: (?:novel|book|romance))?$/i, "$1");
  const first = find(
    `^(?:book|volume|vol\\.?|part) (${BOOK_NUMBER}) (?:of|in) (?:the )?(.+)$`,
  ).exec(text);
  const last = find(
    `^(?:the )?(.+?)(?:,? (?:(?:book|volume|vol\\.?|part) #?|#)|, )(${BOOK_NUMBER})$`,
  ).exec(text);
  const name = first?.[2] ?? last?.[1];
  const number = first?.[1] ?? last?.[2];
  if (!name && !matches(`.+ (?:${SERIES_NAME})`, text)) return null;
  if (!name || !number) return capitalize(text);
  const digits = NUMBERS.indexOf(number.toLowerCase());
  return `${capitalize(name.replace(/ series$/i, ""))} #${digits === -1 ? number : digits}`;
}

/**
 * Reads the name after "by". Null if it doesn't look like one, so "Stand by Me" keeps its whole title.
 * A name is two to eight words that start with a capital. Small words inside a name can be lowercase, like "de" or "and".
 * Typing it all in lowercase works too.
 * "Reed, Ana" becomes "Ana Reed". With two names, like "Ana Reed, Sam Lee", the order stays.
 */
function readAuthorName(text: string) {
  const words = text.split(" ");
  const small = /^(?:and|&|with|de|del|della|der|den|du|la|le|van|von)$/i;
  const isName =
    words.length >= 2 &&
    words.length <= 8 &&
    (text === text.toLowerCase() ||
      words.every((word) => small.test(word) || /^\p{Lu}/u.test(word))) &&
    !/\d|#/.test(text);
  if (!isName) return null;

  const name = text.replace(/^((?:(?:de|du|la|le|van|von) )?[^\s,]+), ([^,]+)$/i, (found, last, first) =>
    /^(?:jr|sr|phd|md)\.?$/i.test(first) || / (?:and|&) /i.test(first)
      ? found
      : `${first} ${last}`,
  );
  if (name !== name.toUpperCase() && name !== name.toLowerCase()) return name;
  return name
    .split(" ")
    .map((word) => (small.test(word) ? word.toLowerCase() : fixCaps(word)))
    .join(" ");
}

/**
 * Fixes the capitals in a title. Small words like "of" stay lowercase, unless they're first, last, or start a new part
 * after a colon or dash. If the whole thing is in capitals, every word gets fixed. Otherwise capitals people typed inside
 * a word are kept.
 */
function capitalize(text: string) {
  const shouting = text === text.toUpperCase();
  const small = /^(?:an?|the|and|but|or|for|of|in|on|at|to|by)$/i;
  const words = text.split(" ");
  return words
    .map((word, index) => {
      const starts = index === 0 || /[:?!–—-]$/.test(words[index - 1]!);
      if (small.test(word) && !starts && index < words.length - 1) {
        return word.toLowerCase();
      }
      return shouting ? fixCaps(word) : startWithCapital(word);
    })
    .join(" ");
}

/**
 * Turns "MOON" or "moon" into "Moon". Letters with no vowels, like "TJ", are initials, so they stay in capitals.
 */
function fixCaps(word: string) {
  if (/^[^aeiouy\s]+$/i.test(word) && word === word.toUpperCase()) return word;
  return word
    .toLowerCase()
    .replace(/(?<=\.)\p{L}/gu, (letter) => letter.toUpperCase())
    .split("-")
    .map(startWithCapital)
    .join("-");
}

/**
 * Makes the first letter a capital. Words that start with a number, like "10th", are left alone.
 */
function startWithCapital(word: string) {
  return /^\d/.test(word)
    ? word
    : word.replace(/\p{L}/u, (letter) => letter.toUpperCase());
}
