/* Greenway World Tours — shared motion engine (vanilla; maps 1:1 to GSAP/ScrollTrigger + R3F in production) */
(function () {
  if (window.GW) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer:fine)').matches;
  const EASE = 'cubic-bezier(.16,1,.3,1)';
  const C = { g: '#17352D', l: '#B7DF62', o: '#86A94B', i: '#F7F7F2', s: '#E9EFD9', a: '#F2A541', t: '#1F6F78', n: '#0B1A15' };
  const GW = (window.GW = { RM, EASE, C, fine });
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const DEG = Math.PI / 180;
  GW.clamp = clamp;

  const io = (els, fn, opts) => {
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { fn(e.target); o.unobserve(e.target); } }), opts || { threshold: 0.18 });
    els.forEach(el => o.observe(el));
  };
  const fresh = (root, sel) => [...root.querySelectorAll(sel)].filter(e => !e.__gw && (e.__gw = 1));

  const scrollFns = [];
  let ticking = false;
  const tick = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; scrollFns.forEach(f => f()); }); };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);
  GW.onScroll = f => { scrollFns.push(f); f(); };

  // 1 — fade/rise reveals (800ms, ease-out-expo, 90ms stagger)
  GW.reveals = root => {
    root.querySelectorAll('[data-stagger]').forEach(g => [...g.children].forEach((c, i) => { if (!c.hasAttribute('data-reveal')) c.setAttribute('data-reveal', i * (+g.dataset.stagger || 90)); }));
    const els = fresh(root, '[data-reveal]');
    if (RM) return;
    els.forEach(e => (e.style.opacity = '0'));
    io(els, el => {
      el.style.opacity = '';
      el.animate([{ opacity: 0, translate: '0 28px' }, { opacity: 1, translate: '0 0' }], { duration: 850, delay: +el.dataset.reveal || 0, easing: EASE, fill: 'backwards' });
    }, { threshold: 0.12 });
  };

  // 2 — passport stamps: ink-press bounce
  GW.stamps = root => {
    const els = fresh(root, '[data-stamp]');
    if (RM) return;
    els.forEach(e => (e.style.opacity = '0'));
    io(els, el => {
      el.style.opacity = '';
      el.animate([
        { opacity: 0, scale: 2.3, filter: 'blur(6px)' },
        { opacity: 1, scale: 0.92, filter: 'blur(0px)', offset: 0.55 },
        { scale: 1.04, offset: 0.78 },
        { opacity: 1, scale: 1, filter: 'blur(0px)' }
      ], { duration: 720, delay: +el.dataset.stamp || 0, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    }, { threshold: 0.45 });
  };

  // 3 — split-flap departure board
  GW.flaps = root => fresh(root, '[data-flap]').forEach(el => {
    const target = el.dataset.flap;
    el.textContent = '';
    el.setAttribute('aria-label', target);
    el.style.display = 'inline-flex';
    el.style.gap = '4px';
    const cells = [...target].map(ch => {
      const c = document.createElement('span');
      c.setAttribute('aria-hidden', 'true');
      Object.assign(c.style, { position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '.82em', height: '1.22em', background: '#0E211B', borderRadius: '5px', boxShadow: 'inset 0 -1px 0 rgba(255,255,255,.06), 0 2px 0 rgba(0,0,0,.4)', perspective: '200px', overflow: 'hidden' });
      const t = document.createElement('span');
      Object.assign(t.style, { display: 'inline-block', transformOrigin: '50% 50%' });
      t.textContent = RM ? ch : (/\d/.test(ch) ? '0' : ch);
      const line = document.createElement('span');
      Object.assign(line.style, { position: 'absolute', left: 0, right: 0, top: '50%', height: '1px', background: 'rgba(0,0,0,.55)' });
      c.append(t, line);
      el.append(c);
      return { t, ch };
    });
    if (RM) return;
    io([el], () => cells.forEach(({ t, ch }, i) => {
      if (!/\d/.test(ch)) return;
      let n = 10 + i * 4;
      const step = () => {
        t.textContent = n <= 0 ? ch : String((Math.random() * 10) | 0);
        t.animate([{ transform: 'rotateX(85deg)', opacity: 0.4 }, { transform: 'rotateX(0)', opacity: 1 }], { duration: 70, easing: 'ease-out' });
        if (n-- > 0) setTimeout(step, 60);
      };
      setTimeout(step, i * 80);
    }), { threshold: 0.5 });
  });

  // 4 — magnetic CTAs + arrow→plane morph
  GW.magnetic = root => fresh(root, '[data-magnetic]').forEach(el => {
    const ar = el.querySelector('[data-arrow]'), pl = el.querySelector('[data-plane]');
    [ar, pl].forEach(x => x && (x.style.transition = `translate .45s ${EASE}, opacity .3s`));
    el.addEventListener('pointermove', e => {
      if (!fine || RM) return;
      const r = el.getBoundingClientRect();
      el.style.transition = 'translate .18s linear';
      el.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.28).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.4).toFixed(1)}px`;
    });
    const on = v => {
      if (ar) { ar.style.translate = v ? '140% -40%' : '0 0'; ar.style.opacity = v ? 0 : 1; }
      if (pl) { pl.style.translate = v ? '0 0' : '-140% 40%'; pl.style.opacity = v ? 1 : 0; }
    };
    el.addEventListener('pointerenter', () => on(1));
    el.addEventListener('focus', () => on(1));
    el.addEventListener('blur', () => on(0));
    el.addEventListener('pointerleave', () => { on(0); el.style.transition = `translate .7s ${EASE}`; el.style.translate = '0 0'; });
  });

  // 5 — compass cursor
  GW.cursor = () => {
    if (!fine || GW._cur) return;
    GW._cur = 1;
    const st = document.createElement('style');
    st.textContent = 'html,body,a,button,label,select,[data-cursor]{cursor:none!important}';
    document.head.appendChild(st);
    const ring = document.createElement('div'), lab = document.createElement('span'), tickEl = document.createElement('i'), dot = document.createElement('div');
    Object.assign(ring.style, { position: 'fixed', left: 0, top: 0, width: '30px', height: '30px', margin: '-15px 0 0 -15px', borderRadius: '50%', border: '1.5px solid #F7F7F2', mixBlendMode: 'difference', pointerEvents: 'none', zIndex: 10001, display: 'grid', placeItems: 'center', transition: `width .35s ${EASE}, height .35s ${EASE}, margin .35s ${EASE}, background .3s`, opacity: 0 });
    Object.assign(tickEl.style, { position: 'absolute', top: '-5px', left: '50%', width: '1.5px', height: '7px', marginLeft: '-.75px', background: '#F7F7F2' });
    Object.assign(lab.style, { font: '600 10px/1 "JetBrains Mono",monospace', letterSpacing: '.16em', color: '#0B1A15', opacity: 0, transition: 'opacity .2s', textTransform: 'uppercase' });
    Object.assign(dot.style, { position: 'fixed', left: 0, top: 0, width: '4px', height: '4px', margin: '-2px 0 0 -2px', borderRadius: '50%', background: '#F7F7F2', mixBlendMode: 'difference', pointerEvents: 'none', zIndex: 10001, opacity: 0 });
    ring.append(tickEl, lab);
    document.body.append(ring, dot);
    let x = -99, y = -99, rx = -99, ry = -99, ang = 0, lx = 0;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; ring.style.opacity = dot.style.opacity = 1; });
    document.addEventListener('pointerleave', () => (ring.style.opacity = dot.style.opacity = 0));
    document.addEventListener('mouseover', e => {
      const t = e.target.closest('a,button,[data-cursor],select,label');
      const l = t && t.dataset.cursor;
      const s = l ? 78 : t ? 50 : 30;
      Object.assign(ring.style, { width: s + 'px', height: s + 'px', margin: `-${s / 2}px 0 0 -${s / 2}px`, background: l ? '#F7F7F2' : 'transparent' });
      lab.textContent = l || '';
      lab.style.opacity = l ? 1 : 0;
      tickEl.style.opacity = l ? 0 : 1;
    });
    (function loop() {
      rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
      ang += ((x - lx) * 2 - ang) * 0.1; lx = x;
      ring.style.transform = `translate(${rx}px,${ry}px) rotate(${clamp(ang, -40, 40)}deg)`;
      lab.style.transform = `rotate(${-clamp(ang, -40, 40)}deg)`;
      dot.style.transform = `translate(${x}px,${y}px)`;
      requestAnimationFrame(loop);
    })();
  };

  // 6 — "window seat" page transitions
  GW.transitions = () => {
    if (GW._tx) return;
    GW._tx = 1;
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      const h = a.getAttribute('href');
      if (!/\.dc\.html/.test(h) || /^https?:/.test(h)) return;
      e.preventDefault();
      GW.go(h, a.dataset.route);
    }, true);
    if (sessionStorage.getItem('gw_tx') && !RM) {
      sessionStorage.removeItem('gw_tx');
      document.documentElement.style.background = C.n;
      const m = innerWidth < 700;
      document.body.animate([{ clipPath: m ? 'inset(24% 22% round 140px)' : 'inset(20% 39% round 220px)', filter: 'brightness(.6)' }, { clipPath: 'inset(0% 0% round 0px)', filter: 'brightness(1)' }], { duration: 900, easing: EASE });
    }
  };
  GW.go = (href, route) => {
    if (RM) { location.href = href; return; }
    sessionStorage.setItem('gw_tx', '1');
    const ov = document.createElement('div');
    Object.assign(ov.style, { position: 'fixed', inset: 0, zIndex: 10002, background: 'radial-gradient(80% 80% at 50% 40%, #1d4236, #0B1A15)', display: 'grid', placeItems: 'center' });
    ov.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:14px;color:#F7F7F2"><span style="font:400 44px/1 'Material Symbols Rounded';color:#B7DF62">flight</span><span style="font:500 12px/1 'JetBrains Mono',monospace;letter-spacing:.3em">${route || 'NOW BOARDING'}</span></div>`;
    document.body.append(ov);
    const m = innerWidth < 700;
    ov.animate([{ clipPath: m ? 'inset(48% 46% round 80px)' : 'inset(46% 48% round 120px)' }, { clipPath: m ? 'inset(24% 22% round 140px)' : 'inset(20% 39% round 220px)', offset: 0.55 }, { clipPath: 'inset(0% 0% round 0px)' }], { duration: 620, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = () => (location.href = href);
  };

  // 7 — parallax layers (clouds)
  GW.parallax = root => {
    const els = fresh(root, '[data-speed]');
    if (RM || !els.length) return;
    els.forEach(el => el.animate([{ marginLeft: '-2%' }, { marginLeft: '2%' }], { duration: 9000 + Math.random() * 6000, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }));
    GW.onScroll(() => {
      const vh = innerHeight;
      els.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -400 || r.top > vh + 400) return;
        el.style.translate = `0 ${(-(r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.speed)).toFixed(1)}px`;
      });
    });
  };

  // word splitting
  const split = (el, inner) => {
    const out = [];
    [...el.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(' '); return; }
          const s = document.createElement('span');
          s.textContent = w;
          if (inner) { const m = document.createElement('span'); Object.assign(m.style, { display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', paddingBottom: '.08em', marginBottom: '-.08em' }); s.style.display = 'inline-block'; m.append(s); frag.append(m); } else frag.append(s);
          out.push(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) {
        if (inner) { const m = document.createElement('span'); Object.assign(m.style, { display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', paddingBottom: '.08em', marginBottom: '-.08em' }); n.style.display = 'inline-block'; n.replaceWith(m); m.append(n); }
        out.push(n);
      }
    });
    return out;
  };
  // 8 — headline word-by-word (on load, 70ms stagger, 900ms)
  GW.wordIn = root => fresh(root, '[data-wordin]').forEach(el => {
    const ws = split(el, true);
    if (RM) return;
    ws.forEach((w, i) => w.animate([{ translate: '0 105%', rotate: '4deg' }, { translate: '0 0', rotate: '0deg' }], { duration: 950, delay: 80 + i * 75, easing: EASE, fill: 'backwards' }));
  });
  // 9 — scroll-linked word illumination
  GW.scrollWords = root => fresh(root, '[data-words]').forEach(el => {
    const ws = split(el, false);
    if (RM) return;
    GW.onScroll(() => {
      const r = el.getBoundingClientRect(), vh = innerHeight;
      const p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3));
      ws.forEach((w, i) => { const k = clamp(p * ws.length * 1.1 - i); w.style.opacity = (0.16 + 0.84 * k).toFixed(3); });
    });
  });

  // 10 — pinned horizontal scroll
  GW.hscroll = root => fresh(root, '[data-hscroll]').forEach(outer => {
    const pin = outer.querySelector('[data-hs-pin]'), track = outer.querySelector('[data-hs-track]'), bar = outer.querySelector('[data-hs-bar]'), count = outer.querySelector('[data-hs-count]');
    const items = [...track.querySelectorAll('[data-depth]')];
    let mode = '';
    const setup = () => {
      const mobile = innerWidth < 760 || RM;
      mode = mobile ? 'native' : 'pin';
      if (mobile) {
        outer.style.height = 'auto'; pin.style.position = 'relative'; pin.style.height = 'auto';
        track.style.transform = ''; track.style.overflowX = 'auto'; track.style.scrollSnapType = 'x mandatory';
      } else {
        track.style.overflowX = 'visible'; track.style.scrollSnapType = '';
        pin.style.position = 'sticky'; pin.style.height = '100vh';
        outer.style.height = (track.scrollWidth - innerWidth + innerHeight * 1.1) + 'px';
      }
    };
    setup();
    addEventListener('resize', setup);
    GW.onScroll(() => {
      if (mode !== 'pin') return;
      const r = outer.getBoundingClientRect();
      const max = track.scrollWidth - innerWidth;
      const p = clamp(-r.top / (r.height - innerHeight));
      track.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
      items.forEach(it => {
        const b = it.parentElement.getBoundingClientRect();
        const c = (b.left + b.width / 2 - innerWidth / 2) / innerWidth;
        it.style.transform = `translate3d(${(c * -60 * (+it.dataset.depth || 1)).toFixed(1)}px,0,0) scale(1.18)`;
      });
      if (bar) bar.style.transform = `scaleX(${p.toFixed(3)})`;
      if (count) count.textContent = String(Math.min(items.length, 1 + Math.round(p * (items.length - 1)))).padStart(2, '0');
    });
  });

  // 11 — polaroid scatter → grid
  GW.scatter = root => fresh(root, '[data-scatter]').forEach(g => {
    const kids = [...g.children];
    const seeds = kids.map((k, i) => ({ x: (+k.dataset.x || 0), y: (+k.dataset.y || 0), r: (+k.dataset.r || 0) }));
    if (RM) return;
    GW.onScroll(() => {
      const r = g.getBoundingClientRect(), vh = innerHeight;
      const p = clamp((vh - r.top) / (vh * 0.9));
      const e = 1 - Math.pow(1 - p, 3);
      kids.forEach((k, i) => {
        const s = seeds[i];
        k.style.translate = `${(s.x * (1 - e)).toFixed(1)}px ${(s.y * (1 - e)).toFixed(1)}px`;
        k.style.rotate = `${(s.r * (1 - e) + s.r * 0.12).toFixed(2)}deg`;
      });
    });
  });

  GW.bob = root => fresh(root, '[data-bob]').forEach(el => { if (!RM) el.animate([{ translate: '0 0' }, { translate: '0 -7px' }], { duration: 1800, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }); });

  // 12 — scroll-drawn flight path through the page
  GW.flightPath = container => {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    Object.assign(svg.style, { position: 'absolute', left: 0, top: 0, width: '100%', pointerEvents: 'none', zIndex: 6, overflow: 'visible' });
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
    const defs = mk('defs', {}), mask = mk('mask', { id: 'gwfpm', maskUnits: 'userSpaceOnUse' });
    const mpath = mk('path', { fill: 'none', stroke: '#fff', 'stroke-width': 10 });
    mask.append(mpath); defs.append(mask);
    const base = mk('path', { fill: 'none', stroke: '#86A94B', 'stroke-width': 1.5, 'stroke-dasharray': '2 9', opacity: 0.35, 'stroke-linecap': 'round' });
    const prog = mk('path', { fill: 'none', stroke: '#86A94B', 'stroke-width': 2, 'stroke-dasharray': '7 8', 'stroke-linecap': 'round', mask: 'url(#gwfpm)' });
    svg.append(defs, base, prog);
    const plane = document.createElement('div');
    plane.setAttribute('aria-hidden', 'true');
    Object.assign(plane.style, { position: 'absolute', left: 0, top: 0, width: '38px', height: '38px', margin: '-19px 0 0 -19px', borderRadius: '50%', background: '#B7DF62', color: '#17352D', display: 'grid', placeItems: 'center', zIndex: 7, pointerEvents: 'none', boxShadow: '0 0 0 6px rgba(183,223,98,.18), 0 8px 24px rgba(11,26,21,.3)', font: "400 22px/1 'Material Symbols Rounded'" });
    plane.textContent = 'flight';
    container.append(svg, plane);
    let total = 0, lut = [], cTop = 0;
    const build = () => {
      const W = container.clientWidth, H = container.scrollHeight;
      cTop = container.getBoundingClientRect().top + scrollY;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
      mask.setAttribute('x', 0); mask.setAttribute('y', 0); mask.setAttribute('width', W); mask.setAttribute('height', H);
      const secs = [...container.querySelectorAll('[data-fp]')];
      if (!secs.length) return;
      const m = W < 760 ? 12 : Math.max(26, W * 0.028);
      const y = s => s.getBoundingClientRect().top + scrollY - cTop;
      const h0 = secs[0];
      let cx = W * 0.5, cy = y(h0) + h0.offsetHeight - 40;
      let d = `M ${cx} ${cy}`;
      secs.slice(1).forEach((s, i) => {
        const top = y(s), bot = top + s.offsetHeight, x = i % 2 ? W - m : m;
        d += ` C ${cx} ${cy + 170}, ${x} ${top - 60}, ${x} ${top + 140} L ${x} ${Math.max(top + 160, bot - 200)}`;
        cx = x; cy = Math.max(top + 160, bot - 200);
      });
      [base, prog, mpath].forEach(p => p.setAttribute('d', d));
      total = prog.getTotalLength();
      mpath.setAttribute('stroke-dasharray', `${total} ${total}`);
      lut = [];
      for (let i = 0; i <= 600; i++) { const L = (i / 600) * total; lut.push([L, prog.getPointAtLength(L).y]); }
      update();
    };
    const update = () => {
      if (!total) return;
      if (RM) { mpath.setAttribute('stroke-dashoffset', 0); plane.style.display = 'none'; return; }
      const ty = scrollY - cTop + innerHeight * 0.62;
      let L = 0;
      for (let i = 0; i < lut.length; i++) { if (lut[i][1] > ty) break; L = lut[i][0]; }
      mpath.setAttribute('stroke-dashoffset', total - L);
      const p = prog.getPointAtLength(L), q = prog.getPointAtLength(Math.min(total, L + 3));
      const a = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI + 90;
      plane.style.opacity = L < 2 ? 0 : 1;
      plane.style.transform = `translate(${p.x}px,${p.y}px) rotate(${a.toFixed(1)}deg)`;
    };
    let t;
    new ResizeObserver(() => { clearTimeout(t); t = setTimeout(build, 120); }).observe(container);
    GW.onScroll(update);
    setTimeout(build, 300);
  };

  // 13 — intro preloader (≤1.5s, first visit only)
  GW.preloader = force => new Promise(res => {
    const seen = localStorage.getItem('gwt_intro_seen');
    if ((seen && !force) || RM) { res(); return; }
    localStorage.setItem('gwt_intro_seen', '1');
    const ov = document.createElement('div');
    Object.assign(ov.style, { position: 'fixed', inset: 0, zIndex: 10003, background: 'radial-gradient(120% 90% at 50% 100%, #1d4236, #0B1A15 70%)', display: 'grid', placeItems: 'center' });
    ov.innerHTML = `<div style="position:relative;width:min(560px,86vw)"><svg viewBox="0 0 560 260" style="width:100%;overflow:visible"><path id="gwpl" d="M10 240 C 150 236, 230 150, 300 120 S 470 40, 550 20" fill="none" stroke="#B7DF62" stroke-width="1.6" stroke-dasharray="5 7" opacity=".9"/><path id="gwplm" d="M10 240 C 150 236, 230 150, 300 120 S 470 40, 550 20" fill="none" stroke="#0B1A15" stroke-width="6"/><text id="gwpp" font-family="Material Symbols Rounded" font-size="30" fill="#F7F7F2" text-anchor="middle" dominant-baseline="central">flight</text></svg><div id="gwwm" style="position:absolute;left:0;right:0;top:56%;text-align:center;color:#F7F7F2"><div style="font:800 clamp(34px,7vw,58px)/1 Manrope,sans-serif;letter-spacing:.1em">GREENWAY</div><div style="margin-top:10px;font:500 12px/1 Manrope,sans-serif;letter-spacing:.62em;color:#B7DF62;padding-left:.62em">WORLD TOURS</div></div></div>`;
    document.body.append(ov);
    const path = ov.querySelector('#gwplm'), pp = ov.querySelector('#gwpp'), wm = ov.querySelector('#gwwm');
    const L = path.getTotalLength();
    path.style.strokeDasharray = `${L} ${L}`;
    wm.style.opacity = 0;
    const t0 = performance.now(), D = 900;
    (function f(now) {
      const k = clamp((now - t0) / D), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const p = path.getPointAtLength(e * L), q = path.getPointAtLength(Math.min(L, e * L + 2));
      path.style.strokeDashoffset = -e * L;
      pp.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI + 90})`);
      if (k < 1) requestAnimationFrame(f);
    })(t0);
    wm.animate([{ opacity: 0, translate: '0 14px', letterSpacing: '.3em' }, { opacity: 1, translate: '0 0', letterSpacing: '.1em' }], { duration: 600, delay: 450, easing: EASE, fill: 'forwards' });
    setTimeout(() => {
      res();
      ov.animate([{ clipPath: 'ellipse(150% 150% at 50% 50%)' }, { clipPath: 'ellipse(0% 0% at 50% 42%)' }], { duration: 520, easing: 'cubic-bezier(.7,0,.25,1)', fill: 'forwards' }).onfinish = () => ov.remove();
    }, 1000);
  });

  // 14 — land raster for globe + footer map
  const loadScript = src => new Promise((r, j) => { const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = j; document.head.appendChild(s); });
  GW.loadD3 = () => GW._d3P || (GW._d3P = (async () => {
    if (!window.d3) await loadScript('https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js');
    if (!window.topojson) await loadScript('https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js');
  })());
  GW.land = () => GW._landP || (GW._landP = (async () => {
    await GW.loadD3();
    const topo = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json')).json();
    const land = topojson.feature(topo, topo.objects.land);
    const W = 1440, H = 720, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    const proj = d3.geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]);
    ctx.beginPath(); d3.geoPath(proj, ctx)(land); ctx.fill();
    const data = ctx.getImageData(0, 0, W, H).data;
    return (lon, lat) => {
      const x = ((Math.floor((lon + 180) / 360 * W) % W) + W) % W, y = clamp(Math.floor((90 - lat) / 180 * H), 0, H - 1);
      return data[(y * W + x) * 4 + 3] > 100;
    };
  })());
  const vec = (lon, lat) => { const p = lat * DEG, l = lon * DEG; return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]; };
  const slerp = (a, b, t) => {
    const d = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1), om = Math.acos(d), s = Math.sin(om);
    if (s < 1e-6) return a;
    const k1 = Math.sin((1 - t) * om) / s, k2 = Math.sin(t * om) / s;
    return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
  };
  GW.DESTS = [
    { code: 'MLE', name: 'Maldives', lon: 73.51, lat: 4.18 },
    { code: 'DEL', name: 'India', lon: 77.21, lat: 28.61 },
    { code: 'DXB', name: 'Dubai', lon: 55.27, lat: 25.2 },
    { code: 'BKK', name: 'Thailand', lon: 100.5, lat: 13.75 },
    { code: 'SIN', name: 'Singapore', lon: 103.82, lat: 1.35 },
    { code: 'LHR', name: 'London', lon: -0.12, lat: 51.5 },
    { code: 'FRA', name: 'Frankfurt', lon: 8.68, lat: 50.11 },
    { code: 'NRT', name: 'Tokyo', lon: 139.7, lat: 35.68 }
  ];
  const HOME = [79.86, 6.93];
  const iconsReady = () => document.fonts && document.fonts.check('18px "Material Symbols Rounded"');

  // 15 — hero globe (canvas stand-in for the R3F globe)
  GW.globe = (canvas, o = {}) => {
    if (!canvas || canvas.__gw) return; canvas.__gw = 1;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0, dots = [];
    const size = () => { const r = canvas.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; cx = W / 2; cy = H / 2; R = Math.min(W, H) * (o.scale || 0.4); if (RM) draw(0); };
    new ResizeObserver(size).observe(canvas);
    const mobile = o.mobile;
    const dests = (o.dests || GW.DESTS).slice(0, mobile ? 4 : 8);
    const home = vec(...HOME);
    const arcs = dests.map((d, i) => { const b = vec(d.lon, d.lat); const om = Math.acos(clamp(home[0] * b[0] + home[1] * b[1] + home[2] * b[2], -1, 1)); return { ...d, b, h: 0.06 + 0.32 * om / Math.PI, off: i / dests.length }; });
    let mx = 0, my = 0, tmx = 0, tmy = 0, drag = 0, vel = 0, dragging = false, lastX = 0;
    const host = canvas.parentElement;
    host.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); tmx = (e.clientX - r.left) / r.width - 0.5; tmy = (e.clientY - r.top) / r.height - 0.5; if (dragging) { vel = (e.clientX - lastX) * 0.25; drag -= vel; lastX = e.clientX; } });
    host.addEventListener('pointerleave', () => { tmx = tmy = 0; });
    canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointerup', () => (dragging = false));
    function draw(now) {
      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
      if (!dragging) { drag -= vel; vel *= 0.94; }
      const lam = (o.center ? o.center[0] : 70) + (RM ? 0 : Math.sin(now * 0.00009) * 16) + drag + mx * 14;
      const phi = (o.center ? o.center[1] : 16) - my * 12;
      const cl = Math.cos(lam * DEG), sl = Math.sin(lam * DEG), cp = Math.cos(phi * DEG), sp = Math.sin(phi * DEG);
      const P = (v, h = 0) => { const x1 = v[0] * cl + v[1] * sl, y1 = -v[0] * sl + v[1] * cl, z1 = v[2]; const x2 = x1 * cp + z1 * sp, z2 = -x1 * sp + z1 * cp; const k = R * (1 + h); return { x: cx + y1 * k, y: cy - z2 * k, d: x2, vis: x2 > 0 || (y1 * y1 + z2 * z2) * (1 + h) * (1 + h) > 1.0 }; };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      let g = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.4);
      g.addColorStop(0, 'rgba(183,223,98,.22)'); g.addColorStop(0.4, 'rgba(31,111,120,.10)'); g.addColorStop(1, 'rgba(183,223,98,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.4, 0, 7); ctx.fill();
      g = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.1, cx, cy, R);
      g.addColorStop(0, '#24503f'); g.addColorStop(1, '#0a1a14');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(183,223,98,.35)'; ctx.lineWidth = 1; ctx.stroke();
      const ds = Math.max(1.3, R / 150);
      ctx.fillStyle = '#B7DF62';
      for (let i = 0; i < dots.length; i++) { const p = P(dots[i]); if (p.d > 0.02) { ctx.globalAlpha = 0.18 + 0.8 * p.d; ctx.fillRect(p.x - ds / 2, p.y - ds / 2, ds, ds); } }
      ctx.globalAlpha = 1;
      const T = now / 1000, cyc = mobile ? 6.5 : 5.2;
      ctx.font = '500 10px "JetBrains Mono", monospace';
      arcs.forEach(a => {
        const at = s => P(slerp(home, a.b, s), a.h * Math.sin(Math.PI * s));
        ctx.beginPath(); let on = false;
        for (let i = 0; i <= 48; i++) { const p = at(i / 48); if (!p.vis) { on = false; continue; } on ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); on = true; }
        ctx.strokeStyle = 'rgba(183,223,98,.18)'; ctx.lineWidth = 1; ctx.stroke();
        const t = RM ? 1.05 : ((T / cyc + a.off) % 1) * 1.4;
        const head = Math.min(t, 1), tail = Math.max(0, head - 0.5);
        const fade = t > 1 ? 1 - (t - 1) / 0.4 : 1;
        ctx.fillStyle = '#B7DF62';
        for (let s = tail; s <= head; s += 0.016) { const p = at(s); if (!p.vis) continue; ctx.globalAlpha = clamp(((s - tail) / (head - tail + 1e-6)) * fade); ctx.beginPath(); ctx.arc(p.x, p.y, 1.5, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
        if (t < 1 && !RM) {
          const p = at(head), q = at(Math.min(1, head + 0.012));
          if (p.vis) {
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2);
            ctx.fillStyle = '#F7F7F2'; ctx.shadowColor = 'rgba(183,223,98,.8)'; ctx.shadowBlur = 10;
            if (iconsReady()) { ctx.font = `${mobile ? 16 : 20}px "Material Symbols Rounded"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('flight', 0, 0); }
            else { ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.fill(); }
            ctx.restore();
          }
        }
        const pb = P(a.b);
        if (pb.d > 0.05) {
          const lit = t > 0.95 && t < 1.4;
          ctx.fillStyle = lit ? '#F2A541' : 'rgba(247,247,242,.7)';
          ctx.beginPath(); ctx.arc(pb.x, pb.y, lit ? 3.2 : 2.2, 0, 7); ctx.fill();
          ctx.globalAlpha = 0.25 + 0.75 * pb.d; ctx.fillStyle = '#F7F7F2'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '500 10px "JetBrains Mono", monospace';
          ctx.fillText(a.code, pb.x + 7, pb.y); ctx.globalAlpha = 1;
        }
      });
      const ph = P(home);
      if (ph.d > 0) {
        const k = RM ? 0.5 : (now / 1600) % 1;
        for (let j = 0; j < 2; j++) { const kk = (k + j * 0.5) % 1; ctx.strokeStyle = `rgba(242,165,65,${(1 - kk) * 0.8})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(ph.x, ph.y, 4 + kk * 22, 0, 7); ctx.stroke(); }
        ctx.fillStyle = '#F2A541'; ctx.beginPath(); ctx.arc(ph.x, ph.y, 4.5, 0, 7); ctx.fill();
        ctx.fillStyle = '#F7F7F2'; ctx.font = '600 11px "JetBrains Mono", monospace'; ctx.textAlign = 'left';
        ctx.fillText('CMB · SRI LANKA', ph.x + 12, ph.y + 16);
      }
    }
    let vis = true;
    new IntersectionObserver(es => (vis = es[0].isIntersecting)).observe(canvas);
    GW.globeDots(mobile ? 2.4 : 1.6).then(d => { dots = d; if (RM) draw(0); }).catch(() => {});
    size();
    if (RM) { draw(0); return; }
    (function loop(now) { if (vis) draw(now); requestAnimationFrame(loop); })(performance.now());
  };
  GW.globeDots = async step => {
    const isLand = await GW.land(), out = [];
    for (let lat = -56; lat <= 78; lat += step) { const cl = Math.cos(lat * DEG), ls = step / Math.max(cl, 0.2); for (let lon = -180; lon < 180; lon += ls) if (isLand(lon, lat)) out.push(vec(lon, lat)); }
    return out;
  };

  // 16 — footer dotted world map with flight routes
  GW.worldMap = async (canvas, o = {}) => {
    if (!canvas || canvas.__gw) return; canvas.__gw = 1;
    const isLand = await GW.land().catch(() => null);
    if (!isLand) return;
    const ctx = canvas.getContext('2d');
    let W, H, dpr, pts = [];
    const lon0 = -20, lon1 = 160, lat0 = 62, lat1 = -40;
    const XY = (lon, lat) => [(lon - lon0) / (lon1 - lon0) * W, (lat0 - lat) / (lat0 - lat1) * H];
    const size = () => {
      const r = canvas.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr;
      pts = []; const step = Math.max(6, W / 170);
      for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) { const lon = lon0 + x / W * (lon1 - lon0), lat = lat0 - y / H * (lat0 - lat1); if (isLand(lon, lat)) pts.push([x, y]); }
      draw(0);
    };
    const draw = now => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(183,223,98,.16)';
      pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 1.3, 0, 7); ctx.fill(); });
      const [hx, hy] = XY(...HOME);
      ctx.setLineDash([3, 6]); ctx.lineDashOffset = -(now / 40) % 9; ctx.lineWidth = 1.2;
      GW.DESTS.forEach(d => {
        const [x, y] = XY(d.lon, d.lat);
        const mx = (hx + x) / 2, my = (hy + y) / 2 - Math.hypot(x - hx, y - hy) * 0.25;
        ctx.strokeStyle = 'rgba(183,223,98,.45)'; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(mx, my, x, y); ctx.stroke();
        ctx.fillStyle = 'rgba(247,247,242,.6)'; ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill();
      });
      ctx.setLineDash([]);
      ctx.fillStyle = '#F2A541'; ctx.beginPath(); ctx.arc(hx, hy, 4, 0, 7); ctx.fill();
    };
    new ResizeObserver(size).observe(canvas);
    let vis = false;
    new IntersectionObserver(es => (vis = es[0].isIntersecting)).observe(canvas);
    if (!RM) (function loop(now) { if (vis) draw(now); requestAnimationFrame(loop); })(0);
  };

  // 17 — plane fly-across (final CTA)
  GW.flyAcross = sec => {
    if (!sec || sec.__gwf) return; sec.__gwf = 1;
    const pl = sec.querySelector('[data-fly]'), trail = sec.querySelector('[data-fly-trail]');
    if (!pl || RM) return;
    pl.style.opacity = 0;
    io([sec], () => {
      const W = sec.clientWidth, H = sec.clientHeight;
      const d = `M ${-120} ${H * 0.78} C ${W * 0.3} ${H * 0.72}, ${W * 0.55} ${H * 0.18}, ${W + 160} ${H * 0.08}`;
      pl.style.offsetPath = `path('${d}')`; pl.style.offsetRotate = 'auto 90deg'; pl.style.opacity = 1;
      if (trail) { trail.setAttribute('viewBox', `0 0 ${W} ${H}`); const p = trail.querySelector('path'); p.setAttribute('d', d); const L = p.getTotalLength(); p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 2600, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' }); p.style.strokeDasharray = `${L}`; }
      pl.animate([{ offsetDistance: '0%' }, { offsetDistance: '100%' }], { duration: 2600, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
    }, { threshold: 0.35 });
  };

  // 18 — Sri Lanka itinerary route map (synced to day-by-day timeline)
  GW.routeMap = (svg, stops) => {
    const NS = 'http://www.w3.org/2000/svg', W = 400, H = 620;
    const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.append(e); return e; };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const api = { day: 0, ready: false, set: n => { api.day = n; if (api.ready) go(n); } };
    let route, prog, plane, pins = [], lens = [], total = 0, cur = 0, raf;
    const place = Lx => {
      prog.setAttribute('stroke-dashoffset', total - Lx);
      const p = route.getPointAtLength(Lx), q = route.getPointAtLength(Math.min(total, Lx + 2));
      plane.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI + 90})`);
    };
    const go = n => {
      const idx = stops.reduce((m, s, i) => (s.day <= n ? i : m), 0);
      const target = lens[idx] || 0, from = cur, t0 = performance.now(), D = RM ? 0 : 900;
      cancelAnimationFrame(raf);
      const f = now => { const k = D ? clamp((now - t0) / D) : 1, e = 1 - Math.pow(1 - k, 3); cur = from + (target - from) * e; place(cur); if (k < 1) raf = requestAnimationFrame(f); };
      raf = requestAnimationFrame(f);
      pins.forEach((g, i) => {
        const on = stops[i].day <= n, was = g.__on;
        g.__on = on;
        g.style.opacity = on ? 1 : 0.0;
        if (on && !was && !RM) g.animate([{ translate: '0 -28px', opacity: 0 }, { translate: '0 3px', opacity: 1, offset: 0.7 }, { translate: '0 0', opacity: 1 }], { duration: 600, delay: D * 0.6, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' });
        const active = stops[i].day === n;
        g.querySelector('circle').setAttribute('r', active ? 8 : 5.5);
        g.querySelector('circle').setAttribute('fill', active ? '#F2A541' : '#17352D');
      });
    };
    (async () => {
      await GW.loadD3();
      const topo = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json')).json();
      const lk = topojson.feature(topo, topo.objects.countries).features.find(f => +f.id === 144);
      const proj = d3.geoMercator().fitExtent([[40, 24], [W - 40, H - 24]], lk);
      const gp = d3.geoPath(proj);
      const grid = mk('g', { stroke: '#1F6F78', 'stroke-opacity': 0.14, 'stroke-width': 1 }, svg);
      for (let lo = 79.5; lo <= 82; lo += 0.5) mk('path', { d: gp({ type: 'LineString', coordinates: [[lo, 5.7], [lo, 10]] }), fill: 'none' }, grid);
      for (let la = 6; la <= 10; la += 0.5) mk('path', { d: gp({ type: 'LineString', coordinates: [[79.3, la], [82.2, la]] }), fill: 'none' }, grid);
      [14, 8].forEach((sw, i) => mk('path', { d: gp(lk), fill: 'none', stroke: '#1F6F78', 'stroke-opacity': 0.08 + i * 0.06, 'stroke-width': sw, 'stroke-linejoin': 'round' }, svg));
      mk('path', { d: gp(lk), fill: '#F7F7F2', stroke: '#17352D', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, svg);
      const pts = stops.map(s => proj([s.lon, s.lat]));
      const d = d3.line().curve(d3.curveCatmullRom.alpha(0.5))(pts);
      route = mk('path', { d, fill: 'none', stroke: '#17352D', 'stroke-opacity': 0.3, 'stroke-width': 1.5, 'stroke-dasharray': '3 6' }, svg);
      prog = mk('path', { d, fill: 'none', stroke: '#1F6F78', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, svg);
      total = route.getTotalLength();
      prog.setAttribute('stroke-dasharray', `${total} ${total}`);
      const samp = []; for (let i = 0; i <= 800; i++) { const L = i / 800 * total, p = route.getPointAtLength(L); samp.push([L, p.x, p.y]); }
      lens = pts.map(([x, y]) => samp.reduce((b, s) => ((s[1] - x) ** 2 + (s[2] - y) ** 2 < b[1] ? [s[0], (s[1] - x) ** 2 + (s[2] - y) ** 2] : b), [0, 1e9])[0]);
      pins = stops.map((s, i) => {
        const [x, y] = pts[i];
        const g = mk('g', { transform: `translate(${x} ${y})` }, svg);
        g.style.opacity = 0;
        mk('circle', { r: 5.5, fill: '#17352D', stroke: '#F7F7F2', 'stroke-width': 2 }, g);
        if (s.label !== false) {
          const left = s.side === 'l';
          const t = mk('text', { x: left ? -12 : 12, y: 4, 'text-anchor': left ? 'end' : 'start', 'font-family': 'JetBrains Mono, monospace', 'font-size': 11, 'font-weight': 600, fill: '#17352D', 'letter-spacing': '.06em' }, g);
          t.textContent = s.name.toUpperCase();
          const dd = mk('text', { x: left ? -12 : 12, y: 17, 'text-anchor': left ? 'end' : 'start', 'font-family': 'JetBrains Mono, monospace', 'font-size': 9.5, fill: '#1F6F78', 'letter-spacing': '.12em' }, g);
          dd.textContent = 'DAY ' + String(s.day).padStart(2, '0');
        }
        return g;
      });
      plane = mk('text', { 'font-family': 'Material Symbols Rounded', 'font-size': 26, fill: '#17352D', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg);
      plane.textContent = 'flight';
      api.ready = true;
      go(api.day);
    })().catch(() => {});
    return api;
  };

  GW.init = (root, o = {}) => {
    root = root || document;
    GW.reveals(root); GW.stamps(root); GW.flaps(root); GW.magnetic(root); GW.parallax(root);
    GW.scrollWords(root); GW.hscroll(root); GW.scatter(root); GW.bob(root);
    if (o.cursor !== false) GW.cursor();
    GW.transitions();
  };
})();
