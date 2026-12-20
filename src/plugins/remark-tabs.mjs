import { readFileSync } from 'node:fs';

// Keep tab characters and extra blank lines in Markdown prose instead of
// letting Markdown eat them.
//
// Normally a line starting with a tab becomes a code block, and any other
// tab collapses to a single space. This plugin rewrites the source before it
// is parsed: every tab on a prose line becomes <span class="tab">\t</span>,
// which global.css renders with `white-space: pre`, so tabs indent and align
// the way they do in the file.
//
// Left alone: fenced code blocks, inline `code`, and lines inside lists
// (where tabs mean nesting).

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const LIST_ITEM = /^[ \t]*([-*+]|\d+[.)])[ \t]/;
const TAB = '<span class="tab">\t</span>';

function convertLine(line) {
  // Split on inline code spans so tabs inside `code` stay literal.
  return line
    .split(/(`+[^`]*`+)/)
    .map((part, i) => (i % 2 ? part : part.replaceAll('\t', TAB)))
    .join('');
}

// One blank line is an ordinary paragraph break. Each blank line past the
// first in a run becomes an empty line on the page (see .md .blank-line).
const BLANK_LINE = '<div class="blank-line"></div>';

function keepExtraBlankLines(lines) {
  const out = [];
  let fence = null;
  let blanks = 0;
  for (const line of lines) {
    const open = line.match(FENCE);
    if (!fence && line.trim() === '') {
      blanks++;
      continue;
    }
    if (blanks) {
      out.push('');
      // Only between blocks of prose, never at the very start.
      if (out.length > 1) for (let i = 1; i < blanks; i++) out.push(BLANK_LINE, '');
      blanks = 0;
    }
    if (fence) {
      if (open && open[1][0] === fence[0] && open[1].length >= fence.length) fence = null;
    } else if (open) {
      fence = open[1];
    }
    out.push(line);
  }
  if (blanks) out.push('');
  return out;
}

export function preserveTabs(source) {
  let fence = null;
  let inList = false;

  return keepExtraBlankLines(source.split('\n'))
    .map((line) => {
      const open = line.match(FENCE);
      if (fence) {
        if (open && open[1][0] === fence[0] && open[1].length >= fence.length) fence = null;
        return line;
      }
      if (open) {
        fence = open[1];
        return line;
      }

      if (line.trim() === '') return line;
      if (LIST_ITEM.test(line)) {
        inList = true;
        return line;
      }
      // An indented line right after a list continues that list.
      if (inList && /^[ \t]/.test(line)) return line;
      inList = false;

      return line.includes('\t') ? convertLine(line) : line;
    })
    .join('\n');
}

// Astro trims a post's body before parsing, which drops a tab indent on
// the very first line. Put it back from the file itself.
function restoreLeadingTabs(document, file) {
  if (document.startsWith('\t') || !file?.path) return document;
  try {
    const raw = readFileSync(file.path, 'utf8');
    const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n/, '').replace(/^(\r?\n)+/, '');
    const lead = body.match(/^\t+/)?.[0];
    return lead && body.slice(lead.length).startsWith(document.slice(0, 20)) ? lead + document : document;
  } catch {
    return document;
  }
}

export default function remarkTabs() {
  const parse = this.parser;
  if (!parse) return;
  this.parser = (document, file) =>
    parse(preserveTabs(restoreLeadingTabs(String(document), file)), file);
}
