// Goodreads shelves, fetched once at build time.
//
// Goodreads has no open API and its shelf RSS feeds now 404, but the public
// "custom widget" embed script still serves a shelf. It returns JavaScript
// holding an HTML string; we pull each book's details out of that.
//
// Quirk: Goodreads caches the widget by widget_id and keeps serving whatever
// shelf was first requested under that id. A fresh id per request (per build)
// keeps the shelf choice and the data current.

const USER_ID = '202583149';

export interface Book {
  title: string;
  author: string;
  /** Your star rating out of 5 (can be fractional, e.g. 4.5); null if none. */
  rating: number | null;
}

function decode(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

let requestCount = 0;

async function fetchShelf(shelf: string, sort: string, order: 'a' | 'd'): Promise<Book[]> {
  const widgetId = `${Date.now()}${requestCount++}`;
  const url =
    `https://www.goodreads.com/review/custom_widget/${USER_ID}.shelf` +
    `?shelf=${shelf}&sort=${sort}&order=${order}&num_books=200` +
    `&show_cover=0&show_rating=1&show_title=1&show_author=1&widget_id=${widgetId}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // Undo the JS string escaping (\" \/ \n) to get plain HTML back.
    const html = (await res.text()).replace(/\\(["\/'])/g, '$1').replace(/\\n/g, '\n');

    const books: Book[] = [];
    const entries = html.split('gr_custom_each_container').slice(1);
    for (const entry of entries) {
      const title = entry.match(/gr_custom_title[^>]*>\s*<a[^>]*>([^<]*)</);
      if (!title) continue;
      const author = entry.match(/gr_custom_author[^>]*>\s*by\s*<a[^>]*>([^<]*)</);

      // Stars are drawn as images: star_active (1), star_75pct / 50pct /
      // 25pct (partial), star_inactive (0). Fractional ratings have no
      // text label, so add up the images rather than reading the label.
      const stars = [...entry.matchAll(/star_(active|inactive|(\d+)pct)/g)];
      const rating = stars.length
        ? stars.reduce((sum, m) => sum + (m[1] === 'active' ? 1 : m[2] ? Number(m[2]) / 100 : 0), 0)
        : null;

      books.push({
        title: decode(title[1]),
        author: author ? decode(author[1]) : '',
        rating,
      });
    }
    if (books.length === 0 && entries.length > 0) throw new Error('widget markup changed');
    return books;
  } catch (err) {
    // Never fail the build over this; pages hide or note the empty shelf.
    console.warn(`[goodreads] could not load "${shelf}" shelf: ${(err as Error).message}`);
    return [];
  }
}

/** Books on the currently-reading shelf, most recently updated (e.g. a
    progress update) first. */
export const currentlyReading = await fetchShelf('currently-reading', 'date_updated', 'd');

/** Books on the read shelf, most recently read first. */
export const read = await fetchShelf('read', 'date_read', 'd');

/** When the shelves were fetched, e.g. "dec 19". */
export const fetchedOn = new Date()
  .toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  .toLowerCase();
