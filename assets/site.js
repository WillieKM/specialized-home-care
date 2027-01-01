(() => {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');
  if (calm) root.classList.add('still');
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => t * t * (3 - 2 * t);

  // Phones: the menu button.
  const head = document.querySelector('.top'), menu = head.querySelector('.menu');
  const setMenu = (open) => { head.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => setMenu(!head.classList.contains('open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && head.classList.contains('open')) { setMenu(false); menu.focus(); } });
  document.addEventListener('click', (e) => { if (!head.contains(e.target)) setMenu(false); });

  // Homepage: scrolling opens the front door, then walks through it.
  const scene = document.querySelector('.door-scene');
  if (scene && !calm) {
    const stage = scene.querySelector('.stage');
    const inside = scene.querySelector('.inside');
    const text = scene.querySelector('.inside-text');
    const welcome = scene.querySelector('.welcome');
    const frame = scene.querySelector('.frame');
    const leaf = scene.querySelector('.leaf');
    const porch = scene.querySelector('.porch'), room = scene.querySelector('.room');
    let ajar = 0, queued = false, box;
    const measure = () => {
      const s = getComputedStyle(frame);
      frame.style.cssText = '';
      box = { w: parseFloat(s.width), h: parseFloat(s.height), r: parseFloat(s.right), b: parseFloat(s.bottom), W: stage.clientWidth, H: stage.clientHeight };
    };
    const draw = () => {
      queued = false;
      const p = clamp((parseFloat(getComputedStyle(stage).top) - scene.getBoundingClientRect().top) / (scene.offsetHeight - box.H));
      const open = ease(clamp(p / .36));
      const walk = ease(clamp((p - .32) / .48));
      const l = (box.W - box.r - box.w) * (1 - walk), r = box.r * (1 - walk), b = box.b * (1 - walk), t = (box.H - box.h - box.b) * (1 - walk);
      inside.style.clipPath = `inset(${t}px ${r}px ${b}px ${l}px)`;
      frame.style.cssText = room.style.cssText = `right:${r}px;bottom:${b}px;width:${box.W - l - r}px;height:${box.H - t - b}px`;
      // The real living room shows through the doorway, then gives way to the table.
      room.style.opacity = 1 - clamp((walk - .12) / .38);
      frame.style.opacity = walk > .98 ? 0 : 1;
      porch.style.opacity = 1 - clamp(walk / .16);
      leaf.style.transform = `rotateY(${ajar + (86 - ajar) * open}deg)`;
      leaf.style.filter = `brightness(${1 - .3 * open})`;
      leaf.style.opacity = 1 - clamp((walk - .02) / .14);
      leaf.style.visibility = walk > .16 ? 'hidden' : '';
      welcome.style.opacity = 1 - clamp((p - .2) / .14);
      welcome.style.visibility = p > .34 ? 'hidden' : '';
      text.style.opacity = clamp((walk - .75) / .25);
      inside.style.setProperty('--veil', clamp((walk - .5) / .45));
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    measure(); draw();
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', () => { measure(); queue(); });
    // One small nudge on arrival, so the door reads as something that opens.
    const start = performance.now() + 700;
    const nudge = (now) => { const k = clamp((now - start) / 1300); ajar = 30 * (1 - Math.pow(1 - k, 3)); draw(); if (k < 1) requestAnimationFrame(nudge); };
    requestAnimationFrame(nudge);
    leaf.addEventListener('click', () => scrollTo({ top: scene.offsetTop + (scene.offsetHeight - box.H) * .85, behavior: 'smooth' }));
  }

  // A day at home: photo and light follow the part of the day being read.
  const day = document.querySelector('.day');
  if (day) {
    const photos = [...day.querySelectorAll('.day-photos img')];
    const steps = [...day.querySelectorAll('.times section')];
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const i = steps.indexOf(e.target);
      day.dataset.now = i;
      photos.forEach((im, n) => im.classList.toggle('on', n === i));
    }), { rootMargin: '-48% 0px -51% 0px' });
    steps.forEach((s) => io.observe(s));
  }

  // Photos drift slightly inside their frame as they pass.
  const drift = [...document.querySelectorAll('.wide > img, .scene .photo img')];

  if (!calm && drift.length) {
    let queued = false;
    const draw = () => {
      queued = false;
      const H = innerHeight;
      drift.forEach((im) => {
        const r = im.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > H) return;
        im.style.transform = innerWidth <= 760 ? '' : im.closest('.scene') ? `scale(${1 + .1 * clamp(r.top / H)})` : `translate3d(0,${-r.top * .05}px,0)`;
      });
    };
    draw();
    addEventListener('resize', draw);
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
  }

  // Our story: each home's doors open when you reach them.
  const doorIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('open'); doorIO.unobserve(e.target); } }), { threshold: .6 });
  document.querySelectorAll('.doors').forEach((d) => doorIO.observe(d));

  document.querySelectorAll('.print').forEach((b) => b.addEventListener('click', () => print()));

  // Visit: the sentence is the text message. Nothing is sent or stored by this site.
  const form = document.querySelector('.note form');
  if (form) {
    const note = document.querySelector('.note'), send = form.querySelector('.send'), mail = form.querySelector('.mail'), copy = form.querySelector('.copy');
    const compose = () => {
      const d = new FormData(form), name = (d.get('name') || '').trim();
      const msg = `Hello${name ? `, I'm ${name}` : ''}. I'd like to visit Specialized Home Care for ${d.get('who')}. A ${d.get('day')} ${d.get('time')} works best. When could I come by?`;
      note.dataset.time = d.get('time');
      send.href = `sms:+12533441889?&body=${encodeURIComponent(msg)}`;
      mail.href = `mailto:1824specializedservices@gmail.com?subject=${encodeURIComponent('Visiting Specialized Home Care')}&body=${encodeURIComponent(msg)}`;
      copy.textContent = 'Copy message';
      return msg;
    };
    form.addEventListener('input', compose);
    form.addEventListener('submit', (e) => { e.preventDefault(); location.href = send.href; });
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(compose()); copy.textContent = 'Message copied'; }
      catch { copy.textContent = 'Copying is blocked here. Please call.'; }
    });
    compose();
  }
})();
