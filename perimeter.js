/* Le périmètre : un champ de points qui grossissent là où passe l'enceinte.
   Aucune ligne n'est tracée, la forme naît de la taille des points. */
function createPerimeter(canvas, core, onStopped) {
  const ctx = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const COLORS = { idle: '#3a5a62', wall: '#ffb938', hit: '#fff4dc', intruder: '#e8f0ee' };
  const CLOSE_MS = 1300;
  const pointer = { x: 0, y: 0, force: 0, target: 0 };
  let w = 0, h = 0, gap = 20, box = null;
  let intruders = [], impacts = [];
  let raf = 0, last = 0, born = 0, nextAuto = 0, visible = true;

  function measure() {
    const c = canvas.getBoundingClientRect();
    const r = core.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = c.width; h = c.height;
    gap = w < 700 ? 14 : 19;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    box = {
      x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2,
      hw: r.width / 2, hh: r.height / 2, r: w < 700 ? 36 : 72,
    };
  }

  // Distance signée au rectangle arrondi : négative dedans, positive dehors.
  function distance(x, y) {
    const qx = Math.abs(x - box.x) - box.hw + box.r;
    const qy = Math.abs(y - box.y) - box.hh + box.r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - box.r;
  }

  function launch(x, y) {
    if (still.matches || !box || intruders.length > 12) return;
    if (x === undefined) {
      const side = Math.floor(Math.random() * 4);
      x = side === 0 ? -10 : side === 1 ? w + 10 : Math.random() * w;
      y = side === 2 ? -10 : side === 3 ? h + 10 : Math.random() * h;
    }
    if (distance(x, y) < 30) return;
    intruders.push({
      x, y,
      tx: box.x + (Math.random() - 0.5) * box.hw * 1.4,
      ty: box.y + (Math.random() - 0.5) * box.hh * 0.8,
      v: 90,
    });
  }

  function update(now, dt) {
    pointer.force += (pointer.target - pointer.force) * Math.min(1, dt * 7);
    if (now > nextAuto) { launch(); nextAuto = now + 3200 + Math.random() * 2600; }
    intruders = intruders.filter((p) => {
      const a = Math.atan2(p.ty - p.y, p.tx - p.x);
      p.v = Math.min(p.v + dt * 260, 420);
      p.x += Math.cos(a) * p.v * dt;
      p.y += Math.sin(a) * p.v * dt;
      if (distance(p.x, p.y) > 14) return true;
      impacts.push({ x: p.x, y: p.y, t: now });
      onStopped();
      return false;
    });
    impacts = impacts.filter((i) => now - i.t < 1100);
  }

  function draw(now) {
    const k = still.matches ? 1 : Math.min(1, (now - born) / CLOSE_MS);
    const closed = 1 - Math.pow(1 - k, 4);
    const offset = (1 - closed) * 170;
    const breath = still.matches ? 0 : now / 1000;
    const idle = new Path2D(), wall = new Path2D(), hit = new Path2D();
    const cols = Math.ceil(w / gap) + 1, rows = Math.ceil(h / gap) + 1;

    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < cols; i += 1) {
        let x = i * gap + (j % 2 ? gap / 2 : 0);
        let y = j * gap;
        const d = distance(x, y) - offset + Math.sin(x * 0.011 + breath * 0.7) * 3 + Math.cos(y * 0.013 - breath * 0.5) * 3;
        if (d < -gap * 1.7) continue; // l'intérieur reste vide pour le texte

        let ring = Math.exp(-(d * d) / (gap * gap * 0.9)) * closed;
        let size = 0.9 + ring * gap * 0.27;
        let glow = 0;

        if (pointer.force > 0.01) {
          const px = x - pointer.x, py = y - pointer.y;
          const near = Math.exp(-(px * px + py * py) / 11000) * pointer.force;
          size += near * (1.1 + ring * gap * 0.16);
          const len = Math.hypot(px, py) || 1;
          x += (px / len) * near * 7;
          y += (py / len) * near * 7;
        }
        for (const im of impacts) {
          const age = (now - im.t) / 1100;
          const front = Math.hypot(x - im.x, y - im.y) - age * 330;
          glow += Math.exp(-(front * front) / 1500) * (1 - age) * (0.12 + ring);
        }
        size = Math.min(size + glow * gap * 0.2, gap * 0.5);
        const path = glow > 0.35 ? hit : ring > 0.16 ? wall : idle;
        if (size < 1.5) { path.rect(x - size, y - size, size * 2, size * 2); continue; } // à cette taille, un carré suffit
        path.moveTo(x + size, y);
        path.arc(x, y, size, 0, Math.PI * 2);
      }
    }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = COLORS.idle; ctx.fill(idle);
    ctx.fillStyle = COLORS.wall; ctx.fill(wall);
    ctx.fillStyle = COLORS.hit; ctx.fill(hit);

    ctx.strokeStyle = COLORS.intruder;
    ctx.lineWidth = 2;
    for (const p of intruders) ctx.strokeRect(p.x - 5, p.y - 5, 10, 10);
    for (const im of impacts) {
      const age = (now - im.t) / 380;
      if (age > 1) continue;
      const s = 5 + age * 13;
      ctx.globalAlpha = 1 - age;
      ctx.strokeRect(im.x - s, im.y - s, s * 2, s * 2);
      ctx.globalAlpha = 1;
    }
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(now, dt);
    draw(now);
    raf = requestAnimationFrame(frame);
  }

  function sync() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (still.matches) { intruders = []; impacts = []; pointer.force = 0; draw(0); return; }
    if (!visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  const hero = canvas.parentElement;
  const local = (e) => {
    const c = canvas.getBoundingClientRect();
    return [e.clientX - c.left, e.clientY - c.top];
  };
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    [pointer.x, pointer.y] = local(e);
    pointer.target = 1;
  });
  hero.addEventListener('pointerleave', () => { pointer.target = 0; });
  hero.addEventListener('click', (e) => {
    if (!e.target.closest('a, button')) launch(...local(e));
  });
  document.addEventListener('visibilitychange', sync);
  still.addEventListener('change', sync);
  new ResizeObserver(() => { measure(); if (!raf) draw(performance.now()); }).observe(hero);
  new ResizeObserver(() => { measure(); if (!raf) draw(performance.now()); }).observe(core);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(hero);

  measure();
  born = performance.now();
  nextAuto = born + 2200;
  sync();
  return { launch: () => launch() };
}
