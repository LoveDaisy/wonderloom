---
sourceId: camera-colour
summary: 相机和人眼的光谱响应不同，一个 3×3 矩阵能补回来多少？从两台相机到自定义响应，用同一个多光谱场景检验，再看 Luther 条件留下的边界。
fullText: true
title: 光线与数学的魔法：相机拍到的照片颜色是怎么和人眼看到的结果吻合的？
revised: "2026-12-16"
---

相机和人眼都是把光变成三个数。既然只有三个数，那是不是只要把它们一一对应起来，相机拍到的颜色就能和人眼看到的颜色一样了？这是个很有意思的问题，沿着它想下去，会碰到色彩科学里一个颇深的边界。

在[色彩空间基础](/writing/articles/color-space-basics/)和[色彩空间表示与转换](/writing/articles/color-space-conversion/)里，我们已经看到，色匹配可以用线性模型描述。同一个标准观察者的 XYZ 和线性 RGB，只是同一组三刺激值的不同坐标。但相机是不是也在用同一组三刺激值呢？这得先看它究竟对什么光有反应。

本文保留旧文沿着「响应曲线 → 直接渲染 → 矩阵校正 → 自定义响应」推进的思路，配图与数值按下面明确的条件重新计算。目标是检验颜色校正能做什么，不是恢复某一台相机完整的图像处理流水线。

## 1 相机的三个通道

一个线性、未饱和的传感器通道，可以用光谱敏感度 $q_i(\lambda)$ 描述。暂时忽略噪声、黑电平和空间处理，通道读数为：

$$
c_i=\int L(\lambda)q_i(\lambda)\,\mathrm d\lambda,\qquad i\in\{R,G,B\}.
$$

这里的 $q_i$ 包含滤色阵列、传感器以及测量系统中光学元件的综合作用，不能简单叫作一片彩色滤镜的透过率。三个通道标了 R、G、B，也不意味着它们的读数已经是显示器的 sRGB。

Jiang、Liu、Gu 和 Süsstrunk 的 [Camera Spectral Sensitivity Database](https://www.gujinwei.org/research/camspec/db.html) 测量了许多相机的光谱敏感度。我们取其中的佳能 600D 和尼康 D90，先看图中左列的原始响应：

<figure><a href="/article-assets/colour/camera-responses.png"><img src="/article-assets/colour/camera-responses.png" alt="佳能 600D 与尼康 D90 的原始光谱响应及矩阵校正后的响应，灰线为目标" width="1500" height="1200" loading="lazy" decoding="async" /></a><figcaption>左列：数据库原尺度响应，不对各通道单独归一化。右列：本次求得的矩阵作用后的响应；细灰线为线性 sRGB 目标，彩色线和线型分别标识 B、R、G 通道，线的颜色不代表光的波长。统一使用 400–700 nm、10 nm 网格。数据：Jiang 等／RIT，<a href="https://www.gujinwei.org/research/camspec/db.html">原数据库</a>，按 <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a> 改编；本图同许可。</figcaption></figure>

两个型号的曲线不一样，但有一个共同点：中间通道的响应相当强。如果把这三个通道的读数直接塞进显示器 RGB，画面偏色并不奇怪。我们还没有做从传感器空间到显示空间的转换嘛。

## 2 先规定什么叫「接近人眼」

我们需要一个可计算的目标。本文取 CIE 1931 2° 标准观察者，把它的 XYZ 色匹配函数转换到线性 sRGB，得到三个目标函数 $t_R,t_G,t_B$。它们画出来是这样的：

<figure><a href="/article-assets/colour/target-cmf.png"><img src="/article-assets/colour/target-cmf.png" alt="CIE 1931 2 度标准观察者转换到线性 sRGB 的目标色匹配函数，部分波段含负值" width="1200" height="720" loading="lazy" decoding="async" /></a><figcaption>CIE (2019)，DOI <a href="https://doi.org/10.25039/CIE.DS.xvudnb9b">10.25039/CIE.DS.xvudnb9b</a>，XYZ → 线性 sRGB；数据及本转换图按 <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> 使用。没有做非线性编码或负值裁切。</figcaption></figure>

曲线为什么有负值？因为一些单色光超出了 sRGB 三原色能够实际混合的色域。负值是坐标表达的一部分，计算时不能提前丢掉；真正输出到屏幕时，才需要处理显示不了的颜色。

这里的「人眼」有一个严格的范围：它指标准观察者在规定条件下的三刺激值匹配。它不能覆盖每一个人的个体差异，也不能包办[白平衡与色彩恒常性](/writing/articles/white-balance/)里讨论的观看适应和场景解释。照片还会经过色调、对比度和风格渲染，那是另外几层选择。

## 3 用同一个实际场景做比较

光谱响应看着不同，放到图片里差多少呢？我们用 CAVE 多光谱数据库的《真假食物》（Fake and Real Food）场景。它记录了同一场景在 400–700 nm、每隔 10 nm 的 31 张单波段图像。这样，我们就可以让同一份场景光谱分别经过相机响应和目标函数，比较结果。

这次把数据视作相对漫反射率，乘以标准日光 D65，再按梯形求积积分，最后统一乘 0.85 的线性曝光系数。参考白表面规定为 $Y=1$。这个选择是本次渲染的条件，不是在宣称找回了旧图的拍摄照明，也不把数据库附带的 RGB 照片当作人眼的真值。

<figure><a href="/article-assets/colour/camera-scene.png"><img src="/article-assets/colour/camera-scene.png" alt="CAVE 真假食物场景，左右为两台相机，从上至下为 CIE 目标、未经颜色校正、经过矩阵校正" width="1110" height="1650" loading="lazy" decoding="async" /></a><figcaption>同一场景的新计算。左为佳能 600D，右为尼康 D90；第一排均为 CIE 目标，第二排将传感器读数直接作为 RGB，第三排应用本次求得的 3×3 矩阵。未经校正的读数只以白表面最大通道作单一尺度归一化，不单独平衡各通道。所有图最后统一裁切到 [0,1] 并作 sRGB 编码，显示图经过缩小。场景来源：F. Yasuma、T. Mitsunaga、D. Iso、S. K. Nayar／Columbia CAVE，<a href="https://cave.cs.columbia.edu/repository/Multispectral">Multispectral Image Database</a>，《Fake and Real Food》。此处仅为比较光谱响应而引用处理后的同一场景，不分发原始多光谱数据；相机响应数据许可见前图。</figcaption></figure>

先看前两排。没有校正时，绿色偏强，红色水果显得暗淡。图像当然仍然能认出是什么东西，可这还算不上标准观察者的颜色匹配结果。下一步我们试着把这些差异补回来。

## 4 一个 3×3 矩阵能做什么

最直接的想法，就是把三个通道做线性组合。使用列向量记法，我们希望：

$$
\boldsymbol c_{\mathrm{target}}\approx M\boldsymbol c_{\mathrm{camera}}.
$$

因为积分与线性组合可以交换，这等价于让相机的三个响应函数经过同一个矩阵，尽量接近目标函数。令 $Q$ 为「波长 × 3」的相机响应矩阵，$T$ 为同形状的目标矩阵，这次求解的问题是：

$$
M=\underset{A}{\operatorname{argmin}}\;\lVert QA^{\mathsf T}-T\rVert_F^2.
$$

注意，这里拟合的是 31 个波长点，权重相同，**没有拿场景像素参与训练**。因此前面那张场景图可以检验这个光谱拟合在实际材料上表现得怎样。若改为某张图的像素最小二乘、改变波长权重或照明，得到的矩阵都会不同；不能把两种拟合的数字放在一起直接比较。

> 数学部分可以先跳过，看前图的第三排，再回头对照响应曲线。

按本文的尺度与列向量约定，两个矩阵约为：

$$
M_{\mathrm{Canon}}=
\begin{bmatrix}
5.17672&-1.18352&0.27384\\
-0.43133&1.57849&-0.62411\\
0.23562&-0.67235&2.11149
\end{bmatrix},
$$

以及：

$$
M_{\mathrm{Nikon}}=
\begin{bmatrix}
4.11172&-0.74287&-0.18421\\
-0.16322&1.67241&-0.48474\\
0.02843&-0.52351&1.83199
\end{bmatrix}.
$$

这几个数字看上去并不神奇，就是最小二乘的解。它们包含了本例数据尺度下的通道混合和缩放，不能抄进真实相机的 RAW 流水线就期待相同结果。

现在再看响应曲线的右列，以及场景图的第三排，颜色已经接近目标了。但「看上去接近」还不等于响应函数相同。我们保留了两种误差：一个是拟合后响应相对目标的 Frobenius 范数误差，一个是场景里未裁切、未乘显示曝光的线性 RGB 均方根误差：

| 响应模型 | 相对光谱残差 | 场景线性 RGB RMSE |
| --- | ---: | ---: |
| 佳能 600D | 0.2016 | 0.01015 |
| 尼康 D90 | 0.2940 | 0.00992 |
| 窄带自定义响应 | 0.5686 | 0.04982 |
| 宽带 Luther 构造 | 约 10⁻¹⁵ | 约 10⁻¹⁶ |

这里的 RMSE 不是感知色差 ΔE，也不是这两个品牌的综合排名。尼康的光谱残差更大，在这张图上的 RGB RMSE 却略小，已经提醒我们：误差怎样汇总，以及测试场景包含什么光谱，都会影响排序。

## 5 重叠少的响应就更好吗

接下来做一个刻意夸张的实验。左边造三个窄带高斯响应，中心分别是 610、540、460 nm，标准差均为 12 nm，三者几乎不重叠。右边造一组明显重叠的宽带响应。先看原始响应，再看应用同样的最小二乘流程之后的响应：

<figure><a href="/article-assets/colour/custom-responses.png"><img src="/article-assets/colour/custom-responses.png" alt="窄带高斯自定义响应与宽带 Luther 构造响应的校正前后曲线" width="1500" height="1200" loading="lazy" decoding="async" /></a><figcaption>本次新造的两组响应。左列为原始响应，右列为校正响应，细灰线为目标。宽带一组由 CIE XYZ 函数经下文可逆矩阵组合，特意构造为满足离散 Luther 条件的例子，不代表某款真实传感器，也不是随机拟合的幸运结果。CIE 数据与其转换按 CC BY-SA 4.0 使用。</figcaption></figure>

宽带一组的构造可以直接写出来。用列向量表示 XYZ 匹配函数时，令新的相机响应为：

$$
\boldsymbol q(\lambda)=
\begin{bmatrix}1&0.4&0.25\\0.2&1&0.3\\0.25&0.3&1\end{bmatrix}
\begin{bmatrix}\overline x(\lambda)\\\overline y(\lambda)\\\overline z(\lambda)\end{bmatrix}.
$$

这个矩阵可逆，所以这些响应虽然重叠，却没有丢掉标准观察者所需的三维信息。对这组响应做线性校正，理论上就能回到目标。这是一个有意设计的对照，我们马上会说它与 Luther 条件的关系。

把这两组响应也放到相同的场景中：

<figure><a href="/article-assets/colour/custom-scene.png"><img src="/article-assets/colour/custom-scene.png" alt="窄带与宽带自定义响应在同一个真假食物场景中，从目标、未校正到校正后的对照" width="1110" height="1650" loading="lazy" decoding="async" /></a><figcaption>条件与两台相机的场景图完全相同。左列为窄带高斯，右列为宽带 Luther 构造；每列从上到下为目标、未经校正、校正后。CAVE／Yasuma 等，《Fake and Real Food》，仅为讨论响应与校正而引用处理后的对照；不分发原始数据。</figcaption></figure>

未经校正时，宽带一组显得灰，这和三个通道收到相近信号的直觉一致。可经过校正，它却能回到目标；窄带一组没有这么幸运，校正之后仍有明显偏差。缺少通道重叠，并不自动等于颜色更准确。

窄带传感器在两个峰之间几乎不响应。那里有些波长对标准观察者有贡献，却没有被传感器充分记录。没有收到的信息，后面的矩阵也造不出来。宽带重叠本身没有破坏可逆性，真正重要的是这组三个响应张成什么空间，以及求逆会不会把噪声放大。

本文是无噪声例子。宽带构造的响应矩阵条件数约为 6.81，窄带约为 1.00；较好的条件数也没有挽救窄带模型的颜色误差。反过来，即使满足颜色匹配的子空间条件，通道间过分相似仍可能让实际测量对噪声敏感。这两个维度要分别看。

## 6 Luther 条件留下的保证

如果相机三个响应函数与标准观察者的三个色匹配函数之间存在一个可逆的线性变换，那么它们张成同一个三维函数子空间，这就是这里所说的「Luther 条件」。在相同的光谱范围、线性未饱和、无噪声的理想条件下，可以用一个固定矩阵，对任意入射光谱恢复标准观察者的三刺激值。

「任意光谱」是这句话最有分量的部分。前面的两款真实相机在场景里表现不错，但它们的校正曲线并不与目标完全重合，所以这个实验没有给出任意光谱都匹配的保证。换成窄带 LED、舞台灯、某些特殊颜料，差异可能被放大。

为什么会这样？设存在一个光谱扰动 $h(\lambda)$，它与相机的三个响应都正交，却与标准观察者的某个匹配函数不正交。相机看不到这个扰动，人眼模型却能看到。只要在一个足够正的光谱上加减适当小的扰动，就能构造两束物理上非负的光：相机读数相同，标准观察者的读数不同。后面的算法拿到同样的三个数，当然无法同时给出两个正确答案。

这也解释了为什么我们不能从一张校正后很好看的图片，推出传感器之间的差异都能消除。场景、照明和噪声条件有限时，一个 3×3 矩阵可以非常有效；保证任意输入都正确，需要更强的结构条件。真实相机还会根据白平衡、曝光和风格策略使用不同矩阵、查找表以及非线性处理，品牌的色彩观感也不能只归结到某一条响应曲线或某一个矩阵上。

## 7 小结

回到开头，相机拍到的照片颜色怎样接近人眼？传感器先把光谱压缩为三个读数，颜色校正再把这三个读数转换到目标空间。在常见场景下，这个过程可以做得相当好；它能做到多好，还取决于传感器响应保留了什么信息、校准覆盖了什么光谱，以及观看端怎样显示。

1. 传感器 RGB、线性 sRGB、编码后的 sRGB 是不同的量，不能因为都叫 RGB 就跳过转换。
2. 矩阵校正与光谱积分可以交换，所以既能看图片，也能直接看校正后的响应曲线。
3. 通道重叠少、矩阵条件数小、某张图误差低，各自只说明一个侧面，不能互相替代。
4. Luther 条件给的是理想模型下任意光谱的匹配保证。一次场景拟合或一张好看的图片，提供不了这层保证。

想把这条链再接回物理世界，可以读[光谱渲染的几个例子](/writing/articles/spectral-rendering/)；想分清改变光源与改变观看白点，接着看[色温、白平衡与色彩恒常性](/writing/articles/white-balance/)。

## 参考资料与计算条件

- Jun Jiang、Dengyu Liu、Jinwei Gu、Sabine Süsstrunk，[Camera Spectral Sensitivity Database](https://www.gujinwei.org/research/camspec/db.html)，相机响应及改编图遵循 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。这里的相机曲线来自该测量数据库，不是厂商公布的完整 ISP 参数。
- Fumihito Yasuma、Tomoo Mitsunaga、Daisuke Iso、Shree K. Nayar，[Generalized Assorted Pixel Camera: Post-Capture Control of Resolution, Dynamic Range and Spectrum](https://cave.cs.columbia.edu/repository/Multispectral)，及该数据库的《Fake and Real Food》场景。仅在本文直接讨论其派生渲染，不将该场景标作开放许可素材。
- CIE (2019)，[CIE 1931 2° 标准观察者](https://cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer)，DOI [10.25039/CIE.DS.xvudnb9b](https://doi.org/10.25039/CIE.DS.xvudnb9b)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。

所有新计算限定在 400–700 nm、10 nm 采样。相机拟合不加逐通道归一化、不用场景训练，线性计算保留负值；场景按反射率乘 D65 假设渲染，梯形积分，统一输出曝光，最后才裁切和编码。这些是本次整理采用的演示条件，旧文的原始实验精确复现另属研究问题。
