(() => {
  // A reload starts over. Incoming deep links and history traversals stay native.
  const navigation = performance.getEntriesByType('navigation')[0];
  if (navigation ? navigation.type === 'reload' : performance.navigation?.type === 1) {
    const saved = history.scrollRestoration;
    if (saved) history.scrollRestoration = 'manual';
    if (location.hash) {
      try { history.replaceState(history.state, '', location.href.split('#')[0]); } catch {}
    }
    const start = () => window.scrollTo({top:0, left:0, behavior:'instant'});
    document.addEventListener('DOMContentLoaded', start, {once:true});
    window.addEventListener('pageshow', () => {
      start();
      // WebKit can apply the old scroll offset one frame after pageshow.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        start();
        if (saved) history.scrollRestoration = saved;
      }));
    }, {once:true});
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const titles = '[data-lines],.opening h1,.copy h2';
  const active = new Map();

  // Read only the lines the browser actually set, including balanced text and NBSP.
  function readLines(el) {
    if (!el.matches(titles) || el.querySelector(':not(br)')) return;
    const style = getComputedStyle(el);
    const height = parseFloat(style.lineHeight);
    const count = Math.round(el.getBoundingClientRect().height / height);
    if (!count || count > 16) return;
    if (count === 1) return {color:style.color, lines:[el.textContent.trim()]};
    const lines = [];
    const range = document.createRange();
    let top = -Infinity;
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      let end = 0;
      for (const word of node.data.matchAll(/\S+/g)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const rects = range.getClientRects();
        if (rects.length !== 1) return;
        if (rects[0].top - top > height / 2) {
          lines.push(word[0]);
          top = rects[0].top;
        } else {
          lines[lines.length-1] += node.data.slice(end, word.index) + word[0];
        }
        end = word.index + word[0].length;
      }
    }
    if (count === lines.length) return {color:style.color, lines};
  }

  function show(el, layout, delay) {
    el.classList.add('seen');
    if (!layout) {
      if (el.matches(titles)) el.classList.add('unsplit');
      if (delay) el.style.setProperty('--wait', delay+'ms');
      return;
    }
    const {lines, color} = layout;
    const stagger = Math.min(78, 440 / lines.length);
    const rows = lines.map((text, i) => {
      const row = document.createElement('span');
      row.className = 'print-row';
      row.setAttribute('aria-hidden', 'true');
      row.dataset.row = text;
      row.style.color = color;
      row.style.top = i / lines.length * 100 + '%';
      row.style.animationDelay = (65 + i * stagger) + 'ms';
      return row;
    });
    function finish() {
      clearTimeout(timer);
      el.classList.remove('in-print');
      rows.forEach(row => row.remove());
      active.delete(el);
    }
    const timer = setTimeout(finish, 1650);
    active.set(el, finish);
    rows.at(-1).addEventListener('animationend', finish, {once:true});
    el.classList.add('in-print');
    el.append(...rows);
  }

  const watch = new IntersectionObserver(entries => {
    const group = entries.filter(entry => entry.isIntersecting);
    let lastY, delay = 0;
    const batch = group.map(({target:el,boundingClientRect:r}) => {
      watch.unobserve(el);
      delay = Math.abs(r.top-lastY)<3 && el.matches('.articles a,.way') ? delay+60 : 0;
      lastY = r.top;
      return [el, readLines(el), delay];
    });
    batch.forEach(item => show(...item));
  });
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll(titles+',[data-show],.opening .lead,.category').forEach(el => watch.observe(el));
    document.documentElement.classList.add('js');
  }, {once:true});
  const clear = () => active.forEach(finish => finish());
  let width = innerWidth;
  window.addEventListener('resize', () => {
    if (width !== innerWidth) clear();
    width = innerWidth;
  });
  window.addEventListener('pagehide', clear);
  reduced.addEventListener('change', () => {
    clear();
    if (reduced.matches) {
      watch.disconnect();
      document.documentElement.classList.remove('js');
    }
  });
})();
