import assert from 'node:assert/strict';
import { visit } from 'unist-util-visit';
import { parseMarkdown } from '../../scripts/lib/writing-lab/convert.mjs';

// Use published membership rather than the migration snapshot's chapter range.
export function assertPublishedCalendarNavigation(manifest, documents) {
  const routes = new Set(manifest.articles.filter(article => article.manuscriptSourceId === 'calendar').map(article => `/writing/articles/${article.id}/`));
  for (const { id, content } of documents) {
    visit(parseMarkdown(content), node => {
      if (!['link', 'definition'].includes(node.type)) return;
      const path = new URL(node.url, 'https://wonderloom.space').pathname;
      if (path.startsWith('/writing/articles/calendar-')) assert(routes.has(path), `${id}: link to unpublished calendar article: ${path}`);
    });
    if (!routes.has('/writing/articles/calendar-6/')) assert(!/^下一篇[:：].*6/m.test(content), `${id}: do not advertise an unpublished sixth chapter`);
  }
}
