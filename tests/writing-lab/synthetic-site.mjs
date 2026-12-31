// Restore only the editorial dependencies of the tiny, offline drill sources.
// These are explicitly synthetic guides, never competing production full texts.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import matter from 'gray-matter';
import { contentSources } from '../../src/data/content-sources.ts';

export async function prepareSyntheticSite(site) {
  // A ledger can sit under another checkout with an uninstalled tsconfig.
  // Pin Vite's config lookup to this disposable site's own file.
  const configPath = join(site, 'astro.config.mjs');
  const config = await readFile(configPath, 'utf8');
  await writeFile(configPath, config.replace('export default defineConfig({', "export default defineConfig({\n  vite: { tsconfig: 'tsconfig.json' },"));
  for (const source of contentSources) {
    const id = source.id === 'halo-origin' ? 'drawing-light' : source.id;
    const path = join(site, 'src/content/articles', `${id}.md`);
    await writeFile(path, matter.stringify('这是隔离演练中的合成导读，不是作者正文。\n\n## 2 黑体辐射的颜色\n\n合成目标。\n\n## 3 蓝天的颜色\n\n合成目标。\n\n## 4 彩虹的颜色\n\n合成目标。\n', { sourceId: source.id, summary: '合成导读。' }));
  }
  const path = join(site, 'src/content/series/calendar.md');
  const calendar = matter(await readFile(path, 'utf8'));
  calendar.data.authorFeed = false;
  calendar.data.chapters = [1, 2, 3, 4, 5].map(chapter => ({ label: String(chapter), sourceId: `calendar-${chapter}` }));
  await writeFile(path, matter.stringify(calendar.content, calendar.data));
  // Offline drills only select a tiny synthetic halo source. Keep the new
  // editorial endpoint reachable using an explicitly synthetic guide directory.
  const foldsPath = join(site, 'src/content/series/folds.md');
  const folds = matter(await readFile(foldsPath, 'utf8'));
  folds.data.authorFeed = false;
  folds.data.chapters = [{ label: '1', sourceId: 'calendar-1' }];
  await writeFile(foldsPath, matter.stringify('这是隔离演练的合成目录，不是褶皱作者稿。', folds.data));
}
