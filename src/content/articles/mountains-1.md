---
sourceId: mountains-1
summary: 海拔最高未必最显巍峨。从地形凸起度到可直视的相对高差，用实拍与数字高程模型比较几座雪山。
fullText: true
title: 寻找高山（1）
seriesId: mountains
firstPublished: "2023-11"
revised: "2026-12-17"
---

最「巍峨」的高山在哪里？如果单纯说海拔高度，珠峰当然是第一，但是珠峰周围是连绵的群山，而珠峰本身位于青藏高原，相对周围来说并没有特别突兀，视觉上看起来不够有压迫力。那么，我们如何定义一座高山的「巍峨」程度呢？

## 缘起：地形凸起度

在地形学上有个概念叫地形凸起度（[Wiki: topographic prominence](https://en.wikipedia.org/wiki/Topographic_prominence)），其本意就是描述山峰相对「周围地面」高出多少，可以为我们定义山峰的「相对高度」。

地形凸起度怎么计算呢？我们选定一座山峰，从山峰的顶峰开始，逐渐下降海拔，并且画出当前海拔的等高线。一开始等高线内部只包含这座山的顶峰。而随着海拔下降，等高线的圈子也越来越大，会逐渐把其他的山峰包括进来。如果新被包含的山峰比当前要计算的山峰更高，那么我们海拔下降的过程就停止。以不包含更高山峰的最低等高线为准，此时的海拔就作为衡量地形凸起度的基点。从这个基点到顶峰的海拔差距，就是这座山峰的地形凸起度。

<figure><a href="/article-assets/mountains-1/prominence.svg"><img src="/article-assets/mountains-1/prominence.svg" alt="多座山峰相连的剖面图，彩色区域标出各山峰的凸起度" width="630" height="390" loading="lazy" decoding="async" /></a><figcaption>地形凸起度的剖面示意。Perey，基于 SGBailey 原图，<a href="https://commons.wikimedia.org/wiki/File:ProminenceDiagram.svg">Wikimedia Commons</a>，<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>。以许可明确的原图替换旧等高线图。</figcaption></figure>

上图把几座山连成了一条剖面，以左侧 A 峰为例：向下放大它所处的等高线圈，到了鞍部 b 就会和更高的 B 峰连通，所以 A 到 b 的高度差就是 A 峰的地形凸起度。各峰下方的彩色区域，表示的都是这样的高度差。

这里有一个很棒的 [交互可视化图](/article-assets/mountains-1/world-prominence.svg)，列举了世界上地形凸起度最大的一些山峰。图中彩色的柱子形象地描述了这些高山的地形凸起度，柱子的尖端表示顶峰的海拔，柱子的底端表示基点的海拔。

<figure><a href="/article-assets/mountains-1/world-prominence.svg"><img src="/article-assets/mountains-1/world-prominence.svg" alt="世界高凸起度山峰的海拔与基点高度比较" width="2100" height="1800" loading="lazy" decoding="async" /></a><figcaption>世界山峰凸起度，柱顶表示海拔，柱底表示基点；点击打开完整 SVG，可查看标签。Cmglee，<a href="https://commons.wikimedia.org/wiki/File:World_top_peak_prominence.svg">Wikimedia Commons</a>，<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>。</figcaption></figure>

从图中可以看到一些有趣的例子，有些著名的高山，例如世界第二高峰 K2，虽然其海拔 8611 米排名世界第二，但测量地形凸起度的基点海拔却高达约 4600 米，所以她的地形凸起度只是堪堪超过 4000 米而已，跌出 20 名开外。图中还有好多棕色的图标（图中棕色表示亚非欧大陆，许多棕色图标表示的高山都在青藏高原），虽然箭头顶端很高，但是底部也很高，地形凸起度并不显眼，与 K2 的情况类似。

按照定义，一块大陆上的最高山峰，其地形凸起度就等于他的海拔（想一想为什么？）。比如世界最高峰珠穆朗玛峰，其地形凸起度就等于 8848 米，在列表中位列第一；而南美大陆最高峰阿空加瓜，其地形凸起度等于 6962 米，在列表中排名第二。

<figure><a href="/article-assets/mountains-1/aconcagua.jpg"><img src="/article-assets/mountains-1/aconcagua.jpg" alt="南美最高峰阿空加瓜山的实景" width="1600" height="1200" loading="lazy" decoding="async" /></a><figcaption>南美最高峰阿空加瓜。Daniel Peppes Gauer，<a href="https://commons.wikimedia.org/wiki/File:Monte_Aconcagua.jpg">Wikimedia Commons</a>，<a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>。等比例缩为 1600×1200，未裁切或改色。</figcaption></figure>

阿空加瓜山本身海拔 6962 米，放到青藏高原简直毫不起眼，按绝对海拔排名连前 100 都排不进，但南美大陆没有比他高的山，所以在地形凸起度上可以傲视群雄。除了南美最高峰阿空加瓜山，其余各大洲的最高峰也都在列表中名列前茅，感兴趣的同学可以仔细找一找。

地形学上用地形凸起度可以很好地描述一座山峰比它周围的基点高出多少，但是似乎与高山的「巍峨」程度相关性不大。我们看到，这个榜单上世界最高峰珠峰是当之无愧的第一，除此之外青藏高原上众多 7000+ 的雪山排名却并不靠前，其中不乏以险峻闻名的高山。单纯以地形凸起度来寻找高山，怕是并不能令人信服。

那么，以什么指标来衡量高山更合理呢？

## 深探：相对高差

说到巍峨的高山，给人的第一印象肯定是巨大的相对高差。如果在短距离内存在巨大的相对高差，往往给人极其震撼的感受，「如一面墙一般耸立在眼前」。我们以相对高差来寻找巍峨的高山，应该是一个合理的选择。

珠峰大本营海拔约 5300 米，从这里直视 8848 米的珠峰，相对高差只有约 3500 米。这个数据可以说是平平无奇。

<figure><a href="/article-assets/mountains-1/everest-base-camp.jpg"><img src="/article-assets/mountains-1/everest-base-camp.jpg" alt="前往西藏北侧大本营途中遥望珠峰北壁" width="1600" height="548" loading="lazy" decoding="async" /></a><figcaption>前往北侧大本营途中看珠峰北壁。Ggia，<a href="https://commons.wikimedia.org/wiki/File:20110810_North_Face_of_Everest_Tibet_China_Panoramic.jpg">Wikimedia Commons</a>，<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>。等比例缩为 1600×548，未裁切或改色。</figcaption></figure>

相比较而言，巴基斯坦的拉卡波希峰在气势上更具魄力。拉卡波希峰海拔 7788 米，其山脚下约 15 公里处罕萨河谷海拔急剧降低至约 1800 米，相对高差可达 6000 米。站在罕萨河谷直视拉卡波希峰，如此短距离内巨大的海拔高差就给人一种强烈的压迫感。

从罕萨河谷腹地也能远眺拉卡波希峰，河谷海拔约 2250 米，与顶峰高差近 5550 米。

<figure><a href="/article-assets/mountains-1/rakaposhi-hunza.jpg"><img src="/article-assets/mountains-1/rakaposhi-hunza.jpg" alt="从罕萨河谷远眺高耸的拉卡波希峰" width="1600" height="1068" loading="lazy" decoding="async" /></a><figcaption>从罕萨河谷远眺拉卡波希峰，河谷沿线能看到高耸的雪山。Wasif Mehmood Arain，<a href="https://commons.wikimedia.org/wiki/File:View_of_Rakaposhi_from_Hunza_valley.jpg">Wikimedia Commons</a>，<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>。等比例缩为 1600×1068，未裁切或改色。</figcaption></figure>

这里需要强调「可直视」的前提，一个点如果可以被直接目视看到，中间没有遮挡，我们就说这个点是可直视的。

为什么要强调可直视的前提呢？在一些高原河谷附近，高山与峡谷紧邻，往往存在相对高差极大的地点，比如我国的南迦巴瓦雪山就是如此。雪山被雄伟的雅鲁藏布大峡谷环绕，以相对落差而言，雅鲁藏布峡谷放眼全世界也是数一数二的。南迦巴瓦从 7782 米的顶峰向东一路直降到约 800 米的雅鲁藏布江河谷江心，40 公里内近 7000 米的巨大落差可以说是世界顶级水平了；可惜雅鲁藏布江河谷地带山峦起伏，江面处视线被山梁阻隔，无法直视南迦巴瓦。

若要直视南迦巴瓦，必须从河谷沿山坡攀登而上，上升约 700 米后才能一睹神山真面目。此处距离主峰 33 公里，高差约 6300 米。这是南迦巴瓦 40 公里范围内可直视的最大高差，这个成绩非常不错，若比较可直视的总高差，比上文拉卡波希峰的例子还要大一些。可惜的是，这个地点地势奇险，人迹罕至，没有道路可达。

而南迦巴瓦常见的拍摄地点则位于其西侧河谷地带的索松村附近，这里距离主峰约 10 公里，相对高差可达 4700~4800 米。虽说是个不错的成绩了，但放眼世界（其实仅在青藏高原地区都）还排不上前列，颇为可惜。

<figure><a href="/article-assets/mountains-1/namcha-barwa.jpg"><img src="/article-assets/mountains-1/namcha-barwa.jpg" alt="从西侧直白观景台拍摄的南迦巴瓦峰" width="1600" height="1066" loading="lazy" decoding="async" /></a><figcaption>从西侧直白观景台看南迦巴瓦的宽阔山体。Cherry933，<a href="https://commons.wikimedia.org/wiki/File:Namcha_Barwa_from_the_west.jpg">Wikimedia Commons</a>，<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>。等比例缩为 1600×1066，未裁切或改色。</figcaption></figure>

我国地形地貌丰富，更是坐拥世界屋脊青藏高原，按理说应该将最大高差的山峰尽数收入囊中。但有了可直视前提，这件事就变得微妙起来了。虽说绝对海拔前列的高峰大多在我国境内，但青藏高原地区平均海拔也高，高原深切河谷地带视野十分受限，海拔高差大的地点往往无法直视顶峰；另一方面，尼泊尔、巴基斯坦、印度等邻国，背靠世界屋脊，面向南亚次大陆，居高临下，反倒是有很多直面高山的谷地，造就了大量相对高差极大的雪山景观。

以相对高差来说，青藏高原南部和西部边界的许多著名雪山都有很不错的成绩。除了上文提到的「10 公里级别的王者」拉卡波希峰，她附近的南迦帕尔巴特峰也颇具王者风范（巴基斯坦的南迦帕尔巴特，名字与我国的南迦巴瓦很像，不要搞混了）。

南迦帕尔巴特峰北侧的 Fairy Meadows（直译为「童话草甸」）海拔约 3350 米，距离顶峰约 13 公里，高差约 4800 米。这个距离、高差和宽大的山体，与南迦巴瓦颇为相似。

<figure><a href="/article-assets/mountains-1/nanga-parbat.jpg"><img src="/article-assets/mountains-1/nanga-parbat.jpg" alt="童话草甸水面映出的南迦帕尔巴特峰" width="1280" height="720" loading="lazy" decoding="async" /></a><figcaption>从 Fairy Meadows 眺望南迦帕尔巴特，水面映着远处的雪山。Hafiz Muhammad Umar，<a href="https://commons.wikimedia.org/wiki/File:NangaParbatView.jpg">Wikimedia Commons</a>，<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>。</figcaption></figure>

南迦帕尔巴特峰本身海拔 8125 米，位列世界第 9 高峰。不仅如此，其南侧鲁泊尔岩壁标高差可达 4800 米，为世界高差最大岩壁，压迫感十足。在距离其约 35 公里处的 Indus 河谷地有一片平坦河滩，此处海拔大约 1050 米，可以直视南迦帕尔巴特顶峰，高差可达将近 7100 米，这个成绩甚至比拉卡波希峰更为夸张。

Indus 河南岸有喀喇昆仑公路（N35 Highway）经过，但沿公路的视线会被山梁挡住。能直视顶峰的地点在河北岸河滩处；隔着中间的山梁，远处只露出一点白色山尖。即使落差很大，目视的雪山也未必显得雄伟。

关于我国的南迦巴瓦和巴基斯坦的南迦帕尔巴特，这里补充一些有趣的信息。两者不仅名字相似，在最常见的拍摄角度上（索松村远眺南迦巴瓦、童话草甸远眺南迦帕尔巴特），两者都呈现出宽大的山体，距离、视角、高差也都差不多。如墙一般的山体给人强烈的视觉震撼，景色绝伦。从地形学角度看，我国的南迦巴瓦是喜马拉雅山脉最东端，巴基斯坦的南迦帕尔巴特是最西端（参见 [Wiki: Nanga Parbat](https://en.wikipedia.org/wiki/Nanga_Parbat)），两者一东一西，从别种意义上来说成了一对姐妹峰。

相对高差王座的有力竞争者还有不少。如果说拉卡波希峰是 10 公里级别的王者，南迦帕尔巴特峰在 30 公里级别鹤立鸡群，那么 50 公里以上级别里最耀眼的明星应该是干城章嘉峰了。

干城章嘉峰本身海拔 8586 米，排名 K2 之后，为世界第三高峰。她不仅绝对海拔高度极高，而且地势上背靠世界屋脊青藏高原，南面是一马平川的印度次大陆，居高临下，气势恢宏。干城章嘉峰以南 60~70 公里的大吉岭地区是丘陵地形，海拔多在 300~1500 米之间，相对高差甚至有望超过 8000 米，这个成绩放眼全世界大概也独此一份了。

<figure><a href="/article-assets/mountains-1/darjeeling-hills.jpg"><img src="/article-assets/mountains-1/darjeeling-hills.jpg" alt="大吉岭丘陵城镇背后高悬的干城章嘉峰" width="1080" height="810" loading="lazy" decoding="async" /></a><figcaption>从大吉岭 St. Paul’s School 看城镇、丘陵与干城章嘉峰。Chenu2607，<a href="https://commons.wikimedia.org/wiki/File:View_of_kanchenjunga_and_darjeeling_hills_from_st.pauls_school,darjeeling.jpg">Wikimedia Commons</a>，<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>。</figcaption></figure>

<figure><a href="/article-assets/mountains-1/darjeeling-telephoto.jpg"><img src="/article-assets/mountains-1/darjeeling-telephoto.jpg" alt="长焦镜头下大吉岭城镇与干城章嘉雪峰同框" width="1622" height="1080" loading="lazy" decoding="async" /></a><figcaption>城镇与雪山同框，白雪和绿树相映。大吉岭是著名茶产地；这里既能看到高山，也有众多居民。Judith，<a href="https://commons.wikimedia.org/wiki/File:Darjeeling_with_the_Himalayas_and_the_Kangchenjunga_in_the_backdrop.jpg">Wikimedia Commons</a>，<a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>。保留原稿所用全幅尺寸。</figcaption></figure>

这些著名雪山在不同距离范围内的相对高差各擅胜场，有没有办法直观地比较一下呢？说起来容易，做起来却不简单。比如说要确认一座雪山 10 公里内的最大高差，我们就需要遍历 10 公里范围内的所有点，查看这些点与顶峰之间的可视性，排除那些无法直视的点，然后计算剩下这些点里的最低海拔，才能得到 10 公里内的最大高差。对不同距离范围都要如此遍历，这个计算量非常巨大，即使利用计算机也没办法短时间完成。

我们不妨反过来思考，想象一下站在雪山顶峰的场景，环顾四周，目之所及，地形高低起伏。根据光线传播的可逆性，视线所及的每一个点都是可直视顶峰的。

<figure><a href="/article-assets/mountains-1/view-height-map.png"><img src="/article-assets/mountains-1/view-height-map.png" alt="南迦巴瓦顶峰视角的方位角—俯仰角高程图" width="1667" height="417" loading="lazy" decoding="async" /></a><figcaption>南迦巴瓦顶峰模拟视角，横轴是方位角，纵轴是俯仰角。为了避免近处微小地形起伏的干扰，在模拟的时候排除了顶峰周围 500 米范围内的地形。图中着色的每一个像素所对应的地点都是可以直视顶峰的。图中方位角 90~120 度方向有一些深色谷地，即为前文描述过的雅鲁藏布大峡谷。实际上，雅鲁藏布江从 225 度方向奔流而来，从北面（0度/360度）绕过南迦巴瓦，划过 0~90 度方位角转向东面，最终流向东南方向（135度）。在图中可以清楚地看到这一系列颜色较深的峡谷地形。本图数字地形（DEM）数据采用 Shuttle Radar Topography Mission (SRTM) 90m 网格数据。 作者计算／绘制。</figcaption></figure>

如果我们可以记录整个视野范围内每一个点的距离和相对高差，把他们都画在一张图上，我们就得到一片散点。取这些散点的「下侧包络线」，就得到了我们需要的「距离-高差」曲线了。所有可能直视顶峰的点，都位于这条包络线上方。

<figure><a href="/article-assets/mountains-1/range-height-curve.png"><img src="/article-assets/mountains-1/range-height-curve.png" alt="南迦巴瓦可直视点的距离与相对高差散点及下包络线" width="1167" height="875" loading="lazy" decoding="async" /></a><figcaption>距离-高差曲线图，横轴表示与顶峰的距离（这里已经换算为水平距离），纵轴表示与顶峰的相对高差。图中蓝色的散点代表了上面模拟图中每个像素点的数据（全部数据量太多，画出来糊成一片，这里仅部分采样画出，以作示意），黑色的实线为「下侧包络线」，表示离顶峰某个距离处，对顶峰的最大高差。左上角坐标 (0, 0) 表示顶峰所在，左侧红色区域表示排除了顶峰周围 500 米范围内的地形不参与计算。图中还标记了前文出现过的索松村拍摄点、以及雅鲁藏布江悬崖视角。 作者计算／绘制。</figcaption></figure>

将本文提及的几座高山的数据都计算一遍，画到一起，结果就一目了然了。

<figure><a href="/article-assets/mountains-1/peaks-curve.png"><img src="/article-assets/mountains-1/peaks-curve.png" alt="拉卡波希、南迦帕尔巴特、南迦巴瓦与干城章嘉距离—高差对比" width="1167" height="875" loading="lazy" decoding="async" /></a><figcaption>这几座雪山在 5 公里以内的数据几乎都差不多，在 10~20 公里区间内，拉卡波希峰稳坐第一把交椅。随后在约 25 公里处，南迦帕尔巴特峰的高差在一公里内一下子增加了约七八百米，甩开其他雪山一个身位。而到了 30 公里以上，干城章嘉峰开始发威，从 7000 米直奔 8000 米，独孤求败。 作者计算／绘制。</figcaption></figure>

在本文写作期间，本文参考的知乎专栏文章《[世界上相对高度最高的山](https://zhuanlan.zhihu.com/p/112712730)》作者更新了一个数据：与南迦巴瓦峰隔河相望的世界第 85 高峰加拉白垒峰，海拔 7294 米。这个海拔在青藏高原并不突出，但其南侧山壁极其陡峭，在 4 公里距离内直降 4600 米。作者认为此落差堪称这个距离的世界第一王者。

我把加拉白垒峰的数据也一并画到图上。

<figure><a href="/article-assets/mountains-1/peaks-curve2.png"><img src="/article-assets/mountains-1/peaks-curve2.png" alt="加入加拉白垒峰之后的距离—高差对比" width="1167" height="875" loading="lazy" decoding="async" /></a><figcaption>从曲线数据看我个人认为倒是不必对加拉白垒峰的这个数据过于看重，4 公里直降 4600 米（从曲线看，4600 米高差在大约 6 公里处取得，与我在 Google Earth 上的测量也一致），南迦帕尔巴特峰、拉卡波希峰都有相近的表现。大多数以险峻闻名的雪山都有短距离内极大高差的记录，南迦帕尔巴特峰更是具有高差达 4800 米记录的鲁泊尔岩壁，保有最高岩壁的桂冠。 作者计算／绘制。</figcaption></figure>

这些排名前列的雪山大多分布在青藏高原西部和南部边界附近，景观险峻壮丽。不过有一个容易让人忽视的地点——在四川省大渡河谷地，红军强渡大渡河遗址附近的一座山梁上，从这里可以看到一点点贡嘎雪山（海拔 7515 米）的山尖。此处离贡嘎雪山约 50 公里，相对落差可达约 6200 米（旁边大渡河江面海拔更低，相对高差更大直逼 7000 米，但江面处无法直视雪山）。从数字看非常优秀，但实际景观来说聊胜于无。

这个位置可以看到的只是一点点白色山尖，附近虽有人居住和道路经过，四川湿润多雨的天气又让远山更难露面。

贡嘎山的这个例子告诉我们，单纯的相对高差似乎不足以描述巍峨高山给人的强烈震撼。我们寻找高山的旅途还远没有抵达终点，前方已没有现成的道路，继续前行我们将离开传统道路，追寻学界新的研究一探究竟，还有什么方法来描述高山呢？欲知后事如何，且听下回分解。

预告：下回将会计算其他著名雪山的数据，包括梅里雪山等一众大家耳熟能详的雪山，敬请期待。

## 资料与配图

本文保留 2023 年的 SRTM 90 m 地形分析、距离—高差曲线与观测位置描述。顶峰视野图排除了峰顶周围 500 m；曲线的距离已换算为水平距离，计算结果受地形网格分辨率影响。相关讨论参考了《[世界上相对高度最高的山](https://zhuanlan.zhihu.com/p/112712730)》。

本站复用作者的四张 DEM 分析图；山峰照片均为实拍，作者、来源与许可随图列出。旧文 Google Earth 截图及许可不明的转载照不随本文收录，原有地形比较保留在文字与曲线中。
