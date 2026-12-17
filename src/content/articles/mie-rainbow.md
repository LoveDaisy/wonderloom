---
sourceId: "mie-rainbow"
summary: "从麦克斯韦方程出发，计算水滴大小怎样改变虹、霓、华与佛光。"
fullText: true
title: "用米氏散射计算彩虹颜色"
firstPublished: "2022-10"
revised: "2026-12-17"
---

写这篇文章时，我帮助好友计云老师模拟计算了彩虹的颜色。说起彩虹颜色，我之前有一篇文章里提到了彩虹颜色的计算，可以参见文章：

[《光谱渲染的几个例子》](/writing/articles/spectral-rendering/)

不过呢，一来中间过了好几年，当年的代码没有保存好，没法直接重新生成结果；二来呢当初用的模型比较简陋，光谱渲染的程序也还不够完善，颜色多少有些偏差。基于此，我决定重新写一个计算彩虹颜色的程序，这里记录一下（文末会贴出代码仓库链接）。

## 历史背景

彩虹的颜色排列可以用几何光学解释，内侧的附加条纹却要继续考虑波动效应。沿着这个问题，模型一层层变复杂，得到的保证也各有范围。

目前中学物理课本上通行的解释，最早由笛卡尔（Descartes）提出，是基于几何光学的。借助 **偏转角的驻值** 的概念，可以很好地解释彩虹的颜色排列。这个模型很经典，距今已有近四百年。这个模型还不能很好地解释 [附属虹（supernumerary rainbow）](https://atoptics.co.uk/blog/supernumeracy-rainbows/) 现象。后来艾利（Airy）提出把衍射效应考虑进去，这才比较好地解释附属虹，而这个模型距今也已经差不多两百年了。

当然，对均匀球形水滴，可直接求解电磁散射的模型，就是直接从麦克斯韦方程组出发，在规定折射率和入射光下求解单个球形水滴的散射场。这就是洛伦兹（Lorenz）、米（Mie）、德拜（Debye）等人的工作，在很多场合下这个模型被称作米氏散射（Mie scattering theory）。这个模型对均匀球体的麦克斯韦散射问题给出严格解，但不会自动处理非球形水滴、多重散射和真实云雨的全部条件，计算也比较复杂，在以前计算机算力没有这么强大的年代，人们依靠大量的数学技巧，也只计算了少数的数据点。多数场景下，艾利的模型就足够用了。

## 米氏散射

米氏散射到底是怎么样的呢？详细的信息可以参考 [米氏散射的 wiki 页面](https://en.wikipedia.org/wiki/Mie_scattering)，借助球对称性可以把问题展开成一组可递推的系数；洛伦兹与米的工作距今也已有一个多世纪。

对两个偏振方向的光线来说，散射系数是：

$$
\begin{aligned} S_1(\theta) &= \sum_{n=1}^{\infty} \frac{2n+1}{n(n+1)}\big(a_n\pi_n(\cos\theta) + b_n\tau_n(\cos\theta)\big) \\[0.8em] S_2(\theta) &= \sum_{n=1}^{\infty} \frac{2n+1}{n(n+1)}\big(a_n\tau_n(\cos\theta) + b_n\pi_n(\cos\theta)\big) \end{aligned}
$$

对于一般的彩虹，自然光线是非偏振的，所以整体的强度和散射角的关系可以写成 $S_{11}=\big(|S_1|^2 + |S_2|^2\big)/2$ .而这里的 $a_n, b_n$ 是电场和磁场部分的球谐展开系数， $\pi_n, \tau_n$ 是球谐函数展开的基底。为不影响阅读，这些系数和基底的计算我放在文末，这里只列出最核心的公式。

## 虹和霓（rainbow and secondary rainbow）

从太阳光线的方向出发，虹大约位于散射角 138° 的位置，霓大约位于 129° 的位置。所以我们只要采样几个不同波长的光线，按照米氏散射计算他们在 138° 和 129° 附近的散射强度，就得到了不同散射角度的光谱。有了光谱数据，以我之前文章中介绍的方法，就可以渲染出 RGB 颜色了。

这里保留原来计算的色带和李氏图：输入为单分散、均匀球形水滴和非偏振光，折射率取无吸收实数的水色散模型。横坐标是从入射传播方向量起的散射角；主虹的 138° 相当于距反太阳点约 42°，副虹的 129° 相当于约 51°。不同图的显示曝光作过调整，不能跨图直接比较绝对亮度，也不能从图中反推出真实雨滴分布。

这里计算了几个不同水滴半径的情况，如下图

<figure><a href="/article-assets/mie-rainbow/figure-01.png"><img src="/article-assets/mie-rainbow/figure-01.png" alt="不同水滴大小的虹" width="1875" height="938" loading="lazy" decoding="async" /></a><figcaption>不同水滴大小的虹。<a href="/article-assets/mie-rainbow/figure-01.png">查看大图</a></figcaption></figure>
> 不同水滴大小，虹的色彩分布

可以看到，当水滴尺寸大的时候，彩虹的色彩更鲜艳，但在这张图的角度采样与显示尺度下，附属虹更细、更难辨认，这符合几何光学极限的情况；而当水滴半径小的时候，彩虹的颜色变的寡淡，但是在彩虹的内侧能看到越来越明显的附属虹。

对于霓也可以画出同样的色彩分布图：

<figure><a href="/article-assets/mie-rainbow/figure-02.png"><img src="/article-assets/mie-rainbow/figure-02.png" alt="不同水滴大小的霓" width="1875" height="938" loading="lazy" decoding="async" /></a><figcaption>不同水滴大小的霓。<a href="/article-assets/mie-rainbow/figure-02.png">查看大图</a></figcaption></figure>
> 不同水滴大小，霓的色彩分布

和彩虹的情况很类似，不过整体要更宽一些，而且霓的色彩排列和虹是相反的。另外，霓的亮度比虹要暗许多，为了更好地显示颜色，这里我把两者都归一化到类似亮度来显示，对霓而言就是提亮了许多，所以霓的右边黑色部分显得发灰。

上面只画了四种不同大小的水滴，而 Lee 在文献 [2] 中画出了彩虹的色彩分布随着水滴大小和散射角的连续变化，大家把这种图称作李氏图（Lee diagram），可以更好地看出不同水滴尺寸对彩虹色彩分布的影响

<figure><a href="/article-assets/mie-rainbow/figure-03.png"><img src="/article-assets/mie-rainbow/figure-03.png" alt="虹的李氏图" width="1875" height="1250" loading="lazy" decoding="async" /></a><figcaption>虹的李氏图。<a href="/article-assets/mie-rainbow/figure-03.png">查看大图</a></figcaption></figure>
> 虹的李氏图

当水滴半径小于 0.01mm（10um），虹的色彩就很淡了，基本就只剩下黑白的明暗，而且明暗条带的宽度很宽大，这就是雾虹（fogbow）的情况了。相比雨水的水滴大小在 0.1~1mm 数量级，雾的水滴大小更小，在 0.01mm 数量级甚至更小，所以雾虹又宽大又寡淡。

<figure><a href="/article-assets/mie-rainbow/figure-04.png"><img src="/article-assets/mie-rainbow/figure-04.png" alt="霓的李氏图" width="1875" height="1250" loading="lazy" decoding="async" /></a><figcaption>霓的李氏图。<a href="/article-assets/mie-rainbow/figure-04.png">查看大图</a></figcaption></figure>
> 霓的李氏图

## 华（corona）

有时候夜晚高空有薄云的话，运气好可以看到月亮周围又一圈彩色的晕圈，这就是月华。华（corona）本质上当然还是由于云层中的微小颗粒（水滴或者冰晶）对光线的散射导致的，既然如此，用米氏散射当然可以计算，只不过我们要计算散射角在 0° 附近的情况。

<figure><a href="/article-assets/mie-rainbow/figure-05.png"><img src="/article-assets/mie-rainbow/figure-05.png" alt="不同水滴大小的华" width="1875" height="938" loading="lazy" decoding="async" /></a><figcaption>不同水滴大小的华。<a href="/article-assets/mie-rainbow/figure-05.png">查看大图</a></figcaption></figure>
> 不同水滴大小，华的色彩分布

由于华周围的彩色晕圈比较暗淡，为了更好地展示晕圈部分的色彩，我这里增强了很多亮度，所以中心部分已经过曝而呈现白色。在这组计算的角度范围和曝光下，当水滴半径大于 20um，华就很不明显了，彩色晕圈将会过于靠近太阳/月亮，而几乎无法观察到。

这里有一个有趣的现象，半径 5um 的华从中心开始晕圈的色彩先是红色再是蓝紫色，而半径 2um 的华直接是黄绿色再过渡到蓝紫色。这一点从李氏图上看的更清楚：

<figure><a href="/article-assets/mie-rainbow/figure-06.png"><img src="/article-assets/mie-rainbow/figure-06.png" alt="华的李氏图" width="1875" height="1250" loading="lazy" decoding="async" /></a><figcaption>华的李氏图。<a href="/article-assets/mie-rainbow/figure-06.png">查看大图</a></figcaption></figure>
> 华的李氏图

可以看到在半径小的区域有很明显的「条纹」模式，显示了电磁波与波长尺度相当的障碍物的交互是很复杂的。

## 佛光（glory）

既然虹霓华都模拟了一遍，那也不能漏了佛光。佛光和华相对，是位于散射角 180° 附近的现象，多数时候形成佛光的小水滴大小介于彩虹和雾虹之间，大概是 10um 这个数量级。

<figure><a href="/article-assets/mie-rainbow/figure-07.png"><img src="/article-assets/mie-rainbow/figure-07.png" alt="不同水滴大小的佛光" width="1875" height="938" loading="lazy" decoding="async" /></a><figcaption>不同水滴大小的佛光。<a href="/article-assets/mie-rainbow/figure-07.png">查看大图</a></figcaption></figure>
> 不同水滴大小，佛光的色彩分布

在这组角度采样和显示条件下，当水滴半径超过 50um 之后，佛光就变得不明显了。从李氏图上可以看得更清楚，

<figure><a href="/article-assets/mie-rainbow/figure-08.png"><img src="/article-assets/mie-rainbow/figure-08.png" alt="佛光的李氏图" width="1875" height="1250" loading="lazy" decoding="async" /></a><figcaption>佛光的李氏图。<a href="/article-assets/mie-rainbow/figure-08.png">查看大图</a></figcaption></figure>
> 佛光的李氏图

可以看到，左侧小尺度区域隐隐也有条带状的纹路，和华类似。真实佛光是否明显，还取决于滴径分布、光学厚度与观测几何，不能只从这里的单次散射色带推断可见性。此外还有一个明显的特征，当水滴比较大的时候，佛光的中间是更亮的，周围的光环比较暗；而当水滴比较小的时候，中间就比较暗，而第一圈光环会变的比较亮。

## 附录1：米氏散射计算

这里把米氏散射计算中用到的展开系数 $a_n, b_n$ 和展开基底 $\pi_n, \tau_n$ 详细写出来，

$$
\begin{aligned} a_n &= \frac{\psi'_n(y)\psi_n(x)-m\psi_n(y)\psi'_n(x)}{\psi'_n(y)\zeta_n(x)-m\psi_n(y)\zeta'_n(x)} \\[0.8em] b_n &= \frac{m\psi'_n(y)\psi_n(x)-\psi_n(y)\psi'_n(x)}{m\psi'_n(y)\zeta_n(x)-\psi_n(y)\zeta'_n(x)} \end{aligned}
$$

这里 $x=2\pi a/\lambda$ 是尺寸参数，$a$ 为水滴半径，$\lambda$ 为周围介质中的波长，$y=mx$。$m$ 是水滴相对于周围介质的（复）折射率（不用常见的 n 是为了与下标 n 区分开），虚部描述吸收，符号取决于时间因子约定。本文的所有计算均假设没有吸收，所以这里折射率是实数。公式中的 $\psi_n, \zeta_n$ 是第一类和第四类 Riccati-Bessel 函数：

$$
\begin{aligned} \psi_n(x) &= x j_n(x) = \sqrt{\frac{\pi x}{2}}J_{n+1/2}(x) \\[0.5em] \zeta_n(x) &= x h^{(2)}_n(x) = \sqrt{\frac{\pi x}{2}}H^{(2)}_{n+1/2}(x) \end{aligned}
$$

都是可以从贝塞尔函数（Bessel function）衍生出来的。由于贝塞尔函数以及导数都具有递推关系，所以这些系数都是可以通过递推来得到的，意味着可以进行高效计算。

下面看 $\pi_n, \tau_n$

$$
\begin{aligned} \pi_n(x) &= P'_n(x) \\ \tau_n(x) &= x\pi_n(x)-(1-x^2) \pi'_n(x) \end{aligned}
$$

这里 $P_n$ 是 n 阶勒让德多项式（Legendre polynomial），由于勒让德多项式和他的导数也具有递推关系，所以这些展开多项式也是可以高效计算的。

更细节的递推公式就不列了，关心的朋友可以看代码。

## 附录2：代码仓库

文中所有的色彩都使用我开发的色彩科学工具包进行绘制，其中有将光谱数据转为 RGB 颜色的小工具：

[Color Science Utils](https://github.com/LoveDaisy/ColorScienceUtils)

本文绘制和计算的代码我也放在一起了，README 进行了简单的介绍

[Rainbow Corona Simulation](https://github.com/LoveDaisy/RainbowCoronaSimulation)

欢迎一起讨论开发。

## 参考文献

[1] Laven, Philip. "Simulation of rainbows, coronas, and glories by use of Mie theory." Applied optics 42.3 (2003): 436-444.

[2] Lee, Raymond L. "Mie theory, Airy theory, and the natural rainbow." Applied Optics 37.9 (1998): 1506-1519.

[3] Wang, Ru T., and H. C. Van de Hulst. "Rainbows: Mie computations and the Airy approximation." Applied optics 30.1 (1991): 106-117.

[4] [Philip Laven 的主页](https://www.philiplaven.com/index1.html) 以及他写的 [MiePlot](https://www.philiplaven.com/mieplot.htm) 程序


这篇独立单篇接续早先的彩虹模型。返回[光谱渲染第 4 节](/writing/articles/spectral-rendering/#4-彩虹的颜色)，可以对照几何光学怎样走到波动光学；涉及显示白点与适应的选择，再看[白平衡](/writing/articles/white-balance/)。

本文据旧文整理，八张作者计算图保留原图，没有把它们称作本次重新计算的结果。波动散射本身与最后的曝光、归一化和 sRGB 显示是不同环节；图中颜色是后者对光谱的近似呈现。
