# 色彩历史公开包（存档）

## 与当前正式稿的区别

本文只记录站点 `8f12364`／PR #32 时的历史迁入方式，不是当前六篇的发布限制。当前正式稿、补图、重写重绘和研究复现的边界以[六篇色彩文章](colour-publication.md)为准。

上一版从核验过的公开快照机械导出四篇，使用独立的 `historical-publication` 身份，保留三个导读地址与独立彩虹地址。三章当时有四处未收录配图，白平衡和相机颜色仍只有导读；这些是历史事实，不是当前验收标准，也不构成继续保留缺图或导流入口的理由。

## 固定存档

- [colour-history](https://github.com/LoveDaisy/colour-history) 首次启用提交为 `8ea561b30872cadbc814c6eb09f191b41ee4ab84`。
- [rainbow-history](https://github.com/LoveDaisy/rainbow-history) 首次启用提交为 `a93ca47278fa7d9fc4e6242446e63986dd89499f`。
- `ops/historical-colour.json` 保留旧快照与逐图输出散列，不是当前正文清单，也不是外部来源准入表。
- `scripts/prepare-historical-publication.mjs` 与 `scripts/verify-historical-packages.mjs` 仅用于旧档案导出与完整性核对，常驻测试仍验证路径、字节、符号链接、候选否决与额外文件拒绝。旧的全站历史包接入演练已退役，不再用其“保留两篇导读”的断言校验正式稿。

如确需生成归档包，依赖本站固定 Node 与 `npm ci`，只读 `SNAPSHOTS` 指向的机器公开快照；`NEW_OUTPUT` 必须位于交付树之外且尚不存在：

```sh
node scripts/prepare-historical-publication.mjs \
  --recipe ops/historical-colour.json \
  --snapshots "$SNAPSHOTS" --output "$NEW_OUTPUT"
```

导出记录与还原补丁只留本地，不放进公开正文或 `public/`；不能通过改写导出结果来冒充已核验的历史字节。这个归档流程不发布、不覆盖当前站点稿，也不改外部作者稿或候选的发布标记。

## 当前来源身份

六篇正式稿已停止同步这两份历史包。唯一可编辑正文在本站，第三方署名与新计算条件在相应图旁显示，历史标题与 URL 由后台来源记录保留。冰晕的只读同步、LFS 检查和部署新鲜度协议不变。
