// Progressive enhancement: the complete, linked reasons remain the source for the panel.
for (const root of document.querySelectorAll<HTMLElement>('[data-article-loom]')) {
  const map = root.querySelector<HTMLElement>('.ar-map')!;
  const svg = root.querySelector<SVGSVGElement>('.ar-svg')!;
  const rows = [...root.querySelectorAll<HTMLElement>('.ar-row')];
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-select]')];
  const current = root.dataset.current!;
  const relations = new Map([...root.querySelectorAll<HTMLElement>('[data-relation]')].map(li => {
    const link = li.querySelector<HTMLAnchorElement>('a')!;
    return [li.dataset.relation!, { title: link.textContent!, href: link.getAttribute('href')!, why: li.querySelector('p')!.textContent!, action: li.dataset.action! }];
  }));
  let selected = buttons.find(button => button.getAttribute('aria-pressed') === 'true')!.dataset.select!;
  const panel = root.querySelector<HTMLElement>('.ar-panel')!;
  const panelHome = panel.parentElement!;
  const narrow = window.matchMedia('(max-width: 760px)');
  const make = <K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, String(value)));
    svg.append(element);
    return element;
  };
  const points = rows.map(row => {
    const id = row.dataset.id!;
    const button = buttons.find(button => button.dataset.select === id)!;
    return { id, row, button, lane: Number(row.dataset.lane), station: Number(row.dataset.station), x: 0, y: 0 };
  });
  const here = points.find(point => point.id === current)!;
  const warps = Array.from({ length: Number(map.dataset.lanes) }, () => make('line', { class: 'cx-warp' }));
  const strands = points.filter(point => point !== here).map(other => {
    const kind = here.lane !== other.lane ? 'cross' : Math.abs(here.station - other.station) === 1 ? 'along' : 'arc';
    return { other, element: make('path', { class: `cx-strand cx-strand-${kind}`, pathLength: 1, 'data-kind': kind, 'data-to': other.id }), kind };
  });
  const marks = points.map(point => {
    // SVG is hidden from AT; its enlarged pointer target delegates to the real keyboard button.
    const hit = make('circle', { class: 'ar-hit', r: 22 });
    hit.addEventListener('click', () => {
      point.button.focus({ preventScroll: true });
      select(point.id);
    });
    const node = make('circle', { class: `cx-node${point.id === current ? ' is-selected' : ''}`, r: 6, 'data-node': point.id });
    return { point, hit, node };
  });
  function placePanel() {
    const parent = narrow.matches ? points.find(point => point.id === selected)!.row : panelHome;
    if (panel.parentElement !== parent) {
      // Reparenting a focused link normally loses focus on breakpoint changes.
      const focused = panel.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
      parent.append(panel);
      focused?.focus({ preventScroll: true });
    }
  }
  function draw() {
    const width = svg.getBoundingClientRect().width;
    svg.setAttribute('viewBox', `0 0 ${width} ${map.offsetHeight}`);
    const lanes = warps.length;
    points.forEach(point => {
      point.x = lanes === 1 ? 16 : 16 + point.lane * (width * .52 - 16) / (lanes - 1);
      point.y = point.row.offsetTop + point.button.offsetTop + point.button.offsetHeight / 2;
    });
    warps.forEach((warp, lane) => {
      const stops = points.filter(point => point.lane === lane);
      Object.entries({ x1: stops[0].x, x2: stops[0].x, y1: stops[0].y - 17, y2: stops.at(-1)!.y + 17 }).forEach(([key, value]) => warp.setAttribute(key, String(value)));
    });
    strands.forEach(({ other, kind, element }) => {
      const bend = Math.min(width - here.x - 6, 16 + 8 * Math.abs(here.station - other.station));
      const d = kind === 'cross'
        ? `M${here.x} ${here.y} C${Math.max(2, here.x - 24)} ${here.y},${Math.min(width - 2, other.x + 24)} ${other.y},${other.x} ${other.y}`
        : kind === 'along' ? `M${here.x} ${here.y} L${other.x} ${other.y}`
          : `M${here.x} ${here.y} C${here.x + bend} ${here.y},${other.x + bend} ${other.y},${other.x} ${other.y}`;
      element.setAttribute('d', d);
    });
    marks.forEach(({ point, hit, node }) => {
      for (const element of [hit, node]) {
        element.setAttribute('cx', String(point.x));
        element.setAttribute('cy', String(point.y));
      }
    });
  }
  function select(id: string) {
    selected = id;
    const relation = relations.get(id);
    root.querySelector('[data-panel-title]')!.textContent = relation?.title ?? '你在这里';
    root.querySelector('[data-panel-why]')!.textContent = relation?.why ?? `这里保留本文与 ${relations.size} 件作品的直接联系。点选作品，查看完整理由；打开作品请用独立链接。`;
    const link = root.querySelector<HTMLAnchorElement>('[data-panel-link]')!;
    link.hidden = !relation;
    if (relation) {
      link.href = relation.href;
      link.textContent = relation.action;
    }
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.select === id)));
    strands.forEach(({ other, element }) => element.classList.toggle('is-on', other.id === id));
    marks.forEach(({ point, node }) => node.classList.toggle('is-related', point.id === id && id !== current));
    placePanel();
    draw();
  }
  buttons.forEach(button => {
    button.addEventListener('click', () => select(button.dataset.select!));
    button.addEventListener('focus', () => {
      // Pointer down/focus must not move rows out from under a pending click/tap.
      if (button.matches(':focus-visible')) select(button.dataset.select!);
    });
  });
  narrow.addEventListener('change', () => { placePanel(); draw(); });
  root.classList.add('is-live');
  root.querySelector<HTMLDetailsElement>('.ar-all')!.open = false;
  select(selected);
  // Observe label and map size, not scroll: wrap, font load and inline panel moves all reflow.
  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  });
  observer.observe(map);
  buttons.forEach(button => observer.observe(button));
  document.fonts.ready.then(draw);
}
