---
sourceId: "spectral-rendering"
summary: "已知光谱，怎样算出屏幕颜色？从纯光谱色、黑体、简化蓝天到彩虹，逐个试算，也看看裁切和归一化改变了什么。"
fullText: true
title: "光谱渲染的几个例子"
revised: "2026-12-16"
seriesId: "colour-space-spectral-rendering"
---

在前面的文章中（[《色彩空间基础》](/writing/articles/color-space-basics/)，[《色彩空间表示与转换》](/writing/articles/color-space-conversion/)），我们讨论了色彩空间的基础知识。我们知道真实物理世界里对「颜色」是使用光谱分布函数来描述的，这相当于一个无穷维的函数空间；通过人眼的色匹配函数，我们可以得到这个无穷维空间的一个三维的投影，这个投影得到的三维空间，就是人类对色彩的感知空间。进一步，在这个三维空间中我们可以通过不同的转换，最终可以得到能显示在屏幕上的颜色。这整个的过程都是可以计算的，我把这个计算叫做光谱渲染。

在这篇文章中，我们就运用这些理论和计算方法，看看一些实际的、有趣的例子。

## 1 光谱的颜色

先看一个简单的例子，各个光谱线的颜色。计算过程在前面的文章中都有介绍，先通过 XYZ 的色匹配函数，计算得到 CIE XYZ 空间下的分量，再转换到 sRGB 空间下得到 RGB 分量。

这里需要注意一个问题，纯的光谱色，可以说是纯度最高的颜色，也就是在色品图中确定边界的那些颜色。回想一下代表 sRGB 空间的那个三角形，是完全落在色品图内部的，也就是说，如果我们直接转换的话，RGB 分量一定会出现负数的。对这种情况有几种解决途径，一是完全忽略超出范围的部分，强行约束到边界上，让小于 0 的分量强行等于 0，让大于 1 的分量强行等于 1。这种做法比较简单，运算量小，缺点是颜色的偏差比较大。这里将这种方法称为简单裁切法。使用这种方法得到的光谱颜色图如下：

<figure><a href="/article-assets/spectral-rendering/01-spectrum-clip.png"><img src="/article-assets/spectral-rendering/01-spectrum-clip.png" alt="简单裁切的光谱颜色" width="800" height="120" loading="lazy" decoding="async" /></a><figcaption>简单裁切的光谱颜色。<a href="/article-assets/spectral-rendering/01-spectrum-clip.png">查看大图</a></figcaption></figure>

看起来挺像那么回事的。不过也有几个地方看起来有点怪，如紫色端看起来太亮了，比如绿色部分看起来也过于明艳。

简单裁切法一个很大的问题在于，在裁切了颜色分量之后，实际上改变了颜色的亮度，所以上面的效果图在部分波段看起来有点怪。很容易想到一个改进，在简单裁切之后，重新转换回 XYZ 空间，检查 Y 分量 （也就是代表亮度的分量），如果与原始颜色的 Y 分量有差异，那么就进行缩放，使得 Y 分量相等。由于 XYZ 和 RGB 空间之间的转换是线性的，因此这个缩放因子可以直接应用于 RGB 分量上，从而使得转换前后的亮度保持不变。这里把这种方法称为等亮度裁切法。

<figure><a href="/article-assets/spectral-rendering/02-spectrum-luminance-clip.png"><img src="/article-assets/spectral-rendering/02-spectrum-luminance-clip.png" alt="等亮度裁切的光谱颜色" width="800" height="120" loading="lazy" decoding="async" /></a><figcaption>等亮度裁切的光谱颜色。<a href="/article-assets/spectral-rendering/02-spectrum-luminance-clip.png">查看大图</a></figcaption></figure>

效果看上去比简单裁切法要好多了。

还有其他方法吗？回想我们在色品图上得到的结论，光谱色落在色品图的边界上，超出了 sRGB 表示的范围。既然超出了范围，我们就把它拉回到边界范围内。往哪个方向拉呢？往白色点的方向拉是一个比较合理的选择。换句话说，对于那些超出 sRGB 范围的颜色，就将它向白色点方向（严格说来，为了保持亮度不变，这里应该是同亮度的中性灰点） 移动，直到抵达边界。这里将这种方法称为中性收缩法。

<figure><a href="/article-assets/spectral-rendering/03-spectrum-neutral-shrink.png"><img src="/article-assets/spectral-rendering/03-spectrum-neutral-shrink.png" alt="中性收缩的光谱颜色" width="800" height="120" loading="lazy" decoding="async" /></a><figcaption>中性收缩的光谱颜色。<a href="/article-assets/spectral-rendering/03-spectrum-neutral-shrink.png">查看大图</a></figcaption></figure>

看起来效果也不错。哪一个更好呢？事实上并没有统一的标准 （此处存疑，我并没有找到公开的资料），而且各个转换引擎所采用的方法也不一定相同（比如 Photoshop 的转换引擎和我的相机中的转换引擎，很可能采用的算法是不一样的），而且除了上面提到的几种简单的方式，还存在其他复杂的算法。要得到严格的结论，可以用之前文章中提到的色彩差异（Color Difference）公式进行检验，这里不再展开了。

## 2 黑体辐射的颜色

一块铁块放在烈火中灼烧，随着温度的升高，从开始的黑乎乎的颜色，逐渐变成暗红色，逐渐变成亮红色。这个过程形象地展示了黑体辐射的视觉效果。

[黑体辐射（Black Body Radiation）](https://en.wikipedia.org/wiki/Black-body_radiation) 是 20 世纪物理学上的一大难点，正是普朗克对黑体辐射的研究，直接导致了量子力学的革命。根据普朗克的计算，黑体辐射的光谱分布可以写成：

$$
B(\lambda, T) = \frac{2hc^2}{\lambda^5}\frac{1}{e^{\frac{hc}{\lambda k T}} - 1}
$$

直观画出来是这样的：

<figure><a href="/article-assets/spectral-rendering/04-black-body-spectrum.png"><img src="/article-assets/spectral-rendering/04-black-body-spectrum.png" alt="不同温度黑体的光谱" width="3333" height="2541" loading="lazy" decoding="async" /></a><figcaption>不同温度黑体的光谱。<a href="/article-assets/spectral-rendering/04-black-body-spectrum.png">查看大图</a></figcaption></figure>

图中用光谱色标示出了可见光波段。当黑体温度为 3000 K 的时候，黑体辐射在红光波段更多，而当黑体温度为 5000 K 的时候，黑体辐射的按单位波长表示的峰值约在 580 nm 附近。

有了黑体辐射的光谱分布，我们就可以计算黑体辐射的颜色了。这里需要注意一个问题，温度高的黑体，总体辐射比较大，如果按照同样的标准转换的话，不同温度的黑体的亮度差异就太大了。所以为了展示方便，下面显示颜色的时候，按照相对于原始公式计算结果进行归一化，减小了亮度不同带来的差异，并且计算不同的相对亮度的情形，相当于相机拍摄改变曝光量，更好地展示黑体辐射的颜色变化。

<figure><a href="/article-assets/spectral-rendering/05-black-body-colours.png"><img src="/article-assets/spectral-rendering/05-black-body-colours.png" alt="不同温度与曝光的黑体颜色" width="709" height="491" loading="lazy" decoding="async" /></a><figcaption>不同温度与曝光的黑体颜色。<a href="/article-assets/spectral-rendering/05-black-body-colours.png">查看大图</a></figcaption></figure>

图中明显展示了不同温度的黑体看上去的颜色 （注意图中坐标轴的尺度是对数的），随着温度的升高，颜色逐渐从深红色到橙黄色，从橙黄色到白色，从白色到蓝色。这也是为什么宇宙中不同的星星有不同的颜色，因为不同的星星温度不一样，而恒星在相当程度上是可以看做黑体的。图中标示出了太阳的位置，可以看出，太阳的颜色是中性偏黄色。

## 3 蓝天的颜色

天空为什么是蓝色的？瑞利散射给了我们一个很好的起点。这里先把大气中复杂的传播过程放到一边，看看一个只保留光源光谱与波长权重的模型，能不能算出有意义的代表色。

蓝天的颜色与 [瑞利散射（Rayleigh Scattering）](https://en.wikipedia.org/wiki/Rayleigh_scattering) 有关，波长越短的光线，越容易被散射，规律是散射强度反比于波长的 4 次方。既然波长越短的光线越容易被散射，那天空为什么不是紫色的？这一方面和太阳的光谱有关，另一方面也和我们人眼对色彩的感知有关。上面讨论黑体辐射的时候我们看到，对于 5000 K 的黑体（原图以 5500 K 近似太阳；太阳有效温度约为 5772 K），光谱分布的峰值位于黄色光附近，紫色光的能量相对较少。此外还有其他颜色光线的不同比例的混合，综合起来才是我们看到的天空的颜色。

我们的计算模型正好可以处理这种不同波长光线综合起来的颜色。根据上面的黑体辐射的公式，结合瑞利散射的规律，我们可以得到天空的光谱分布，

$$
S(\lambda, T) \propto \frac{1}{\lambda^9}\frac{1}{e^{\frac{hc}{\lambda k T}} - 1}
$$

其中把温度 T 代入 5500 K，就可以得到这个简化模型里的地球天空代表色了；它没有积分真实视线光程、消光、多次散射、气溶胶和臭氧。类似上面计算黑体辐射颜色的场景，我们也可以计算不同温度的恒星周围，看到的天空的颜色 （这里假设空气成分与地球一样）。计算结果如下（图中横坐标代表了母星的温度）：

<figure><a href="/article-assets/spectral-rendering/06-sky-original.png"><img src="/article-assets/spectral-rendering/06-sky-original.png" alt="母星温度与简化蓝天颜色" width="713" height="497" loading="lazy" decoding="async" /></a><figcaption>母星温度与简化蓝天颜色。<a href="/article-assets/spectral-rendering/06-sky-original.png">查看大图</a></figcaption></figure>

图中标示了地球上看到的天空颜色，可以看到，在地球上看天空，确实是蓝色的。而即使太阳温度升高到极限，天空看起来也不会是紫色的。

如果我们位于一颗温度很低的恒星周围，比如 2016 年宣布发现的近邻系外行星，[比邻星 b](https://en.wikipedia.org/wiki/Proxima_Centauri_b)，其母星比邻星就是一颗表面温度约 3000 K 的橙色恒星。若给它假设一套与地球相似、只考虑瑞利权重的大气，这个模型会算出更偏橘黄的代表色；这不构成比邻星 b 实际存在这种大气或能看到这种天空的观测证据。上图中同样标出了在比邻星 b 上看到的天空颜色，不仅比地球上看到的偏黄，而且更灰暗一点。

<figure><a href="/article-assets/spectral-rendering/07-proxima-b-eso1629a.jpg"><img src="/article-assets/spectral-rendering/07-proxima-b-eso1629a.jpg" alt="比邻星 b 的艺术想象图" width="1200" height="779" loading="lazy" decoding="async" /></a><figcaption>比邻星 b 的艺术想象图。<a href="/article-assets/spectral-rendering/07-proxima-b-eso1629a.jpg">查看大图</a></figcaption></figure>

来源与署名：[ESO/M. Kornmesser](https://www.eso.org/public/images/eso1629a/)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；图片按原比例显示。

上图展示了艺术家笔下的比邻星 b 上的日落场景，比地球上通常的日落场景更红。这是艺术家基于当时知识制作的想象图，不是行星表面或大气的实测照片。 （图片来自 [欧南台网站](https://www.eso.org/public/images/eso1629a/)）

<blockquote><p>刚才我们换了几颗恒星，看看天空会是什么颜色。现在把太阳固定下来，只把目光从头顶移向地平线。还是同一片晴空，为什么越往远处看，蓝色就越淡了？</p><p><a href="/projects/cerulea/#ladder-title">只留下空气分子，看看天顶和地平线的光谱有什么不同。</a></p><p>上图比较不同母星温度下的代表色；Cerulea 进一步计算各视线方向的光谱辐亮度。输入、归一化和显示方式不同，不能直接拿两图 RGB 值验算彼此。</p></blockquote>

## 4 彩虹的颜色

相信大家对彩虹都不陌生，对于彩虹的成因也都熟悉，都知道彩虹是折射了太阳的光线才有了不同的颜色。果壳网上有一篇很好的文章 [《彩虹为什么是弯的》](https://www.guokr.com/article/81674/) 对彩虹的成因有比较系统而详细的解释。想要详细了解的朋友可以进入原页面阅读，这里就不展开解释了。下图展示了高空拍摄的大半圆环状的彩虹，以及外侧的色彩稍弱的霓。

<figure><a href="/article-assets/spectral-rendering/08-circular-rainbow.jpg"><img src="/article-assets/spectral-rendering/08-circular-rainbow.jpg" alt="高空拍摄的环状彩虹与霓" width="2000" height="1857" loading="lazy" decoding="async" /></a><figcaption>高空拍摄的环状彩虹与霓。<a href="/article-assets/spectral-rendering/08-circular-rainbow.jpg">查看大图</a></figcaption></figure>

回到我们的话题，我们既然知道彩虹是光线在水中折射造成的，那么按照这个模型，我们就可以计算出不同波长的光线在不同角度的折射的情况，从而得到不同折射角度下彩虹的光谱分布。有了光谱分布，我们就可以按照一直以来的计算方法，计算得到彩虹的颜色了。

按照经典模型，将空气中的水珠看做球形，水对不同波长光线的折射率（色散）数据来自 [Refractive index of water](https://www.philiplaven.com/p20.html)，得到不同波长的光线折射的情况，如下图所示，

<figure><a href="/article-assets/spectral-rendering/09-rainbow-geometric-angles.png"><img src="/article-assets/spectral-rendering/09-rainbow-geometric-angles.png" alt="几何模型的彩虹角度分布" width="1339" height="851" loading="lazy" decoding="async" /></a><figcaption>几何模型的彩虹角度分布。<a href="/article-assets/spectral-rendering/09-rainbow-geometric-angles.png">查看大图</a></figcaption></figure>

可以看到，对单独波长的光线，有一个最大折射角，在这个角度处，出射光线的能量最为集中，因而也就是这个波长颜色最为显眼的地方。不同波长光线折射能力不同，最显眼的位置就不一样，最后形成了我们眼中看到的彩虹。

在这个计算中忽略了太阳的大小，实际上我们的太阳并不是一个点光源，它是有面积的。太阳的面积造成的影响就是使得光线的分布「变宽」了，边界也变得模糊起来。考虑太阳大小的修正后，不同波长光线的折射角度关系如下图，

<figure><a href="/article-assets/spectral-rendering/10-rainbow-solar-disc-angles.png"><img src="/article-assets/spectral-rendering/10-rainbow-solar-disc-angles.png" alt="计入太阳圆面的角度分布" width="1339" height="851" loading="lazy" decoding="async" /></a><figcaption>计入太阳圆面的角度分布。<a href="/article-assets/spectral-rendering/10-rainbow-solar-disc-angles.png">查看大图</a></figcaption></figure>

把上图不同波长光线的结果累加在一起 （把上面这个图纵向「拍扁」），得到最后人眼看到的彩虹图案，

<figure><a href="/article-assets/spectral-rendering/11-rainbow-geometric-colours.png"><img src="/article-assets/spectral-rendering/11-rainbow-geometric-colours.png" alt="几何模型的彩虹色带" width="1212" height="601" loading="lazy" decoding="async" /></a><figcaption>几何模型的彩虹色带。<a href="/article-assets/spectral-rendering/11-rainbow-geometric-colours.png">查看大图</a></figcaption></figure>

这个模型已经能解释主虹的颜色排列。对于副虹（霓）的计算与上面类似，只不过多了一次内部反射，色彩排列顺序相反。然而有些时候主虹内侧还能看到额外的细条纹，几何光学只计算光线强度，解释不了这组振荡。先用一个单色的波动近似，把这种结构单独画出来：

<figure><a href="/article-assets/colour/airy-supernumerary.png"><img src="/article-assets/colour/airy-supernumerary.png" alt="Airy 波动近似中的主峰和内侧附属峰，以及同一径向强度画成的弧线" width="1350" height="720" loading="lazy" decoding="async" /></a><figcaption>本次自制的附属虹模型示意，不是实拍照片。取 550 nm 单色点光源，用 I(α)=Ai[(α−42°)/0.18°]² 表示主虹附近的局部折叠焦散，角尺度为展示而指定；右侧把同一径向函数画成平面角坐标上的弧线，纵横显示比例不同。没有拟合特定水滴半径，不含太阳圆面或滴径分布，不能把峰间距当作对某张照片的测量。</figcaption></figure>

左图主峰内侧还有逐渐变弱的峰，右图就出现了一道道附加弧。这是几何光线模型所缺少的波动干涉结构。

这种现象通常称为 [衍射虹（Supernumerary Rainbows）](https://atoptics.co.uk/blog/supernumeracy-rainbows/)，需要用光的波动性进行解释。具体的计算非常繁琐，这里不展开讨论。下面保留早期波动模型的计算图，展示多个波长下的角度分布。它与刚才为说明机制而新绘的单色图不是同一组参数，不能比较峰间距来认定水滴大小：

<figure><a href="/article-assets/spectral-rendering/13-rainbow-wave-angles.png"><img src="/article-assets/spectral-rendering/13-rainbow-wave-angles.png" alt="波动模型的彩虹角度分布" width="1339" height="851" loading="lazy" decoding="async" /></a><figcaption>波动模型的彩虹角度分布。<a href="/article-assets/spectral-rendering/13-rainbow-wave-angles.png">查看大图</a></figcaption></figure>

同样的，把不同波长的光线结果累加在一起，得到最后人眼看到的彩虹图案，

<figure><a href="/article-assets/spectral-rendering/14-rainbow-wave-colours.png"><img src="/article-assets/spectral-rendering/14-rainbow-wave-colours.png" alt="波动模型的彩虹色带" width="1212" height="601" loading="lazy" decoding="async" /></a><figcaption>波动模型的彩虹色带。<a href="/article-assets/spectral-rendering/14-rainbow-wave-colours.png">查看大图</a></figcaption></figure>

可以看到主虹内侧出现了额外的彩色条带。实际能否看清这些条带，还取决于水滴大小的分布、太阳圆面的角宽和背景。把水滴大小系统地放进模型，可以继续读[用米氏散射计算彩虹颜色](/writing/articles/mie-rainbow/)，那里会同时比较虹、霓、华与佛光。

## 5 后记

有关色彩空间的文章，这已经是第三篇（前两篇：[《色彩空间基础》](/writing/articles/color-space-basics/)，[《色彩空间表示与转换》](/writing/articles/color-space-conversion/)），我计划的内容大体都介绍完毕。其实这三篇文章还远不能将这个领域介绍完整，然而再继续深入的话，更多会遇到一些技术上的细枝末节，要写出来不免显得晦涩难懂。

这三篇的初衷，一来呢是自己的兴趣所在，二来呢是去年给《中国国家地理》的一个彩虹专题做过一点调研和计算，也就是本篇文章第四部分的由来。当时做计算的时候，就遇到了光谱渲染的问题，已知一个光谱分布，怎么样变成显示器上的 RGB 数值呢？这就引出了前面的这一系列絮絮叨叨的文字了。要说有多少意义呢，恐怕不见得，就当是一点记录我自己思考轨迹的笔记吧。若是有人从中受益，我就非常高兴了。

色彩空间的学术研究毕竟不是我的本职工作，写起文章来难免有所疏漏。文中计算条件和引用留在相应位置，欢迎交流指正。

注：所有图片，除标注来源外，均为本人拍摄或者绘制

相关的代码我已经放到 github 上，欢迎大家交流讨论：[LoveDaisy/spec\_render](https://github.com/LoveDaisy/spec_render)

本文据旧文整理；附属虹机制图为本次新绘，其他计算图保留原来的展示尺度。矩阵、显示色域与曝光选择都会影响最后看到的色带。
