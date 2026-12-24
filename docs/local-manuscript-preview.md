# 隔离私有作者稿预览

这是**本机验收**入口，不是发布通道。正式准入表包含三个公开来源：`ice-halos`、`calendar`、`writing-notes`；运行脚本不会改它，也不修改输入仓、候选稿或 git 历史。真实配置、来源路径、稿件、图片、生成站点和浏览器证据只能放在本地忽略的 Goal 台账，不能提交、推送或部署。

## 无私人输入的回归

```sh
nvm use
npm ci
npm run test:content
# OUTPUT 必须是隔离 worktree 外、既有台账 artifacts 内的全新目录。
npm run test:preview -- --output "$OUTPUT"
```

全部文字、占位图与 git 历史均为合成。此演练与真实预览走同一适配器，构建后执行 `check`、`build`、`test:site:structure`。它覆盖既有导读原址升级、无系列单篇、公式、原图、排除素材、旁注、Cerulea 深链/回链和 noindex；不冒充真实内容或审美验收。

## 真实输入

在台账写一个私有 JSON，然后从交付 checkout 执行：

```sh
node scripts/preview-manuscripts.mjs --config "$PRIVATE_CONFIG" --output "$OUTPUT"
```

配置结构示意（所有值均是占位符，不能注册为真实公开来源）：

```json
{
  "checkouts": {
    "ice-halos": { "directory": "<冰晕干净固定检出>", "sha": "<40位SHA>" },
    "calendar": { "directory": "<历法干净固定检出>", "sha": "<40位SHA>" },
    "writing-notes": { "directory": "<共享作者稿干净固定检出>", "sha": "<40位SHA>" }
  },
  "sources": [{
    "id": "local-example",
    "directory": "<只读来源目录>",
    "revision": "<可选的固定git提交>",
    "documents": [{
      "path": "<来源内相对稿件路径.md>",
      "routeId": "<稳定单篇路由>",
      "historicalUrl": "<核实过的HTTPS原文地址>",
      "linkOnlyImages": {
        "<来源内相对图片路径>": { "url": "<HTTPS出处页>", "label": "图片出处" }
      },
      "sectionNotes": [{
        "afterSection": "<精确H2文本>",
        "paragraphs": ["本站旁注，与历史作者文字分开。"],
        "href": "/<已存在的站内路由>/#<真实锚点>",
        "label": "继续阅读"
      }]
    }]
  }]
}
```

- 选稿由私有配置显式授权，独立于生产发布资格；保留原始 `publish: false` 等否决字段，不能为了本机可读而抹除它们或更改生产准入表。
- 默认每个来源是独立单篇。要按真实章序预览系列，在来源加 `series: { id, title, question, summary, topic, media, readingNote, aliases? }`，各 `documents` 加规范化 `chapter`（如 `"1"`、`"2"`、`"3"`），并与 `01-…` 等源目录章号一致。副本独占新建同名 `authorFeed` 系列页，拒绝覆盖既有系列；只列显式选择的章节。升级导读时同时写 `routeId`、`sourceId`、`guideSourceId`，后两者必须等于历史来源 ID；新章节的来源身份按来源前缀派生。独立单篇不能写章号，也不产生系列分页。
- 可设顶层 `port` 生成准确的复开命令，默认 `4327`。使用空闲端口，不接管其他验收预览。
- `revision` 给出时，正文读指定 commit 的 blob；LFS 原图只读现有文件并校验该提交的 OID/大小，不在外部仓执行 smudge/fetch。未给 revision 时，固定当前候选字节并记录 SHA-256。验收跨仓候选时必须锁定各源提交，不读并行未完成稿。没有读取快照来替代作者稿。
- 独立单篇的 `sourceId` 可选，默认使用 `routeId`。升级既有导读必须另设 `guideSourceId`，值与原人工来源 ID 一致，且 URL 逐字相同；否则拒绝替换。原导读、来源证据、Umbrelume 及阅读路径不改。
- 每个来源只复制显式稿件及正文可见的图片，不复制整图目录。预览取图与同步生成共用图片选择器：先规范数学围栏，再解析 Markdown；公式和代码中的伪图片不取图。排除替换与图片转换的偏移只作用于选择器返回的同一份规范化文本，不能用新偏移编辑原文。`linkOnlyImages` 的图片不读、不复制、不嵌入，原位置显示出处链接和暂不转载说明。未确认权利的素材必须显式排除；脚本不会替人判断授权。
- 已选稿件直接链接、但未被选为文章的源内 `.md`（例如审核说明），只按相同固定输入规则读取，留 SHA-256/字节数并改链到本机来源 `.txt`。它们只作惰性的纯文本证据，不渲染成文章、不递归导入其链接或图片；不存在、符号链接或非提交文件仍拒绝。不猜公开地址，不改变生产「未选中相对稿件链接即失败」的边界。
- 原输入字节保存在 `original-inputs/`。本机快照适配为 `type: directors-cut` / `status: preview`、保留历史 URL 及原始否决字段，规范数学围栏并替换已排除素材和上述审核说明链接；源文件/素材哈希、原提交、适配说明、`linkedInputs` 及命令日志在 `evidence.json`。不虚构公开仓库；本机页面的源稿入口是预览自身的受限 `.txt` 路径。旁注只在生成阶段插入，不写回快照正文。
- 同步器的 `localPreview: true` 仅是显式程序 API，要求交付树外的标记目录；生产 CLI 没有对应环境变量或参数。`localOnly` 来源在正常同步中拒绝，`preview` 状态在公开来源中不导入。冰晕仍必须存在。
- 数学转换只规范显示公式分隔符：兼容历史共享行 `$$`、闭栏后的 Markdown 硬换行及引用块的惰性续行，不改 TeX。`math-options.mjs` 为历史 `\mbox` 提供文本盒兼容宏；页面渲染与检查共用配置。`test:site` 除查 `katex-error`，还逐式以 `throwOnError` 渲染，避免未支持命令只画红字却漏过闸门。真实验收另将锁定输入 TeX 与最终 KaTeX annotation 独立比对。
- 副本的 check/build 是冻结输入检查，不会重读外部仓。需要更新输入时，重新运行入口到**新的**输出目录。不能把这个副本当生产工作树。

## 打开与复验

成功运行后按 `$OUTPUT/OPEN.md` 操作：

```sh
npm --prefix "$OUTPUT/site" run preview -- --port 4327
# 浏览器打开 http://127.0.0.1:4327/；结束用 Ctrl-C
```

私有副本的 `preview` 使用专用静态服务，**只监听 IPv4 `127.0.0.1`**，拒绝目录逃逸/符号链接、仅服务 dist，按实际扩展名提供 MIME，并加 `X-Robots-Tag: noindex, nofollow` 与 `Cache-Control: no-store`。所有 HTML noindex 且无公网 canonical/og:url，robots 禁止抓取。noindex 不是访问控制；不可改为公网监听，不可对外转发。不要用 Astro 7 的 `preview --host` 替代：实测该版本会监听通配地址。

桌面 1440px 与窄屏 390px 逐节通读所有选定正文，系列核章序、上一篇/下一篇及原导读身份，独立单篇无假章号。核公式、图像完整性与原图；点蓝天节末旁注至 Cerulea `#ladder-title` 第一组纯分子图，再点回蓝天小节续读彩虹；检查彩虹小节与独立单篇双向返回。作者稿存在但返回所需 H2 缺失或歧义时构建失败，不静默退化为文章首页。记录最终 DOM 锚点、HTTP Content-Type、无横向页面溢出、源稿追溯、出处链接及截图。长公式允许在自身容器内横向滚动，不能裁掉公式或挤宽整页。未知来源未启用时仍只显示原导读，不应出现新稿、私有路径、失效深链或独立单篇路由。

机器检查不能代替作者审美裁定。本机 Chromium 也不是 Safari/WebKit 或公网部署验收。

生产 `test:site` 在结构检查后还执行真实正文、迁移身份基线和隔离反例；合成演练仅运行 `test:site:structure` 与各自的端到端断言，不读取生产正文。合成站显式补齐人工内容网络所需的导读与历法目录，不访问外部仓库。冰晕 13 篇、历法 5 篇是必含基线，两源的后续章与番外须匹配章号、路由和实际全文页；恰好 27 篇仅对迁移时固定的三 SHA 快照断言。

生产同步也可用 `WRITING_LAB_CHECKOUTS` 固定三个公开来源（替换为干净检出和实际 40 位提交 SHA）：

```sh
export WRITING_LAB_CHECKOUTS='{
  "ice-halos": { "directory": "<冰晕干净固定检出>", "sha": "<40位SHA>" },
  "calendar": { "directory": "<历法干净固定检出>", "sha": "<40位SHA>" },
  "writing-notes": { "directory": "<共享作者稿干净固定检出>", "sha": "<40位SHA>" }
}'
npm run check && npm run build && npm run test:site
unset WRITING_LAB_CHECKOUTS
```
