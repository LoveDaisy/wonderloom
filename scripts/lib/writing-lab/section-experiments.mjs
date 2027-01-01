import { visit } from 'unist-util-visit';
import { applyEdits, escapeHtml, parseMarkdown } from './convert.mjs';

export function insertSectionExperiments(markdown, sections = []) {
  const headings = [];
  const text = node => node.value ?? (node.children ?? []).map(text).join('');
  visit(parseMarkdown(markdown), 'heading', node => { if (node.depth === 2) headings.push(node); });
  const ids = new Set(), usedHeadings = new Set();
  const edits = sections.map(section => {
    const matches = headings.filter(node => text(node) === section.heading);
    if (matches.length !== 1) throw new Error(`Experiment requires exactly one section: ${section.heading}`);
    if (!/^[a-z][a-z0-9-]*$/.test(section.id) || ids.has(section.id) || usedHeadings.has(section.heading)) throw new Error('Invalid or duplicate experiment section identity');
    ids.add(section.id); usedHeadings.add(section.heading);
    if (!section.conditions.trim() || !section.links.length) throw new Error('Experiment requires conditions and links');
    const links = section.links.map(link => {
      const url = new URL(link.url);
      if (url.protocol !== 'https:' || url.username || url.password || !link.label.trim()) throw new Error('Experiment requires an HTTPS public link and label');
      return `<li><a href="${escapeHtml(link.url)}">${escapeHtml(link.label)}</a></li>`;
    }).join('');
    if (section.kind !== undefined && section.kind !== 'methods') throw new Error('Invalid experiment kind');
    const title = section.kind === 'methods' ? '比较前，先看方法与条件' : '到实验里试一试';
    const position = headings[headings.indexOf(matches[0]) + 1]?.position.start.offset ?? markdown.length;
    return { start: position, end: position, value: `\n\n<aside class="article-site-note" aria-label="${section.kind === 'methods' ? '方法与条件' : '交互实验'}"><p><strong>${title}</strong></p><p>${escapeHtml(section.conditions)}</p><ul>${links}</ul></aside>\n\n` };
  });
  return applyEdits(markdown, edits);
}

// Astro's heading collector preserves these IDs and uses them for both TOCs.
// Metadata is emitted only by the trusted sync configuration, not author prose.
export function remarkSectionAnchors() {
  return (tree, file) => {
    const sections = file.data.astro?.frontmatter?.sectionAnchors ?? [];
    const text = node => node.value ?? (node.children ?? []).map(text).join('');
    const seen = new Set();
    visit(tree, 'heading', node => {
      const section = sections.find(section => node.depth === 2 && text(node) === section.heading);
      if (!section) return;
      if (seen.has(section.id) || !/^[a-z][a-z0-9-]*$/.test(section.id)) throw new Error('Invalid or duplicate explicit section anchor');
      seen.add(section.id);
      node.data ??= {};
      node.data.hProperties = { ...node.data.hProperties, id: section.id };
    });
    if (seen.size !== sections.length) throw new Error('Explicit section anchor is absent from the rendered article');
  };
}
