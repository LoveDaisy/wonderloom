---
sourceId: measure-latitude
summary: 从一张白纸上的日影出发，利用天球几何与圆锥曲线，测出当地纬度，再回头理解双曲线为什么会出现。
fullText: true
title: 我用一张纸一支笔，测量了当地纬度
firstPublished: "2017-07"
revised: "2026-12-17"
---

这个想法最早来源于我高中的一位学长，他在学校的创新论文集中描述了一种方法，利用非常简单的设备，可以粗略测量当地的纬度。当时看到的时候我就佩服得不行：「我怎么想不到这么好的问题？」在后来的学习过程中，我还时不时回想起当时看见这篇学生论文的时候那种敬佩与激动的感觉。

当然，现在我学了更多的知识，再回首面对同样的问题，能看到更多的东西，联系其他的知识点，对这个问题有了更深刻的理解。这篇文章，就从最初的问题出发，一点点深入，记录我对这个问题前后的思考过程。

## 1 天球、纬度与太阳

从唯象的角度来说，我们可以把地面当做一个平面，把天空当做一个球，称为「天球」。太阳在天球上沿着一条圆形的轨迹，东升西落。不只是太阳，所有的天体，月亮也好星星也好，全都在这个天球上，东升西落，就好像绕着一根轴在转动一样。这个轴，就是地球的自转轴。这个轴所指向的天球上的位置，就是南/北天极。

<figure><a href="/article-assets/measure-latitude/celestial-sphere.png"><img src="/article-assets/measure-latitude/celestial-sphere.png" alt="天球模型" width="1982" height="1553" loading="lazy" decoding="async" /></a><figcaption>天球模型。作者绘制／实验记录。</figcaption></figure>

上图就是天球模型的示意图，黄色的平面代表地平面，蓝色的轨迹线就是天体围绕地轴旋转所划过的轨迹。有的天体距离北天极较近，在旋转的过程中，整个轨迹都完整的在地平线上方，能被看见；有的天体距离北天极较远，在旋转过程中，有部分轨迹会沉入地平线下方，在这部分时间内，这个天体就是不可见的。太阳落山，就是太阳运行到地平线下方后，变为不可见了。

在北半球，很幸运的，北天极附近恰好有一颗亮星可以用来指示北天极的位置，那就是北极星。北极星距离北天极不到 1 度，在所有天体围绕地轴旋转的时候，就好像都在围绕北极星旋转一样，形成一种「众星拱极」的现象。也因此，中国古代把北极星作为帝王的象征。用几何知识判断可以知道，天极的高度就是当地的纬度，或者说，近似的情况下，北极星到地面的高度角，就约等于当地纬度。下图是我拍摄的星轨，使用长时间曝光的技术，记录下星星移动所形成的轨迹。可以明显看出「众星拱极」的效果。

<figure><a href="/article-assets/measure-latitude/star-trails.jpg"><img src="/article-assets/measure-latitude/star-trails.jpg" alt="星轨，众星拱极" width="750" height="500" loading="lazy" decoding="async" /></a><figcaption>星轨，众星拱极。作者摄影。</figcaption></figure>

所有天体都在天球上，围绕地轴旋转。向北极星的方向看去，所有天体划出的轨迹是一个个的同心圆，就如上图星轨照片所示，圆心就是北天极（北极星）。太阳也是如此，东升西落，在天球上划出一个圆。正是利用这样的特性，我们可以用日晷来进行计时。

然而太阳除了每天的东升西落之外，不同的季节，太阳在天球上划出的圆形轨迹的位置也不一样。这是因为在不同的季节，太阳的直射点所在的纬度在变化。在（北半球的）夏季，太阳直射点在北纬 23 度 26 分，在春秋分，太阳直射点在纬度 0 度。

<figure><a href="/article-assets/measure-latitude/seasonal-paths.png"><img src="/article-assets/measure-latitude/seasonal-paths.png" alt="太阳轨迹的季节性变化" width="1825" height="1848" loading="lazy" decoding="async" /></a><figcaption>太阳轨迹的季节性变化。作者绘制／实验记录。</figcaption></figure>

从我们的唯象的天球模型上来看，不同季节太阳所划过的圆形轨迹，位于不同的平面上，如上图所示。在（北半球）夏季，太阳的轨迹更靠近北天极，在地平面之上的部分更多，所以夏季白天长；在（北半球）冬季，太阳的轨迹更靠近南天极，在地平面之下的部分更多，所以冬季白天短。另外还容易看出，在夏季，太阳升起的方位是东偏北；而在冬季，太阳则是从东偏南方向升起。

从图上可以看到，这些平面都有一个共同点，他们都与地轴垂直。我们正是要利用这一点，如果我们知道了这些平面与地面的夹角，那么就能推断出地轴与地面的夹角，也就能计算出当地的纬度了。

## 2 影子的轨迹

要测量太阳轨迹与地面的夹角，当然有很多办法，其中最简单最原始的，就是利用影子。利用影子来研究太阳的运动轨迹，是人类最早对太阳的研究手段。千年前的祖先们就知道通过测量太阳下物体的影子，来确定冬至、夏至等重要的节气了。后来，中国古代的天文学家们还发明了圭表这样专门测量日影的仪器来。

<figure><a href="/article-assets/calendar/beijing-gnomon.jpg"><img src="/article-assets/calendar/beijing-gnomon.jpg" alt="北京古观象台圭表复原件" width="600" height="800" loading="lazy" decoding="async" /></a><figcaption>圭表复原件。Kallgan，<a href="https://commons.wikimedia.org/wiki/File:Ancient_Beijing_observatory_05.jpg">Wikimedia Commons</a>，公有领域；用这张实拍替换旧文转载拼图。</figcaption></figure>

对于我们这个简单的小实验，不必采用多么复杂的仪器，只要一张纸一支笔就足以了。我们把白纸平铺在地上，把笔竖立在一旁，观察笔尖的影子在纸上划过的轨迹。笔尖的影子与笔尖之间的连线，就指向了太阳在天球上的位置，所以笔尖的影子划过的轨迹，就揭示了太阳在天球上运行的轨迹。

## 3 简单情形：春秋分

我们这样建立坐标系，xy 平面就是地面，z 轴竖直向上，指向天顶， x 轴指向正东，y 轴指向正北。设当地纬度为 ϕ0。

不妨从最简单的情形开始，在春秋分前后，太阳直射点在纬度 0 度附近，太阳在天球上的轨迹是一个大圆。太阳、笔尖、笔尖的影子三者都在这个大圆所在的平面内。另一方面，笔尖的影子所在的平面就是纸面。如下图所示，在春秋分这一天，下图中所有橙色的射线，都在一个平面内，也就是太阳轨迹所在的平面。根据简单的几何知识，笔尖的影子的轨迹，就是大圆所在平面与纸面所在平面的交线，是一条直线。并且容易得出，这条直线是一条平行于 x 轴的直线，与原点的距离 $y=h \tan\phi_0$ ，这里 ϕ0 就是当地纬度了。

<figure><a href="/article-assets/measure-latitude/equinox-shadow.png"><img src="/article-assets/measure-latitude/equinox-shadow.png" alt="春秋分的日影轨迹" width="1945" height="1107" loading="lazy" decoding="async" /></a><figcaption>春秋分的日影轨迹。作者绘制／实验记录。</figcaption></figure>

也就是说，在春秋分这一天，在平地上放一张白纸，在白纸上竖直放置一支笔，记录下不同时间笔尖的影子的位置。这些影子的位置能连成一条线，量一下这条线到笔的最短距离，除以笔的高度，就能算出 tan⁡ϕ0 的值，立刻就能推算出当地纬度了。

## 4 一般情形

在春秋分的时候，由于太阳轨迹所在平面经过坐标原点，给计算带来了极大便利，也使得结论变的非常简单。不过毕竟春秋分的时间很短，一年也只有两天可以完成这个实验。在其他时间点上，日影的轨迹又是怎样的呢？

<figure><a href="/article-assets/measure-latitude/summer-shadow.png"><img src="/article-assets/measure-latitude/summer-shadow.png" alt="夏季的日影轨迹" width="1983" height="1135" loading="lazy" decoding="async" /></a><figcaption>夏季的日影轨迹。作者绘制／实验记录。</figcaption></figure>

由几何关系我们可以简单断定，在其他时间，日影的轨迹就不再是一条直线了。我画出了夏季和冬季的日影轨迹示意图，从图中可以明显看到，日影轨迹变成了一条曲线。

<figure><a href="/article-assets/measure-latitude/winter-shadow.png"><img src="/article-assets/measure-latitude/winter-shadow.png" alt="冬季的日影轨迹" width="1910" height="1227" loading="lazy" decoding="async" /></a><figcaption>冬季的日影轨迹。作者绘制／实验记录。</figcaption></figure>

是一条怎样的曲线呢？经过耐心地计算（计算过程就不贴出来了，如果大家想复习一下高中的立体几何和解析几何的知识，不妨拿起笔来算一算），我们可以得到这条曲线的方程：

$$
(1-\cos 2\theta) \,x^2 -(\cos 2\phi_0 + \cos 2\theta) \,y^2 + 2h\sin2\phi_0 \,y +h^2(\cos 2\phi_0 - \cos 2\theta) = 0
$$
其中 θ 就是太阳直射点的纬度，在夏至日 θ=23°26′，在冬至日 θ=−23°26′，在春秋分 θ=0°。对圆锥曲线方程熟悉的朋友大概看出来了（比较一下二次项的系数），这是一个双曲线方程，冬季和夏季对应的适当时间的两个位置，恰好对应双曲线的两个分支。如下图所示，不同季节的日影曲线，形成了一族双曲线

<figure><a href="/article-assets/measure-latitude/shadow-family.png"><img src="/article-assets/measure-latitude/shadow-family.png" alt="一般情况下日影轨迹" width="2469" height="1265" loading="lazy" decoding="async" /></a><figcaption>一般情况下日影轨迹。作者绘制／实验记录。</figcaption></figure>

如果我们平移一下坐标轴，让坐标原点位于双曲线的对称中心，那么我们将得到双曲线的标准方程：

$$
-\frac{\cos 2 \phi_0+\cos 2 \theta}{2 h^2 \cos^2 \theta} x^2 + \frac{(\cos 2 \phi_0 +\cos 2 \theta)^2}{h^2 \sin^2 2\theta} y^2 = 1
$$
有了日影轨迹的表达式，问题似乎就变的明朗起来。我们只要在任意一天，测得日影轨迹，用双曲线的方程去拟合所有数据点，根据双曲线方程的系数一比对，我们就可以推断出所有的参数了。

## 5 实验

说了这么多，还是直接动手做个实验来看看效果吧。在窗台上铺了一张白纸，在窗沿插了一只镊子——实验场景就搭建完了。为方便测量坐标，我在白纸上画好了格子。

<figure><a href="/article-assets/measure-latitude/experiment.jpg"><img src="/article-assets/measure-latitude/experiment.jpg" alt="实验场景" width="3033" height="1866" loading="lazy" decoding="async" /></a><figcaption>实验场景。作者摄影。</figcaption></figure>

如果一直等在旁边盯着影子，用手去标记影子的顶点坐标，这样做既无趣又不精确。我用了手机的延时摄影（Timelapse）的功能，间隔 30 秒自动拍摄一张照片，过几个小时过来收回手机，就拍摄下了镊子的影子随着太阳移动产生的连贯画面了。如下图所示，图中我把每隔 50 张图片（也就是 25 分钟）的影子叠加在一起，展示整个从上午到下午镊子影子的移动轨迹。

<figure><a href="/article-assets/measure-latitude/shadow-sequence.jpg"><img src="/article-assets/measure-latitude/shadow-sequence.jpg" alt="日影轨迹" width="1920" height="698" loading="lazy" decoding="async" /></a><figcaption>日影轨迹。作者摄影。</figcaption></figure>

得到了这一系列的图片，就可以分析影子的轨迹了。最简单粗暴的方法就是每一张图片上都手动标记影子顶点的位置，但手动标记实在很麻烦，要对这 500 多张图全部进行标记，费时费力，而且也很不精确。于是我写了个程序，自动识别图中的影子，自动拟合出影子顶点的位置，既方便又精确。

<figure><a href="/article-assets/measure-latitude/detect-shadow.png"><img src="/article-assets/measure-latitude/detect-shadow.png" alt="利用程序自动定位影子" width="2694" height="1456" loading="lazy" decoding="async" /></a><figcaption>利用程序自动定位影子。作者绘制／实验记录。</figcaption></figure>

还记得之前我在白纸上画的网格线吗？这些网格线就可以用于坐标定位。利用程序识别这些网格线，计算出图片像素坐标与纸面坐标之间的变换关系（这是个射影变换，Projective Transform，在前面的文章 《[星野摄影降噪（2）：对齐叠加](https://zhuanlan.zhihu.com/p/25311770)》 中就有提到，对齐叠加需要用到的也是射影变换），于是根据前一步识别出的影子顶点位置，就可以计算出影子顶点实际在纸面上的坐标了。

<figure><a href="/article-assets/measure-latitude/projective-transform.png"><img src="/article-assets/measure-latitude/projective-transform.png" alt="从像素坐标到纸面坐标的变换" width="2846" height="1458" loading="lazy" decoding="async" /></a><figcaption>从像素坐标到纸面坐标的变换。作者绘制／实验记录。</figcaption></figure>

根据影子轨迹的坐标，采用上面的双曲线方程进行拟合，得到双曲线方程

$$
0.001763 x^2 - 0.005269 y^2 + 1 = 0
$$
镊子顶点到纸面的高度约为 17.3（使用纸面网格坐标单位），带入方程的系数表达式，可以得到本地纬度 ϕ0=39.32°，此时太阳直射点纬度 θ=22.79°。作为比较，本地实际纬度（北京）ϕ0=40.00°，太阳直射点纬度 θ=22.60°。可以看出，误差并非常小。

<figure><a href="/article-assets/measure-latitude/results.png"><img src="/article-assets/measure-latitude/results.png" alt="实验纬度与太阳直射点纬度的比较" width="782" height="200" loading="lazy" decoding="async" /></a><figcaption>实验纬度与太阳直射点纬度的比较。作者绘制／实验记录。</figcaption></figure>

## 6 补充材料：圆锥曲线

当年高中的我，利用立体几何和解析几何的手段，又是建立坐标系，又是各种向量运算，又是画三视图做辅助线，也着实费了一番手脚，才最后得出了双曲线的方程。得到方程之后觉得自己牛逼坏了，好好叉了会腰。

后来我也时不时回想起这个问题，在一次次更深入的思考之后，不禁问自己：为什么是双曲线？是巧合吗？

回想一下我们的天球模型，太阳的轨迹是一个圆，在一般情况下，笔尖是不在这个圆的平面内的。当太阳在空中移动的时候，从太阳到笔尖之间的连线所扫过的，就是一个圆锥面，如下图黄色的曲面。而从笔尖到投影点的连线，所扫过的当然也是一个圆锥面，如下图蓝色的曲面。这个投影点移动的轨迹，就是蓝色圆锥面与纸面的交线，是一个平面（纸面）切一个圆锥面得到的结果。

<figure><a href="/article-assets/measure-latitude/shadow-cone.png"><img src="/article-assets/measure-latitude/shadow-cone.png" alt="圆锥曲线" width="2294" height="1279" loading="lazy" decoding="async" /></a><figcaption>圆锥曲线。作者绘制／实验记录。</figcaption></figure>

而根据高中的解析几何知识，我们知道平面与圆锥面相交，结果就是圆锥曲线。根据相交的角度不同，可以是椭圆（圆）、抛物线、双曲线。早在公元前 200 年左右，古希腊数学家 [Apollonius of Perga](https://en.wikipedia.org/wiki/Apollonius_of_Perga) 就对平面与圆锥面的交线做过深入的研究（ 细心的读者也许会发现，Apollonius 这个名字是第二次出现了，在前文 《[光学系统像差杂谈（2）：彗差与阿贝正弦条件](https://zhuanlan.zhihu.com/p/26635624)》 中我们就见过以这位数学家名字命名的 Circle of Apollonius ），圆锥曲线的这个名字也是这么来的。

平面与圆锥面相交，如果平面同时切到了圆锥面的上下两个部分，那么相交部分的曲线就是双曲线。在我们的天球模型中，纸面同时切到了圆锥面的两个部分（黄色部分和蓝色部分，实际上就是同一个圆锥面的两半），所以，日影的轨迹确实就是双曲线（这里指的是中国境内的大部分地区，而实际上根据所在纬度不同，还可能是椭圆、抛物线等情况）

## 资料与整理说明

这个小实验的乐趣，是不用预先知道日期、正午时刻和太阳赤纬，就能从一天的日影里同时求出纬度与太阳赤纬。手机和程序帮我节省了逐点标记、拟合的工夫；用手工记录和计算，也可以沿同样的几何关系做下去。

本文保留 2017 年实验及拟合结果；本次整理订正了一般曲线方程常数项的符号，平移后的标准式不变。天球、日影与圆锥图均为作者自绘，星轨和实验照片为作者拍摄；圭表图的来源见图注。圆锥曲线的外部延伸阅读见 [Conic sections in real life](https://undergroundmathematics.org/circles/conic-sections-in-real-life)。
