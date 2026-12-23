---
title: Lumice
subtitle: 太阳旁的亮斑、头顶的弧，来自怎样的冰晶？
kind: 本地软件
summary: 一个冰晕光线追踪模拟器。从晶体形状、姿态与光源出发，计算折射、反射和多重散射，重现天空中的光环与弧。
media: crystalPath
homepage:
  label: 访问 Lumice 项目官网
  url: https://lovedaisy.github.io/Lumice/
relatedSeries:
  - ice-halos
links:
  - label: 查看 GitHub 源码
    url: https://github.com/LoveDaisy/Lumice
  - label: 下载发布版本
    url: https://github.com/LoveDaisy/Lumice/releases
  - label: 查看性能看板
    url: https://lovedaisy.github.io/Lumice/bench/
  - label: 查看代码规模历史（LOC）
    url: https://lovedaisy.github.io/Lumice/loc/
---
太阳两侧的亮斑，和太阳上方那道弯弧，都是冰晶中的光留下的痕迹。但同样是六角冰晶，为什么有时铺成一圈晕，有时只聚成几段亮弧？关键不只在晶体的形状，还在它们怎样悬浮，以及光从哪些面进入、离开。

Lumice 把这些条件变成可以在本机设置、计算与对照的模拟。项目官网有中英双语介绍、模拟图版、原生应用界面展示，以及下载和使用说明；可以先在那里看看，再带着一个问题动手。

## 换一种姿态，天空会怎样？

先从一种六角冰晶开始，固定太阳高度与晶体形状，只改变姿态分布：从随机取向，换成水平悬浮，比较原本分散的光怎样聚到不同的天空方向。再固定姿态、改变太阳高度，看弧的位置与形状如何变化。一次只改一个条件，图案之间的差异才容易解释。

在图形界面里可以调整晶体、光源与观察方式，运行模拟并查看结果；波长相关的光谱渲染呈现色散带来的颜色。想继续追问某个亮斑来自哪里，可以在光路分析中选定一片天空区域，查找贡献光路，再用 Path Inspector 对照晶体姿态和光在各个面上的行进。更复杂的多重散射场景，也能放进同一套模拟条件中探索。

## 从图案回到光路

[《现代冰晕研究漫谈》](/writing/ice-halos/)从冰晶与几何光学出发，把天空中的图案拆成可以讨论的光路。可以先读文章，再回到本机改变一个条件；也可以从模拟里一条不明白的弧出发，循着文章找解释。[《绘光：冰晕模拟的故事》](/writing/articles/drawing-light/)则记录了把这些理解写成程序的过程。

## 在本机开始，也看看它怎样长成

Lumice 是 C++17 原生软件，图形界面与命令行共享模拟核心。[下载发布版本](https://github.com/LoveDaisy/Lumice/releases)，按[中文使用手册](https://github.com/LoveDaisy/Lumice/blob/main/doc/user-manual/00-overview_zh.md)安装与运行；需要自行构建或批量组织模拟时，可以继续查阅源码与命令行说明。

[性能看板](https://lovedaisy.github.io/Lumice/bench/)记录基准测试结果；[代码规模历史（LOC）](https://lovedaisy.github.io/Lumice/loc/)按时间展示代码库的规模变化。它们提供理解软件演进的另一个侧面，模拟仍在本机运行。
