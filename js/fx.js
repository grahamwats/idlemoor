// Atmosphere: day/night lighting, glowing light sources, drifting cloud shadows, regional weather and a soft vignette.
// Purely visual — nothing here touches game state. Options live in localStorage so saves are unaffected.
(() => {
  const R = G.R, TT = G.T, T = G.TILE, PI = Math.PI;
  const KEY = 'idlemoor_gfx';
  G.gfx = Object.assign({ daynight: true, clouds: true, weather: true, vignette: true }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  G.saveGfx = () => localStorage.setItem(KEY, JSON.stringify(G.gfx));

  // ---- time of day: one full day every 24 real minutes, continuous across reloads
  const DAY_MS = 24 * 60 * 1000;
  G.dayPhase = () => (Date.now() % DAY_MS) / DAY_MS;          // 0 = midnight, .25 sunrise, .5 noon, .75 sunset
  G.timeOfDay = () => { const h = G.dayPhase() * 24; return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; };
  function light() {
    const sun = -Math.cos(G.dayPhase() * 2 * PI);              // -1 midnight … 1 noon
    const dark = Math.min(1, Math.max(0, (0.15 - sun) / 0.75)); // 0 by day, 1 deep night
    const dusk = Math.max(0, 1 - Math.abs(sun - 0.05) / 0.3);   // warm glow around sunrise/sunset
    return { dark: dark * 0.55, dusk };
  }

  const SOURCES = { furnace: [4.5, '255,150,60'], range: [3.5, '255,150,60'], fire: [4.5, '255,160,70'], altar: [3.5, null], lodestone: [3.5, '110,180,255'], bank: [2.5, '255,220,140'], decor: [3, '255,150,60'], tradepost: [2.5, '255,220,140'] };
  let lc = null, lctx = null;
  function lighting(ctx, now, camX, camY, z, x0, y0, x1, y1) {
    const { dark, dusk } = light();
    const vw = R.vw, vh = R.vh, sc = 0.5;
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    if (dusk > 0.01) { ctx.fillStyle = `rgba(255,140,60,${dusk * 0.1})`; ctx.fillRect(0, 0, vw, vh); }
    if (dark < 0.02) return;
    if (!lc) { lc = document.createElement('canvas'); lctx = lc.getContext('2d'); }
    const w = Math.ceil(vw * sc), h = Math.ceil(vh * sc);
    if (lc.width !== w || lc.height !== h) { lc.width = w; lc.height = h; }
    lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, w, h);
    lctx.fillStyle = `rgba(12,18,48,${dark})`; lctx.fillRect(0, 0, w, h);
    lctx.globalCompositeOperation = 'destination-out';
    const toS = (wx, wy) => [(wx - camX) * z * sc, (wy - camY) * z * sc];
    const lights = [];
    const p = G.player; lights.push([p.rx * T + 16, p.ry * T + 18, 5, null, 0.75]);   // the player carries a little light
    R.eachObj(x0 - 5, y0 - 5, x1 + 5, y1 + 5, o => {
      const s = SOURCES[o.kind]; if (!s || (o.kind === 'decor' && o.type !== 'hearth')) return;
      const col = o.kind === 'altar' ? (G.RUNES[o.type] ? hexRgb(G.RUNES[o.type].c) : '200,160,255') : s[1];
      lights.push([o.x * T + 16, o.y * T + 18, s[0] + Math.sin(now / 160 + o.x) * 0.15, col, 1]);
    });
    for (const [wx, wy, r, , a] of lights) {
      const [sx, sy] = toS(wx, wy), rr = r * T * z * sc;
      const g = lctx.createRadialGradient(sx, sy, 0, sx, sy, rr);
      g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g; lctx.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(lc, 0, 0, vw, vh);
    // coloured glow on top, so firelight looks warm rather than just "less dark"
    ctx.globalCompositeOperation = 'lighter';
    for (const [wx, wy, r, col] of lights) {
      if (!col) continue;
      const sx = (wx - camX) * z, sy = (wy - camY) * z, rr = r * T * z * 0.7;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rr);
      g.addColorStop(0, `rgba(${col},${0.35 * dark / 0.55})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
  }
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; }

  // ---- cloud shadows drifting slowly across the world
  let cloudImg = null;
  function cloudSprite() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d');
    const rnd = G.mulberry(4242);
    for (let i = 0; i < 7; i++) {
      const cx = 60 + rnd() * 136, cy = 50 + rnd() * 60, r = 30 + rnd() * 34, g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 160);
    }
    return c;
  }
  function clouds(ctx, now, camX, camY, z) {
    if (!cloudImg) cloudImg = cloudSprite();
    ctx.setTransform(R.dpr * z, 0, 0, R.dpr * z, -camX * R.dpr * z, -camY * R.dpr * z);
    ctx.globalAlpha = 0.13; ctx.imageSmoothingEnabled = true;
    const span = 2400, t = now / 1000;   // clouds repeat on a 2400 px grid, offset per cell so they don't line up
    const vx0 = camX, vy0 = camY, vx1 = camX + R.vw / z, vy1 = camY + R.vh / z;
    const ox = (t * 9) % span, oy = (t * 3) % span;
    for (let gy = Math.floor((vy0 - oy - 600) / span); gy <= Math.floor((vy1 - oy) / span); gy++)
      for (let gx = Math.floor((vx0 - ox - 900) / span); gx <= Math.floor((vx1 - ox) / span); gx++)
        for (let k = 0; k < 3; k++) {
          const h = Math.sin(gx * 12.9898 + gy * 78.233 + k * 37.1) * 43758.5453, f = h - Math.floor(h);
          const x = gx * span + ox + f * span, y = gy * span + oy + ((f * 7.13) % 1) * span, s = 2.4 + ((f * 3.7) % 1) * 2;
          if (x > vx1 || y > vy1 || x + 256 * s < vx0 || y + 160 * s < vy0) continue;
          ctx.drawImage(cloudImg, x, y, 256 * s, 160 * s);
        }
    ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
  }

  // ---- weather particles, chosen by the ground around the player
  const parts = [];
  function biome() {
    const p = G.player, cnt = {};
    for (let dy = -6; dy <= 6; dy += 3) for (let dx = -8; dx <= 8; dx += 4) {
      const x = p.x + dx, y = p.y + dy; if (x < 0 || y < 0 || x >= G.W || y >= G.H) continue;
      const t = G.tiles[y * G.W + x]; cnt[t] = (cnt[t] || 0) + 1;
    }
    const n = k => cnt[k] || 0;
    if (n(TT.SNOW) >= 6) return 'snow';
    if (n(TT.ASH) >= 6) return 'ember';
    if (n(TT.BLIGHT) >= 6) return 'spore';
    if (n(TT.DESERT) >= 8) return 'dust';
    if (n(TT.FOREST) + n(TT.SWAMP) + n(TT.JUNGLE) >= 6) return 'fly';
    return null;
  }
  let bCache = null, bAt = 0, last = 0;
  function weather(ctx, now) {
    if (now - bAt > 1000) { bCache = biome(); bAt = now; }
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const vw = R.vw, vh = R.vh, kind = bCache, night = light().dark / 0.55;
    const want = kind === 'snow' ? 90 : kind === 'ember' ? 40 : kind === 'spore' ? 35 : kind === 'dust' ? 25 : kind === 'fly' ? Math.round(30 * night) : 0;
    let mine = 0; for (const q of parts) if (q.k === kind) mine++;
    if (mine < want && Math.random() < 0.5) {
      const q = { k: kind, x: Math.random() * vw, y: Math.random() * vh, life: 0, max: 4 + Math.random() * 6, s: Math.random() };
      if (kind === 'snow') { q.y = -5; q.vx = -8 + Math.random() * 6; q.vy = 22 + q.s * 26; q.max = 30; }
      if (kind === 'ember') { q.y = vh + 5; q.vx = -4 + Math.random() * 8; q.vy = -(16 + q.s * 24); q.max = 30; }
      if (kind === 'spore') { q.vx = -3 + Math.random() * 6; q.vy = -4 - Math.random() * 6; }
      if (kind === 'dust') { q.x = -10; q.vx = 90 + q.s * 80; q.vy = 6 - Math.random() * 12; q.max = 20; }
      if (kind === 'fly') { q.vx = 0; q.vy = 0; }
      parts.push(q);
    }
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i]; q.life += dt;
      if (q.k !== kind && q.life > 0.3) q.life = Math.max(q.life, q.max - 0.5);   // fade out the old region's weather
      if (q.life > q.max || q.y > vh + 10 || q.y < -20 || q.x > vw + 20 || q.x < -20) { parts.splice(i, 1); continue; }
      const fade = Math.min(1, q.life * 2, (q.max - q.life) * 2);
      if (q.k === 'fly') { q.vx += (Math.random() - 0.5) * 60 * dt; q.vy += (Math.random() - 0.5) * 60 * dt; q.vx *= 0.97; q.vy *= 0.97; }
      if (q.k === 'snow') q.vx += Math.sin(now / 900 + q.s * 9) * 6 * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
      const tw = q.k === 'fly' ? 0.5 + 0.5 * Math.sin(now / 200 + q.s * 30) : 1;
      if (q.k === 'snow') { ctx.fillStyle = `rgba(255,255,255,${0.85 * fade})`; ctx.beginPath(); ctx.arc(q.x, q.y, 1 + q.s * 1.6, 0, PI * 2); ctx.fill(); }
      else if (q.k === 'ember') { ctx.fillStyle = `rgba(255,${120 + q.s * 80 | 0},40,${0.9 * fade * (0.6 + 0.4 * Math.sin(now / 90 + q.s * 20))})`; ctx.fillRect(q.x, q.y, 2, 2); }
      else if (q.k === 'spore') { ctx.fillStyle = `rgba(190,110,230,${0.6 * fade})`; ctx.beginPath(); ctx.arc(q.x, q.y, 1.5 + q.s, 0, PI * 2); ctx.fill(); }
      else if (q.k === 'dust') { ctx.fillStyle = `rgba(230,200,140,${0.35 * fade})`; ctx.fillRect(q.x, q.y, 10 + q.s * 14, 1); }
      else if (q.k === 'fly') {
        const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, 6); g.addColorStop(0, `rgba(220,255,120,${0.9 * fade * tw})`); g.addColorStop(1, 'rgba(220,255,120,0)');
        ctx.fillStyle = g; ctx.fillRect(q.x - 6, q.y - 6, 12, 12);
      }
    }
  }

  // ---- vignette
  let vg = null, vgKey = '';
  function vignette(ctx) {
    const vw = R.vw, vh = R.vh, key = vw + 'x' + vh;
    if (key !== vgKey) {
      vgKey = key; const r = Math.hypot(vw, vh) / 2;
      vg = ctx.createRadialGradient(vw / 2, vh / 2, r * 0.55, vw / 2, vh / 2, r);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.32)');
    }
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0); ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
  }

  R.fx = function (ctx, now, camX, camY, z, x0, y0, x1, y1) {
    ctx.save();
    try {
      if (G.gfx.clouds) clouds(ctx, now, camX, camY, z);
      if (G.gfx.daynight) lighting(ctx, now, camX, camY, z, x0, y0, x1, y1);
      if (G.gfx.weather) weather(ctx, now);
      if (G.gfx.vignette) vignette(ctx);
    } finally { ctx.restore(); }
  };
})();
