# Wonderloom · 光怪陆离的小屋

一些想弄明白的问题，一些动手做出来的东西。

个人网站：用项目、系列文章与真实研究图像，连接光学、历法、地理和计算。已上线至 <https://wonderloom.space/>，PR 自动检查、`main` 自动发布与公网浏览器验收已通过。备用域名 `.xyz` 通过 Cloudflare 完整转发至主站，保留路径与查询参数，证据见[发布验收](docs/verification/ci-pages-release.md)。

## 本地运行

```sh
nvm use
npm ci
npm run dev # 默认从三源公开 main 拉取；固定检出见 docs/manuscript-sources.md
```

默认地址：<http://127.0.0.1:4321/>。仅监听本机，不对外网开放。Node 精确版本在 `.nvmrc`，不需要更改机器的默认 Node。

## 正式页面视觉规范

正式页面使用[绕线与经纬](docs/design/stitch-loom.md)：纸、墨、宋体与阅读节奏贯穿全站；首页绕线板与探索经纬图承载顺序与人工关系，其余页面只在内容确有顺序或直接联系时使用线与节点。文章正文居中，目录随滚动高亮。作者已于 2026-10-28 人工验收正式全站效果。

新增或修改正式页面时，先看[视觉原则与记号词汇表](docs/design/stitch-loom.md)。实现取值在 [`src/styles/tokens.css`](src/styles/tokens.css)，`npm run test:site` 检查新调色板与内容/来源边界。旧版[笔记式视觉语言](docs/design/notebook-language.md)的配色与版式已废弃；其中正文宽度、阅读节奏、科学图完整、来源边界及窄屏可读的内容规则继续有效。

全站共用「首页 / 文章 / 探索 / 项目 / 关于」导航。内容组织和来源边界见[内容蓝图](docs/content-blueprint.md)；旧版[浏览器矩阵](docs/verification/light-led-redesign/final/browser-matrix/report.json)只记录历史改版，不代表当前正式视觉的验收结果。

历史视觉试样的 13 条 `/directions/` 路由已退役，旧直链不再提供页面，也不重定向。此前的[章节与色彩设计](docs/design/chapter-flow.md)及[首版收敛验收](docs/verification/first-edition-final.md)保留为历史记录，不作为当前正式页面的设计依据。

生产构建与预览：

```sh
npm run check
npm run build
npm run test:site
npm run preview
```

当前 Astro 7 的 `preview` 会启动后台服务，并打印停止、状态和日志命令；停止时运行 `npx astro preview stop`。源码改动后需要重新 build 才会更新生产预览，开发时使用 `npm run dev`。

依赖固定为 Astro 7.4.0、TypeScript 6.0.3、`@astrojs/check` 0.9.10。检查器当前不支持 TypeScript 7，不能只升级 TypeScript 而不验证检查器兼容性。

## 首版内容

- 首页：以具体问题进入内容，而非按日期自动排列；可进入两条人工阅读路径。
- 探索：冰晕、光谱渲染、色彩科学三主题，以及可直接点击的关系图和等价关系列表。
- 项目：Lumice（本地软件）、Lumice Integral、Cerulea 与 Umbrelume（研究代码）的介绍、源码和明确的关联；后两项提供在线演示的站内嵌入入口。
- 文章：现代冰晕研究漫谈的 published 作者稿（随公开写作仓更新，其中第 0、6 篇保留本站导读）、色彩空间与光谱渲染三章、独立彩虹、白平衡与相机颜色六篇完整图文，历法五篇、高山第一篇和测纬度，共 27 篇全文。
- 关于：作者与 Wonderloom 名字的来历。
- 自定义 404 页面。

三源作者稿从公开仓库的 `directors-cut + published` 文稿机械生成；历史发表信息保留作来源记录，页面不设置制式版本入口。未发表稿、第三方照片和未确认公开的源码不会自动进入网站。Cerulea 与 Umbrelume 的在线演示分别发布在各自项目的独立 GitHub Pages 站点，本站直达各自的在线演示，不生成 iframe 包裹页，也不复制演示代码或数据；Lumice bench 仍是性能看板，不是在线模拟器。本站没有独立的实验室页面。

## 内容与样式分离

| 要改什么 | 改哪里 |
|---|---|
| 项目介绍、题图与演示配置 | `src/content/projects/*.md` |
| 项目索引顺序 | `src/data/projects.ts` |
| 系列导读、章节顺序与来源 | `src/content/series/*.md` |
| 冰晕第 0、6 篇读前导言 | `src/content/articles/*.md` |
| 首页精选与出现顺序 | `src/data/home.ts` |
| 网站身份和导航 | `src/data/site.ts` |
| 图片及说明 | `src/assets/`、`src/data/media.ts` |
| 正式页面颜色、字体、版面及记号语义 | `docs/design/stitch-loom.md`（正文/来源边界另见 `docs/design/notebook-language.md`） |
| 颜色、字体与尺寸变量 | `src/styles/tokens.css` |
| 页面布局 | `src/pages/`、`src/components/`、`src/layouts/` |

详情内容通过 Astro collections 校验。首页与项目/系列关联必须引用存在的条目，否则构建失败。路由统一由 `src/lib/content.ts` 生成。

Wonderloom 从建站起就是第一发表平台，新作先在本站发布，再按需向外分发。旧文按作者授权整理，保留原首发事实与必要引用；缺失材料可重写、重算和重绘，重要条件在文中说明，原始研究精确复现单列。

全部 27 篇正式全文从三个公开仓库单向生成：`ice-halos`（13 篇，`LoveDaisy/ice_halo_notes`）、`calendar`（5 篇，`LoveDaisy/reinvent-nongli`）、`writing-notes`（9 篇，`LoveDaisy/writing-notes`）。本站 `src/content/articles/` 只保留冰晕第 0、6 篇的读前导言，不维护第二份正文或 `public/article-assets/`。生成稿与资源不提交。 CI 固定每个来源的目录与 SHA，正文、资源和 manifest 使用同一提交。站内稿若与生成全文占用同一路由，构建直接失败。

零散篇与小系列默认共享内容仓，成熟独立系列按需拆仓，地址保持稳定。本次不迁移或改写外部作者仓。详见[正式色彩文章与计算条件](docs/colour-publication.md)、[公开来源同步](docs/manuscript-sources.md)；[历史公开包](docs/historical-colour-publication.md)只记录上一版归档边界。

内容组织原则、迁移边界和后续候选见[内容蓝图](docs/content-blueprint.md)。文章标题、URL 与来源证据的单一权威和核验方式见[内容和素材来源](docs/content-sources.md)。

## 来源与验证

- [内容和素材来源](docs/content-sources.md)
- [首版验收记录](docs/verification/first-edition.md)
- [浏览器检查数据](docs/verification/browser-checks.json)

历史视觉改版的浏览器截图与矩阵报告仍保存在 `docs/verification/light-led-redesign/final/browser-matrix/`；「绕线与经纬」正式页的预览截图保存在本地任务 `scratchpad/task-stitch-loom-rollout/assets/`，作为当时的预览记录。原始项目、Writing-Lab 及 Obsidian 公开快照均不在本站直接编辑。

## 发布

生产地址配置为 `https://wonderloom.space`，正式页面会生成该域名的 canonical URL 和 `og:url`；404 保持 `noindex, nofollow` 且不生成 canonical/og:url。历史 `/directions/` 不再构建，发布后旧直链应返回真实 404。`.github/workflows/pages.yml` 对以 `main` 为目标的 PR 运行检查，并在 `main` 成功构建后发布同一份 `dist/` artifact 到 GitHub Pages。

Pages 已启用 Actions 发布源、绑定 `wonderloom.space`，发布环境仅允许 `main`。域名所有权、DNS 与 HTTPS 已验证，已开启 Enforce HTTPS；`www` 跳转主域名。`.xyz` 与 `www.xyz` 的 Cloudflare 转发已生效，HTTP/HTTPS、证书及完整链接保留验收通过。操作顺序、故障排查、重新部署和回退见[部署手册](docs/deployment.md)，实际 run、验证方法与迁移缓存说明见[发布验收](docs/verification/ci-pages-release.md)。

源码位置：`~/Codes/wonderloom`；工作区入口：`~/Virtual-Jiajie/Jiajie-Codes/wonderloom`。
