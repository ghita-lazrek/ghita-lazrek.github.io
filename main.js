(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = document.querySelector('section.page');

  // background: a slowly drifting network of connected devices, with data packets
  const cv = document.querySelector('canvas.mesh');
  if (cv && cv.getContext) {
    const ctx = cv.getContext('2d');
    const cols = ['232,106,160', '169,139,224', '184,50,110'];
    let W, H, nodes = [], packets = [], dpr = Math.min(devicePixelRatio || 1, 2);
    const size = () => {
      W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, W * H / 22000));
      nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, r: 1.6 + Math.random() * 2.4, c: cols[Math.random() * 3 | 0] }));
    };
    const D = 150;
    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      for (const p of nodes) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < D) { ctx.strokeStyle = `rgba(${a.c},${(1 - d / D) * .35})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (!reduce && Math.random() < .0009 && packets.length < 14) packets.push({ a, b, t: 0 }); }
      }
      for (const p of nodes) { ctx.fillStyle = `rgba(${p.c},.75)`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      packets = packets.filter(k => (k.t += .015) < 1);
      for (const k of packets) { const x = k.a.x + (k.b.x - k.a.x) * k.t, y = k.a.y + (k.b.y - k.a.y) * k.t;
        ctx.fillStyle = 'rgba(184,50,110,.9)'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); }
      if (!reduce) requestAnimationFrame(frame);
    };
    size(); addEventListener('resize', () => { size(); if (reduce) frame(); }); frame();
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
