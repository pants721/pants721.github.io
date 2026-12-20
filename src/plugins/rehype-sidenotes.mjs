// Turn Markdown footnotes into margin notes ("sidenotes").
//
// Write them as ordinary footnotes:
//
//   the garage was full of junk.[^junk]
//
//   [^junk]: like every garage, really.
//
// Each note is moved next to the spot that references it, as
//
//   <label class="sidenote-number" for="sn-junk">1</label>
//   <input type="checkbox" id="sn-junk" class="sidenote-toggle">
//   <span class="sidenote" role="note">like every garage, really.</span>
//
// and the footnotes list at the bottom is removed. global.css floats the
// note into the right margin on wide screens; on narrow ones it stays
// hidden until the reader taps the number (the checkbox), then opens below
// the line. No JavaScript.

const isElement = (node, tag) => node?.type === 'element' && (!tag || node.tagName === tag);
const hasProp = (node, prop) => isElement(node) && node.properties?.[prop] !== undefined;

/** The footnotes <section> GFM appends, with each note's inline content by id. */
function collectNotes(tree) {
  const notes = new Map();
  let section = null;
  let sectionParent = null;

  (function walk(node, parent) {
    if (hasProp(node, 'dataFootnotes')) {
      section = node;
      sectionParent = parent;
      return;
    }
    node.children?.forEach((child) => walk(child, node));
  })(tree, null);

  if (!section) return { notes, remove: () => {} };

  (function walk(node) {
    if (isElement(node, 'li') && typeof node.properties?.id === 'string') {
      const id = node.properties.id.replace(/^user-content-fn-/, '');
      // Unwrap the note's paragraphs into one run of inline content (a
      // <span> can't hold <p>s), with line breaks between paragraphs.
      const inline = [];
      for (const block of node.children) {
        if (!isElement(block)) continue;
        const parts = isElement(block, 'p') ? block.children : [block];
        if (inline.length) inline.push({ type: 'element', tagName: 'br', properties: {}, children: [] });
        inline.push(...parts.filter((c) => !hasProp(c, 'dataFootnoteBackref')));
      }
      // Drop the space GFM leaves before the removed ↩ link.
      const last = inline.at(-1);
      if (last?.type === 'text') last.value = last.value.replace(/\s+$/, '');
      notes.set(id, inline);
      return;
    }
    node.children?.forEach(walk);
  })(section);

  return {
    notes,
    remove: () => sectionParent.children.splice(sectionParent.children.indexOf(section), 1),
  };
}

export default function rehypeSidenotes() {
  return (tree) => {
    const { notes, remove } = collectNotes(tree);
    if (!notes.size) return;

    (function walk(node) {
      if (!node.children) return;
      node.children = node.children.flatMap((child) => {
        // <sup><a data-footnote-ref href="#user-content-fn-x">1</a></sup>
        const ref = isElement(child, 'sup') && child.children.find((c) => hasProp(c, 'dataFootnoteRef'));
        if (!ref) {
          walk(child);
          return [child];
        }
        const id = String(ref.properties.href).replace(/^#user-content-fn-/, '');
        const content = notes.get(id);
        if (!content) return [child];
        const number = ref.children;
        const inputId = `sn-${id}`;
        return [
          { type: 'element', tagName: 'label', properties: { className: ['sidenote-number'], htmlFor: inputId }, children: number },
          { type: 'element', tagName: 'input', properties: { type: 'checkbox', id: inputId, className: ['sidenote-toggle'] }, children: [] },
          {
            type: 'element',
            tagName: 'span',
            properties: { className: ['sidenote'], role: 'note' },
            children: [
              { type: 'element', tagName: 'span', properties: { className: ['sidenote-label'], ariaHidden: 'true' }, children: structuredClone(number) },
              { type: 'text', value: ' ' },
              ...content,
            ],
          },
        ];
      });
    })(tree);

    remove();
  };
}
