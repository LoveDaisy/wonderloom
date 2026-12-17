---
sourceId: "color-space-basics"
summary: "三原色为什么是「三」？从色匹配实验出发，看看连续光谱怎样变成三个数，以及匹配曲线里的负值意味着什么。"
fullText: true
title: "色彩空间基础"
firstPublished: "2016-12"
revised: "2026-12-17"
seriesId: "colour-space-spectral-rendering"
---

作为摄影师，你是不是遇到过这样的问题：相机设置里的色彩空间是什么意思？ sRGB 和 Adobe RGB 有什么不同？为什么我的图片在 Photoshop 里看着好好的，一保存发布到网上色彩就变了？在这篇文章（以及接下来几篇）中，我将从理工科的视角，详细捋一捋有关色彩空间相关的概念，也算是自己的一点思考笔记。

本篇文章将分为几个部分。首先从几个实验规律出发，借助线性代数相关的概念，定义色彩空间，然后介绍并推导几个重要的色彩空间之间的关系。

## 1 实验基础

相信大家都熟悉「三原色」理论，也知道现代显示器是按照 RGB 模式来显示色彩，不知道有没有想过，为什么是「三原色」？为什么是「三」这个数字？为什么一定要选择 RGB 红绿蓝三种颜色作为原色呢？选其他行不行？用四种颜色行不行？这里的关键，恰好在于「匹配」允许我们做什么，和真实显示器能够发出什么光，需要分开看。

追根溯源的话，得从我们人类的视网膜说起。大部分人类的视网膜上有三种感知颜色的感光细胞，叫做视锥细胞，分别对不同波长的光线敏感，称为 L/M/S 型细胞。三种视锥细胞最敏感的波长分别是橙红色（长波，Long），绿色（中波，Medium），蓝色（短波，Short）。这三种视锥细胞的归一化感光曲线如下图所示（图片数据来自 [CVRL](http://cvrl.ioo.ucl.ac.uk/)，我重新绘制），

<figure><a href="/article-assets/color-space-basics/cone_sens.png"><img src="/article-assets/color-space-basics/cone_sens.png" alt="L、M、S 视锥细胞的归一化感光曲线" width="800" height="640" loading="lazy" decoding="async" /></a><figcaption>L、M、S 视锥细胞的归一化感光曲线。<a href="/article-assets/color-space-basics/cone_sens.png">查看大图</a></figcaption></figure>

可以看到 L 型视锥细胞与 M 型视锥细胞的感光曲线差别很小，这与灵长类三色视觉的演化有关；不同物种的色视觉并不相同。演化是另一个庞大的话题了，就此打住。

总之，大自然的这千千万万种颜色，在人类的眼里看到，最后传送到大脑里的信号，就只有这三种视锥细胞的电信号而已。根据这三种电信号的强弱，大脑解读成了不同的颜色。这就是三原色理论的生物学依据。

不仅如此，人类眼睛对不同颜色光线混合的反应还是 **线性** 的。根据 [格拉斯曼定律（Grassmann's Law）](https://en.wikipedia.org/wiki/Grassmann%27s_law_(optics))，两束不同颜色的光 $C_1$ 和 $C_2$，假设某个视锥细胞对他们的反应分别是 $r_1$ 和 $r_2$，现在将他们按照一个比例混合，得到第三种颜色 $C_3 = \alpha C_1 + \beta C_2$，那么视锥细胞对这个混合颜色的反应也将是前两个反应的线性叠加 $r_3 = \alpha r_1 +
\beta r_2$。

在这里，我们把色匹配实验的线性规律作为模型的起点。亮度感受与观看适应还有各自的规律，留到后面的[白平衡与色彩恒常性](/writing/articles/white-balance/)再聊。

## 2 色匹配函数

前面已经提到，人类视网膜上有三种感知色彩的视锥细胞，所以规定观察条件下的色匹配可以用三个数描述。若只允许实际光源作非负混合，三种原色不能覆盖所有可见颜色；下面的实验会说明「负数」怎样出现。在 20 世纪 20 年代，David Wright 和 John Guild 各自独立地领导了一些实验，通过三种颜色的光源进行匹配，得到了人眼对于不同颜色光的匹配函数。此后，多名科学家多次进行了类似的实验，加深了我们对人类彩色视觉的认识。

实验过程大致是这样的，把一个屏幕用不透光的挡板分割成两个区域，左边照射某个被测试的颜色的光线，这里记为$C$ （以下用大写字母表明颜色，用小写字母表明分量大小），右边同时用三种颜色的光同时照射，这里记为$R$，$G$，$B$。然后，调节右边三种颜色光源的强度，直到左右两边的颜色看上去一样为止。假设这个时候三种颜色的光源强度分别为$r$，$g$，$b$，那么根据光色叠加的线性性质，我们可以写出

$$
C = rR + gG + bB
$$

也就是说，只要按照 (r,g,b) 的分量来混合 (R,G,B) 三种颜色的光，就可以得到 C 这个颜色的光。于是在这一系列实验里，科学家们把左边的颜色按着光谱顺序，挨个测试了一遍，得到了纯光谱色的混合叠加的数据，这就是 [色匹配函数（Color Matching Function）](https://en.wikipedia.org/wiki/CIE_1931_color_space#Color_matching_functions) ，并且在这个基准下定义的色彩空间，就是 CIE RGB 色彩空间。下图是 CIE RGB 的色匹配函数曲线，数据来自 [CVRL](http://cvrl.ioo.ucl.ac.uk/)，我重新绘制。浅色的细线代表实验中不同参与者个人的色匹配函数曲线，中间深色的粗线代表数据的平均值。

<figure><a href="/article-assets/color-space-basics/rgb_cmf.png"><img src="/article-assets/color-space-basics/rgb_cmf.png" alt="CIE RGB 色匹配函数与实验参与者的差异" width="800" height="640" loading="lazy" decoding="async" /></a><figcaption>CIE RGB 色匹配函数与实验参与者的差异。<a href="/article-assets/color-space-basics/rgb_cmf.png">查看大图</a></figcaption></figure>

可以看到，曲线上出现了负数，这是怎么回事？回想一下前面描述的实验过程，左边是被测试的光色，右边是可调节的三色光的混合。如果碰到一种情况，右边三色光无论如何调节比例，都不能混合出左边的颜色，比如某种颜色的光强度已经减小为 0 了，然而看趋势还需要继续减小才能与左边的光色相匹配，怎么办？这时候需要往左边的光色中混入三色光中的一种或者几种，继续调节，直到两边的颜色匹配。在左边（被测试）的色光中添加，那就是相当于在右边的混合光中减去，这就导致了色匹配函数曲线上出现了负数。实际上，这相当于就是光线的「减法」了。

比如某种被测光需要负的蓝原色分量，我们就把蓝原色加在被测光一边，直到两边匹配。负号恰好记录了实验中把原色加在哪一边。

因为有部分出现了负数，在使用和计算上都有不方便，因此就对这个匹配函数进行了一下线性变换，变换到一个对物理非负光谱给出非负三刺激值的坐标系统中。变换后的色彩空间就是 CIE XYZ 色彩空间。 （图片数据来自 [CVRL](http://cvrl.ioo.ucl.ac.uk/)，我重新绘制）

<figure><a href="/article-assets/color-space-basics/xyz_cmf.png"><img src="/article-assets/color-space-basics/xyz_cmf.png" alt="XYZ 色匹配函数" width="800" height="640" loading="lazy" decoding="async" /></a><figcaption>XYZ 色匹配函数。<a href="/article-assets/color-space-basics/xyz_cmf.png">查看大图</a></figcaption></figure>

CIE RGB 色彩空间和 CIE XYZ 色彩空间是完全等价的，两者只是差了一个线性变换。由于允许「减法」的存在，因此 CIE RGB 空间是能够表示所有颜色的；同样的，CIE XYZ 空间也能。

## 3 从线性空间的角度理解色彩空间

以上的实验基础提示我们，色彩空间和线性代数中的线性空间之间具有某种相似性。我们可以看到，由于人类有三种感知色彩的视锥细胞，自然界千千万万的色彩被眼睛接收后，可以用三个数值来表征。而格拉斯曼定律也揭示了色匹配叠加的线性性质。这似乎意味着，色彩空间就是一个 3 维的线性空间。事实上也的确如此（详细的论证参见末尾小节）。

自然界本身是没有「颜色」这个属性的，只有对不同波长光线的反射率/透过率，到达人眼中的，显然是一个连续的光谱分布函数。数学上，可以在一个平方可积的函数空间中建模。三种响应曲线分别与入射光谱做内积，给出三个读数。它们不必正交，因此这里说的「投影」是直观说法；严格地说，是从函数空间到三个读数的线性映射。

从这个观点看，人类的色视觉，是相当于在自然界所有颜色的无穷维函数空间中取了一个三维的投影。这个三维空间的基底，既可以是视锥细胞的感光特性曲线（描述视锥响应时可以用这套），当然也可以是选取三种颜色的光进行组合（CIE RGB 空间），甚至还可以是用实际中不存在的「光线」进行组合 （CIE XYZ 空间）。既然这几个空间实际上是同一个线性空间，只不过由于选择了不同的基底而有不同的表达形式，那么根据线性代数的结论，这几个空间的表述形式之间，只需要通过矩阵乘法就可以完成转换，这是完全的线性变换。

当然，色彩空间并不是真正数学意义上的三维线性空间。由于不存在真正数学意义的「减法」，在实际应用中是有所限制的。数学中的「线性组合」在这里就要被替换为「锥组合」，也就是每个分量都必须是大于等于 0 的。

至此我们终于可以回答开头的部分问题了，为什么是三原色？因为人类对色彩的感知结果位于一个三维的线性空间中。最少需要三种颜色的光才能有足够的表达能力来表现各种颜色。为什么选 RGB 作为三原色？因为色彩空间不是真正数学意义上的线性空间，从工程角度考虑，以 RGB 作为三原色，能让显示器能够显示更多的颜色（此外，最初测试人眼对 RGB 三色光的色匹配曲线，也是希望能尽量单独地刺激三种视锥细胞）。

## 4 设备相关的 RGB 色彩空间

如前文所述，色彩空间的基底的选择有一定的任意性。事实上，如果允许真正的减法存在，那么选择哪三种颜色作为基底是无关紧要的。不过由于实际中我们不能对色光采用减法，只能使用「锥组合」而非「线性组合」，这时候到底如何选取基底就显得重要了。好的基底不仅能表达的颜色更丰富，而且工程上也易于稳定地实现。

由于 CIE XYZ 空间是一个很方便的线性空间，与具体设备无关，因此常用来做各种颜色空间转换的中间媒介。设想某个颜色的光，经过色匹配函数的计算，得到了三个 XYZ 的值，如果直接将这三个值作为 RGB 颜色显示到屏幕上，显然是不对的。我们必须把 XYZ 的值转换到屏幕的 RGB 空间中的值。

$$
\left[\begin{array}{c}
        R_{\text{lin}} \\ G_{\text{lin}} \\ B_{\text{lin}}
    \end{array}\right] =
    \boldsymbol{M}
    \left[\begin{array}{c}
        X \\ Y \\ Z
    \end{array}\right]
$$

这里下标 lin 代表线性空间，$\boldsymbol{M}$ 是转换矩阵。得到线性 RGB 空间的表达之后，还需要经过 gamma 校正，才是最终在屏幕上显示的 RGB 的值。用幂函数近似时，编码过程为 $C = \textstyle C^{1/\gamma}_{\text{lin}}$，其中 $C$ 代表 RGB 的某个分量，$\gamma$ 值通常为 2.2。对于如何计算的细节，我希望在 [下一篇文章](/writing/articles/color-space-conversion/) 中进行详细说明。

对于 RGB 色彩空间来说，关键点在于两个：1. 如何选择三个作为基底的颜色；2. 如何定义白色。一旦选好这两个关键参数，那么从 CIE XYZ 空间到设备的 RGB 空间的转换就完全确定了。我们平时常说的 sRGB 空间和 Adobe RGB 空间，他们的区别就在于三原色定义不同，两者的标准白点则同为 D65。常用的两个 RGB 空间的转换矩阵如下：

这里把常用的两个转换直接列出来，列向量约定为 $C_{\rm RGB}=M C_{\rm XYZ}$。XYZ 的白点取 $Y=1$，RGB 为尚未编码的线性数值。按 sRGB 的三原色与 D65 $(x,y)=(0.3127,0.3290)$ 推导，得到：

$$
M_{\rm sRGB}=
\begin{bmatrix}
3.240970&-1.537383&-0.498611\\
-0.969244&1.875968&0.041555\\
0.055630&-0.203977&1.056972
\end{bmatrix}.
$$

Adobe RGB (1998) 同样使用 D65，但绿原色的位置不同，矩阵约为：

$$
M_{\rm AdobeRGB}=
\begin{bmatrix}
2.041588&-0.565007&-0.344731\\
-0.969244&1.875968&0.041555\\
0.013444&-0.118362&1.015175
\end{bmatrix}.
$$

矩阵后的非线性编码也要按各自标准处理。这里按 xy 白点重新计算并统一了数值精度；某些资料从已四舍五入的 XYZ 白点出发，会得到尾数略有不同的矩阵。下一篇会把推导从头走一遍。可对照 [Bruce Lindbloom 的 RGB/XYZ 矩阵说明](http://www.brucelindbloom.com/Eqn_RGB_XYZ_Matrix.html)，比较时要连同原色、白点及归一化约定一起看。

不同的 RGB 空间能表示的范围如下图所示（这个图在 [以后的文章](/writing/articles/color-space-conversion/) 中再详细解释），

<figure><a href="/article-assets/color-space-basics/rgb_spaces.png"><img src="/article-assets/color-space-basics/rgb_spaces.png" alt="常见 RGB 色彩空间的色域" width="964" height="1024" loading="lazy" decoding="async" /></a><figcaption>常见 RGB 色彩空间的色域。<a href="/article-assets/color-space-basics/rgb_spaces.png">查看大图</a></figcaption></figure>

来源与署名：[BenRG and cmglee](https://commons.wikimedia.org/wiki/File:CIE1931xy_gamut_comparison.svg)，[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)；原图保留署名与许可。

可以看到，不同的 RGB 空间所能表示的颜色范围是不一样的，并且我们可以推断出，即使是同样的 RGB 分量，在不同的 RGB 空间中所代表的颜色也是不一样的。所以我们在描述一个 RGB 颜色的时候，不仅需要描述它的 RGB 三个分量，还要说明是在哪个空间，这就是 ICC 文件的作用。

很多数码相机都可以设置 sRGB 或 Adobe RGB，通常是在选择 JPEG 输出的颜色空间。现代浏览器普遍支持色彩管理，部分屏幕也能显示超出 sRGB 的颜色。发布图片时，最要紧的是让数值与配置文件匹配；转换到 sRGB 并保留正确标记，是通用网络发布中稳妥的做法。

## 5 有关色彩空间是线性空间的数学论证

回顾一下线性代数中构成线性空间的几个要素：

> 交换律：$\boldsymbol{x}+\boldsymbol{y} = \boldsymbol{y}+\boldsymbol{x}$
>
> 结合律：$(\boldsymbol{x}+\boldsymbol{y})+\boldsymbol{z} =
\boldsymbol{x}+(\boldsymbol{y}+\boldsymbol{z})$

这两条容易理解，显然，交换不同色光叠加的顺序并不会改变叠加的结果。

> 加法零元：$\exists \: \boldsymbol{0},\; \forall \, \boldsymbol{x}, \;
\mbox{s.t.}\; \boldsymbol{x} + \boldsymbol{0} = \boldsymbol{x}$

这一点也很好理解，加法零元就是全黑，什么光都没有。任何一种色光叠加一个全黑那还是它自身。

> 加法逆元：$\forall \, \boldsymbol{x}, \;\exists \: (-\boldsymbol{x}),\;
\boldsymbol{x} + (-\boldsymbol{x}) = \boldsymbol{0}$

回想前文对实验中需要「负数」数量的光的处理手法，我们可以在左边叠加光线，这就相当于在右边减去光线。如果承认这种形式的「减法」，那么加法逆元也是顺理成章了：在另一边加入自身。

> 乘法幺元：$\exists \: 1,\; \forall \, \boldsymbol{x}, \;
1\cdot\boldsymbol{x} = \boldsymbol{x}$

这也很明显，数字 1 就可以作为乘法幺元。

> 乘法分配律：
> $$
> \forall \boldsymbol{x}, \: \boldsymbol{y}, \: \alpha,\;
> \mbox{s.t.}\;\alpha\,(\boldsymbol{x} + \boldsymbol{y}) = \alpha \boldsymbol{x} +
> \alpha \boldsymbol{y}
> $$
> $$
> \forall \alpha,\:\beta,\:\boldsymbol{x},\;
> \mbox{s.t.}\; (\alpha+\beta)\,\boldsymbol{x} =
> \alpha \boldsymbol{x} + \beta \boldsymbol{x}
> $$

根据格拉斯曼定律，这一点也是实际上成立的。

这样，我们就在规定的色匹配条件下，把三刺激值扩展成了实数坐标的线性模型。当然，容易想见，通常我们选取的基底（比如 CIE XYZ 空间的色匹配函数），是不正交的。



[下一篇《色彩空间的表示与转换》](/writing/articles/color-space-conversion/)

## 参考资料与说明

本文据旧文整理，矩阵与部分概念说明于本次修订统一。格拉斯曼定律描述规定观察条件下的色匹配，三维线性模型用于三刺激值计算；实际光源的混合仍受非负强度约束。后续各篇的新计算另列观察者与波长条件。
