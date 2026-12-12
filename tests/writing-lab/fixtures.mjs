import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Reserved .test origin, no real manuscript, private source, or third-party asset.
export const colourFixtureSource = {
  id: 'fixture-colour', repository: 'https://example.test/colour-manuscripts',
  seriesId: 'fixture-colour-series', routePrefix: 'fixture-colour',
  guideUpgrades: { '3': { routeId: 'spectral-rendering', sourceId: 'spectral-rendering' } },
  aliases: ['Synthetic Colour Notes'],
};
export const spectralUrl = 'https://zhuanlan.zhihu.com/p/24312022';
export const fixtureBody = `这是完全合成的接入演练，不是作者真实稿件。行内公式 $x_i + y_i$。

## 合成正文与公式

$$L = \\int_0^1 x^2\\,dx = \\frac{1}{3}$$

![自行生成的几何占位图，无第三方素材](img/test.svg)

## 返回与交叉链接

[[Synthetic Colour Notes]]，[[相同文件名]]，以及 [历史导读](https://zhuanlan.zhihu.com/p/24312022#合成正文与公式)。
`;
export function document({ title = '合成第三章', url, body = fixtureBody, type = 'directors-cut', status = 'published' } = {}) {
  return `---\ntype: ${type}\nstatus: ${status}\n${url ? `url: ${url}\n` : ''}---\n# ${title}\n\n${body}`;
}
export async function writeChapter(source, { chapter = '03', title, url, body, type, status, imageColour = '#234a73', name = '相同文件名' } = {}) {
  const path = `${chapter}-fixture/${name}.md`;
  await mkdir(join(source, `${chapter}-fixture/img`), { recursive: true });
  await writeFile(join(source, path), document({ title, url, body, type, status }));
  // This is a geometric placeholder, not a scientific figure or chart.
  await writeFile(join(source, `${chapter}-fixture/img/test.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="240" viewBox="0 0 640 240"><rect width="640" height="240" fill="#f1eee7"/><rect x="20" y="20" width="600" height="200" fill="${imageColour}"/><circle cx="320" cy="120" r="64" fill="#f1eee7"/><text x="320" y="126" text-anchor="middle" font-family="sans-serif" font-size="12">SYNTHETIC</text></svg>\n`);
  return path;
}
export function fixtureGit(source, args) {
  return execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args], { cwd: source, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z', GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z' } }).trim();
}
export function commitFixture(source) {
  fixtureGit(source, ['add', '.']); fixtureGit(source, ['commit', '-qm', 'Synthetic publication fixture']);
  return fixtureGit(source, ['rev-parse', 'HEAD']);
}
export async function createSource(source, config, chapters) {
  await mkdir(source, { recursive: true });
  fixtureGit(source, ['init', '-q']);
  fixtureGit(source, ['config', 'user.email', 'fixture@example.test']);
  fixtureGit(source, ['config', 'user.name', 'Synthetic Fixture']);
  fixtureGit(source, ['remote', 'add', 'origin', config.repository]);
  for (const chapter of chapters) await writeChapter(source, chapter);
  return commitFixture(source);
}
