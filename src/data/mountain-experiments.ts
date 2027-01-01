// Editorial integrations for the published Altiora contract at 87ba11d.
// Heading text is exact: a source rename must fail rather than drop a deep link.
const base = 'https://altiora.wonderloom.space';
const link = (label: string, path: string) => ({ label, url: `${base}${path}` });
export const mountainSections = {
  'mountains-1': [
    { heading: '2. 相对高差', id: 'relative-height', conditions: '南迦实验采用 DSM 表面代理；六眼位属于实验选定的西侧子集，与索松村实拍的位置不同。', links: [link('南迦巴瓦 · 六眼位', '/namcha.html?mode=eyes'), link('南迦方法与条件', '/method.html#namcha')] },
    { heading: '3. 从山顶往下看', id: 'viewshed-envelope', conditions: '文中采用标称峰高、球半径 6371 km 与折射系数 0.13；实验采用 DSM 表面、球半径 6371008.8 m、无折射与有限候选。两边的最优高差各自对应这些条件。', links: [link('换个眼位看南迦巴瓦', '/namcha.html?mode=eyes'), link('查看南迦计算条件', '/method.html#namcha')] },
    { heading: '4. 看得见多少', id: 'gongga-window', conditions: '实验按 25 米间隔切换站位，峰名标记与峰尖可见性分别判断；峰高和显示画幅见方法页。', links: [link('贡嘎 · 挪动窗口', '/gongga.html'), link('贡嘎方法与条件', '/method.html#gongga')] },
  ],
  'mountains-2': [
    { heading: '1. 仰角修正高差', id: 'angle-reduced-height', kind: 'methods' as const, conditions: '文章与实验分别保留各自的峰高、折射和候选范围。比较前，先看每座山的方法说明。', links: [link('梅里方法', '/method.html#meili'), link('贡嘎方法', '/method.html#gongga'), link('南迦方法', '/method.html#namcha')] },
    { heading: '2. 澜沧江大峡谷', id: 'hidden-valley', conditions: '实验整体半填约增加 718 米；100% 使用曲率网格变形，与文章的同高平地不同。局部填谷可单独比较。', links: [link('梅里 · 填起峡谷', '/'), link('梅里 · 局部填谷', '/?mode=local'), link('查看填谷条件', '/method.html#meili')] },
    { heading: '3. 山墙有多宽', id: 'mountain-wall', conditions: '文章量 ±50°、14–29 km 范围内的可见山墙；实验量线使用 ±30° 的中心连续宽与总宽，读数各有自己的角域。', links: [link('梅里 · 改变山墙', '/?mode=wall'), link('查看山墙指标', '/method.html#meili')] },
    { heading: '4. 在哪里看山', id: 'viewpoint-parallax', conditions: '贡嘎实验对照 +175 / +200 米，间隔 25 米；文章是 +175 / +185 米。南迦实验有 13 个非等距站和六眼位对照，有限站位只说明这些站位的结果。', links: [link('贡嘎 · 站位窗口', '/gongga.html'), link('南迦 · 多站视差', '/namcha.html'), link('南迦 · 六眼位', '/namcha.html?mode=eyes'), link('查看站位条件', '/method.html#namcha')] },
  ],
};
