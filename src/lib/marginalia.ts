// Links Goodreads books to the marginalia posts written about them.
//
// A post names its book in frontmatter (book: { title, author }). Titles and
// authors are compared loosely, since Goodreads adds series info, subtitles
// and punctuation: "The Myth of Sisyphus and Other Essays" matches "myth of
// sisyphus", and "J.R.R. Tolkien" matches "tolkien".
import { getCollection } from 'astro:content';
import type { Book } from '../config/goodreads';

export interface LinkedBook extends Book {
  /** URL of the marginalia post about this book, if there is one. */
  marginalia?: string;
}

function normTitle(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '') // é -> e
    .replace(/\(.*?\)/g, '')       // "(Ready Player One, #1)"
    .replace(/[:;].*$/, '')        // subtitles
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/^(the|a|an) /, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Last word of an author's name, e.g. "John Williams" -> "williams". */
function surname(s: string): string {
  const words = s.toLowerCase().normalize('NFKD').replace(/[^a-z ]/g, ' ').trim().split(/\s+/);
  return words[words.length - 1] ?? '';
}

function titlesMatch(a: string, b: string): boolean {
  const x = normTitle(a), y = normTitle(b);
  if (!x || !y) return false;
  return x === y || x.startsWith(y + ' ') || y.startsWith(x + ' ');
}

const posts = (await getCollection('ramblings', ({ data }) => !data.draft && data.type === 'marginalia'))
  .sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());

function matches(post: (typeof posts)[number], book: Book): boolean {
  const b = post.data.book!;
  return titlesMatch(b.title, book.title)
    && (!book.author || surname(b.author) === surname(book.author));
}

/** Attach a marginalia link to each book that has a post. */
export function withMarginalia(books: Book[]): LinkedBook[] {
  return books.map(book => {
    const post = posts.find(p => matches(p, book)); // newest first
    return post ? { ...book, marginalia: `/ramblings/${post.id}` } : book;
  });
}

/** Warn at build time about marginalia that match no book on the shelves,
    so a typo doesn't silently leave a book unlinked. */
export function warnUnmatched(shelves: Book[]) {
  if (shelves.length === 0) return; // Goodreads unreachable; nothing to check
  for (const post of posts) {
    if (!shelves.some(book => matches(post, book))) {
      const b = post.data.book!;
      console.warn(`[marginalia] "${post.id}" (${b.title} by ${b.author}) matches no book on goodreads`);
    }
  }
}
