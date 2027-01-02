export function initArticleReader() {
  const article = document.querySelector<HTMLElement>('.article-prose');
  const dialog = document.querySelector<HTMLDialogElement>('.article-image-reader');
  if (!article || !dialog || typeof dialog.showModal !== 'function') return;

  const papers = new Map<string, { controls: HTMLElement; figure: HTMLElement; update: (value: number) => void }>();
  function connectPaper(controls: HTMLElement, update: (value: number) => void) {
    const range = controls.querySelector<HTMLInputElement>('input[type="range"]')!;
    range.addEventListener('input', () => update(Number(range.value)));
    controls.querySelector('[data-paper-cover]')?.addEventListener('click', () => update(0));
    controls.querySelector('[data-paper-reveal]')?.addEventListener('click', () => update(100));
  }
  for (const controls of article.querySelectorAll<HTMLElement>('[data-paper-controls]')) {
    const key = controls.dataset.paperControls!;
    const figure = article.querySelector<HTMLElement>(`[data-paper-figure="${key}"]`);
    if (!figure || !controls.querySelector('input') || !figure.querySelector('.article-paper-window')) continue;
    function update(value: number) {
      for (const view of document.querySelectorAll<HTMLElement>(`[data-paper-figure="${key}"]`)) {
        view.style.setProperty('--paper-open', String(value / 100));
        view.querySelectorAll<HTMLElement>('.article-paper-window').forEach(sheet => { sheet.hidden = value === 100; });
      }
      for (const panel of document.querySelectorAll<HTMLElement>(`[data-paper-controls="${key}"]`)) {
        const range = panel.querySelector<HTMLInputElement>('input')!;
        const output = panel.querySelector<HTMLOutputElement>('output')!;
        range.value = String(value);
        output.value = value === 100 ? '纸已全部移开' : value === 0 ? '纸已遮好' : `纸已移开 ${value}%`;
        range.setAttribute('aria-valuetext', output.value);
      }
    }
    connectPaper(controls, update);
    papers.set(key, { controls, figure, update });
    controls.hidden = false;
    update(100);
  }
  article.querySelectorAll<HTMLElement>('.article-paper-return').forEach(link => { link.hidden = false; });

  const viewport = dialog.querySelector<HTMLElement>('.article-reader-viewport')!;
  const caption = dialog.querySelector<HTMLElement>('.article-reader-caption')!;
  const paperPanel = dialog.querySelector<HTMLElement>('[data-reader-paper]')!;
  const paperGuidance = dialog.querySelector<HTMLElement>('[data-reader-paper-guidance]')!;
  const original = dialog.querySelector<HTMLAnchorElement>('[data-reader-original]')!;
  const output = dialog.querySelector<HTMLOutputElement>('[data-reader-scale]')!;
  let opener: HTMLButtonElement | undefined, image: HTMLImageElement | undefined, scale = 1;
  let savedTop = 0, previousOverflow = '';
  function zoom(value: number) {
    scale = Math.max(1, Math.min(8, value));
    if (image?.parentElement) image.parentElement.style.width = `${scale * 100}%`;
    output.value = `${Math.round(scale * 100)}%`;
  }
  function open(button: HTMLButtonElement, source: HTMLImageElement, link: HTMLAnchorElement, figcaption: Element | null, detail = false) {
    opener = button;
    savedTop = button.getBoundingClientRect().top / window.innerHeight;
    previousOverflow = document.documentElement.style.overflow;
    image = new Image();
    image.alt = source.alt;
    image.src = link.href;
    image.width = source.width;
    image.height = source.height;
    const canvas = document.createElement('div');
    canvas.className = 'article-reader-canvas';
    canvas.append(image);
    viewport.replaceChildren(canvas);
    paperPanel.replaceChildren();
    paperGuidance.replaceChildren();
    const key = source.closest<HTMLElement>('[data-paper-figure]')?.dataset.paperFigure;
    const paper = key ? papers.get(key) : undefined;
    if (paper && key) {
      canvas.dataset.paperFigure = key;
      paper.figure.querySelectorAll('.article-paper-window').forEach(sheet => canvas.append(sheet.cloneNode(true)));
      const controls = paper.controls.cloneNode(true) as HTMLElement;
      const range = controls.querySelector<HTMLInputElement>('input')!;
      range.id = 'reader-paper-range';
      range.setAttribute('aria-controls', 'reader-paper-canvas');
      canvas.id = 'reader-paper-canvas';
      controls.querySelector('label')!.htmlFor = range.id;
      controls.querySelector('output')!.setAttribute('for', range.id);
      // Keep the full explanation in the notes, leaving only the native range
      // and its label/value in the fine controls. Both views share one update.
      const cover = controls.querySelector<HTMLButtonElement>('[data-paper-cover]')!;
      cover.setAttribute('aria-label', `遮纸：${cover.textContent}`);
      cover.textContent = '遮纸';
      const options = document.createElement('details');
      options.className = 'article-reader-paper-options';
      options.name = 'article-reader-information';
      const summary = document.createElement('summary');
      summary.textContent = '遮纸细调';
      const body = document.createElement('div');
      body.tabIndex = 0;
      body.setAttribute('role', 'region');
      body.setAttribute('aria-label', '遮纸滑杆，可滚动查看');
      for (const child of [...controls.children]) {
        if (child.tagName === 'P') paperGuidance.append(child);
        else if (!child.classList.contains('article-reader-actions')) body.append(child);
      }
      options.append(summary, body);
      controls.append(options);
      paperPanel.append(controls);
      connectPaper(controls, paper.update);
      paper.update(Number(paper.controls.querySelector<HTMLInputElement>('input')!.value));
    }
    caption.replaceChildren(...(figcaption ? [...figcaption.childNodes].map(node => node.cloneNode(true)) : []));
    dialog!.querySelector<HTMLElement>('.article-reader-notes-content')!.scrollTop = 0;
    original.href = link.href;
    zoom(1);
    dialog!.querySelectorAll('details').forEach(detail => { detail.open = false; });
    dialog!.showModal();
    document.documentElement.style.overflow = 'hidden';
    viewport.scrollTo(0, 0);
    if (detail) {
      zoom(3);
      const focusDetail = () => {
        if (!image || !dialog!.open) return;
        viewport.scrollTo({ left: image.clientWidth * .72 - viewport.clientWidth / 2, top: image.clientHeight * .69 - viewport.clientHeight / 2 });
      };
      image.addEventListener('load', focusDetail, { once: true });
      requestAnimationFrame(focusDetail);
    }
  }
  dialog.querySelector('[data-reader-close]')!.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-reader-fit]')!.addEventListener('click', () => { zoom(1); viewport.scrollTo(0, 0); });
  dialog.querySelector('[data-reader-zoom-in]')!.addEventListener('click', () => zoom(scale * 1.5));
  dialog.querySelector('[data-reader-zoom-out]')!.addEventListener('click', () => zoom(scale / 1.5));
  // Also enforce disclosure exclusivity in browsers without details[name].
  dialog.addEventListener('toggle', event => {
    const target = event.target;
    if (!(target instanceof HTMLDetailsElement) || !target.open) return;
    dialog.querySelectorAll('details').forEach(detail => { if (detail !== target) detail.open = false; });
  }, true);
  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = previousOverflow;
    opener?.focus({ preventScroll: true });
    if (opener) window.scrollTo({ top: window.scrollY + opener.getBoundingClientRect().top - savedTop * window.innerHeight, behavior: 'instant' });
    viewport.replaceChildren();
    caption.replaceChildren();
    paperPanel.replaceChildren();
    paperGuidance.replaceChildren();
    dialog.querySelectorAll('details').forEach(detail => { detail.open = false; });
    image = undefined;
  });
  for (const source of article.querySelectorAll<HTMLImageElement>('figure img, .article-table-image')) {
    const figure = source.closest('figure');
    const link = source.closest<HTMLAnchorElement>('a') ?? figure?.querySelector<HTMLAnchorElement>('a[href*="/original/"]');
    if (!link || !link.pathname.includes('/original/')) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'article-image-enlarge';
    button.textContent = '放大读图';
    button.setAttribute('aria-label', `放大读图：${source.alt}`);
    button.addEventListener('click', () => open(button, source, link, figure?.querySelector('figcaption') ?? source.closest('table')?.nextElementSibling ?? null));
    if (figure) {
      figure.append(button);
      if (figure.getAttribute('data-reader-detail') === 'valley-profile') {
        const detail = document.createElement('button');
        detail.type = 'button';
        detail.className = 'article-image-enlarge';
        detail.textContent = '放大谷底小框';
        detail.addEventListener('click', () => open(detail, source, link, figure.querySelector('figcaption'), true));
        figure.append(detail);
      }
    }
    else link.after(button);
    // Keep the author's original link as a separate, normal navigation target.
  }
  for (const math of article.querySelectorAll<HTMLElement>('.katex-display')) {
    const hint = document.createElement('span');
    hint.className = 'article-formula-hint';
    hint.textContent = '公式可横向滑动查看';
    hint.hidden = true;
    math.after(hint);
    const update = () => {
      const overflows = math.scrollWidth > math.clientWidth + 1;
      hint.hidden = !overflows;
      if (overflows) {
        math.tabIndex = 0;
        math.setAttribute('role', 'region');
        math.setAttribute('aria-label', '公式，可横向滚动');
      } else {
        math.removeAttribute('tabindex');
        math.removeAttribute('role');
        math.removeAttribute('aria-label');
      }
    };
    new ResizeObserver(update).observe(math);
    update();
  }

  // Progressive inline video player for direct .mp4 links inside articles (e.g. folds growth clips).
  for (const link of article.querySelectorAll<HTMLAnchorElement>('a[href$=".mp4"]')) {
    link.classList.add('article-video-link');
    const host = link.closest('figure, p, blockquote, li');
    if (!host) continue;
    let panel: HTMLElement | undefined;
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      if (panel) {
        panel.querySelector('video')?.pause();
        panel.remove();
        panel = undefined;
        link.removeAttribute('aria-expanded');
        return;
      }
      panel = document.createElement('figure');
      panel.className = 'article-inline-video';
      const video = document.createElement('video');
      video.src = link.href;
      video.controls = true;
      video.muted = true;
      video.playsInline = true;
      video.loop = true;
      video.preload = 'metadata';
      const bar = document.createElement('figcaption');
      bar.className = 'article-inline-video-bar';
      const title = document.createElement('span');
      title.textContent = link.textContent?.trim() || '生长短片';
      const actions = document.createElement('span');
      actions.className = 'article-inline-video-actions';
      const openRaw = document.createElement('a');
      openRaw.href = link.href;
      openRaw.target = '_blank';
      openRaw.rel = 'noopener';
      openRaw.textContent = '新窗口打开';
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.textContent = '收起短片';
      closeBtn.addEventListener('click', () => {
        video.pause();
        panel?.remove();
        panel = undefined;
        link.removeAttribute('aria-expanded');
        link.focus();
      });
      actions.append(openRaw, closeBtn);
      bar.append(title, actions);
      panel.append(video, bar);
      host.after(panel);
      link.setAttribute('aria-expanded', 'true');
      video.play().catch(() => {});
    });
  }

  // Progressive inline split slider for walnut-vs-brain pair in folds-1.
  const splitLink = article.querySelector<HTMLAnchorElement>('a[href*="folds.wonderloom.space/web/story/"][href*="#top"]');
  const secondFig = splitLink?.closest('figure');
  const firstFig = secondFig?.previousElementSibling?.tagName === 'FIGURE' ? secondFig.previousElementSibling as HTMLElement : undefined;
  const imgA = firstFig?.querySelector<HTMLImageElement>('img');
  const imgB = secondFig?.querySelector<HTMLImageElement>('img');
  if (splitLink && secondFig && imgA && imgB) {
    const note = document.createElement('aside');
    note.className = 'article-site-note article-split-compare';
    note.innerHTML = `<p><strong>本站旁注 · 就地左右对比</strong>：拖动中间分界线，把核桃仁与大脑叠在一起看；也可以去<a href="${splitLink.href}">三幕展览</a>看完整大屏版。</p>`;
    const stage = document.createElement('div');
    stage.className = 'article-split-stage';
    const base = document.createElement('img');
    base.src = imgB.currentSrc || imgB.src;
    base.alt = imgB.alt;
    const overlay = document.createElement('div');
    overlay.className = 'article-split-overlay';
    const topImg = document.createElement('img');
    topImg.src = imgA.currentSrc || imgA.src;
    topImg.alt = imgA.alt;
    overlay.append(topImg);
    const divider = document.createElement('div');
    divider.className = 'article-split-divider';
    divider.setAttribute('aria-hidden', 'true');
    stage.append(base, overlay, divider);
    const controls = document.createElement('div');
    controls.className = 'article-split-controls';
    const label = document.createElement('label');
    label.htmlFor = 'article-split-range';
    label.textContent = '左：核桃仁 · 右：大脑皮层';
    const range = document.createElement('input');
    range.id = 'article-split-range';
    range.type = 'range';
    range.min = '0';
    range.max = '100';
    range.value = '50';
    const applySplit = (pct: number) => {
      stage.style.setProperty('--split', `${pct}%`);
      range.setAttribute('aria-valuetext', `核桃仁占 ${pct}%，大脑占 ${100 - pct}%`);
    };
    range.addEventListener('input', () => applySplit(Number(range.value)));
    applySplit(50);
    controls.append(label, range);
    note.append(stage, controls);
    secondFig.after(note);
  }
}
