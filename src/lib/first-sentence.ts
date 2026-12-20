// First sentence of a post's Markdown body, for listings with no description.
//
// Skips leading blockquotes (epigraphs), headings, code, images, lists,
// margin-note definitions and link-only lines, takes the first paragraph of prose, strips Markdown, and
// cuts at the first sentence end. A line break also ends it (poems).

const SKIP = /^\s*(>|#|```|~~~|!\[|[-*+]\s|\d+[.)]\s|\||<|\[\^[^\]]+\]:|\[[^\]]*\]\([^)]*\)\s*$)/;

function stripMarkdown(s: string): string {
  return s
    .replace(/<[^>]+>/g, '')                    // inline html (e.g. tab spans)
    .replace(/\[\^[^\]]+\]/g, '')              // margin-note markers [^1]
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')        // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')     // links -> text
    .replace(/`([^`]*)`/g, '$1')                 // inline code
    .replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, '$2')  // emphasis
    .replace(/\\$/, '')                          // trailing hard-break backslash
    .replace(/&rarr;/g, "->")
    .replace(/\s+/g, ' ')
    .trim();
}

export function firstSentence(body: string | undefined): string {
  if (!body) return '';
  let inFence = false;
  for (const block of body.trim().split(/\n\s*\n/)) {
    const lines = block.replace(/^\s*\n/, '').split('\n');
    const first = lines[0];
    if (/^\s*(```|~~~)/.test(first)) inFence = !inFence;
    if (inFence || SKIP.test(first) || !first.trim()) continue;

    const line = stripMarkdown(first);
    if (!line) continue;
    const end = line.search(/[.!?…](?=["'”’)]*(\s|$))/);
    if (end === -1) return line;
    const after = line.slice(end + 1).match(/^["'”’)]*/)?.[0] ?? '';
    return line.slice(0, end + 1) + after;
  }
  return '';
}
