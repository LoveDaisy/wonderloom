# Wonderloom

个人网站「光怪陆离的小屋」。Astro 静态多页面，中文优先；内容、首页编排与视觉样式各自独立。

## 开发

```sh
nvm use
npm ci
npm run dev
npm run check
npm run build
npm run test:site
```

Node 精确版本见 `.nvmrc`。不更改全局默认版本。依赖版本与 lockfile 一起维护。

## 内容与布局

- `src/content/`：网站专属项目、系列与导读。高山四篇接入后的全文基线共 34 篇，从四个公开仓库单向生成：`ice-halos`（13 篇，`LoveDaisy/ice_halo_notes`）、`calendar`（5 篇，`LoveDaisy/reinvent-nongli`）、`writing-notes`（12 篇，`LoveDaisy/writing-notes`）、`folds`（4 篇，`LoveDaisy/folds-notes`）。本站 `src/content/articles/` 只保留冰晕第 0、6 篇的读前导言，不维护第二份正文或 `public/article-assets/`。生成稿与资源不提交。 `summary`、`firstPublished`、`revised` 从源稿传递；只导入 published 作者稿，outline、note、草稿不导入。
- `src/data/home.ts`：首页策展顺序与开场文案。使用内容 ID，不复制详情正文。`src/data/writing.ts` 保存正式文章索引的展示分组。
- `src/data/content-sources.ts`：人工条目标题与历史 URL 的唯一权威；导读和系列章节只保存 `sourceId`。新作者稿来源从稿件派生；显式升级的既有导读保留人工历史记录及 `source-evidence.ts` 独立核验，不覆盖历史标题/URL。
- `src/data/manuscript-sources.ts`：公开作者稿同步的唯一准入表，当前接入冰晕、历法、writing-notes 与 folds 四源，34 篇文章、5 个系列，既有路由与冰晕资产地址保持兼容。章号按来源/系列区分，升级导读须显式绑定历史 URL；不登记未经核实的来源。高山专题的来源、实验契约、发布顺序与兼容回退见 `docs/mountains-altiora-preview.md`。色彩六篇的旧文重写、新计算、配图和发布边界见 `docs/colour-publication.md`，旧历史包只作存档，不覆盖正式稿。
- `src/data/content-network.ts`：主题、阅读路径和人工关系；不得从共享标签自动推导关系。
- `src/data/media.ts`：图片元数据，来源记录在 `docs/content-sources.md`。
- `src/lib/content.ts`：引用解析和路由的唯一实现；缺少引用直接失败。作者稿的稳定路由规则在 `src/data/article-identities.ts`。
- `docs/design/stitch-loom.md`：正式页面唯一视觉规范「绕线与经纬」，页面以纸、墨、字及阅读节奏为主体，只有真实顺序或人工关系才使用线与节点。改页面前先读原则与记号词汇表；作者已验收当前正式视觉，后续改动仍须重新看实际页面。
- `docs/design/notebook-language.md`：旧视觉方案的历史记录；其中正文宽度、行高、全文/来源边界、图像完整性与窄屏可读等**阅读与内容规则**继续有效。`src/styles/tokens.css` 是正式材料与字阶的实现值；正文不包含样式类名。

不虚构项目、发表状态或演示链接。不能因有本地仓库就假设它公开。Lumice bench 是性能看板，不是在线 Demo。第三方照片不默认复用，科学图不得裁掉坐标轴/图例或用滤镜改变含义。

Wonderloom 从建站起就是第一发表平台；旧文保留原首发事实，本站修订日期不冒充旧文首发日期。零散篇和小系列默认共享内容仓，成熟独立系列按需再拆，迁仓保持 URL 稳定。旧文缺图可重算重绘并说明条件，不以精确复现原研究作发表门槛。原始研究复现单列，正文只承担其计算条件下的结论；保留必要署名，清除平台导流、缺图占位和制式版本入口。

内容组织、迁移边界和后续候选见 `docs/content-blueprint.md`；来源细节见 `docs/content-sources.md`。

## 当前边界

PR/main CI、Pages 自动部署与 `https://wonderloom.space/` 公网浏览器验收已通过，发布环境仅允许 main。主域名及 www 证书有效，已开启 Enforce HTTPS。`.xyz` 的 Cloudflare DNS 与免费转发已生效，apex/www 的 HTTP/HTTPS 301、路径/query 保留与证书校验均通过；迁移时旧 DNS 缓存的影响与验收方法见 `docs/verification/ci-pages-release.md`。历史 `/directions/` 试样的 13 条路由已退役；[PR #13](https://github.com/LoveDaisy/wonderloom/pull/13) 的 Pages deployment 成功后，公网逐项核实 13/13 旧 URL 返回真实 404，正式代表页仍返回 200。发布操作与回退见 `docs/deployment.md`。原始项目及 Writing-Lab 保持只读。跨 session 交接、当前授权与任务状态见 `scratchpad/HANDOFF.md`（本地，不入 git）。
