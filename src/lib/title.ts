// Post titles may italicize with Markdown markers, like a book title in
// "notes on *Letters to a Young Poet*" (or _Letters to a Young Poet_).

const ITALIC = /\*([^*]+)\*|(?<![\w])_([^_]+)_(?![\w])/g;

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** The title as HTML, with italics, for set:html. */
export function titleHtml(title: string): string {
  return escapeHtml(title).replace(ITALIC, (_, a, b) => `<em>${a ?? b}</em>`);
}

/** The title as plain text, markers dropped (tab title, RSS). */
export function titleText(title: string): string {
  return title.replace(ITALIC, (_, a, b) => a ?? b);
}
