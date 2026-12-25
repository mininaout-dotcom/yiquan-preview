(() => {
  const block = document.getElementById('syllabus');
  const intro = block.querySelector('.method-intro');
  const climb = block.querySelector('.climb');
  const stage = climb.querySelector('.practice-stage');
  const figure = stage.querySelector('.section-view');
  const tower = figure.querySelector('.tower');
  const still = tower.querySelector('img');
  const counter = figure.querySelector('.storey span');
  const rows = [...stage.querySelectorAll('.lesson')];
  const buttons = rows.map(row => row.querySelector('button'));
  const panels = rows.map(row => row.querySelector('.lesson-in'));
  const stops = stage.querySelector('.stops');
  const compact = matchMedia('(max-width:900px)');
  const limit = n => Math.min(1, Math.max(0, n));
  const ease = n => limit(n) ** 2 * (3 - 2 * limit(n));
  const two = n => String(n).padStart(2, '0');
  let current = -1, selected = -1, pinned = false, small, pin, step, start;
  let nextFrame = 0, near = false, model, loading = false, stillFrame = 0, jump = false;
  const tabs = buttons.map((button, i) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.textContent = two(i + 1);
    tab.setAttribute('aria-label', two(i+1) + ' · ' + button.querySelector('span:last-child').textContent);
    tab.setAttribute('aria-controls', button.getAttribute('aria-controls'));
    tab.addEventListener('click', () => go(i));
    stops.append(tab);
    button.addEventListener('click', () => go(i));
    return tab;
  });
  function select(index, force = false) {
    if (!force && index === selected) return;
    selected = index;
    if (index >= 0) counter.textContent = two(index + 1);
    rows.forEach((row,i) => {
      const open = i === index;
      row.classList.toggle('current', open);
      buttons[i].setAttribute('aria-expanded', String(open));
      buttons[i].disabled = small && pinned;
      buttons[i].nextElementSibling.inert = !open;
      tabs[i].setAttribute('aria-pressed',String(open));
    });
  }
  function go(index) {
    if (!pinned || (selected === index && !small)) {
      select(index === selected ? -1 : index);
      return;
    }
    const y = window.scrollY + climb.getBoundingClientRect().top - pin + (start + index) * step;
    // Seek once. The model animates to the new landing without flashing intermediate panels.
    if (lenis) lenis.scrollTo(y,{immediate:true});
    else window.scrollTo({top:y,behavior:'instant'});
    current = index;
    select(index);
    jump = true;
    request();
  }
  stage.addEventListener('keydown', e => {
    const group = small && pinned ? tabs : buttons;
    const i = group.indexOf(e.target);
    if (i < 0) return;
    const to = {ArrowDown:i+1,ArrowRight:i+1,ArrowUp:i-1,ArrowLeft:i-1,Home:0,End:6}[e.key];
    if (to == null) return;
    e.preventDefault();
    const j = (to+7)%7;
    group[j].focus({preventScroll:true});
    if (j !== selected) go(j);
  });

  // Lazy load the cutaway only when the practice chapter is near the viewport.
  function load() {
    if (loading || !pinned || !near) return;
    loading = true;
    const script = document.createElement('script');
    script.src = 'tower.js?v=scroll2';
    script.onload = async () => {
      try {
        model = await window.buildPagoda(tower.querySelector('canvas'),() => {
          tower.classList.remove('drawn');
          model = null;
          request();
        });
        // Warm up the renderer while the text still covers the first view.
        if (near && pinned) model.seek(0,0,small ? 1 : 0);
        request();
      } catch { /* The same views are available as prerendered stills. */ }
    };
    document.head.append(script);
  }
  function request() {
    if (!nextFrame && pinned && near) nextFrame = requestAnimationFrame(paint);
  }
  function paint() {
    nextFrame = 0;
    if (!pinned) return;
    const rect = climb.getBoundingClientRect();
    if (rect.top > innerHeight || rect.bottom < 0) return;
    const progress = (pin - rect.top) / step;
    const reveal = small ? 1 : ease((progress - .05)/.84);
    if (!small) {
      intro.style.opacity = 1 - ease((progress-.07)/.4);
      intro.style.transform = 'translateY('+(-46 * ease(progress/.8))+'px)';
      intro.style.pointerEvents = reveal > .45 ? 'none' : '';
      figure.style.opacity = ease((reveal-.34)/.66);
      figure.style.transform = 'translateY('+(52*(1-reveal))+'px)';
    }
    const landing = Math.max(0,Math.min(6,progress - start));
    const index = Math.round(landing);
    if (index !== current) {
      current = index;
      select(index);
    }
    // The final turn returns to a full view before the school section enters.
    const cut = limit(progress - start + 1) * (1 - ease((progress - start - 6.1)/.9));
    if (!model) {
      const frame = cut > .55 ? index+1 : 0;
      if (frame !== stillFrame) {
        stillFrame = frame;
        still.src = 'pagoda-'+frame+'.webp';
        tower.style.setProperty('--focus',frame ? 1 : 0);
      }
    } else if (reveal > 0) {
      model.seek(cut, landing, reveal, jump);
      if (!tower.classList.contains('drawn')) tower.classList.add('drawn');
    }
    jump = false;
  }
  function layout() {
    const width = document.documentElement.clientWidth;
    const h = document.documentElement.clientHeight;
    small = compact.matches;
    start = small ? 1 : 2;
    block.classList.remove('running');
    pinned = !reduce.matches && h >= (small ? 550 : 585);
    block.classList.toggle('is-pinned',pinned);
    for (const el of [intro,figure]) el.removeAttribute('style');
    block.style.removeProperty('--stage-min');
    block.style.removeProperty('--panel');
    if (selected < 0 && pinned) select(0);
    if (pinned) {
      const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 76;
      const available = h - offset - 30;
      if (small) {
        const free = available - stage.querySelector('.study-list').offsetHeight - 12;
        figure.style.height = Math.min(free, h*.44)+'px';
        if (free < 123) pinned = false;
      } else {
        const height = Math.max(...panels.map(el => el.scrollHeight));
        block.style.setProperty('--panel',height+'px');
        if (intro.offsetHeight > available || stage.offsetHeight > available) pinned = false;
      }
      if (pinned) {
        const content = Math.max(stage.offsetHeight,small ? 0 : intro.offsetHeight);
        block.style.setProperty('--stage-min',content+'px');
        pin = offset + Math.max(14,Math.floor((h - offset - content)/2));
        block.style.setProperty('--pin',pin+'px');
        step = (climb.offsetHeight - stage.offsetHeight)/(start + 7);
      }
    }
    block.classList.toggle('is-pinned',pinned);
    current = -1;
    jump = false;
    select(pinned ? 0 : Math.max(0,selected),true);
    if (pinned) { load(); paint(); }
    else model?.stop();
    requestAnimationFrame(()=>block.classList.add('running'));
  }
  block.classList.add('enhanced');
  select(0,true);
  layout();
  new IntersectionObserver(([entry])=>{
    near = entry.isIntersecting;
    if (near) {
      load();
      request();
    } else model?.stop();
  },{rootMargin:'1000px 0px'}).observe(climb);
  window.addEventListener('scroll',request,{passive:true});
  window.addEventListener('pageshow',request);
  reduce.addEventListener('change',layout);
  // A mobile browser hiding its address bar must not shift the current landing.
  let lastWidth=innerWidth, lastHeight=innerHeight;
  window.addEventListener('resize',()=>{
    if (innerWidth===lastWidth && compact.matches && Math.abs(innerHeight-lastHeight)<145) return;
    lastWidth=innerWidth; lastHeight=innerHeight;
    layout();
  });
  document.fonts.ready.then(layout);
})();
