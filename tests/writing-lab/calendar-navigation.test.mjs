import assert from 'node:assert/strict';
import test from 'node:test';
import { assertPublishedCalendarNavigation } from '../site/calendar-navigation.mjs';

const manifest = ids => ({ articles: ids.map(id => ({ id, manuscriptSourceId: 'calendar' })) });
const documents = content => [{ id: 'calendar-5', content }];

test('calendar navigation accepts links to published future chapters, supplements and revision previews', () => {
  const published = manifest(['calendar-1', 'calendar-5', 'calendar-6', 'calendar-10', 'calendar-10-1']);
  assert.doesNotThrow(() => assertPublishedCalendarNavigation(published, documents('详见[第六章](/writing/articles/calendar-6/)。\n\n下一篇：6\n\n[第十章](/writing/articles/calendar-10/?from=5#section)；[番外][supplement]\n\n[supplement]: /writing/articles/calendar-10-1/')));
});

test('calendar navigation rejects links to unpublished chapters even when outside the old single-digit pattern', () => {
  const unpublished = manifest(['calendar-1', 'calendar-5']);
  for (const target of ['calendar-6', 'calendar-10', 'calendar-10-1']) assert.throws(() => assertPublishedCalendarNavigation(unpublished, documents(`详见[后续](/writing/articles/${target}/#section)。`)), /link to unpublished calendar article/);
  // A same-named record from another source cannot authorize a calendar link.
  unpublished.articles.push({ id: 'calendar-6', manuscriptSourceId: 'writing-notes' });
  assert.throws(() => assertPublishedCalendarNavigation(unpublished, documents('[六](/writing/articles/calendar-6/)')), /unpublished calendar article/);
});

test('calendar sixth-chapter preview is conditional on actual publication', () => {
  const unpublished = manifest(['calendar-1', 'calendar-5']);
  assert.doesNotThrow(() => assertPublishedCalendarNavigation(unpublished, documents('[已发布第一章](/writing/articles/calendar-1/)')));
  assert.throws(() => assertPublishedCalendarNavigation(unpublished, documents('下一篇：6')), /unpublished sixth chapter/);
  assert.doesNotThrow(() => assertPublishedCalendarNavigation(manifest(['calendar-5', 'calendar-6']), documents('下一篇：6')));
});
