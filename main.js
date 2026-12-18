(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = document.querySelector('section.page');

  // background: a slowly turning 3D network of medical devices; packets flow along the links,
  // and some malicious packets are caught by the detector before they reach their target
  const cv = document.querySelector('canvas.mesh');
  const still = true; // static background: drawn once, no motion
  if (cv && cv.getContext) {
    const ctx = cv.getContext('2d');
    const C = { rose: '232,106,160', lav: '169,139,224', wine: '184,50,110', plum: '122,63,168', teal: '58,170,160' };
    const cols = [C.rose, C.lav, C.wine];
    let W, H, R, nodes = [], links = [], packets = [], bursts = [], t = 0, last = 0;
    let rotY = 0, tiltX = -.18, mx = 0, my = 0, tmx = 0, tmy = 0, scrollT = 0;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const rnd = (a, b) => a + Math.random() * (b - a);
    const size = () => {
      W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.max(W, H) * .5;
      const n = Math.round(Math.min(90, Math.max(34, W * H / 17000)));
      nodes = Array.from({ length: n }, (_, i) => {
        const hub = i < 6;
        return { x: rnd(-1, 1), y: rnd(-.8, .8), z: rnd(-1, 1), hub, r: hub ? 3.4 : rnd(1.3, 2.6), c: hub ? C.wine : cols[Math.random() * 3 | 0], ph: rnd(0, 6.28), sx: 0, sy: 0, s: 1, a: 1 };
      });
      links = [];
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        if (d < (a.hub || b.hub ? .62 : .44)) links.push({ a, b, d });
      }
    };
    const project = () => {
      const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(tiltX), sx = Math.sin(tiltX);
      for (const p of nodes) {
        const x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;
        const y1 = p.y * cx - z1 * sx, z2 = p.y * sx + z1 * cx;
        const f = 2.6 / (2.6 + z2);
        p.sx = W / 2 + x1 * R * f; p.sy = H / 2 + y1 * R * f - scrollT; p.s = f; p.a = Math.max(.15, Math.min(1, (1.6 - z2) / 1.9));
      }
    };
    const spawn = () => {
      if (!links.length || packets.length > 18) return;
      const l = links[Math.random() * links.length | 0], bad = Math.random() < .22;
      const fwd = Math.random() < .5;
      packets.push({ a: fwd ? l.a : l.b, b: fwd ? l.b : l.a, t: 0, v: rnd(.006, .012), bad, stop: bad ? rnd(.45, .75) : 2, trail: [] });
    };
    const ring = (x, y, s, col, life, grow) => bursts.push({ x, y, s, col, t: 0, life, grow });
    const hex = (x, y, r) => { ctx.beginPath(); for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + k * Math.PI / 3; ctx[k ? 'lineTo' : 'moveTo'](x + r * Math.cos(an), y + r * Math.sin(an)); } ctx.closePath(); };
    const frame = now => {
      const dt = Math.min(50, now - last || 16) / 16.7; last = now; t += dt;
      mx += (tmx - mx) * .04; my += (tmy - my) * .04;
      if (!still) rotY += .0009 * dt; tiltX = -.18 + my * .12; const yaw = rotY + mx * .25; const keep = rotY; rotY = yaw;
      scrollT += ((scrollY * .08) - scrollT) * .1;
      project(); rotY = keep;
      ctx.clearRect(0, 0, W, H);
      // links, drawn back to front with depth fading
      ctx.lineWidth = 1;
      for (const l of links) {
        const a = l.a, b = l.b, al = Math.min(a.a, b.a) * .5 * (1 - l.d / .7);
        if (al <= .01) continue;
        ctx.strokeStyle = `rgba(${a.c},${al})`; ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
      }
      // pointer halo: nearby links light up
      if (tmx || tmy) {
        const px = (tmx + 1) * W / 2, py = (tmy + 1) * H / 2;
        for (const p of nodes) { const d = Math.hypot(p.sx - px, p.sy - py); if (d < 140) { ctx.strokeStyle = `rgba(${C.plum},${(1 - d / 140) * .35})`; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p.sx, p.sy); ctx.stroke(); } }
      }
      // nodes, with a soft heartbeat on the hubs
      for (const p of nodes) {
        const beat = p.hub ? 1 + .35 * Math.max(0, Math.sin(t * .06 + p.ph)) ** 8 : 1, r = p.r * p.s * beat;
        if (p.hub) { const g = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, r * 6); g.addColorStop(0, `rgba(${p.c},${.28 * p.a})`); g.addColorStop(1, `rgba(${p.c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 6, 0, 7); ctx.fill(); }
        ctx.fillStyle = `rgba(${p.c},${.8 * p.a})`; ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, 7); ctx.fill();
      }
      // packets with comet trails; malicious ones are intercepted by a hexagonal shield
      if (!still && Math.random() < .06 * dt) spawn();
      packets = packets.filter(k => {
        k.t += k.v * dt;
        const x = k.a.sx + (k.b.sx - k.a.sx) * k.t, y = k.a.sy + (k.b.sy - k.a.sy) * k.t, col = k.bad ? C.wine : C.teal;
        k.trail.push([x, y]); if (k.trail.length > 14) k.trail.shift();
        for (let i = 1; i < k.trail.length; i++) { ctx.strokeStyle = `rgba(${col},${i / k.trail.length * .55})`; ctx.lineWidth = 2.2 * i / k.trail.length; ctx.beginPath(); ctx.moveTo(k.trail[i - 1][0], k.trail[i - 1][1]); ctx.lineTo(k.trail[i][0], k.trail[i][1]); ctx.stroke(); }
        ctx.fillStyle = `rgba(${col},.95)`; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
        if (k.t >= k.stop) { ring(x, y, 3, C.wine, 60, 1.1); bursts.push({ x, y, shield: true, t: 0, life: 70 }); return false; }
        if (k.t >= 1) { ring(k.b.sx, k.b.sy, 2, C.teal, 34, .7); return false; }
        return true;
      });
      ctx.lineWidth = 1.4;
      bursts = bursts.filter(b => {
        b.t += dt; const q = b.t / b.life; if (q >= 1) return false;
        if (b.shield) { const r = 7 + 5 * Math.min(1, q * 3); ctx.strokeStyle = `rgba(${C.plum},${(1 - q) * .8})`; hex(b.x, b.y, r); ctx.stroke(); ctx.fillStyle = `rgba(${C.lav},${(1 - q) * .15})`; ctx.fill(); }
        else { ctx.strokeStyle = `rgba(${b.col},${(1 - q) * .7})`; ctx.beginPath(); ctx.arc(b.x, b.y, b.s + q * 26 * b.grow, 0, 7); ctx.stroke(); }
        return true;
      });
      if (!reduce && !still) requestAnimationFrame(frame);
    };
    size();
    addEventListener('resize', () => { size(); if (reduce || still) frame(performance.now()); });
    if (!still) addEventListener('pointermove', e => { tmx = e.clientX / innerWidth * 2 - 1; tmy = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    document.addEventListener('pointerleave', () => { tmx = 0; tmy = 0; });
    requestAnimationFrame(frame);
  }

  const nav = document.querySelector('nav.tabs .links'), mark = document.querySelector('.nav-mark');
  if (nav && mark) {
    const active = () => nav.querySelector('a[aria-current="page"]');
    const place = a => {
      if (!a) { mark.style.opacity = '0'; return; }
      mark.style.left = a.offsetLeft + 'px'; mark.style.width = a.offsetWidth + 'px'; mark.style.opacity = '1';
    };
    mark.style.transition = 'none'; place(active()); void mark.offsetWidth; mark.style.transition = '';
    nav.querySelectorAll('a').forEach(a => a.addEventListener('mouseenter', () => place(a)));
    nav.addEventListener('mouseleave', () => place(active()));
    addEventListener('resize', () => place(active()));
    if (document.fonts) document.fonts.ready.then(() => place(active()));
  }

  const tabs = document.querySelector('nav.tabs'), sentinel = document.querySelector('.sentinel');
  if (tabs && sentinel && 'IntersectionObserver' in window) {
    const links = tabs.querySelector('.links'), inner = tabs.querySelector('.tabs-in');
    const shift = () => links.style.setProperty('--shift', Math.max(0, (inner.clientWidth - 40 - links.offsetWidth) / 2 - 60) + 'px');
    shift(); addEventListener('resize', shift);
    if (document.fonts) document.fonts.ready.then(shift);
    new IntersectionObserver(([e]) => tabs.classList.toggle('stuck', !e.isIntersecting)).observe(sentinel);
  }

  if (page && !reduce) {
    const items = [];
    [...page.children].forEach(c => {
      if (c.classList.contains('portrait')) return;
      if (c.matches('ol.papers')) items.push(...c.children); else items.push(c);
    });
    items.forEach((el, i) => { el.classList.add('st'); el.style.setProperty('--i', Math.min(i, 14)); });
    page.classList.add('enter');
    document.querySelectorAll('a[href$=".html"]').forEach(a => {
      if (a.target || a.origin !== location.origin) return;
      a.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || a.pathname === location.pathname) return;
        e.preventDefault(); page.classList.add('leave'); setTimeout(() => { location.href = a.href; }, 200);
      });
    });
    addEventListener('pageshow', e => { if (e.persisted) page.classList.remove('leave'); });
  }

  document.querySelectorAll('.toggle').forEach(b => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') === 'true';
    b.setAttribute('aria-expanded', String(!open));
    b.nextElementSibling.classList.toggle('open', !open);
  }));

  const papers = document.querySelector('ol.papers');
  document.querySelectorAll('.kw').forEach(k => {
    const enter = () => {
      const ns = k.dataset.papers.split(' ').filter(Boolean);
      if (!ns.length || !papers) return;
      papers.classList.add('focus');
      papers.querySelectorAll('li').forEach(li => li.classList.toggle('lit', ns.includes(li.dataset.n)));
    };
    const leave = () => { if (!papers) return; papers.classList.remove('focus'); papers.querySelectorAll('li.lit').forEach(li => li.classList.remove('lit')); };
    k.addEventListener('mouseenter', enter); k.addEventListener('focus', enter);
    k.addEventListener('mouseleave', leave); k.addEventListener('blur', leave);
  });

  const bar = document.querySelector('.readbar');
  if (bar) {
    const progress = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (h > 40 ? Math.min(1, scrollY / h) : 0) + ')'; };
    addEventListener('scroll', progress, { passive: true }); addEventListener('resize', progress); progress();
  }
})();
