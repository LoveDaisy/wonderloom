import { visit } from 'unist-util-visit';
import { applyEdits, escapeHtml, parseMarkdown } from './convert.mjs';

// Site-authored notes are distinct from historical author prose. Match exact H2
// text and insert at the end of that section, never splice inside a paragraph.
export function insertSectionNotes(markdown, notes = []) {
  const headings = [];
  visit(parseMarkdown(markdown), 'heading', node => { if (node.depth === 2) headings.push(node); });
  const text = node => node.value ?? (node.children ?? []).map(text).join('');
  const edits = notes.map(note => {
    const matches = headings.filter(node => text(node) === note.afterSection);
    if (matches.length !== 1) throw new Error(`Editorial note requires exactly one section: ${note.afterSection}`);
    const index = headings.indexOf(matches[0]);
    const position = headings[index + 1]?.position.start.offset ?? markdown.length;
    const paragraphs = note.paragraphs.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('');
    if (!/^\/(?!\/)[^\s"<>]*$/.test(note.href)) throw new Error('Editorial note must use a site-relative link');
    return { start: position, end: position, value: `\n\n<aside class="article-site-note" aria-label="本站旁注"><p><strong>本站旁注</strong></p>${paragraphs}<p><a href="${escapeHtml(note.href)}">${escapeHtml(note.label)}</a></p></aside>\n\n` };
  });
  return applyEdits(markdown, edits);
}
