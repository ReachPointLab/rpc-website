/* Reach Point Capital — the home page's mountain hero.
   A ridge-line terrain is drawn once onto a canvas, then brought to life with a few moving details: drifting stars,
   sparkling glints and a pool of light that follows the pointer. It is all decoration. The page reads in full without it,
   it stands still when "reduce motion" is on, and a button pauses it.
   Dark theme: the terrain glows on a night sky. Light theme: the same terrain, drawn as ink on paper.
   The terrain is the "Ridgeline" design study, adapted to this page. */
(() => {
  'use strict';
  const art = document.querySelector('[data-hero-art]');
  if (!art || !document.createElement('canvas').getContext) return;

  const root = document.documentElement;
  const $ = (sel) => art.querySelector(sel);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const world = $('[data-world]');
  const terrainBox = $('[data-terrain]');
  const shine = $('[data-shine]');
  const sky = $('[data-stars]');
  const pinLayer = $('[data-pins]');
  const pins = Array.from(art.querySelectorAll('[data-peak]'));
  const motionBtn = document.querySelector('[data-motion]');
  const shineCtx = shine.getContext('2d');
  const skyCtx = sky.getContext('2d');
  const isLight = () => root.getAttribute('data-theme') === 'light';

  /* ── terrain ──
     An orthographic elevation field. Each ridge is displaced by band-limited gradient noise, and a front-to-back
     horizon test hides the samples that sit behind nearer slopes. The result is a field of light points. */
  const landscape = (() => {
    const random = (seed) => () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    const r = random(17334);
    const lut = new Float32Array(65536);
    for (let i = 0; i < lut.length; i++) lut[i] = r() * 2 - 1;

    function noise(x, y) {
      const i = Math.floor(x), j = Math.floor(y), a = (i + (j << 8)) & 65535;
      let u = x - i, v = y - j;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      return (lut[a] * (1 - u) + lut[(a + 1) & 65535] * u) * (1 - v)
        + (lut[(a + 256) & 65535] * (1 - u) + lut[(a + 257) & 65535] * u) * v;
    }

    function height(x, z) {
      const dx = 44 * noise(x / 145 + 21, z / 140) + 13 * noise(x / 62, z / 47 + 3) + 4 * noise(x / 21, z / 15);
      const dz = 34 * noise(x / 135 + 4, z / 175) + 12 * noise(x / 62 + 12, z / 59);
      const X = x + dx, Z = z + dz;
      function peak(cx, cz, h, w, d, lean) {
        const a = (X - cx + (Z - cz) * lean) / w, b = (Z - cz) / d;
        const f = Math.sqrt(a * a + b * b);
        return h / (1 + f * (1.32 + 0.8 * f));
      }
      const a = peak(1145, 260, 496, 286, 233, 0.65), b = peak(837, 423, 354, 243, 164, -0.48);
      const c = peak(1435, 535, 410, 310, 187, 0.85), d = peak(1590, 95, 248, 305, 180, -0.35);
      const e = peak(1250, 120, 245, 221, 185, -0.9), f = peak(710, 155, 163, 210, 204, 0.25);
      const g = peak(1685, 355, 370, 260, 150, 0.8), h = peak(855, 718, 255, 400, 165, 0.75);
      const j = peak(983, 285, 260, 143, 120, -0.4);
      const m = Math.max(a, b, c, d, e, f, g, h, j);
      let gain = 1, rock = 0;
      let u = (X + Z * 0.5) / 126, v = (Z - X * 0.11) / 160;
      for (let k = 0; k < 6; k++) {
        rock += (0.39 - Math.abs(noise(u + 21.6, v + 5.1))) * gain;
        const temp = u; u = u * 1.89 - v * 0.79; v = temp * 0.79 + v * 1.89; gain *= 0.49;
      }
      const rough = rock * (18 + 0.135 * m) + noise(X / 215, Z / 180) * 25;
      return 590 + z * 0.555 - m - rough - (a + b + c + d + e + f + g + h + j - m) * 0.13;
    }

    // S is the pixel density of the baked picture: 1 = 1600 x 900. Phones and standard screens need less than retina ones.
    function bake(S) {
      const canvas = document.createElement('canvas');
      const W = canvas.width = Math.round(1600 * S), H = canvas.height = Math.round(900 * S);
      const ctx = canvas.getContext('2d');
      const pix = ctx.createImageData(W, H), rgba = pix.data;
      const nx = 1520, nz = 750, stride = nx + 1, terrain = new Float32Array(stride * (nz + 1));
      const start = 0, step = 1600 / nx, rand = random(108), glints = [], stars = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) terrain[j * stride + i] = height(start + step * i, j * 1.28);
      const exposure = new Float32Array(W * H);
      function mark(x, y, b) {
        const ix = x | 0, iy = y | 0, xf = x - ix, yf = y - iy, idx = ix + iy * W;
        if (ix < 0 || ix >= W - 1 || iy < 0 || iy >= H - 1) return;
        exposure[idx] += b * (1 - xf) * (1 - yf); exposure[idx + 1] += b * xf * (1 - yf);
        exposure[idx + W] += b * (1 - xf) * yf; exposure[idx + W + 1] += b * xf * yf;
      }
      const edge = new Float32Array(nx + 1).fill(930);
      for (let j = nz - 1; j > 0; j--) {
        for (let i = 1; i < nx; i++) {
          const idx = j * stride + i, y = terrain[idx], x = start + i * step;
          if (y > edge[i] + 1 || x > 1599.3 || y > 905) continue;
          const slope = (terrain[idx + 1] - terrain[idx - 1]) * 0.47;
          const incline = (terrain[idx + stride] - terrain[idx - stride]) * 0.39;
          const shade = Math.max(0, Math.min(1, (-slope * 0.88 + incline * 0.22 + 0.38) / Math.sqrt(1 + slope * slope + incline * incline * 0.22)));
          const peak = Math.min(1, Math.max(0.08, (785 - y) / 525));
          const bright = (0.09 + shade * shade * 1.3) * (0.65 + peak * 0.64);
          const ridge = Math.max(0, 1 - Math.abs(incline - 0.12) * 3);
          const texture = 0.5 + 0.5 * noise(x / 160, j / 76 + 23);
          const dx = terrain[idx + 1] - y, dz = terrain[idx + stride] - y;
          const interval = j % 5 === 0;
          const v = bright * (1.15 + 0.42 * texture) * (interval ? 1.52 : 0.77) + ridge * 0.25;
          const fill = rand();
          if (y < edge[i]) {
            const low = Math.min(905, edge[i]);
            const X = Math.round(x * S);
            for (let Y = Math.max(0, (y * S) | 0); Y < ((low * S) | 0); Y++) {
              const offset = X + Y * W;
              exposure[offset] += 0.16 * bright + 0.04;
              exposure[offset + 1] += 0.16 * bright + 0.04;
            }
            edge[i] = y;
          }
          if (interval) {
            for (let k = 0; k <= 2; k++) {
              const q = k / 3;
              mark((x + step * q) * S, (y + dx * q) * S, 0.34 * v + 0.09);
            }
          }
          if (fill < 0.57 || interval) {
            const t = rand(), s = rand() * 0.95, xx = x + step * t, yy = y + dx * t + dz * s;
            let amp = (0.6 + rand() ** 4 * 4.4) * v;
            if (rand() < 0.016) amp *= 3.5;
            mark(xx * S, yy * S, amp);
            if (rand() < 0.0018 && amp > 0.8 && yy < 790) glints.push([xx, yy, rand() * 6.28, 0.35 + rand() * 0.8]);
            if (rand() < 0.037) mark(xx * S, (yy - (rand() ** 3) * 29) * S, amp * 0.55);
          }
        }
      }
      for (let idx = 0; idx < exposure.length; idx++) {
        const a = exposure[idx];
        if (a <= 0) continue;
        const j = idx * 4;
        rgba[j] = Math.min(255, 15 + 244 * (1 - Math.exp(-a * 0.45)));
        rgba[j + 1] = Math.min(255, 54 + 201 * (1 - Math.exp(-a * 0.61)));
        rgba[j + 2] = Math.min(255, 134 + 121 * (1 - Math.exp(-a * 1.22)));
        rgba[j + 3] = Math.min(255, 255 * (1 - Math.exp(-a * 1.5)));
      }
      ctx.putImageData(pix, 0, 0);
      // the summit of each of three ranges, used to place the labelled markers
      const peaks = [[705, 935], [1000, 1280], [1310, 1510]].map(([lo, hi]) => {
        let y = 999, x = 0;
        for (let i = 1; i < nx; i++) { const xx = start + i * step; if (xx >= lo && xx < hi && edge[i] < y) { x = xx; y = edge[i]; } }
        return [x, y];
      });
      for (let k = 0; k < 1800; k++) stars.push([rand() * 1600, rand() * 870, rand() ** 4, rand() * 6.28]);
      return { canvas, glints, stars, peaks };
    }
    return { bake };
  })();

  /* The same picture as ink for the light theme: keep each point's strength (its transparency), swap the colour for navy. */
  const toInk = (src) => {
    const out = document.createElement('canvas');
    out.width = src.width; out.height = src.height;
    const img = src.getContext('2d').getImageData(0, 0, src.width, src.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      d[i] = 20; d[i + 1] = 44; d[i + 2] = 92;
      d[i + 3] = Math.min(255, d[i + 3] * 1.05);
    }
    out.getContext('2d').putImageData(img, 0, 0);
    return out;
  };

  /* ── state ── */
  const STACKED = 900; // at or below this width the mountain sits under the text (keep in step with the 900px block in site.css)
  let terrain = null, ink = null;
  let W = 0, H = 0, aw = 0, ah = 0, worldX = 0, worldY = 0;
  let mouseX = 0, mouseY = 0, px = 0, py = 0, light = 0, overArt = false;
  let elapsed = 0, last = 0, visible = true, paused = reduce.matches, raf = 0;
  const frames = () => !paused && !document.hidden && visible && !isLight();

  const showTerrain = () => {
    if (!terrain) return;
    let canvas = terrain.canvas;
    if (isLight()) { ink = ink || toInk(terrain.canvas); canvas = ink; }
    if (terrainBox.firstChild !== canvas) terrainBox.replaceChildren(canvas);
  };

  const sizeWorld = () => {
    W = art.clientWidth; H = art.clientHeight;
    if (!terrain || !W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const phone = W <= STACKED;
    if (phone) {
      aw = Math.max(W * (W <= 560 ? 1.45 : 1.1), Math.min(W * 2.1, H * 1.9));
      ah = H * 0.94;
      worldX = W * 0.695 - aw * 0.706;
      worldY = H - ah;
    } else {
      aw = W * 1.022;
      ah = Math.min(H * 1.16, Math.max(W * 0.5, H * 1.02));
      worldX = -W * 0.011;
      worldY = H - ah + 10;
    }
    Object.assign(world.style, { left: `${worldX}px`, top: `${worldY}px`, width: `${aw}px`, height: `${ah}px` });
    pins.forEach((pin) => {
      const [x, y] = terrain.peaks[Number(pin.dataset.peak)];
      pin.style.left = `${worldX + (aw * x) / 1600}px`;
      pin.style.top = `${worldY + (ah * y) / 900}px`;
    });
    shine.width = Math.round(aw * dpr); shine.height = Math.round(ah * dpr);
    shineCtx.setTransform((aw * dpr) / 1600, 0, 0, (ah * dpr) / 900, 0, 0);
    sky.width = Math.round(W * dpr); sky.height = Math.round(H * dpr);
    skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  };

  const paint = () => {
    skyCtx.clearRect(0, 0, W, H);
    shineCtx.clearRect(0, 0, 1600, 900);
    if (!terrain || isLight()) return; // the ink version is still: no stars, no glints
    const t = elapsed / 1000;
    const phone = W <= STACKED;
    for (const [x, y, size, phase] of terrain.stars) {
      const a = (x / 1600) * W, b = (y / 900) * H;
      if (a < W * 0.26 || b > H * 0.92) continue;
      const k = Math.min(1, Math.max(0.04, (a / W - 0.24) * 4)) * Math.min(1, Math.max(0.08, (0.8 - b / H) * 3.5));
      const radius = 0.4 + size * 1.25;
      skyCtx.fillStyle = 'rgb(166,199,250)';
      skyCtx.globalAlpha = (phone ? 0.5 : 1) * k * (0.13 + size * 0.54) * (0.68 + 0.32 * Math.cos(phase + t * 0.65));
      skyCtx.fillRect(a + px * 3 + Math.cos(t * 0.13 + phase) * 2, b + py * 2 - 3 * Math.sin(t * 0.28 + phase), radius, radius);
    }
    skyCtx.globalAlpha = 1;
    const shift = `translate3d(${px * 4 + Math.sin(t * 0.23) * 2.4}px,${py * 3 + Math.cos(t * 0.22) * 1.8}px,0)`;
    world.style.transform = shift;
    pinLayer.style.transform = shift;
    // a pool of grazing light follows the pointer across the mountain
    if (light > 0.01) {
      const x = ((W * (1 - px) * 0.5 - worldX) / aw) * 1600, y = ((H * (1 - py) * 0.5 - worldY) / ah) * 900;
      const glow = shineCtx.createRadialGradient(x, y, 0, x, y, 220);
      glow.addColorStop(0, 'rgba(199,223,255,.66)');
      glow.addColorStop(0.45, 'rgba(153,200,255,.37)');
      glow.addColorStop(1, 'rgba(125,191,255,0)');
      shineCtx.save();
      shineCtx.beginPath(); shineCtx.rect(x - 222, y - 222, 444, 444); shineCtx.clip();
      shineCtx.globalAlpha = light; shineCtx.fillStyle = glow; shineCtx.fillRect(x - 222, y - 222, 444, 444);
      shineCtx.globalAlpha = 1; shineCtx.globalCompositeOperation = 'source-in';
      shineCtx.drawImage(terrain.canvas, 0, 0, 1600, 900);
      shineCtx.restore();
    }
    shineCtx.fillStyle = '#eff9ff';
    for (const [x, y, phase, k] of terrain.glints) {
      shineCtx.globalAlpha = Math.pow(0.5 + 0.5 * Math.sin(t * 1.1 + phase * 7 + x * 0.006), 3) * 0.94;
      shineCtx.fillRect(x, y, k * 2.2, k * 2.2);
    }
    shineCtx.globalAlpha = 1;
  };

  const tick = (stamp) => {
    raf = 0;
    if (!frames()) { last = stamp; return; }
    raf = requestAnimationFrame(tick);
    if (stamp - last < 32) return; // about 30 frames a second is plenty for a slow background
    elapsed += Math.min(66, stamp - last); last = stamp;
    light += ((overArt ? 1 : 0) - light) * 0.09;
    px += (mouseX - px) * 0.135; py += (mouseY - py) * 0.135;
    paint();
  };
  const wake = () => { if (!raf && frames()) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  /* ── pause button ── */
  const syncMotion = () => {
    art.classList.toggle('is-paused', paused); // also stills the pulsing rings on the markers
    if (!motionBtn) return;
    motionBtn.classList.toggle('is-paused', paused);
    motionBtn.setAttribute('aria-label', paused ? 'Resume motion' : 'Pause motion');
    motionBtn.title = paused ? 'Resume motion' : 'Pause motion';
  };
  if (motionBtn) {
    motionBtn.addEventListener('click', () => { paused = !paused; syncMotion(); wake(); });
    syncMotion();
  }
  reduce.addEventListener('change', (e) => { paused = e.matches; syncMotion(); wake(); });

  /* ── pointer: a gentle parallax, and the light pool when the pointer is over the mountain ── */
  const hero = art.closest('.hero') || art;
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const box = art.getBoundingClientRect();
    mouseX = 1 - ((e.clientX - box.left) / W) * 2;
    mouseY = 1 - ((e.clientY - box.top) / H) * 2;
    overArt = !e.target.closest('.hero-content, a, button') && e.clientX - box.left > W * 0.35;
    wake();
  });
  hero.addEventListener('pointerleave', () => { mouseX = 0; mouseY = 0; overArt = false; });

  window.addEventListener('rpc:theme', () => { showTerrain(); paint(); wake(); });
  document.addEventListener('visibilitychange', wake);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(art);
  }
  if ('ResizeObserver' in window) new ResizeObserver(sizeWorld).observe(art);
  else window.addEventListener('resize', sizeWorld, { passive: true });

  /* ── start: let the headline paint first, then draw the mountain and fade it in ── */
  const begin = () => {
    const w = art.clientWidth || window.innerWidth;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const density = Math.min(1.8, Math.max(1, Math.round(((w * (w <= STACKED ? (w <= 560 ? 1.45 : 1.1) : 1.02) * dpr) / 1600) * 10) / 10));
    terrain = landscape.bake(density);
    showTerrain();
    sizeWorld();
    art.classList.add('is-ready');
    wake();
  };
  const defer = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
  const go = () => requestAnimationFrame(() => defer(begin, { timeout: 600 }));
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
})();
