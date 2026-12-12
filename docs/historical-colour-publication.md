# 历史公开版：六篇色彩文章的发布边界

## 当前状态

**生产仍只有冰晕，六篇历史文章均未在本次启用。** 没有创建远端、上传、推送或部署，也没有宣称研究仓中的提交可公开取得。四篇已有实际、最小、可校验的独立交付包；正式接入用这些包在隔离副本完成，而不是再使用预览候选。

| 知乎 ID | 作品 | 本轮结果 |
|---|---|---|
| 24214731 | 色彩空间基础 | 历史公开版包；4 图；第 4 图矩阵表不分发，保留原位历史出处 |
| 24281841 | 色彩空间表示与转换 | 历史公开版包；11 图；第 7 图白点表、第 10 图 MacAdam 椭圆不分发 |
| 24312022 | 光谱渲染的几个例子 | 历史公开版包；13 图；第 12 图衍射虹复合图不分发；保留 ESO 署名 |
| 570602471 | 用米氏散射计算彩虹颜色 | 独立历史公开版包；8 图；不造章号或新系列 |
| 27165715 | 色温、白平衡与色彩恒常性 | **不收录全文，保留导读**。关键示意与色彩恒常性图片权利链不足；不交残缺的无图正文 |
| 417012666 | 相机颜色与人眼吻合 | **不收录全文，保留导读**。相机响应/参考场景/衍生渲染 10 图尚未闭合逐图授权；不以数值复算替代许可 |

前三章缺图不是“恢复完成”：正文原位显示「此处历史配图未在本站收录」，指向原知乎文章并给出历史图号。图号不是虚构的网页锚点。历史版自己的外链不改成本站自循环。其余文字、公式和图序保持快照；缺表的计算例子及缺图的文字说明仍在，不用新画图冒充原图。后两篇依赖缺失图作核心比较，不满足阅读条件，故不生成其发布正文。

## 版本与证据

- **导演剪辑版**仍由人写，Writing-Lab / Notes 只读，候选的 `publish:false` 等标记原样保留。
- **历史公开版**来自已发表知乎回拉快照，机器一次性机械导出；`type: historical-publication`，不是 `directors-cut`，不成为新的人工编辑源。以后重拉或授权变化应重新审核 recipe 并重建，不能在包里补字。
- `ops/historical-colour.json` 是本批固定快照、逐图白名单、版本依据、许可、遗漏原因和输出散列。它不是公开源准入表，不含正文、候选、私有路径或数据。公开快照与作者持有图的既有独立审计只是证据：本次实际分发的是**快照图片原字节**，不是作者较大版本，也不是复算图。图片文件扩展名按实际编码修正。
- 已发表声明和作者迁移授权只覆盖作者自己的作品，不向第三方补发许可。BenRG/cmglee、Adoniscik、Michael Horvath/Christoph Lipka、Jacob Rus 及 ESO/M. Kornmesser 的出处与适用条款在图后可见；BY-SA 图片单独适用原许可，不被整站版权覆盖。保留历史缩放/栅格版本，不声称与官方矢量/原尺寸图逐字节相同。
- 第二章取**公开版的 `0.71514`**，不从旧导演稿的 `0.77514` 改造。彩虹快照的 4 个 aligned 公式只把行内定界符改成独立 display 定界符，TeX 字符不改；历史末尾的 `\\` 保留，因此 KaTeX 可能记录 `newLineInDisplayMode` 兼容警告，但不是错误节点。

## 实际制作交付包

正常依赖：本站 `.nvmrc` 的 Node、`npm ci`；不执行来源仓脚本。`SNAPSHOTS` 指向只读 `Writing/` 根（含 `articles/`、`images/`）。`FALLBACK_IMAGES` 可选，指向 downloader 的同名历史图片；仅 iCloud 文件不可读/缺失时使用，仍须匹配 recipe 中预先固定的 SHA-256，错误字节和符号链接不降级。

```sh
node scripts/prepare-historical-publication.mjs \
  --recipe ops/historical-colour.json \
  --snapshots "$SNAPSHOTS" --fallback-images "$FALLBACK_IMAGES" \
  --output "$NEW_OUTPUT"
```

`NEW_OUTPUT` 必须不存在，并位于站点交付树之外。结果：

- **唯一可单独托管的内容**：`packages/colour-history/` 和 `packages/rainbow-history/`。各自只含选定 `.md` 和被引用的历史图片；没有研究代码、数据、git 历史、txt、审核说明、候选、预览设置或绝对路径。各包作为独立公开内容仓的根即可；当前不创建或上传。
- **只留本机，不上传**：`audit.json`（六篇来源、日期、图版/许可、逐项偏移补丁及还原散列）、`SHA256SUMS`（逐文件）、`COMPLETE.json`（本次导出记录）。还原补丁覆盖正文全部变化，偏移明确为 UTF-16 code units；原快照头及逆变换可还原到整文件 SHA。
- 路径与散列两道闸：`verifyHistoricalPackages` 按已审核 recipe 独立列举精确文件集合，拒绝多放 txt/草稿、错图、正文变化、遗漏和符号链接。不能通过改 audit 自证修改后的包有效。

## 正式接入演练（不是私有预览）

此命令只在站点副本中追加两个**保留域名**的测试 origin，显式注入全部干净本地 checkout/SHA，不从这些域名取件；这些地址不进入生产准入表，也不声称真实公开。`HALO_DIR` 与 `HALO_SHA` 必须是一对干净、固定的真实公开冰晕快照。

```sh
node scripts/drill-historical-publication.mjs \
  --packages "$NEW_OUTPUT/packages" \
  --halo-directory "$HALO_DIR" --halo-sha "$HALO_SHA" \
  --output "$NEW_DRILL"
```

每次独立安装 `npm ci`，对未启用与已启用配置分别跑内容测试，再以相同固定输入跑 `check`、`build`、`test:site`，保存完整日志。**不调用 preview adapter，不读取候选，不把 `publish:false` 改成 `true`。** 演练要求四篇图数为 4/11/13/8，冰晕仍为 13/84，并扫描实际 `dist` 中的过程文件泄漏。常驻测试使用合成公开快照及自造图，不要求私有 vault，已包含在 CI 的 `npm run test:content`。

```sh
npm --prefix "$NEW_DRILL/site" run preview -- --port 4338
# 验后停止（Astro 7 preview 自行作为本地服务运行）：
npm --prefix "$NEW_DRILL/site" run preview -- stop
```

390/1440 下通读：01→02→03、`rgb_spaces.png` 坐标与图例、0.71514、ESO credit、§3↔Cerulea `#ladder-title`、§4↔独立彩虹；白平衡/相机仍由原阅读路径进入导读及知乎全文。所有 lazy 图先等待 `decode()` 再截图；整页无溢出不代替审美或真机验收。最终本机路径、截图、逐篇结论与复验命令保存在本 Goal 台账。

## 公开源就绪后的精确启用差异

先由有权限的人只托管上述两个 package 根，**不要推整个研究仓或本机输出目录**。核对真实仓公开状态、逐文件清单与固定提交可取性后，再做下列网站变化；当前不执行这些动作。

1. 用 `ops/historical-colour-integration.mjs` 的 `historicalColourSources({ colourRepository, rainbowRepository })` 生成两条来源值，写入 `src/data/manuscript-sources.ts`。两参数必须是真实、已核准的 HTTPS GitHub 内容仓 URL。实际演练已验证同一配置；登记 `publicationKind: 'historical-publication'`，三个 `guideUpgrades` 绑定旧 route/source ID，独立彩虹仅白名单 `mie-rainbow.md`。不要把保留域名或本机路径登记进去。
2. 将该模块导出的 `historicalColourSeries` 原样写为 `src/content/series/colour-space-spectral-rendering.md`。模块提供的站内旁注随来源配置启用，历史包本身不塞本站导流文字。Cerulea 回链已按全文实际存在自动切换，无需改项目正文。旧人工来源标题/URL、独立 source-evidence 和关系表不改。
3. CI **已实现**从准入表固定全部仓/SHA并成对传给三项检查；不需要再硬编码两个 checkout。Pages 锁内及部署后对全来源向量比较，缺失/重复/错仓/SHA或任一来源 main 前进均不能部署旧产物；顶层冰晕协议继续保留。日常 24h 漂移按各仓自己的 commit/ancestry 判断。新内容仓仍需按既有部署文档配置通知网站的 workflow dispatch（只能传审计 hint，不传私有内容）；未配置通知时，日常 watch 会发现漂移，但不声称具备即时触发。
4. 使用真实、已固定的两个公开 checkout 和冰晕快照重跑上述五条命令与桌面/窄屏联读，再走通常 PR/CI/Pages 流程。发布后的 source.json 应有 3 个真实仓、17 篇、119 个唯一资源。白平衡和相机保持导读，不添加残缺全文。公开库或逐图证据变化时重新审核，不机械沿用本轮批准。

本轮已给出可执行内容输入和已运行的正式接入；**尚未做的是公开托管和真实线上启用**，不是再次提交下一步方案。未启用分支可以正常上线，仍只有冰晕全文，彩虹独立路由和新系列不进入生产。
