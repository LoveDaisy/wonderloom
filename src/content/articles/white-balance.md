---
sourceId: white-balance
summary: 白平衡为什么要有色温、色调两个滑块？从光源与物体的光谱算起，再问只看一张纸，能不能判断它原本是什么颜色。
fullText: true
title: 色温、白平衡与色彩恒常性
firstPublished: "2017-05"
revised: "2026-12-17"
---

在前面的三篇文章（[色彩空间基础](/writing/articles/color-space-basics/)、[色彩空间表示与转换](/writing/articles/color-space-conversion/)、[光谱渲染的几个例子](/writing/articles/spectral-rendering/)）里，我们从色匹配函数出发，把物理上的光谱和显示器的 RGB 数值联系了起来。现在把这套计算放回摄影里，会碰到一个非常具体的问题：同一张白纸，在太阳下拍是白的，在暖灯下拍却是黄的。相机里明明还有个叫「色温」的选项，为什么把它往高处调，画面反而更黄了？

讨论白平衡时，我们先分清三个对象：光源发出什么光，物体把什么光反射给我们，以及我们最终把它看成什么颜色。

## 1 色温说的是谁的温度

给铁块加热，铁块会从暗红逐渐变成亮红、橙黄。再提高温度，理想黑体发出的可见光会逐渐偏白、偏蓝。在[黑体辐射那一节](/writing/articles/spectral-rendering/#2-黑体辐射的颜色)里，我们已经把这个过程算过一遍：

<figure><a href="/article-assets/spectral-rendering/05-black-body-colours.png"><img src="/article-assets/spectral-rendering/05-black-body-colours.png" alt="不同温度黑体在不同相对曝光下的显示颜色" width="709" height="491" loading="lazy" decoding="async" /></a><figcaption>黑体温度与显示颜色。横轴是温度，纵向比较不同相对曝光；颜色按原图的归一化与曝光方式展示。</figcaption></figure>

把每个温度对应的光谱积分成 XYZ，再除去总量，只留下色品坐标，就得到色品图上的一条曲线，称为「普朗克轨迹」。黑体的色温就是它的温度，单位是开尔文，记作 K。橙红对应较低的色温，蓝白对应较高的色温，恰好与我们日常说的「暖色」「冷色」反着来。

<figure><a href="/article-assets/white-balance/planck-locus.jpg"><img src="/article-assets/white-balance/planck-locus.jpg" alt="彩色 CIE 1931 xy 色品图上的普朗克轨迹及开尔文温度刻度" width="600" height="675" loading="lazy" decoding="async" /></a><figcaption>普朗克轨迹。PAR 绘制，<a href="https://commons.wikimedia.org/wiki/File:PlanckianLocus.png">Wikimedia Commons</a>，公有领域；沿用旧文所用完整图。</figcaption></figure>

实际光源通常不是黑体。对于色品接近这条曲线的光源，我们可以找一个最接近的黑体，用它的温度描述这个光源，这叫「相关色温」。所以两盏灯都写 6500 K，它们的光谱仍然可以不同，照在同一块材料上也未必得到相同的颜色。一个数压缩掉了太多信息。

摄影中常见的 D50、D55、D65 是标准日光照明体，名字对应大约 5000、5500、6500 K 的相关色温。它们各自规定了一条日光光谱。sRGB 的标准白点取 D65，常用色品坐标为 $(x,y)=(0.3127,0.3290)$。太阳的有效温度约为 5772 K；到了地面，日光还经过了大气的散射和吸收，白平衡设置也要跟着现场光线走。

## 2 光源乘上反射率

从物理上计算一块不发光的物体，我们先给光源一个光谱功率分布 $E(\lambda)$，再给表面一个光谱反射率 $\rho(\lambda)$。先看均匀照明下的漫反射表面，送到眼睛或相机的光谱可以写成：

$$
L(\lambda) \propto E(\lambda)\rho(\lambda).
$$

再按照色匹配函数积分，就得到了这个观察条件下的三刺激值。例如 Y 分量为：

$$
Y=k\int E(\lambda)\rho(\lambda)\overline y(\lambda)\,\mathrm d\lambda.
$$

这里的 $k$ 用来规定亮度尺度。物体看起来是什么颜色，要把光源与反射率一起放进计算。

下面这张图把乘法直接画了出来。左列是两种光源，上面短波成分较多，下面长波成分较多；中间是同一个表面的反射率，它更容易反射短波光。两者逐波长相乘，得到右列的反射光谱。每个光谱下面的色条标明波长位置，图里的小色块则表示对应的显示颜色：

<figure><a href="/article-assets/white-balance/light-reflectance.jpg"><img src="/article-assets/white-balance/light-reflectance.jpg" alt="两种光源分别乘以同一表面反射率，得到不同的反射光谱和颜色，图中保留光谱色条与色块" width="2500" height="1600" loading="lazy" decoding="async" /></a><figcaption>光源 × 反射率 = 反射光谱。作者旧文原图；横轴从左至右为 800–400 nm，曲线使用各自的展示尺度。</figcaption></figure>

反射率没变，右上角的物体看起来偏蓝，右下角却偏黄。变的只是照明。同样，把一张白纸和一张黄纸放在不同光源下，也可能让它们送来的光非常接近。只看这束光，究竟是光源偏黄，还是纸本来就黄呢？这两种解释都可能成立。

我们常说的「固有色」，通常暗含了一个熟悉的参考照明。物体的反射率可以作为这次计算里不变的属性，颜色却还带着照明与观看条件。

## 3 白平衡能补回来多少

白平衡最直观的做法，是找一块已知的中性表面，调节三个通道的增益，让它在输出中重新成为中性。如果线性通道读数是 $r,g,b$，校正可以写为：

$$
\begin{bmatrix}r'\\g'\\b'\end{bmatrix}
=
\begin{bmatrix}g_R&0&0\\0&g_G&0\\0&0&g_B\end{bmatrix}
\begin{bmatrix}r\\g\\b\end{bmatrix}.
$$

这一步在线性数据上进行。真实相机通常先在传感器通道里做类似处理，再配合颜色校正矩阵和后面的渲染步骤。[相机颜色那篇文章](/writing/articles/camera-colour/)会继续把这条流水线拆开。

回头看上图，暖光减少了短波成分，白平衡就要给蓝通道更大的增益。这样能把灰卡调回灰色。不过，我们也可以继续追问：灰卡调准之后，那块蓝色表面会怎样？

另做一个数值例子：取一个蓝光反射率较高的表面，分别放在 D65 日光与 2856 K 黑体光源下。用同场的中性灰表面求增益，得到暖光下的三个增益约为 $(0.542,1.210,4.285)$。中性灰回到了 $(0.5,0.5,0.5)$，蓝色表面的结果如下：

| 照明与处理 | 线性 R | 线性 G | 线性 B |
| --- | ---: | ---: | ---: |
| D65，蓝色表面，校正前 | −0.0295 | 0.1606 | 0.6826 |
| 2856 K，蓝色表面，校正前 | 0.0530 | 0.1270 | 0.2087 |
| 2856 K，蓝色表面，中性增益后 | 0.0287 | 0.1537 | 0.8943 |

表中的负数表示这个蓝色超出了 sRGB 可显示范围，计算时仍然保留。校正后的蓝色与日光下的蓝色已经接近了，却仍有差别。

为什么白纸调准了，别的东西仍然不完全准？因为三通道增益只利用了三个数，而光源和反射率是在整个波长范围里相乘。白点给出了中性表面的约束，其他材料能补回多少，还要看它们的反射光谱。尤其是某些波段几乎缺失的照明，比如窄带黄光，增益再大也恢复不了那些没被记录的颜色。

更完整的颜色转换中，还可以在合适的锥体响应近似空间里做色适应变换，再回到 XYZ。观看照明的解释与最终输出的显示约定在这里各有分工：sRGB 仍使用它规定的原色与 D65 显示白点。

## 4 色温与色调两个方向

现在再看相机和后期软件的色温选项，它填写的是「这张照片是在什么样的光源下拍的」这一假设。假设的光源越蓝，软件就越需要往相反方向补偿。因此，同一份原始数据，把设置的色温往高处调，画面往往会变暖。我们调的是对光源的解释，看到的是补偿后的图像。

仅沿普朗克轨迹移动还不够。偏绿的灯与偏品红的灯，有可能有相近的相关色温，却偏离轨迹的方向不同。白点有两个色品自由度，色温只给了一个，所以还需要另一个参数，通常叫「色调」（Tint）。

<figure><a href="/article-assets/white-balance/temperature-tint.svg"><img src="/article-assets/white-balance/temperature-tint.svg" alt="在完整彩色 CIE 图上以矢量箭头标出色温升降与色调绿品红的局部方向" width="600" height="675" loading="lazy" decoding="async" /></a><figcaption>色温沿轨迹变化，色调提供绿／品红方向的调节。底图：PAR，<a href="https://commons.wikimedia.org/wiki/File:PlanckianLocus.png">公有领域</a>；本站重标矢量箭头。箭头沿用旧文的光源色品约定：色温＋朝高温端，色调＋朝品红侧。</figcaption></figure>

在常见的局部范围里，这两个方向大致对应黄蓝和绿品红。沿着轨迹向高温端走，光源色品向蓝侧移动；跨过轨迹，则可以在偏绿与偏品红之间调节。软件用这两个自由度调整白平衡，具体滑块的符号与刻度还要看它自己的约定。

如果照片里同时有窗外日光和室内暖灯，一个白点往往顾不了全场。把窗边的白纸调准，灯下的人脸可能仍偏色。这时可以保留环境光的差别，或者做局部处理。自动白平衡也在面对同样的问题：它要从场景里猜出哪些颜色属于物体，哪些颜色来自照明。

## 5 人眼为什么能认出白纸

回到那张纸。如果只允许看一个孤立的像素，暖光下的白纸和日光下的黄纸可能无法区分。可我们平时还看到了桌子、窗户、灯具和周围的物体，也知道许多熟悉物体通常是什么颜色。这些空间关系、适应状态和经验共同参与了判断，使得物体在不同照明下仍能保持相对稳定的颜色外观，这就是「色彩恒常性」。

大脑不会先给我们报一个精确色温，再把所有像素乘上三个增益。视觉适应、局部对比、场景解释和熟悉物体的知识，都在参与这个过程。

下面是北冈明佳的《Red strawberry illusion》。乍看上去，盘子里的草莓似乎仍泛着红色，整张图却笼罩在一层青色里：

<figure><a href="/article-assets/white-balance/strawberry-illusion.jpg"><img src="/article-assets/white-balance/strawberry-illusion.jpg" alt="北冈明佳的红色草莓错觉完整原图：青色照明感下的盘子和草莓" width="857" height="857" loading="lazy" decoding="async" /></a><figcaption><strong>Akiyoshi Kitaoka（北冈明佳），《Red strawberry illusion》</strong>，2017-03-07。© Akiyoshi Kitaoka；依据作者非商业视觉科普网页使用条款转载，原图未裁切、未改色。<a href="https://www.psy.ritsumei.ac.jp/akitaoka/colorconstancy6e.html">作品主页与说明</a> · <a href="https://www.psy.ritsumei.ac.jp/akitaoka/index-e.html#copyright">作者使用条款</a>。</figcaption></figure>

试着遮住大部分画面，只留下草莓上一小块，再看它是什么颜色。失去了盘子、桌面与整幅图的照明线索，那点「红」往往就消退了。像素值始终没有变化，我们对画面里物体与照明的解释却变了。熟悉的物体和周围的颜色，能让视觉系统从偏青的图像里认出红草莓，很有意思吧。

反过来，场景信息不充分时，人眼的解释也会分歧。曾经引起争论的[蓝黑／白金裙子](https://www.theguardian.com/fashion/2015/dec/22/thedress-internet-divided-cecilia-bleasdale-black-blue-white-gold)就是一个很好的例子：曝光和照明线索有限，同一张照片可能被理解成不同的光源下、不同颜色的衣服。多给一些现场信息，我们才更容易把照明与物体分开。

## 6 小结

1. 色温来自黑体，实际光源常用相关色温；光谱本身还包含更多信息。
2. 物体反射光取决于光源乘以反射率。要谈「固有色」，先约定参考照明和观察条件。
3. 白平衡在线性数据上调整通道增益。中性物体回到中性之后，其他材料还可能留下偏色。
4. 色温与色调给了白点附近的两个调节方向。软件设置描述假设的光源，画面显示的是补偿结果。
5. 色彩恒常性利用了环境与适应信息；同样的像素读数，也能带来不同的颜色外观。

再往前走一步，相机的三个通道本身也不等于人眼的三个通道。把白平衡调准之后，为什么某些颜色仍然不对？接着看[相机拍到的颜色，是怎么和人眼吻合的？](/writing/articles/camera-colour/)。如果想把光源问题放回真实天空，可以回到 [Cerulea](/projects/cerulea/#ladder-title) 比较光谱与白点各自改变了什么。

## 参考资料与说明

- [CIE 1931 2° 色匹配函数](https://cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer)，CIE (2019)，DOI [10.25039/CIE.DS.xvudnb9b](https://doi.org/10.25039/CIE.DS.xvudnb9b)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。[标准照明体 D65](https://cie.co.at/datatable/cie-standard-illuminant-d65) 与同温度黑体有不同光谱。
- 光源乘反射率图沿用作者旧图；第 3 节的数值表为另算的简化例子：360–830 nm／1 nm，CIE 1931 2°，光源均以白表面 Y=1 归一，灰表面反射率 0.5，蓝表面反射率为 $0.06+0.65\exp[-(\lambda-460)^2/(2\times38^2)]$（λ 以 nm 计）。对角增益在线性 sRGB 中求取，曝光相同，表中保留负值。
- 方向图保留 CIE xy 底图的等比例坐标。Tint 的单位、符号和校准随软件而异，此处采用旧文的白点设定约定；xy 中的几何垂线也随坐标变换而改变。
- [Color constancy](https://en.wikipedia.org/wiki/Color_constancy)、[Chromatic adaptation](https://en.wikipedia.org/wiki/Chromatic_adaptation)：色彩恒常性与色适应的进一步讨论。草莓图中的像素颜色与草莓的外观要分开讨论，RGB 中有红通道数值本身并不等于像素呈红色。
