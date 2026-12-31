import { readingAttributeHtml } from '../../../src/lib/reading-images.mjs';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import { visit } from 'unist-util-visit';

// Parse for source ranges only. Never stringify the author's Markdown.
export const parseMarkdown = (text) => unified().use(remarkParse).use(remarkMath).use(remarkGfm).parse(text);
// Asset selection and generation must see the same math grammar. Positions in
// the returned nodes address `markdown`, never the caller's pre-normalized text.
// Keep image-like syntax inside math/code opaque, and fail closed on media we
// cannot convert. Callers may edit only the exact returned string.
export function selectManuscriptImages(text) {
  const markdown = normalizeMathFences(text), tree = parseMarkdown(markdown), images = [], tableImages = new Map();
  visit(tree, 'image', node => { images.push(node); });
  visit(tree, 'table', table => {
    const [header, ...rows] = table.children;
    const imageOnly = cell => cell.children.length === 1 && (cell.children[0].type === 'image' ||
      ['link', 'linkReference'].includes(cell.children[0].type) && cell.children[0].children.length === 1 && cell.children[0].children[0].type === 'image');
    // Opt in only complete image comparison rows, never mixed scientific data.
    let headerImage = false;
    visit(header, 'image', () => { headerImage = true; });
    const comparison = header.children.length >= 2 && rows.length > 0 && !headerImage &&
      rows.every(row => row.children.length === header.children.length && row.children.every(imageOnly));
    visit(table, 'image', image => { tableImages.set(image, { comparison, columns: header.children.length }); });
    // Inline formatting may separate an image from its authored wrapping link.
    visit(table, ['link', 'linkReference'], link => {
      visit(link, 'image', image => { tableImages.get(image).link = link; });
    });
  });
  visit(tree, 'imageReference', () => { throw new Error('Reference images require explicit conversion support'); });
  visit(tree, 'html', node => { if (/<(?:img|video|audio|iframe)\b/i.test(node.value)) throw new Error('Embedded media must use Markdown images'); });
  return { markdown, images, tableImages };
}
export function applyEdits(text, edits) {
  let boundary = text.length;
  // Replace ranges before inserting at their start; reverse shared insertions
  // so their final text retains the caller's order (e.g. originals after a link).
  for (const { start, end, value = '' } of edits.toReversed().sort((a, b) => b.start - a.start || b.end - a.end)) {
    if (end > boundary || start > end) throw new Error('Overlapping manuscript edits');
    text = text.slice(0, start) + value + text.slice(end);
    boundary = start;
  }
  return text;
}
const plain = (node) => node.value ?? (node.children ?? []).map(plain).join('');
const range = (node, value = '') => ({ start: node.position.start.offset, end: node.position.end.offset, value });
export function stripPublicationScaffolding(markdown) {
  const tree = parseMarkdown(markdown), edits = [];
  const archive = tree.children.find((n) => n.type === 'heading' && n.depth === 2 && plain(n).trim() === '附：成稿前提纲存档');
  const limit = archive?.position.start.offset ?? markdown.length;
  if (archive) edits.push({ start: limit, end: markdown.length });
  const title = tree.children.find((n) => n.type === 'heading' && n.depth === 1);
  if (title && title.position.start.offset < limit) edits.push(range(title));
  for (const node of tree.children.slice(0, 3)) if (node.type === 'paragraph' && /^tags:\s*/.test(plain(node)) && node.position.start.offset < limit) edits.push(range(node));
  visit(tree, 'html', (node) => {
    if (node.position.start.offset < limit && /^<!--[^]*-->$/.test(node.value.trim())) edits.push(range(node));
  });
  return applyEdits(markdown, edits).trim() + '\n';
}
export function rewriteLinks(markdown, resolveWiki, resolveExternal) {
  const tree = parseMarkdown(markdown), edits = [];
  visit(tree, (node, _index, parent) => {
    if (node.type === 'link' || node.type === 'definition') {
      const replacement = resolveExternal(node.url);
      if (replacement) {
        const raw = markdown.slice(node.position.start.offset, node.position.end.offset);
        // Replace only the destination, keeping label, title and formatting bytes.
        const start = node.type === 'definition' ? raw.indexOf(':') + 1 : raw.lastIndexOf('](') + 2;
        const position = raw.indexOf(node.url, start);
        if (position < 0) throw new Error(`Cannot locate link destination: ${node.url}`);
        edits.push({ start: node.position.start.offset + position, end: node.position.start.offset + position + node.url.length, value: replacement });
      }
    }
    if (!resolveWiki || node.type !== 'text' || ['link', 'image', 'linkReference'].includes(parent?.type)) return;
    const raw = markdown.slice(node.position.start.offset, node.position.end.offset);
    for (const match of raw.matchAll(/(!?)\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)) {
      if (match.index && raw[match.index - 1] === '\\') continue;
      const [full, embed, target, alias] = match;
      if (embed) throw new Error(`Unsupported wiki image; use Markdown image syntax: ${target}`);
      const resolved = resolveWiki(target.trim());
      const label = alias ?? target;
      edits.push({ start: node.position.start.offset + match.index, end: node.position.start.offset + match.index + full.length, value: resolved ? `[${label}](${resolved})` : label });
    }
  });
  return applyEdits(markdown, edits);
}
export const escapeHtml = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
// A table cell accepts phrasing content, not blank lines or block figures.
// Keep an authored wrapping link intact; provide a separate original-image link
// after it rather than generating nested anchors or discarding its destination.
export function tableImageEdits(image, context, { url, alt, width, height, attributes = { src: url } }) {
  // GFM splits on literal pipes even inside inline HTML attributes.
  const attribute = value => escapeHtml(value).replaceAll('|', '&#124;').replaceAll('\n', '&#10;').replaceAll('\r', '&#13;');
  const href = attribute(url), label = attribute(`${alt}（查看原图）`);
  const img = `<img class="article-table-image${context.comparison ? ' article-comparison-image' : ''}"${readingAttributeHtml(attributes)} alt="${attribute(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async" />`;
  const original = content => `<a class="article-image-original" href="${href}" aria-label="${label}">${content}</a>`;
  if (context.link) return [range(image, img), { start: context.link.position.end.offset, end: context.link.position.end.offset, value: ` ${original('查看原图')}` }];
  return [range(image, original(`${img}<span>查看原图</span>`))];
}
// remark-math requires standalone display fences. Historical exports may share
// a fence with TeX, append a Markdown hard-break after it, or use lazy quote
// continuation lines. Normalize those delimiters, never the TeX. Inline math,
// indented/fenced code and already canonical quotes stay unchanged.
export function normalizeMathFences(markdown) {
  let codeFence = null, mathPrefix = null;
  return markdown.split('\n').map(line => {
    const quote = line.match(/^ {0,3}(?:> ?)+/)?.[0] ?? '';
    const unquoted = quote ? line.slice(quote.length) : line;
    if (mathPrefix !== null) {
      const prefix = mathPrefix;
      // Markdown's optional trailing hard-break is outside the closing fence.
      const closing = unquoted.match(/^(.*?)\$\$\\?\s*$/);
      if (closing) {
        mathPrefix = null;
        return closing[1].trim() ? `${prefix}${closing[1]}\n${prefix}$$` : `${prefix}$$`;
      }
      return prefix && !quote ? prefix + line : line;
    }
    if (codeFence !== null) {
      if (new RegExp(`^ {0,3}${codeFence[0]}{${codeFence.length},}\\s*$`).test(unquoted)) codeFence = null;
      return line;
    }
    if (/^ {4,}/.test(unquoted)) return line;
    const opener = unquoted.match(/^ {0,3}(`{3,}|~{3,})/);
    if (opener) { codeFence = opener[1]; return line; }
    const prefix = quote + unquoted.match(/^ */)[0], body = unquoted.trim();
    if (!body.startsWith('$$')) return line;
    const fenceCount = (body.match(/\$\$/g) ?? []).length;
    const complete = body.match(/^\$\$(.+?)\$\$\\?$/);
    if (complete && fenceCount === 2) return `${prefix}$$\n${prefix}${complete[1]}\n${prefix}$$`;
    // Other balanced pairs belong to prose, not display blocks.
    if (fenceCount !== 1) return line;
    mathPrefix = prefix;
    return body === '$$' ? line : `${prefix}$$\n${prefix}${body.slice(2)}`;
  }).join('\n');
}

// Only an immediate image + newline + emphasized caption paragraph opts in.
// Render an explicit inline vocabulary and escape author text/URLs.
export function richFigureCaption(markdown, image, resolveUrl = url => url) {
  let paragraph;
  visit(parseMarkdown(markdown), 'paragraph', node => {
    const [first, newline, caption] = node.children;
    if (node.children.length === 3 && first.type === 'image' && first.position.start.offset === image.position.start.offset && newline.type === 'text' && newline.value === '\n' && caption.type === 'emphasis') paragraph = node;
  });
  if (!paragraph) return undefined;
  const render = node => {
    const children = () => (node.children ?? []).map(render).join('');
    switch (node.type) {
      case 'text': return escapeHtml(node.value);
      case 'inlineCode': return `<code>${escapeHtml(node.value)}</code>`;
      case 'strong': return `<strong>${children()}</strong>`;
      case 'emphasis': return `<em>${children()}</em>`;
      case 'delete': return `<del>${children()}</del>`;
      case 'break': return '<br />';
      case 'link': {
        const url = resolveUrl(node.url);
        if (!/^(https?:\/\/|\/[^/]|#)/i.test(url)) throw new Error(`Unsupported caption URL: ${node.url}`);
        return `<a href="${escapeHtml(url)}"${node.title ? ` title="${escapeHtml(node.title)}"` : ''}>${children()}</a>`;
      }
      default: throw new Error(`Unsupported caption inline node: ${node.type}`);
    }
  };
  return { start: paragraph.position.start.offset, end: paragraph.position.end.offset, html: paragraph.children[2].children.map(render).join('') };
}
