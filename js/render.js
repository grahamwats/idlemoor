'use strict';
// ---------------------------------------------------------------------------
// Canvas renderer. All art is procedural — no image assets.
// ---------------------------------------------------------------------------
(function () {
  const T = G.TILE, TT = G.T;
  const R = G.R = { zoom: 1.25, cam: { x: 0, y: 0 }, vw: 800, vh: 600, dpr: 1 };
  const lerp = (a, b, t) => a + (b - a) * t;
  const PI = Math.PI;

  function shade(hex, amt) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const n = parseInt(c, 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = v => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
    return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1);
  }
  R.shade = shade;
  const ell = (ctx, x, y, rx, ry, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, PI * 2); ctx.fill(); };
  const circ = (ctx, x, y, r, col) => ell(ctx, x, y, r, r, col);
  const poly = (ctx, pts, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); };
  const line = (ctx, x1, y1, x2, y2, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const shadow = (ctx, x, y, rx, ry) => ell(ctx, x, y, rx, ry, 'rgba(0,0,0,0.25)');

  // ------------------------------------------------------------ init
  R.init = function (canvas, mini) {
    R.canvas = canvas; R.ctx = canvas.getContext('2d');
    R.mini = mini; R.mctx = mini.getContext('2d');
    R.buildMinimap();
    R.resize();
    new ResizeObserver(() => R.resize()).observe(canvas.parentElement);
  };
  R.resize = function () {
    const el = R.canvas.parentElement, dpr = window.devicePixelRatio || 1;
    R.vw = el.clientWidth; R.vh = el.clientHeight; R.dpr = dpr;
    R.canvas.width = Math.round(R.vw * dpr); R.canvas.height = Math.round(R.vh * dpr);
    R.canvas.style.width = R.vw + 'px'; R.canvas.style.height = R.vh + 'px';
  };

  // ------------------------------------------------------------ terrain
  const tileAt = (x, y) => (x < 0 || y < 0 || x >= G.W || y >= G.H) ? TT.WATER : G.tiles[y * G.W + x];
  const isWet = t => t === TT.WATER;
  function speck(ctx, px, py, n, cols, rnd, sz) {
    for (let i = 0; i < n; i++) { ctx.fillStyle = cols[(rnd() * cols.length) | 0]; ctx.fillRect(px + rnd() * (T - sz), py + rnd() * (T - sz), sz, sz); }
  }
  function paintTile(ctx, x, y, rnd) {
    const t = tileAt(x, y), px = x * T, py = y * T;
    const base = c => { ctx.fillStyle = c; ctx.fillRect(px, py, T, T); };
    switch (t) {
      case TT.GRASS:
        base('#4f8a3a');
        speck(ctx, px, py, 12, ['#5d9a45', '#447c31', '#58923f'], rnd, 2);
        if (rnd() < 0.35) { ctx.fillStyle = '#65a54b'; const gx = px + 3 + rnd() * 24, gy = py + 4 + rnd() * 22; ctx.fillRect(gx, gy, 1, 3); ctx.fillRect(gx + 2, gy - 1, 1, 4); ctx.fillRect(gx + 4, gy, 1, 3); }
        if (rnd() < 0.07) { ctx.fillStyle = ['#e8d34a', '#e86a8a', '#f2f2f2'][(rnd() * 3) | 0]; ctx.fillRect(px + 2 + rnd() * 26, py + 2 + rnd() * 26, 3, 3); }
        break;
      case TT.FOREST:
        base('#3d6f30'); speck(ctx, px, py, 14, ['#46803a', '#335f28', '#3a6a2d'], rnd, 2);
        if (rnd() < 0.1) speck(ctx, px, py, 3, ['#6a5a2c', '#7a6a34'], rnd, 3);
        break;
      case TT.ASH:
        base('#4b4542'); speck(ctx, px, py, 10, ['#3d3836', '#5a524e'], rnd, 3);
        if (rnd() < 0.15) { ctx.fillStyle = '#c2551f'; ctx.fillRect(px + rnd() * 28, py + rnd() * 28, 2, 2); }
        if (rnd() < 0.3) line(ctx, px + rnd() * 32, py + rnd() * 32, px + rnd() * 32, py + rnd() * 32, '#2e2a28', 1);
        break;
      case TT.WATER: {
        // deeper water is darker: distance to the nearest shore, up to 4 tiles
        let d = 5;
        for (let r = 1; r <= 4 && d === 5; r++)
          for (let k = -r; k <= r && d === 5; k++)
            if (!isWet(tileAt(x + k, y - r)) || !isWet(tileAt(x + k, y + r)) || !isWet(tileAt(x - r, y + k)) || !isWet(tileAt(x + r, y + k))) d = r;
        base(['#306c9e', '#2e6898', '#2c6492', '#2a5f8d', '#285b88'][d - 1]);
        // soften the step between depth bands with blobs of the neighbouring band's colour
        if (d > 1 && rnd() < 0.7) for (let i = 0; i < 3; i++) ell(ctx, px + rnd() * T, py + rnd() * T, 5 + rnd() * 6, 3 + rnd() * 3, 'rgba(60,130,180,0.12)');
        speck(ctx, px, py, 5, ['rgba(255,255,255,0.05)', 'rgba(0,20,60,0.08)'], rnd, 3);
        break;
      }
      case TT.PATH:
        base('#a58d63'); speck(ctx, px, py, 16, ['#968059', '#b39b70', '#8c7652'], rnd, 2);
        break;
      case TT.BRIDGE:
        base('#2b5f8e');
        ctx.fillStyle = '#8a6a3e'; ctx.fillRect(px, py + 1, T, T - 2);
        for (let i = 0; i < T; i += 8) { ctx.fillStyle = '#6c522e'; ctx.fillRect(px + i, py + 1, 1, T - 2); }
        ctx.fillStyle = '#5a3f20';
        if (tileAt(x, y - 1) !== TT.BRIDGE) ctx.fillRect(px, py, T, 4);
        if (tileAt(x, y + 1) !== TT.BRIDGE) ctx.fillRect(px, py + T - 4, T, 4);
        break;
      case TT.SAND:
        base('#d6c28c'); speck(ctx, px, py, 12, ['#cbb47c', '#e0cf9c'], rnd, 2);
        break;
      case TT.FLOOR:
        base('#7a5733');
        for (let i = 0; i < T; i += 8) { ctx.fillStyle = '#654727'; ctx.fillRect(px, py + i, T, 1); ctx.fillRect(px + ((i * 3 + x * 11) % 28), py + i, 1, 8); }
        break;
      case TT.WALL:
        base('#6f6a64');
        for (let r = 0; r < 4; r++) {
          ctx.fillStyle = '#57524c'; ctx.fillRect(px, py + r * 8, T, 1);
          const off = r % 2 ? 8 : 0;
          for (let c = off; c < T; c += 16) ctx.fillRect(px + c, py + r * 8, 1, 8);
        }
        ctx.fillStyle = '#8a857e'; ctx.fillRect(px, py, T, 2);
        break;
      case TT.DIRT:
        base('#7f6650'); speck(ctx, px, py, 12, ['#6e5744', '#8e7560', '#5f4b3b'], rnd, 3);
        break;
      case TT.SNOW:
        base('#e4eaee'); speck(ctx, px, py, 10, ['#d2dbe2', '#f5f8fa', '#c9d3db'], rnd, 2);
        if (rnd() < 0.12) { ctx.fillStyle = 'rgba(120,150,190,0.25)'; ctx.fillRect(px + rnd() * 20, py + rnd() * 26, 10, 3); }
        break;
      case TT.SWAMP:
        base('#4a5a36'); speck(ctx, px, py, 12, ['#3e4c2c', '#56663e', '#5a5030'], rnd, 2);
        if (rnd() < 0.18) ell(ctx, px + 8 + rnd() * 16, py + 8 + rnd() * 16, 5 + rnd() * 4, 2.5 + rnd() * 2, '#365050');
        if (rnd() < 0.2) { ctx.fillStyle = '#6a7a3a'; ctx.fillRect(px + rnd() * 28, py + rnd() * 24, 1, 6); }
        break;
      case TT.MOUNTAIN: {
        base('#5a544e');
        const up = tileAt(x, y - 1) !== TT.MOUNTAIN, dn = tileAt(x, y + 1) !== TT.MOUNTAIN;
        speck(ctx, px, py, 8, ['#534d47', '#615a54'], rnd, 3);
        if (rnd() < 0.55) {
          const rx = px + 2 + rnd() * 14, ry = py + 4 + rnd() * 10, w = 12 + rnd() * 12, h = 9 + rnd() * 10;
          poly(ctx, [rx, ry + h, rx + w * 0.35, ry, rx + w * 0.7, ry + h * 0.2, rx + w, ry + h], '#69625b');
          poly(ctx, [rx + w * 0.35, ry, rx + w * 0.5, ry + h, rx, ry + h], '#7a736c');
          poly(ctx, [rx + w * 0.7, ry + h * 0.2, rx + w, ry + h, rx + w * 0.6, ry + h], '#4c4741');
        }
        if (up) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(px, py, T, 3); }
        if (dn) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px, py + T - 5, T, 5); }
        break;
      }
      case TT.DESERT:
        base('#dcc088'); speck(ctx, px, py, 12, ['#d0b078', '#e6cc98', '#c8a46a'], rnd, 2);
        if (rnd() < 0.25) { ctx.strokeStyle = '#c9aa72'; ctx.lineWidth = 1; ctx.beginPath(); const yy = py + 6 + rnd() * 20; ctx.moveTo(px, yy); ctx.quadraticCurveTo(px + 16, yy - 4, px + 32, yy); ctx.stroke(); }
        break;
      case TT.JUNGLE:
        base('#2f6a2a'); speck(ctx, px, py, 14, ['#2a5c24', '#37782f', '#3f8a34'], rnd, 3);
        if (rnd() < 0.3) ell(ctx, px + 6 + rnd() * 20, py + 6 + rnd() * 20, 5, 3, '#4a9a3a');
        break;
      case TT.BLIGHT:
        base('#3a3036'); speck(ctx, px, py, 12, ['#2e262c', '#463a42', '#4a2a3a'], rnd, 3);
        if (rnd() < 0.15) { ctx.fillStyle = '#8a3aa0'; ctx.fillRect(px + rnd() * 28, py + rnd() * 28, 2, 2); }
        if (rnd() < 0.3) line(ctx, px + rnd() * 32, py + rnd() * 32, px + rnd() * 32, py + rnd() * 32, '#221a20', 1);
        break;
    }
  }
  // soft transitions between terrains: the "stronger" ground spills over the edge in irregular blobs
  const BASE = { [TT.GRASS]: '#4f8a3a', [TT.FOREST]: '#3d6f30', [TT.ASH]: '#4b4542', [TT.PATH]: '#a58d63', [TT.SAND]: '#d6c28c', [TT.DIRT]: '#7f6650',
    [TT.SNOW]: '#e4eaee', [TT.SWAMP]: '#4a5a36', [TT.DESERT]: '#dcc088', [TT.JUNGLE]: '#2f6a2a', [TT.BLIGHT]: '#3a3036' };
  const PRIO = { [TT.PATH]: 1, [TT.DIRT]: 2, [TT.SAND]: 2, [TT.DESERT]: 3, [TT.ASH]: 3, [TT.SWAMP]: 4, [TT.SNOW]: 5, [TT.GRASS]: 6, [TT.FOREST]: 7, [TT.JUNGLE]: 7, [TT.BLIGHT]: 7 };
  const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  function blendTile(ctx, x, y, rnd) {
    const t = tileAt(x, y), px = x * T, py = y * T;
    if (t === TT.WATER) {
      // shallows: a turquoise glow fading out from each shore, then a broken line of foam
      for (const [dx, dy] of DIRS) {
        const n = tileAt(x + dx, y + dy); if (isWet(n) || n === TT.BRIDGE) continue;
        const ex = dx > 0 ? px + T : px, ey = dy > 0 ? py + T : py;
        const g = ctx.createLinearGradient(ex, ey, ex - dx * 22, ey - dy * 22);
        g.addColorStop(0, 'rgba(130,210,215,0.6)'); g.addColorStop(0.5, 'rgba(110,190,210,0.2)'); g.addColorStop(1, 'rgba(110,190,210,0)');
        ctx.fillStyle = g;
        if (dx) ctx.fillRect(dx > 0 ? px + T - 22 : px, py, 22, T); else ctx.fillRect(px, dy > 0 ? py + T - 22 : py, T, 22);
        for (let i = 0; i < 7; i++) {
          const a = (i + rnd()) / 7 * T, off = 1.5 + rnd() * 3;
          const fx = dx ? (dx > 0 ? px + T - off : px + off) : px + a, fy = dy ? (dy > 0 ? py + T - off : py + off) : py + a;
          ell(ctx, fx, fy, dx ? 1.4 : 3 + rnd() * 2, dx ? 3 + rnd() * 2 : 1.4, `rgba(225,240,250,${0.55 + rnd() * 0.3})`);
        }
      }
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {   // outer corners
        if (isWet(tileAt(x + dx, y + dy)) || !isWet(tileAt(x + dx, y)) || !isWet(tileAt(x, y + dy))) continue;
        const cx = dx > 0 ? px + T : px, cy = dy > 0 ? py + T : py, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 14);
        g.addColorStop(0, 'rgba(120,200,210,0.5)'); g.addColorStop(1, 'rgba(120,200,210,0)');
        ctx.fillStyle = g; ctx.fillRect(dx > 0 ? px + T - 14 : px, dy > 0 ? py + T - 14 : py, 14, 14);
        ell(ctx, cx - dx * 2, cy - dy * 2, 2.5, 2.5, 'rgba(225,240,250,0.6)');
      }
      return;
    }
    if (t === TT.WALL || t === TT.MOUNTAIN) return;
    // walls cast a soft shadow onto the ground south of them
    if (tileAt(x, y - 1) === TT.WALL) {
      const g = ctx.createLinearGradient(0, py, 0, py + 12); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(px, py, T, 12);
    }
    for (const [dx, dy] of [[-1, 0], [1, 0]]) if (tileAt(x + dx, y) === TT.WALL) {
      const ex = dx > 0 ? px + T : px, g = ctx.createLinearGradient(ex, 0, ex - dx * 6, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(dx > 0 ? px + T - 6 : px, py, 6, T);
    }
    const mp = PRIO[t]; if (!mp) return;
    for (const [dx, dy] of DIRS) {
      const n = tileAt(x + dx, y + dy), np = PRIO[n];
      if (!np || np <= mp) continue;
      const col = BASE[n], dk = shade(col, -0.12), lt = shade(col, 0.1);
      for (let i = 0; i < 9; i++) {
        const a = (i + rnd() * 0.8) / 9 * T, r = 1.6 + rnd() * 3.4, inset = rnd() * 3.5;
        const fx = dx ? (dx > 0 ? px + T - inset : px + inset) : px + a, fy = dy ? (dy > 0 ? py + T - inset : py + inset) : py + a;
        circ(ctx, fx, fy, r, i % 3 ? col : (i % 2 ? dk : lt));
      }
      if (np >= 6 && rnd() < 0.6) {   // grass tufts poking over the edge
        ctx.fillStyle = shade(col, 0.18);
        for (let i = 0; i < 3; i++) {
          const a = rnd() * (T - 4), fx = dx ? (dx > 0 ? px + T - 5 - rnd() * 3 : px + 4 + rnd() * 3) : px + a, fy = dy ? (dy > 0 ? py + T - 5 - rnd() * 3 : py + 3 + rnd() * 3) : py + a;
          ctx.fillRect(fx, fy, 1, 3); ctx.fillRect(fx + 2, fy - 1, 1, 4);
        }
      }
    }
  }
  // terrain is painted lazily in 32×32-tile chunks and kept in a small LRU cache
  R.chunks = new Map();
  R.chunk = function (cx, cy) {
    const key = cy * G.CWc + cx; let c = R.chunks.get(key);
    if (c) { R.chunks.delete(key); R.chunks.set(key, c); return c; }
    const CH = G.CH; c = document.createElement('canvas'); c.width = c.height = CH * T;
    const ctx = c.getContext('2d'), rnd = G.mulberry(key * 7919 + 13);
    ctx.translate(-cx * CH * T, -cy * CH * T);
    for (let y = cy * CH; y < Math.min(G.H, cy * CH + CH); y++) for (let x = cx * CH; x < Math.min(G.W, cx * CH + CH); x++) paintTile(ctx, x, y, rnd);
    for (let y = cy * CH; y < Math.min(G.H, cy * CH + CH); y++) for (let x = cx * CH; x < Math.min(G.W, cx * CH + CH); x++) blendTile(ctx, x, y, rnd);
    R.chunks.set(key, c);
    while (R.chunks.size > 56) R.chunks.delete(R.chunks.keys().next().value);
    return c;
  };
  // tiles in this box changed (the player's house): repaint them on the ground and the minimap. Inclusive tile coords
  R.refreshArea = function (x0, y0, x1, y1) {
    for (let cy = ((y0 - 1) / G.CH) | 0; cy <= ((y1 + 1) / G.CH) | 0; cy++) for (let cx = ((x0 - 1) / G.CH) | 0; cx <= ((x1 + 1) / G.CH) | 0; cx++) R.chunks.delete(cy * G.CWc + cx);
    if (!R.miniBase) return;
    const c = R.miniBase.getContext('2d');
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { c.fillStyle = G.objAt[y * G.W + x] ? '#e8c14a' : R.MINI_COL[G.tiles[y * G.W + x]]; c.fillRect(x, y, 1, 1); }
  };
  // ctx must be in tile-pixel space; bounds are inclusive tile coords
  R.drawTerrain = function (ctx, x0, y0, x1, y1) {
    const CH = G.CH;
    for (let cy = Math.max(0, (y0 / CH) | 0); cy <= Math.min(G.CHc - 1, (y1 / CH) | 0); cy++)
      for (let cx = Math.max(0, (x0 / CH) | 0); cx <= Math.min(G.CWc - 1, (x1 / CH) | 0); cx++)
        ctx.drawImage(R.chunk(cx, cy), cx * CH * T, cy * CH * T, CH * T + 1, CH * T + 1);   // +1 hides seams at fractional zoom
  };
  R.eachObj = function (x0, y0, x1, y1, fn) {
    const CH = G.CH;
    for (let cy = Math.max(0, (y0 / CH) | 0); cy <= Math.min(G.CHc - 1, (y1 / CH) | 0); cy++)
      for (let cx = Math.max(0, (x0 / CH) | 0); cx <= Math.min(G.CWc - 1, (x1 / CH) | 0); cx++)
        for (const o of G.chunkObjs[cy * G.CWc + cx]) if (o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1) fn(o);
  };
  R.MINI_COL = { 0: '#4f8a3a', 1: '#2b5f8e', 2: '#a58d63', 3: '#d6c28c', 4: '#7a5733', 5: '#4a4642', 6: '#7f6650', 7: '#3d6f30', 8: '#4b4542', 9: '#8a6a3e',
    10: '#e4eaee', 11: '#4a5a36', 12: '#6a645e', 13: '#dcc088', 14: '#2f6a2a', 15: '#3a3036' };
  R.buildMinimap = function () {
    const c = document.createElement('canvas'); c.width = G.W; c.height = G.H;
    const ctx = c.getContext('2d'), img = ctx.createImageData(G.W, G.H), d = img.data;
    const rgb = {}; for (const k in R.MINI_COL) { const n = parseInt(R.MINI_COL[k].slice(1), 16); rgb[k] = [n >> 16, (n >> 8) & 255, n & 255]; }
    for (let i = 0; i < G.W * G.H; i++) { const c3 = rgb[G.tiles[i]]; d[i * 4] = c3[0]; d[i * 4 + 1] = c3[1]; d[i * 4 + 2] = c3[2]; d[i * 4 + 3] = 255; }
    const put = (o, r, g, b) => { const i = (o.y * G.W + o.x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; };
    for (const o of G.objects) {
      if (o.kind === 'tree') put(o, 31, 74, 28); else if (o.kind === 'rock') put(o, 170, 170, 170);
      else if (o.kind === 'fish') put(o, 168, 216, 255); else put(o, 232, 193, 74);
    }
    ctx.putImageData(img, 0, 0);
    R.miniBase = c;
  };

  // ------------------------------------------------------------ objects
  // ------------------------------------------------------------ trees
  const BARK = { pine: '#5a3d22', oak: '#5e4128', willow: '#6a5a3a', maple: '#5a3a2a', yew: '#4a3020', elder: '#d8d2dc' };
  const CROWN = {   // [dx, dy, r] blobs, drawn back-to-front, around the crown centre
    oak: [[-9, 4, 8], [9, 4, 8], [0, 6, 8], [-6, -3, 8], [6, -2, 8], [0, -7, 9]],
    maple: [[-9, 3, 7.5], [9, 3, 7.5], [0, 6, 7.5], [-6, -4, 7.5], [6, -4, 7.5], [0, -9, 7.5], [0, -1, 7]],
    yew: [[-9, 7, 7], [9, 7, 7], [0, 6, 8.5], [-6, -1, 7.5], [6, -1, 7.5], [0, -9, 7], [0, -3, 6]],
    elder: [[-10, 4, 7.5], [10, 4, 7.5], [0, 7, 8], [-6, -4, 8.5], [6, -4, 8.5], [0, -9, 8], [0, -1, 6.5]],
    willow: [[-9, 0, 8], [9, 0, 8], [0, -5, 11]],
  };
  function drawTree(ctx, o, sx, sy, now) {
    const d = G.TREES[o.type], cx = sx + 16, s = d.size, bark = BARK[o.type] || '#5a3d22';
    shadow(ctx, cx + 2, sy + 27, 13 * s, 4.5);
    if (o.depleted) {
      sprite(ctx, P => {
        P.poly([cx - 6, sy + 27, cx - 5, sy + 18, cx + 5, sy + 18, cx + 6, sy + 27, cx + 9, sy + 28.5, cx - 9, sy + 28.5], bark);
        P.ell(cx, sy + 18, 5, 2.2, '#c8a070', false);
        P.line(cx + 5, sy + 25, cx + 9, sy + 19, '#4a8a2e', 1);
        P.ell(cx + 10, sy + 18.5, 2.2, 1.3, '#5aa83a', false);
        P.detail(() => { ctx.strokeStyle = '#8a6a40'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(cx, sy + 18, 3, 1.3, 0, 0, PI * 2); ctx.stroke(); circ(ctx, cx, sy + 18, 0.7, '#8a6a40');
          ctx.fillStyle = shade(bark, -0.25); ctx.fillRect(cx + 2, sy + 20, 2, 7); });
      });
      return;
    }
    const sway = Math.sin(now / 900 + o.seed * 10) * 0.8;
    const col = d.canopy, hi = shade(col, 0.22), lo = shade(col, -0.28);
    const snowy = G.tiles[o.y * G.W + o.x] === G.T.SNOW || (G.tiles[(o.y + 1) * G.W + o.x] === G.T.SNOW);
    const rnd = G.mulberry((o.seed * 1e6) | 0);
    sprite(ctx, P => {
      // trunk with a root flare
      P.poly([cx - 3.2, sy + 4, cx + 3.2, sy + 4, cx + 3.6, sy + 23, cx + 7.5, sy + 27.5, cx + 2, sy + 26, cx, sy + 27.8, cx - 2.5, sy + 26, cx - 7.5, sy + 27.5, cx - 3.6, sy + 23], bark);
      P.detail(() => {
        ctx.fillStyle = shade(bark, -0.25); ctx.fillRect(cx + 1, sy + 6, 2.2, 19);
        ctx.fillStyle = shade(bark, 0.18); ctx.fillRect(cx - 2.6, sy + 6, 1, 17);
        if (o.type === 'elder') { ctx.fillStyle = '#4a4050'; for (let k = 0; k < 5; k++) ctx.fillRect(cx - 2.8 + (k % 2) * 2.4, sy + 8 + k * 3.4, 2.4, 0.9); }
      });
      if (o.type === 'pine') {
        for (let i = 0; i < 4; i++) {
          const w = 15 - i * 3.3, bot = sy + 16 - i * 6.5, top = bot - 13, sw = sway * (1 + i * 0.35);
          P.poly([cx + sw, top, cx + w, bot, cx + w * 0.5, bot - 2, cx, bot + 0.6, cx - w * 0.5, bot - 2, cx - w, bot], i % 2 ? col : lo);
          P.detail(() => {
            poly(ctx, [cx + sw, top + 1, cx - w * 0.6, bot - 1.6, cx - w * 0.15, bot - 1.2], shade(i % 2 ? col : lo, 0.2));
            poly(ctx, [cx + sw, top + 1, cx + w * 0.75, bot - 0.5, cx + w * 0.35, bot - 1.8], shade(i % 2 ? col : lo, -0.15));
            if (snowy) poly(ctx, [cx + sw, top, cx - w * 0.55, top + (bot - top) * 0.55, cx + sw * 0.5, top + 4.5, cx + w * 0.5, top + (bot - top) * 0.5], '#f2f6f8');
          });
        }
        P.detail(() => { for (let k = 0; k < 3; k++) ell(ctx, cx - 7 + rnd() * 14, sy + 5 + rnd() * 9, 1.1, 1.6, '#7a5030'); });
        return;
      }
      const top = sy + 2 - (s - 1) * 14, ccx = cx + sway;
      const blobs = CROWN[o.type] || CROWN.oak;
      for (const [dx, dy, r] of blobs) P.circ(ccx + dx * s, top + dy * s + 1.5, r * s, lo, false);   // shadowed underside
      blobs.forEach(([dx, dy, r], i) => {
        let c = col;
        if (o.type === 'maple') c = [col, shade(col, 0.15), shade(col, -0.1)][i % 3];
        P.circ(ccx + dx * s, top + dy * s, (r - 1.2) * s, c);
      });
      P.detail(() => {
        // leaf texture and dappled light
        for (let k = 0; k < 14; k++) {
          const [dx, dy, r] = blobs[k % blobs.length], a = rnd() * PI * 2, rr = rnd() * (r - 2) * s;
          const lx = ccx + dx * s + Math.cos(a) * rr, ly = top + dy * s + Math.sin(a) * rr;
          ell(ctx, lx, ly, 1.8, 1.1, ly < top ? hi : shade(col, k % 2 ? 0.1 : -0.12));
        }
        if (o.type === 'willow') {
          for (let i = -5; i <= 5; i++) {
            const x0 = ccx + i * 2.6 * s, len = (16 + (i % 2 ? 4 : 0) + Math.abs(i) * -0.6) * s;
            ctx.strokeStyle = i % 2 ? shade(col, -0.12) : shade(col, 0.08); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x0, top + 1); ctx.quadraticCurveTo(x0 + i * 0.6 + sway, top + len * 0.6, x0 + i * 0.9 + sway * 2.5, top + len); ctx.stroke();
          }
          ctx.lineCap = 'butt';
        }
        if (o.type === 'yew') for (let k = 0; k < 6; k++) { const [dx, dy] = blobs[k]; circ(ctx, ccx + dx * s + (rnd() - 0.5) * 6, top + dy * s + (rnd() - 0.5) * 6, 1.1, '#d0302a'); }
        if (o.type === 'oak') for (let k = 0; k < 3; k++) { const [dx, dy] = blobs[k + 2]; ell(ctx, ccx + dx * s + rnd() * 4, top + dy * s + 3, 1, 1.4, '#a8763a'); }
        if (o.type === 'maple') { const k = (now / 3200 + o.seed) % 1, lx = cx - 10 + o.seed * 20 + Math.sin(k * 9) * 3, ly = top + 12 * s + k * 20;
          ctx.globalAlpha = 1 - k; ell(ctx, lx, ly, 1.8, 1.1, shade(col, 0.15)); ctx.globalAlpha = 1; }
        if (o.type === 'elder') for (let i = 0; i < 5; i++) {
          const a = now / 700 + i * 1.3 + o.seed * 6, mx = ccx + Math.cos(a) * 13 * s, my = top + Math.sin(a) * 9 * s;
          glow(ctx, mx, my, 4, '230,200,255', 0.5); circ(ctx, mx, my, 1.2, 'rgba(245,230,255,0.95)');
        }
        if (snowy) for (const [dx, dy, r] of blobs) if (dy <= -3) ell(ctx, ccx + dx * s, top + (dy - r + 2.5) * s, r * 0.6 * s, 1.8 * s, '#f2f6f8');
      });
    });
  }

  // ------------------------------------------------------------ rocks
  const CRYSTAL = { titanite: 1, emberite: 1, glacite: 1, umbrite: 1, solarite: 1, starmetal: 1, aether: 1 };
  const GLOWS = { emberite: '255,120,50', solarite: '255,200,60', starmetal: '220,230,255', aether: '190,170,255', titanite: '80,230,190', glacite: '150,220,255', umbrite: '160,90,220' };
  function drawRock(ctx, o, sx, sy, now) {
    const d = G.ROCKS[o.type], cx = sx + 16, cy = sy + 19, dep = o.depleted, base = dep ? '#5b5753' : '#7e7a75';
    shadow(ctx, cx, sy + 27, 14, 4.5);
    const rnd = G.mulberry((o.seed * 1e6) | 0), pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2, r = 12.5 + (rnd() - 0.5) * 4;
      pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r * (Math.sin(a) < 0 ? 0.85 : 0.6));
    }
    const ore = [];
    for (let i = 0; i < 6; i++) ore.push([cx - 8 + rnd() * 15, cy - 7 + rnd() * 10, 1.8 + rnd() * 1.4, rnd()]);
    sprite(ctx, P => {
      P.poly(pts, base);
      P.detail(() => {
        ctx.save(); ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.clip();
        ell(ctx, cx + 6, cy + 6, 13, 7, shade(base, -0.2));
        ell(ctx, cx - 3, cy - 5, 9, 5, shade(base, 0.15));
        ell(ctx, cx - 5, cy - 7, 4, 2, shade(base, 0.3));
        line(ctx, cx + 1, cy - 2, cx + 5, cy + 3, shade(base, -0.35), 0.8); line(ctx, cx + 5, cy + 3, cx + 4, cy + 7, shade(base, -0.35), 0.8);
        line(ctx, cx - 8, cy + 1, cx - 4, cy + 3, shade(base, -0.3), 0.7);
        ctx.restore();
        if (!dep && !CRYSTAL[o.type]) {
          for (const [x, y, r, k] of ore) {   // embedded ore nuggets
            const n = [];
            for (let j = 0; j < 5; j++) { const a = j / 5 * PI * 2 + k * 3; n.push(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8); }
            poly(ctx, n, d.c); ctx.strokeStyle = shade(d.c, -0.5); ctx.lineWidth = 0.6; ctx.stroke();
            circ(ctx, x - r * 0.3, y - r * 0.3, r * 0.35, o.type === 'coal' ? 'rgba(120,120,140,0.7)' : shade(d.c, 0.5));
          }
          if (o.type === 'gold') { const t = (now / 900 + o.seed * 5) % 3; if (t < 0.3) { const [x, y] = ore[(o.seed * 6) | 0]; const k = Math.sin(t / 0.3 * PI) * 3; line(ctx, x - k, y, x + k, y, '#fff8d0', 0.8); line(ctx, x, y - k, x, y + k, '#fff8d0', 0.8); } }
        }
      });
      if (!dep && CRYSTAL[o.type]) {   // crystal shards growing out of the rock
        [[-6, 0.9, -0.25], [1, 1.25, 0.1], [7, 0.8, 0.35]].forEach(([dx, hs, tilt]) => {
          const bx = cx + dx, by = cy + 1, h = 11 * hs, w = 3.2 + hs * 1.5, tx = tilt * h;
          P.poly([bx - w / 2, by, bx - w / 2 + tx * 0.7, by - h + 2.5, bx + tx, by - h, bx + w / 2 + tx * 0.7, by - h + 2.5, bx + w / 2, by], d.c);
          P.detail(() => { poly(ctx, [bx - w / 2, by, bx - w / 2 + tx * 0.7, by - h + 2.5, bx + tx, by - h, bx + tx * 0.3, by], shade(d.c, 0.35));
            line(ctx, bx - w / 4 + tx * 0.2, by - 2, bx - w / 4 + tx * 0.6, by - h + 4, 'rgba(255,255,255,0.6)', 0.7); });
        });
      }
    });
    if (!dep && GLOWS[o.type]) glow(ctx, cx, cy - 4, 14, GLOWS[o.type], 0.18 + Math.sin(now / 500 + o.seed * 9) * 0.08);
  }

  // ------------------------------------------------------------ fishing spots: ripples plus a sign of what bites here
  function fishShadow(ctx, x, y, len, a, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ell(ctx, 0, 0, len, len * 0.38, col);
    poly(ctx, [-len * 0.8, 0, -len * 1.45, -len * 0.4, -len * 1.45, len * 0.4], col);
    ctx.restore();
  }
  function drawFishSpot(ctx, o, sx, sy, now) {
    const cx = sx + 16, cy = sy + 16, t = now / 1000 + o.seed * 10, type = o.type;
    // churned water and rings
    ell(ctx, cx, cy, 13, 7, 'rgba(255,255,255,0.06)');
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 3; k++) {
      const ph = ((now / 1400) + k / 3 + o.seed) % 1;
      ctx.strokeStyle = `rgba(230,245,255,${(1 - ph) * 0.55})`;
      ctx.beginPath(); ctx.ellipse(cx, cy, 3 + ph * 11, (3 + ph * 11) * 0.5, 0, 0, PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; circ(ctx, cx - 6 + i * 6 + Math.sin(i * 3 + t) * 2, cy + 3 - k * 4, 0.7 + k * 0.8, `rgba(240,250,255,${0.7 * (1 - k)})`); }
    const dark = 'rgba(10,30,55,0.45)';
    switch (type) {
      case 'net': case 'deep':   // a school of small fish darting about
        for (let i = 0; i < (type === 'deep' ? 3 : 5); i++) {
          const a = t * 0.9 + i * 1.25, r = 5 + (i % 3) * 2.5;
          fishShadow(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.45, type === 'deep' ? 3.6 : 2.2, a + PI / 2, type === 'deep' ? 'rgba(5,15,35,0.55)' : dark);
        }
        if (type === 'deep') { ctx.strokeStyle = 'rgba(10,30,60,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(cx, cy, 9, 4.5, t, 0, PI * 1.4); ctx.stroke(); }
        break;
      case 'bait': {   // a red and white float bobbing, now and then pulled under
        const pull = (t % 5) < 0.6, by = cy - 2 + Math.sin(t * 3) * 0.8 + (pull ? 2 : 0);
        fishShadow(ctx, cx - 4 + Math.sin(t) * 3, cy + 3, 3.2, Math.sin(t) * 0.4, dark);
        line(ctx, cx + 2, by, cx + 2, by - 3.5, '#3a3a3a', 0.6);
        ctx.fillStyle = '#e8e4dc'; ctx.beginPath(); ctx.arc(cx + 2, by, 2.4, PI, 0); ctx.fill();
        ctx.fillStyle = '#d0302a'; ctx.beginPath(); ctx.arc(cx + 2, by, 2.4, 0, PI); ctx.fill();
        ctx.strokeStyle = 'rgba(20,15,12,0.8)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(cx + 2, by, 2.4, 0, PI * 2); ctx.stroke();
        break;
      }
      case 'rod': case 'angler': {
        if (type === 'angler') {   // a lure glowing in dark water
          ell(ctx, cx, cy + 1, 9, 5, 'rgba(5,10,30,0.45)');
          const lx = cx + Math.sin(t * 1.3) * 4, ly = cy - 1 + Math.cos(t) * 1.5;
          glow(ctx, lx, ly, 7, '150,255,220', 0.6); circ(ctx, lx, ly, 1.2, '#d8fff0');
          ctx.strokeStyle = 'rgba(20,40,40,0.6)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.quadraticCurveTo(lx - 3, ly - 4, lx - 6, ly + 1); ctx.stroke();
          break;
        }
        // a fish leaping out of the water in an arc
        const k = (t * 0.45) % 1;
        if (k < 0.35) {
          const j = k / 0.35, jx = cx - 7 + j * 14, jy = cy - Math.sin(j * PI) * 10, a = Math.cos(j * PI) * -0.9;
          ctx.save(); ctx.translate(jx, jy); ctx.rotate(a);
          ell(ctx, 0, 0, 4, 1.6, '#b8c8d0'); poly(ctx, [-3.5, 0, -6, -2, -6, 2], '#98a8b4'); ell(ctx, 0.5, 0.6, 3, 0.7, '#e8a8a0'); circ(ctx, 2.6, -0.4, 0.5, '#111');
          ctx.restore();
          if (j > 0.85) for (let i = 0; i < 4; i++) circ(ctx, cx + 7 + (i - 1.5) * 2, cy - 1 - (i % 2) * 2, 0.8, 'rgba(240,250,255,0.85)');
        } else fishShadow(ctx, cx + Math.sin(t) * 4, cy + 2, 3.5, Math.cos(t) * 0.5, dark);
        break;
      }
      case 'bignet': case 'deepsea': {   // a line of net floats; deep sea shows a great shadow passing beneath
        if (type === 'deepsea') { const sx2 = cx + Math.sin(t * 0.5) * 5; ell(ctx, sx2, cy + 2, 8, 4.5, 'rgba(5,15,35,0.45)'); poly(ctx, [sx2 - 7, cy + 2, sx2 - 12, cy - 1, sx2 - 12, cy + 5], 'rgba(5,15,35,0.4)'); poly(ctx, [sx2, cy - 1, sx2 + 6, cy - 6, sx2 + 3, cy + 1], 'rgba(5,15,35,0.4)'); }
        else for (let i = 0; i < 3; i++) fishShadow(ctx, cx - 5 + i * 5, cy + 4 + Math.sin(t + i) * 1.5, 3, t * 0.3 + i, dark);
        ctx.strokeStyle = 'rgba(220,210,180,0.7)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(cx - 11, cy - 3); ctx.quadraticCurveTo(cx, cy + 1, cx + 11, cy - 3); ctx.stroke();
        for (let i = 0; i < 4; i++) { const fx = cx - 10 + i * 6.7, fy = cy - 3 + Math.sin(i * 1.4) * 1.5 + Math.sin(t * 2 + i) * 0.7 + (i === 1 || i === 2 ? 1.5 : 0); ell(ctx, fx, fy, 1.8, 1.2, i % 2 ? '#e8902a' : '#f0d040'); ell(ctx, fx - 0.5, fy - 0.4, 0.8, 0.4, 'rgba(255,255,255,0.6)'); }
        break;
      }
      case 'cage': {   // a lobster pot's buoy and rope
        const by = cy - 2 + Math.sin(t * 2.2) * 1;
        ctx.strokeStyle = 'rgba(200,180,140,0.7)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(cx + 3, by + 3); ctx.quadraticCurveTo(cx + 6, cy + 6, cx + 2, cy + 8); ctx.stroke();
        ctx.strokeStyle = 'rgba(80,60,40,0.4)'; ctx.lineWidth = 0.8; ctx.strokeRect(cx - 2, cy + 4, 8, 5);
        ell(ctx, cx + 3, by, 3.2, 2.6, '#d84a2a'); ctx.fillStyle = '#f2efe6'; ctx.fillRect(cx, by - 0.6, 6.4, 1.2);
        line(ctx, cx + 3, by - 2.4, cx + 3, by - 6, '#5a3d22', 0.8); poly(ctx, [cx + 3, by - 6, cx + 6, by - 5, cx + 3, by - 4], '#f0d040');
        break;
      }
      case 'harpoon': case 'shark': case 'gloom': {   // a fin cutting circles through the water
        const a = t * (type === 'shark' ? 0.9 : 0.7), fx = cx + Math.cos(a) * 7, fy = cy + Math.sin(a) * 3.2, dir = -Math.sin(a) >= 0 ? 1 : -1;
        const fc = type === 'gloom' ? '#3a2a4a' : type === 'shark' ? '#5a6a78' : '#4a6a8a', h = type === 'shark' ? 8 : 6;
        ell(ctx, fx, fy + 1, 6, 2.2, type === 'gloom' ? 'rgba(40,10,60,0.45)' : 'rgba(5,15,35,0.4)');
        poly(ctx, [fx - 3 * dir, fy + 1, fx + 0.5 * dir, fy - h, fx + 3 * dir, fy + 1], fc);
        poly(ctx, [fx - 3 * dir, fy + 1, fx + 0.5 * dir, fy - h, fx - 0.5 * dir, fy + 1], shade(fc, 0.25));
        ctx.strokeStyle = 'rgba(240,250,255,0.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(fx + 3 * dir, fy + 1); ctx.lineTo(fx + 6 * dir, fy + 2.2); ctx.moveTo(fx - 3 * dir, fy + 1); ctx.lineTo(fx - 7 * dir, fy + 2.5); ctx.stroke();
        if (type === 'gloom') glow(ctx, fx, fy - 2, 7, '170,80,220', 0.3);
        break;
      }
    }
  }

  // ------------------------------------------------------------ new skill objects
  function drawBoat(ctx, cx, cy, flip, now, sail) {
    const bob = Math.sin(now / 400) * 1.2;
    ell(ctx, cx, cy + 6, 22, 6, 'rgba(255,255,255,0.18)');
    ctx.save(); if (flip) { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); }
    poly(ctx, [cx - 20, cy - 6 + bob, cx + 22, cy - 6 + bob, cx + 15, cy + 5 + bob, cx - 15, cy + 5 + bob], '#6b4423');
    ctx.fillStyle = '#8a5a2e'; ctx.fillRect(cx - 20, cy - 7 + bob, 42, 3);
    if (sail !== false) {
      line(ctx, cx, cy - 6 + bob, cx, cy - 38 + bob, '#5a3d22', 2);
      poly(ctx, [cx + 1, cy - 36 + bob, cx + 16, cy - 14 + bob, cx + 1, cy - 12 + bob], '#f2ecd8');
      poly(ctx, [cx - 1, cy - 33 + bob, cx - 12, cy - 14 + bob, cx - 1, cy - 12 + bob], '#e0d8c0');
    }
    ctx.restore();
  }
  R.drawBoat = drawBoat;
  // ------------------------------------------------------------ outlined sprite painter
  // Every sprite is drawn twice: once fattened in a dark ink colour (giving a clean silhouette outline), then in colour on top.
  const INK = 'rgba(22,15,12,0.92)';
  function painter(ctx, outline) {
    const fillC = c => { ctx.fillStyle = outline ? INK : c; ctx.fill(); if (outline) { ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke(); } };
    return {
      o: outline,
      ell(x, y, rx, ry, c, hl = true) {
        ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, PI * 2); fillC(c);
        if (!outline && hl && rx >= 3 && ry >= 2.5) { ctx.fillStyle = shade(c, 0.13); ctx.beginPath(); ctx.ellipse(x - rx * 0.22, y - ry * 0.3, rx * 0.62, ry * 0.5, 0, 0, PI * 2); ctx.fill(); }
      },
      circ(x, y, r, c, hl) { this.ell(x, y, r, r, c, hl); },
      half(x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, r, PI, 0); ctx.closePath(); fillC(c); },
      poly(pts, c) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); fillC(c); },
      rect(x, y, w, h, c, r = 0) { ctx.beginPath(); if (r) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); fillC(c); },
      line(x1, y1, x2, y2, c, w) { ctx.strokeStyle = outline ? INK : c; ctx.lineWidth = w + (outline ? 2 : 0); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineCap = 'butt'; },
      curve(x1, y1, qx, qy, x2, y2, c, w) { ctx.strokeStyle = outline ? INK : c; ctx.lineWidth = w + (outline ? 2 : 0); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(qx, qy, x2, y2); ctx.stroke(); ctx.lineCap = 'butt'; },
      detail(fn) { if (!outline) fn(); },
    };
  }
  const sprite = (ctx, fn) => { fn(painter(ctx, true)); fn(painter(ctx, false)); };
  const eye = (ctx, x, y, r, c = '#141010') => { circ(ctx, x, y, r, c); circ(ctx, x + r * 0.35, y - r * 0.35, r * 0.42, 'rgba(255,255,255,0.9)'); };
  const glow = (ctx, x, y, r, rgb, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  R.sprite = sprite;
  R.drawers = () => ({ drawHunt, drawAltar, drawTree, drawRock, drawFishSpot, drawCourse, drawCrop });   // for previews and tests

  const rgbOf = h => { const n = parseInt(h.slice(1), 16); return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; };
  // a small carved symbol for each rune
  function glyph(ctx, x, y, t) {
    ctx.beginPath();
    switch (t) {
      case 'spark': ctx.moveTo(x - 2, y - 3); ctx.lineTo(x + 1, y - 0.5); ctx.lineTo(x - 1, y + 0.5); ctx.lineTo(x + 2, y + 3); break;
      case 'focus': ctx.arc(x, y, 2.6, 0, PI * 2); ctx.moveTo(x + 0.6, y); ctx.arc(x, y, 0.6, 0, PI * 2); break;
      case 'tide': ctx.moveTo(x - 3, y); ctx.quadraticCurveTo(x - 1.5, y - 2.5, x, y); ctx.quadraticCurveTo(x + 1.5, y + 2.5, x + 3, y); break;
      case 'stone': ctx.rect(x - 2.2, y - 2.2, 4.4, 4.4); break;
      case 'ember': ctx.moveTo(x, y - 3); ctx.lineTo(x + 2.4, y + 2.5); ctx.lineTo(x - 2.4, y + 2.5); ctx.closePath(); break;
      case 'storm': ctx.moveTo(x + 1, y - 3); ctx.lineTo(x - 1.5, y); ctx.lineTo(x + 1.5, y); ctx.lineTo(x - 1, y + 3); break;
      case 'growth': ctx.moveTo(x, y + 3); ctx.lineTo(x, y - 3); ctx.moveTo(x, y); ctx.lineTo(x - 2.2, y - 2); ctx.moveTo(x, y + 1); ctx.lineTo(x + 2.2, y - 1); break;
      case 'way': ctx.moveTo(x - 3, y); ctx.lineTo(x + 3, y); ctx.moveTo(x + 1, y - 2); ctx.lineTo(x + 3, y); ctx.lineTo(x + 1, y + 2); break;
      default: ctx.arc(x, y, 2.6, 0, PI * 2); ctx.moveTo(x - 1.8, y - 1.8); ctx.lineTo(x + 1.8, y + 1.8); ctx.moveTo(x + 1.8, y - 1.8); ctx.lineTo(x - 1.8, y + 1.8);
    }
    ctx.stroke();
  }
  function drawAltar(ctx, o, sx, sy, now) {
    const c = G.RUNES[o.type].c, cx = sx + 16, pu = 0.5 + Math.sin(now / 400 + o.seed * 6) * 0.5, rgb = rgbOf(c);
    sprite(ctx, P => {
      P.ell(cx, sy + 25, 16, 6, '#6e6a65', false);
      P.ell(cx, sy + 23.5, 13, 4.6, '#8a8680', false);
      P.poly([sx + 0.5, sy + 24, sx + 1.5, sy + 1, sx + 4.5, sy - 2, sx + 7.5, sy + 1, sx + 8, sy + 24], '#77736c');
      P.poly([sx + 24, sy + 24, sx + 24.5, sy + 1, sx + 27.5, sy - 2, sx + 30.5, sy + 1, sx + 31.5, sy + 24], '#77736c');
      P.rect(sx + 8.5, sy + 11, 15, 12, '#8a8680', 1.5);
      P.rect(sx + 7, sy + 8.5, 18, 3.5, '#a8a49e', 1);
      P.detail(() => {
        ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(sx + 19, sy + 12, 4.5, 11); ctx.fillRect(sx + 5.5, sy + 2, 2.5, 22); ctx.fillRect(sx + 28.5, sy + 2, 2.5, 22);
        ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(sx + 2, sy + 2, 1.2, 21); ctx.fillRect(sx + 25, sy + 2, 1.2, 21);
        ctx.fillStyle = '#5a7a3a'; ctx.fillRect(sx + 1, sy + 20, 6, 2); ctx.fillRect(sx + 25, sy + 18, 4, 1.5);
        ctx.strokeStyle = `rgba(${rgb},${0.45 + pu * 0.55})`; ctx.lineWidth = 1;
        glyph(ctx, sx + 4.5, sy + 9, o.type); glyph(ctx, sx + 27.5, sy + 9, o.type); glyph(ctx, cx, sy + 17, o.type);
        ctx.strokeStyle = `rgba(${rgb},${0.2 + pu * 0.3})`; ctx.beginPath(); ctx.ellipse(cx, sy + 24, 11, 3.8, 0, 0, PI * 2); ctx.stroke();
      });
    });
    const fy = sy + 1 + Math.sin(now / 600 + o.seed * 5) * 1.5;
    glow(ctx, cx, fy, 13, rgb, 0.3 + pu * 0.2);
    sprite(ctx, P => P.poly([cx, fy - 7, cx + 4, fy, cx, fy + 6, cx - 4, fy], c));
    poly(ctx, [cx, fy - 7, cx - 4, fy, cx, fy + 6], shade(c, 0.35));
    for (let i = 0; i < 3; i++) { const a = now / 900 + i * 2.1 + o.seed * 4; circ(ctx, cx + Math.cos(a) * 11, fy + 5 + Math.sin(a) * 3.5, 1.1, `rgba(${rgb},0.9)`); }
  }

  // ------------------------------------------------------------ hunting spots: a little scene for each creature
  function drawHunt(ctx, o, sx, sy, now) {
    const cx = sx + 16, base = sy + 24, dep = o.depleted, d = G.CREATURES[o.type];
    const ph = Math.sin(now / 700 + o.seed * 9), vis = !dep && ph > -0.3, pk = Math.max(0, Math.min(1, (ph + 0.3) / 0.6));
    const tuft = (x, y, c = '#4a8a2a') => { line(ctx, x, y, x - 1, y - 4, c, 1); line(ctx, x + 1.5, y, x + 2.5, y - 5, c, 1); line(ctx, x + 3, y, x + 3, y - 3.5, c, 1); };
    switch (o.type) {
      case 'quail': sprite(ctx, P => {
        P.ell(cx - 2, base, 11, 4.6, '#b09050', false);
        P.ell(cx - 2, base - 0.8, 7, 2.6, '#5a4020', false);
        P.detail(() => {
          ctx.strokeStyle = '#d8b868'; ctx.lineWidth = 0.7;
          for (let k = 0; k < 8; k++) { const a = k * 0.8; ctx.beginPath(); ctx.arc(cx - 2 + Math.cos(a) * 8.5, base + Math.sin(a) * 3.3, 2.6, a, a + 2.2); ctx.stroke(); }
          if (!dep) for (const [ex, ey] of [[-4.5, -1], [-1.5, -0.4], [1.2, -1.2]]) { ell(ctx, cx + ex, base + ey, 1.8, 1.3, '#f0e8d0'); circ(ctx, cx + ex + 0.5, base + ey - 0.2, 0.4, '#7a6a4a'); }
          tuft(sx + 2, base + 3); tuft(sx + 26, base + 2);
        });
        if (vis) {
          const qx = cx + 9, qy = base - 2 - pk * 1.5;
          P.ell(qx, qy, 5, 3.8, d.c); P.circ(qx + 4, qy - 3.5, 2.8, d.c, false);
          P.curve(qx + 4, qy - 6, qx + 3.5, qy - 10, qx + 6.5, qy - 9.5, '#3a2a1a', 0.8);
          P.poly([qx + 6.5, qy - 4.2, qx + 8.7, qy - 3.4, qx + 6.5, qy - 2.6], '#e0a030');
          P.detail(() => { eye(ctx, qx + 4.8, qy - 4, 0.7); ctx.fillStyle = '#f0e8d0'; for (let k = 0; k < 4; k++) ctx.fillRect(qx - 3 + k * 1.8, qy - 1 + (k % 2), 0.9, 0.9); line(ctx, qx + 2, qy - 2.5, qx + 6, qy - 2.5, '#f0e8d0', 0.6); });
        }
      }); break;
      case 'hare': sprite(ctx, P => {
        P.ell(cx, base, 13, 6, '#7a5a3a', false);
        P.ell(cx - 1, base - 1, 6, 3, '#140c06', false);
        if (vis) {
          const hy = base - 1 - pk * 6;
          P.ell(cx - 3, hy - 6, 1.5, 5, d.c, false); P.ell(cx + 1, hy - 6.5, 1.5, 5, d.c, false);
          P.ell(cx - 1, hy, 4.5, 3.8, d.c, false);
          P.detail(() => { ell(ctx, cx - 3, hy - 6, 0.6, 3.5, '#e8b8b0'); ell(ctx, cx + 1, hy - 6.5, 0.6, 3.5, '#e8b8b0'); eye(ctx, cx - 2.7, hy - 0.6, 0.8); eye(ctx, cx + 0.8, hy - 0.6, 0.8); circ(ctx, cx - 1, hy + 1.3, 0.7, '#d88a8a'); });
        }
        P.detail(() => {
          ctx.fillStyle = '#7a5a3a'; ctx.beginPath(); ctx.ellipse(cx - 1, base + 0.8, 7.5, 2.4, 0, 0, PI); ctx.fill();
          for (const [a, b] of [[-9, 2], [8, 1.5], [6, -3.5], [-7, -3]]) circ(ctx, cx + a, base + b, 1.2, '#9a7a58');
          tuft(cx + 8, base - 2); tuft(sx + 2, base + 3);
          if (!dep) { line(ctx, cx + 9, base + 3, cx + 13, base + 1.5, '#e8802a', 1.6); line(ctx, cx + 13, base + 1.5, cx + 14.5, base, '#4a9a2a', 0.8); }
        });
      }); break;
      case 'fox': sprite(ctx, P => {
        P.poly([sx, base + 4, sx + 3, base - 8, sx + 11, base - 13, sx + 22, base - 12, sx + 30, base - 6, sx + 32, base + 4], '#6a5236');
        P.half(cx, base + 3, 7, '#140c06');
        if (vis) {
          const fy = base + 1.5 - pk * 3;
          P.poly([cx - 5, fy - 3, cx - 4, fy - 9, cx - 1.5, fy - 5], d.c); P.poly([cx + 5, fy - 3, cx + 4, fy - 9, cx + 1.5, fy - 5], d.c);
          P.ell(cx, fy - 2, 5, 3.8, d.c, false); P.poly([cx - 3, fy - 1, cx + 3, fy - 1, cx, fy + 3], '#f4ece0');
          P.detail(() => { eye(ctx, cx - 2, fy - 3, 0.8, '#2a1a08'); eye(ctx, cx + 2, fy - 3, 0.8, '#2a1a08'); circ(ctx, cx, fy + 2.6, 0.8, '#111'); ell(ctx, cx - 4, fy - 7, 0.6, 1.4, '#2a1a10'); ell(ctx, cx + 4, fy - 7, 0.6, 1.4, '#2a1a10'); });
        }
        P.ell(sx + 5, base + 2.5, 3.8, 2.6, '#7e7a75'); P.ell(sx + 27.5, base + 1.5, 4, 3, '#7e7a75');
        P.detail(() => { ctx.fillStyle = shade('#6a5236', 0.15); ctx.fillRect(sx + 6, base - 9, 18, 1.2); tuft(sx + 9, base - 11); tuft(sx + 20, base - 11); line(ctx, sx + 24, base - 4, sx + 27, base - 1, '#3a2814', 0.8);
          for (const [a, b] of [[4, -3], [8, 1]]) ell(ctx, cx + a + 8, base + b, 1.4, 0.9, 'rgba(240,240,230,0.7)'); });   // a few scattered bones
      }); break;
      case 'sandlizard': sprite(ctx, P => {
        P.ell(cx, base + 0.5, 13, 5, '#d8c08a', false);
        P.ell(cx + 1, base - 2, 10, 4, '#a89878');
        P.ell(sx + 4, base + 1.5, 2.6, 2, '#9a8a6a');
        P.rect(sx + 26, base - 9, 3, 10, '#5a8a4a', 1.5); P.rect(sx + 23.5, base - 6, 2.5, 2, '#5a8a4a', 1); P.rect(sx + 23.5, base - 8, 2, 3, '#5a8a4a', 1);
        P.detail(() => { ctx.strokeStyle = '#c8ae78'; ctx.lineWidth = 0.6; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(cx - 6 + k * 6, base + 4, 4, PI * 1.15, PI * 1.85); ctx.stroke(); } ell(ctx, cx - 2, base - 4, 6, 1.4, shade('#a89878', 0.15)); });
        if (vis) {
          const t = Math.sin(now / 200 + o.seed) * 2, lx = cx - 1, ly = base - 3.5;
          P.curve(lx - 5, ly, lx - 10, ly - 1 + t, lx - 13, ly + 1 + t, d.c, 1.4);
          for (const [a, b] of [[-3, 1], [3, 1]]) { P.line(lx + a, ly, lx + a - 2, ly + 2.5, shade(d.c, -0.2), 0.9); P.line(lx + a, ly, lx + a + 1, ly - 2.5, shade(d.c, -0.2), 0.9); }
          P.ell(lx, ly, 6, 2.2, d.c, false); P.ell(lx + 6.5, ly - 0.5, 2.6, 1.8, d.c, false);
          P.detail(() => { eye(ctx, lx + 7, ly - 1.1, 0.6); for (let k = -4; k <= 3; k += 2.5) circ(ctx, lx + k, ly - 0.5, 0.6, shade(d.c, -0.3)); });
        }
      }); break;
      case 'frostowl': sprite(ctx, P => {
        P.ell(cx, base + 2.5, 8, 2.5, '#5a4a3a', false);
        P.rect(cx - 5, base - 10, 10, 13, '#5a4a3a', 2);
        P.line(cx + 4, base - 5, cx + 12, base - 10, '#5a4a3a', 1.6);
        P.ell(cx, base - 10, 6, 2.2, '#f4f8fa', false);
        P.detail(() => { ctx.fillStyle = '#4a3a2a'; ctx.fillRect(cx + 1, base - 8, 1.4, 10); ctx.fillRect(cx - 3, base - 6, 1, 7); ell(ctx, cx + 11, base - 10.5, 2.5, 1, '#f4f8fa'); ell(ctx, cx + 4, base + 3, 6, 1.4, '#f4f8fa'); });
        if (vis) {
          const oy = base - 11, tilt = Math.sin(now / 1300 + o.seed * 4) * 0.8;
          P.ell(cx, oy - 5, 5.5, 6.5, d.c); P.circ(cx + tilt, oy - 12, 4.8, d.c, false);
          P.poly([cx - 4.5 + tilt, oy - 14.5, cx - 3.8 + tilt, oy - 18, cx - 1.5 + tilt, oy - 15.5], d.c); P.poly([cx + 4.5 + tilt, oy - 14.5, cx + 3.8 + tilt, oy - 18, cx + 1.5 + tilt, oy - 15.5], d.c);
          P.detail(() => {
            const blink = (now / 1000 + o.seed * 7) % 4 < 0.15, ex = cx + tilt;
            if (blink) { line(ctx, ex - 3.4, oy - 12, ex - 0.8, oy - 12, '#5a5a60', 0.8); line(ctx, ex + 0.8, oy - 12, ex + 3.4, oy - 12, '#5a5a60', 0.8); }
            else { circ(ctx, ex - 2, oy - 12, 1.7, '#f0c030'); circ(ctx, ex + 2, oy - 12, 1.7, '#f0c030'); circ(ctx, ex - 2, oy - 12, 0.75, '#111'); circ(ctx, ex + 2, oy - 12, 0.75, '#111'); }
            poly(ctx, [ex - 0.8, oy - 10.6, ex + 0.8, oy - 10.6, ex, oy - 8.8], '#8a8a90');
            ell(ctx, cx - 3.5, oy - 4.5, 2, 4.5, shade(d.c, -0.12)); ell(ctx, cx + 3.5, oy - 4.5, 2, 4.5, shade(d.c, -0.12));
            ctx.fillStyle = '#9aa4b0'; for (let k = 0; k < 5; k++) ctx.fillRect(cx - 2 + (k % 3) * 1.8, oy - 6 + Math.floor(k / 3) * 2.5, 0.9, 0.9);
          });
        }
      }); break;
      case 'embernewt': sprite(ctx, P => {
        P.ell(cx, base, 13.5, 5.5, '#4a4542', false);
        P.ell(cx, base - 0.5, 9.5, 3.6, '#e05a2a', false);
        for (const [a, b, r] of [[-11, 0, 2.6], [10.5, -1, 2.4], [-5, 3.5, 2.2], [6, 3.6, 2.4], [0, -4, 2]]) P.ell(cx + a, base + b, r, r * 0.75, '#5a5450');
        P.detail(() => {
          glow(ctx, cx, base - 1, 12, '255,120,40', 0.45);
          ell(ctx, cx - 1, base - 1, 5.5, 1.8, '#ffb040');
          for (let i = 0; i < 3; i++) { const k = (now / 1100 + i / 3 + o.seed) % 1; circ(ctx, cx - 5 + i * 5, base - 0.5 - k * 2, 0.8 + k, `rgba(255,220,120,${1 - k})`); }
          if (vis) {
            const a = now / 900 + o.seed * 6, nx = cx + Math.cos(a) * 5, ny = base - 0.5 + Math.sin(a) * 1.6;
            ctx.save(); ctx.translate(nx, ny); ctx.rotate(a + PI / 2); ctx.scale(1, 0.6);
            ell(ctx, 0, 0, 3.2, 1.3, '#2a1008'); circ(ctx, 3, 0, 1.4, '#3a1810'); line(ctx, -3, 0, -6, Math.sin(now / 150) * 1.5, '#2a1008', 1);
            circ(ctx, 3.6, -0.7, 0.45, '#ffb040'); circ(ctx, 3.6, 0.7, 0.45, '#ffb040'); ctx.restore();
          }
        });
      }); break;
      case 'salamander': sprite(ctx, P => {
        P.ell(cx, base + 1.5, 13, 4.5, '#3a4a2a', false);
        P.rect(sx + 3, base - 7, 25, 7.5, '#5a4028', 3.5);
        P.ell(sx + 28, base - 3.2, 2.4, 3.6, '#8a6a48', false);
        P.detail(() => {
          ctx.fillStyle = '#4a3420'; for (let k = 0; k < 4; k++) ctx.fillRect(sx + 6 + k * 5.5, base - 5 + (k % 2), 3.5, 0.8);
          ell(ctx, sx + 10, base - 6.8, 4, 1.4, '#4a7a2a'); ell(ctx, sx + 20, base - 6.6, 3, 1.2, '#5a8a32');
          ctx.strokeStyle = '#6a5038'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.ellipse(sx + 28, base - 3.2, 1.2, 2, 0, 0, PI * 2); ctx.stroke();
          for (const [a, b] of [[-11, -1], [-8, 0]]) { ctx.fillStyle = '#e8e0d0'; ctx.fillRect(cx + a - 0.4, base + b - 2, 0.8, 2); ctx.fillStyle = '#c83a2a'; ctx.beginPath(); ctx.arc(cx + a, base + b - 2, 1.6, PI, 0); ctx.fill(); }
          ell(ctx, cx + 9, base + 3, 3.5, 1, 'rgba(120,170,200,0.5)');
        });
        if (vis) {
          const lx = cx - 1 + Math.sin(now / 1500 + o.seed * 4) * 6, ly = base - 8.3;
          P.curve(lx - 4, ly, lx - 8, ly - 0.5, lx - 10, ly + 1.5, d.c, 1.3);
          for (const k of [-2.5, 2.5]) { P.line(lx + k, ly, lx + k - 1.5, ly + 2, d.c, 0.8); }
          P.ell(lx, ly, 4.6, 1.7, d.c, false); P.ell(lx + 5, ly - 0.3, 2.1, 1.5, d.c, false);
          P.detail(() => { for (const k of [-2.5, 0, 2.5]) circ(ctx, lx + k, ly - 0.4, 0.55, '#f0d030'); eye(ctx, lx + 5.6, ly - 0.8, 0.5); });
        }
      }); break;
      case 'voidmoth': sprite(ctx, P => {
        P.ell(cx - 4, base + 2.5, 6, 2, '#2a2030', false);
        P.line(cx - 4, base + 2, cx - 4, base - 22, '#3a2a3a', 1.6); P.line(cx - 4.5, base - 22, cx + 4, base - 22, '#3a2a3a', 1.4);
        P.rect(cx + 1, base - 20, 6, 8.5, '#2a2030', 1.5);
        P.detail(() => {
          const pu = 0.6 + Math.sin(now / 300 + o.seed * 5) * 0.25;
          ctx.fillStyle = `rgba(210,150,255,${pu})`; ctx.fillRect(cx + 2.2, base - 18.6, 3.6, 5.6);
          glow(ctx, cx + 4, base - 16, 14, '170,90,230', pu * 0.45);
          line(ctx, cx + 4, base - 22, cx + 4, base - 20, '#3a2a3a', 0.8);
          for (const [a, b] of [[-10, 2], [8, 3], [10, 0]]) { line(ctx, cx + a, base + b, cx + a, base + b - 4, '#3a2a4a', 0.8); circ(ctx, cx + a, base + b - 4.5, 1.2, '#6a3a8a'); }
          if (vis) for (let i = 0; i < 3; i++) {
            const a = now / (500 + i * 130) + i * 2 + o.seed * 9, mx = cx + 4 + Math.cos(a) * (6 + i * 2), my = base - 16 + Math.sin(a * 1.3) * (4 + i);
            const f = Math.abs(Math.sin(now / 45 + i)) * 2.2 + 0.6;
            ell(ctx, mx - 1.4, my, f, 1.6, d.c); ell(ctx, mx + 1.4, my, f, 1.6, d.c);
            ell(ctx, mx - 1.4, my, f * 0.5, 0.8, shade(d.c, 0.4)); ell(ctx, mx + 1.4, my, f * 0.5, 0.8, shade(d.c, 0.4));
            ell(ctx, mx, my, 0.7, 1.6, '#1a1020');
          }
        });
      }); break;
      case 'stormhawk': sprite(ctx, P => {
        P.poly([sx + 1, base + 4, sx + 4, base - 6, sx + 11, base - 11, sx + 21, base - 10, sx + 29, base - 4, sx + 31, base + 4], '#6a6660');
        P.ell(cx, base - 10.5, 9, 3.2, '#7a5a30', false);
        P.detail(() => {
          ell(ctx, sx + 10, base - 8, 5, 2, shade('#6a6660', 0.15)); line(ctx, sx + 14, base - 4, sx + 18, base + 2, '#4a4642', 0.8);
          ctx.strokeStyle = '#5a3e1e'; ctx.lineWidth = 0.7; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(cx - 9 + k * 3, base - 9); ctx.lineTo(cx - 6 + k * 3 - (k % 2) * 4, base - 13); ctx.stroke(); }
          ell(ctx, cx, base - 11.5, 5, 1.4, '#3a2810');
        });
        if (vis) {
          const hx = cx + 1, hy = base - 12;
          P.poly([hx - 3, hy - 3, hx - 7, hy + 1, hx - 4, hy + 1.5], shade(d.c, -0.25));
          P.ell(hx, hy - 5, 4.5, 5.5, d.c); P.circ(hx + 2.5, hy - 11.5, 3, d.c, false);
          P.poly([hx + 5, hy - 12.2, hx + 7.5, hy - 11, hx + 5.8, hy - 9.6], '#e8c040');
          P.detail(() => { ell(ctx, hx - 1.5, hy - 4.5, 2.6, 4.5, shade(d.c, -0.2)); ell(ctx, hx + 1, hy - 3, 2.2, 3, '#e8ecf4'); eye(ctx, hx + 3.6, hy - 12.2, 0.8, '#3a2008'); line(ctx, hx + 2.4, hy - 13.4, hx + 5, hy - 12.8, '#2a3a5a', 0.8); });
        }
        P.detail(() => { const k = (now / 1000 + o.seed * 5) % 5; if (k < 0.15) { ctx.strokeStyle = `rgba(200,220,255,${1 - k / 0.15})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx + 26, sy - 14); ctx.lineTo(sx + 23, sy - 7); ctx.lineTo(sx + 26, sy - 6); ctx.lineTo(sx + 22, sy + 1); ctx.stroke(); } });
      }); break;
      case 'starstag': {
        sprite(ctx, P => { P.ell(cx, base + 0.5, 14, 5, '#3a6a3a', false); P.detail(() => ell(ctx, cx, base, 10, 3.4, '#4a7a42')); });
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * PI * 2, fx = cx + Math.cos(a) * 11.5, fy = base + 0.5 + Math.sin(a) * 4, tw = 0.5 + 0.5 * Math.sin(now / 400 + i * 1.7 + o.seed * 9);
          glow(ctx, fx, fy - 1, 4, '220,220,255', 0.25 + tw * 0.3); line(ctx, fx, fy, fx, fy - 2, '#3a7a3a', 0.8); circ(ctx, fx, fy - 2.4, 1.1, '#e8e4ff');
        }
        if (vis) {
          ctx.save(); ctx.globalAlpha = 0.45 + pk * 0.55;
          const gx = cx - 1, gy = base - 1;
          sprite(ctx, P => {
            for (const k of [-5, -3, 3.5, 5.5]) P.line(gx + k, gy - 7, gx + k + (k > 0 ? 0.5 : -0.5), gy, shade(d.c, -0.2), 1);
            P.ell(gx, gy - 9, 7, 3.8, d.c);
            P.poly([gx + 4, gy - 11, gx + 7, gy - 17, gx + 9.5, gy - 16, gx + 7.5, gy - 9], d.c);
            P.ell(gx + 9.5, gy - 17, 3, 2, d.c, false);
            P.poly([gx - 7, gy - 11, gx - 9.5, gy - 12, gx - 7, gy - 9], d.c);
          });
          ctx.strokeStyle = '#f0e8c0'; ctx.lineWidth = 0.9; ctx.beginPath();
          ctx.moveTo(gx + 8.5, gy - 18.5); ctx.lineTo(gx + 6, gy - 24); ctx.moveTo(gx + 7, gy - 21.5); ctx.lineTo(gx + 4, gy - 22.5); ctx.moveTo(gx + 6.6, gy - 22.8); ctx.lineTo(gx + 8.5, gy - 26);
          ctx.moveTo(gx + 10, gy - 18.5); ctx.lineTo(gx + 12, gy - 24); ctx.moveTo(gx + 11, gy - 21.5); ctx.lineTo(gx + 14, gy - 22.5); ctx.stroke();
          eye(ctx, gx + 10.2, gy - 17.5, 0.6, '#2a2a5a');
          for (let i = 0; i < 4; i++) { const a = now / 600 + i * 1.6; circ(ctx, gx + Math.cos(a) * 9, gy - 12 + Math.sin(a * 1.3) * 6, 0.8, 'rgba(255,255,255,0.9)'); }
          ctx.restore();
        }
        break;
      }
      default: {   // any creature without its own scene: a burrow with the creature peeking out
        ell(ctx, cx, base, 12, 6, '#6b4a2f'); ell(ctx, cx, base - 1, 9, 4, '#4a3020'); ell(ctx, cx, base - 1, 5, 2.5, '#1a1008');
        if (vis) { circ(ctx, cx + 2, base - 5 - pk * 3, 4, d.c); circ(ctx, cx + 3.5, base - 6 - pk * 3, 0.9, '#111'); }
      }
    }
  }

  // one plant in a farm patch; st runs from 0 (just sown) to 1 (ready). (x, y) is where its stem meets the soil
  function drawCrop(ctx, id, c, x, y, st, sw) {
    const g = '#4a9a3a', gl = '#62b24a', gd = '#357a2a';
    if (st < 0.15) { line(ctx, x, y, x - 1, y - 2, gl, 1); line(ctx, x, y, x + 1.2, y - 2.2, gl, 1); return; }   // seedling
    if (c.herb) {   // a bushy sprig, flowering in the herb's colour when grown
      const h = 3 + st * 6;
      for (let i = -2; i <= 2; i++) { line(ctx, x, y, x + i * 1.6 + sw, y - h + Math.abs(i), i % 2 ? gd : g, 1); ell(ctx, x + i * 1.8 + sw, y - h + Math.abs(i) + 0.5, 1.4, 0.8, gl); }
      if (st > 0.6) for (let i = 0; i < 3; i++) { const fx = x - 2.5 + i * 2.5 + sw, fy = y - h - 1 + (i % 2); circ(ctx, fx, fy, 0.8 + st * 0.9, c.c); circ(ctx, fx - 0.3, fy - 0.3, 0.4, shade(c.c, 0.5)); }
      return;
    }
    switch (id) {
      case 'turnip': case 'cabbage': {
        if (id === 'turnip') {
          for (let i = -1; i <= 1; i++) { ctx.save(); ctx.translate(x, y - 1); ctx.rotate(i * 0.55 + sw * 0.1); ell(ctx, 0, -2 - st * 2.5, 1.3 + st * 0.6, 2 + st * 2.5, i ? g : gl); ctx.restore(); }
          if (st > 0.5) { ell(ctx, x, y + 0.5, 1.5 + st * 1.4, 1.2 + st, c.c); ell(ctx, x, y - 0.3, 1.5 + st, 0.6, '#b080c8'); }
        } else {
          const r = 1.5 + st * 3;
          for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; ell(ctx, x + Math.cos(a) * r * 0.8, y - r * 0.6 + Math.sin(a) * r * 0.4, r * 0.6, r * 0.45, gd); }
          circ(ctx, x, y - r * 0.7, r * 0.75, c.c); circ(ctx, x - r * 0.25, y - r * 0.9, r * 0.3, shade(c.c, 0.3));
          ctx.strokeStyle = shade(c.c, -0.3); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(x, y - r * 0.7, r * 0.45, 0.3, 2.4); ctx.stroke();
        }
        break;
      }
      case 'sweetcorn': {
        const h = 3 + st * 13;
        line(ctx, x, y, x + sw, y - h, '#6aa040', 1.3);
        for (let i = 1; i <= 3; i++) { const ly = y - h * i / 4; line(ctx, x + sw * i / 4, ly, x - 3.5 + sw, ly - 2.5, g, 0.9); line(ctx, x + sw * i / 4, ly + 1, x + 3.5 + sw, ly - 1.5, gl, 0.9); }
        if (st > 0.6) { ell(ctx, x + 1.4 + sw * 0.5, y - h * 0.55, 1.2, 2.6, c.c); line(ctx, x + 1.4 + sw * 0.5, y - h * 0.55 + 2.6, x + 0.6, y - h * 0.4, gl, 0.8); line(ctx, x + sw, y - h, x + sw - 1, y - h - 2, '#d8c060', 0.6); line(ctx, x + sw, y - h, x + sw + 1.2, y - h - 1.8, '#d8c060', 0.6); }
        break;
      }
      case 'strawberry': {
        const r = 1.5 + st * 2.5;
        for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + 0.4; ell(ctx, x + Math.cos(a) * r, y - 1.5 + Math.sin(a) * r * 0.5, 1.8, 1.2, i % 2 ? g : gl); }
        if (st > 0.4) for (const [a, b] of [[-2.5, 0], [2.4, -0.5], [0, -2.5]]) { if (st < 0.7 && b < 0) continue; poly(ctx, [x + a - 1.1, y + b - 1, x + a + 1.1, y + b - 1, x + a, y + b + 1.3], st > 0.8 ? c.c : '#e8e0b0'); circ(ctx, x + a, y + b - 1.2, 0.6, gl); }
        break;
      }
      case 'pumpkin': {
        ctx.strokeStyle = g; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x, y - 3, x + 4, y - 1); ctx.stroke();
        for (const a of [-3, 0.5, 3.5]) ell(ctx, x + a, y - 2.2 + (a > 0 ? 0.5 : 0), 1.8, 1.4, gd);
        if (st > 0.35) {
          const r = 1 + st * 2.6, col = st > 0.8 ? c.c : '#a8b848';
          ell(ctx, x - r * 0.45, y - r * 0.5, r * 0.6, r * 0.75, shade(col, -0.15)); ell(ctx, x + r * 0.45, y - r * 0.5, r * 0.6, r * 0.75, shade(col, -0.15)); ell(ctx, x, y - r * 0.5, r * 0.6, r * 0.8, col);
          line(ctx, x, y - r * 1.2, x + 0.8, y - r * 1.2 - 1.5, '#5a7a2a', 1);
        }
        break;
      }
      default: { const h = 3 + st * 7; line(ctx, x, y, x + sw, y - h, g, 1.4); ell(ctx, x - 2, y - h, 2 + st * 2, 1.5 + st, gl); if (st >= 1) circ(ctx, x, y - 1, 2.5, c.c); }
    }
  }
  // ------------------------------------------------------------ agility courses: the starting obstacle, themed by course
  function drawCourse(ctx, o, sx, sy, now) {
    const cx = sx + 16, t = now / 1000 + o.seed * 7;
    const flag = (x, y, c) => sprite(ctx, P => { P.line(x, y, x, y - 16, '#5a3d22', 1.2); P.poly([x, y - 16, x + 7 + Math.sin(t * 4) * 0.8, y - 14, x, y - 11.5], c); });
    switch (o.type) {
      case 'meadow': sprite(ctx, P => {   // a balance log on two stumps, and a hurdle
        P.rect(sx + 1, sy + 18, 6, 9, '#6b4a2b', 1); P.rect(sx + 21, sy + 18, 6, 9, '#6b4a2b', 1);
        P.rect(sx - 1, sy + 14, 30, 5, '#8a6038', 2.5); P.ell(sx + 29, sy + 16.5, 1.6, 2.5, '#c8a070', false);
        P.rect(sx + 26, sy + 4, 2, 10, '#5a3d22'); P.rect(sx + 34, sy + 4, 2, 10, '#5a3d22'); P.rect(sx + 25, sy + 5, 12, 2.2, '#d8c8a0', 1);
        P.detail(() => { ctx.fillStyle = '#6a4828'; for (let k = 2; k < 27; k += 5) ctx.fillRect(sx + k, sy + 15.5, 3, 0.7); ctx.fillStyle = '#d04a3a'; ctx.fillRect(sx + 28, sy + 5, 2.5, 2.2); ctx.fillRect(sx + 33, sy + 5, 2.5, 2.2); });
      }); flag(sx + 2, sy + 14, '#5ab04a'); break;
      case 'river': sprite(ctx, P => {   // a rope swing between tall posts, stepping stones beneath
        for (const [a, b, r] of [[2, 24, 4], [13, 26, 4.5], [24, 23.5, 4]]) P.ell(sx + a, sy + b, r, r * 0.55, '#7e7a75');
        P.rect(sx - 1, sy - 10, 3, 36, '#5a3d22'); P.rect(sx + 30, sy - 10, 3, 36, '#5a3d22'); P.rect(sx - 2, sy - 12, 36, 3, '#6b4a2b', 1);
        const sw = Math.sin(t * 1.6) * 0.35;
        P.line(cx, sy - 9, cx + Math.sin(sw) * 18, sy - 9 + Math.cos(sw) * 18, '#c9b37a', 1);
        P.ell(cx + Math.sin(sw) * 18, sy - 9 + Math.cos(sw) * 18, 1.6, 1.2, '#a88a50', false);
        P.detail(() => { for (const [a, b, r] of [[2, 24, 4], [13, 26, 4.5], [24, 23.5, 4]]) { ell(ctx, sx + a - 1, sy + b - 1, r * 0.5, r * 0.25, '#9a968f'); ctx.strokeStyle = 'rgba(200,230,255,0.6)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(sx + a, sy + b + 1.5, r + 1.5, r * 0.45, 0, 0, PI); ctx.stroke(); } });
      }); flag(sx + 31, sy - 9, '#3a8ae0'); break;
      case 'frost': sprite(ctx, P => {   // an icy climbing wall with a knotted rope
        P.rect(sx + 1, sy - 6, 30, 34, '#8a9098', 2);
        P.rect(sx, sy - 8, 32, 4, '#f2f6f8', 2);
        P.line(cx + 4, sy - 6, cx + 4 + Math.sin(t) * 0.6, sy + 24, '#c9b37a', 1.2);
        P.detail(() => {
          ctx.fillStyle = '#727880'; for (let r = 0; r < 6; r++) { ctx.fillRect(sx + 2, sy - 2 + r * 5.5, 28, 0.8); for (let k = (r % 2 ? 5 : 0) + 3; k < 30; k += 10) ctx.fillRect(sx + k, sy - 2 + r * 5.5, 0.8, 5.5); }
          ctx.fillStyle = 'rgba(190,230,255,0.55)'; ctx.fillRect(sx + 4, sy + 2, 6, 14); ctx.fillRect(sx + 22, sy + 8, 5, 12);
          for (let k = 0; k < 5; k++) poly(ctx, [sx + 3 + k * 6, sy - 4, sx + 5 + k * 6, sy - 4, sx + 4 + k * 6, sy + 1 + (k % 2) * 2], '#d8f0ff');
          for (let k = 0; k < 4; k++) circ(ctx, cx + 4, sy + 1 + k * 6, 1.1, '#a8905a');
          for (const [a, b] of [[8, 6], [20, 2], [12, 16], [24, 20]]) ell(ctx, sx + a, sy + b, 1.8, 1, '#5a5048');
        });
      }); flag(sx + 31, sy - 6, '#80d0f0'); break;
      case 'dune': sprite(ctx, P => {   // sandstone pillars of different heights to leap between
        for (const [a, h, w] of [[1, 12, 8], [12, 20, 8], [23, 15, 8]]) {
          P.rect(sx + a, sy + 27 - h, w, h, '#c8a46a', 1); P.rect(sx + a - 1, sy + 26 - h, w + 2, 2.5, '#d8b880', 1);
          P.detail(() => { ctx.fillStyle = '#a8844a'; ctx.fillRect(sx + a + w - 2.5, sy + 28.5 - h, 2.5, h - 1.5); for (let y = sy + 31 - h; y < sy + 27; y += 4) ctx.fillRect(sx + a, y, w - 2.5, 0.6); });
        }
        P.ell(cx, sy + 28, 16, 2.5, '#e0c890', false);
      }); flag(sx + 16, sy + 7, '#e8862a'); break;
      case 'ember': sprite(ctx, P => {   // scorched crags with glowing cracks and a chain between them
        P.poly([sx - 2, sy + 28, sx, sy + 8, sx + 5, sy + 2, sx + 10, sy + 9, sx + 11, sy + 28], '#4a4240');
        P.poly([sx + 20, sy + 28, sx + 22, sy + 6, sx + 28, sy - 2, sx + 33, sy + 7, sx + 34, sy + 28], '#4a4240');
        P.curve(sx + 7, sy + 8, cx, sy + 16 + Math.sin(t * 2), sx + 25, sy + 5, '#8a8480', 1.2);
        P.detail(() => {
          const pu = 0.6 + Math.sin(t * 3) * 0.3;
          ctx.strokeStyle = `rgba(255,120,40,${pu})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(sx + 4, sy + 12); ctx.lineTo(sx + 6, sy + 18); ctx.lineTo(sx + 4, sy + 24); ctx.moveTo(sx + 27, sy + 6); ctx.lineTo(sx + 25, sy + 14); ctx.lineTo(sx + 28, sy + 22); ctx.stroke();
          glow(ctx, cx, sy + 26, 10, '255,110,40', 0.35 * pu);
          for (let i = 0; i < 6; i++) circ(ctx, sx + 9 + i * 2.6, sy + 9 + Math.sin(i / 5 * PI) * 6 + Math.sin(t * 2) * (i / 5) * (1 - i / 5) * 4, 0.8, '#b8b0a8');
        });
      }); flag(sx + 5, sy + 2, '#e05a2a'); break;
      case 'blight': sprite(ctx, P => {   // a gauntlet of thorny posts and a swinging spiked log
        P.rect(sx - 1, sy - 8, 4, 36, '#3a2a36'); P.rect(sx + 29, sy - 8, 4, 36, '#3a2a36'); P.rect(sx - 2, sy - 10, 36, 3, '#4a3a46', 1);
        for (const a of [3, 9, 15, 21, 27]) P.poly([sx + a - 2, sy + 28, sx + a, sy + 20 + (a % 2) * 2, sx + a + 2, sy + 28], '#5a2a4a');
        const a = Math.sin(t * 1.8) * 0.6, lx = cx + Math.sin(a) * 16, ly = sy - 8 + Math.cos(a) * 16;
        P.line(cx - 4, sy - 8, lx - 4, ly, '#6a6068', 0.8); P.line(cx + 4, sy - 8, lx + 4, ly, '#6a6068', 0.8);
        P.rect(lx - 9, ly - 2.5, 18, 5, '#4a3020', 2.5);
        for (const k of [-6, -2, 2, 6]) P.poly([lx + k - 1, ly + 2, lx + k, ly + 5.5, lx + k + 1, ly + 2], '#c8c0b8');
        P.detail(() => { for (const k of [3, 15, 27]) circ(ctx, sx + k, sy + 26, 0.8, '#c060e0'); ctx.fillStyle = '#2a1a26'; for (let y = sy - 4; y < sy + 26; y += 6) { ctx.fillRect(sx + 2.5, y, 2, 0.8); ctx.fillRect(sx + 28, y + 3, 2, 0.8); } });
      }); flag(sx + 1, sy - 9, '#9a3ac0'); break;
      default: sprite(ctx, P => { P.rect(sx + 2, sy + 4, 4, 24, '#5a3d22'); P.rect(sx + 26, sy + 4, 4, 24, '#5a3d22'); P.rect(sx + 1, sy + 14, 30, 4, '#8a5a2e'); });
    }
  }

  // ------------------------------------------------------------ house furniture
  const QUILTS = ['#b84a4a', '#4a7ab8', '#5a9a4a', '#a8784a', '#8a4aa8', '#c89a3a'];
  function drawDecor(ctx, o, sx, sy, now) {
    const cx = sx + 16, wood = '#8a5e36', dk = '#5a3d22', q = QUILTS[(o.seed * 60 | 0) % QUILTS.length];
    if (o.type !== 'rug') shadow(ctx, cx, sy + 28, 12, 3.5);
    switch (o.type) {
      case 'rug': {
        ell(ctx, cx, sy + 17, 14, 10, shade(q, -0.15)); ell(ctx, cx, sy + 17, 11.5, 8, q);
        ctx.strokeStyle = '#e8d8a8'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(cx, sy + 17, 8, 5.4, 0, 0, PI * 2); ctx.stroke();
        poly(ctx, [cx, sy + 13.5, cx + 4, sy + 17, cx, sy + 20.5, cx - 4, sy + 17], '#e8d8a8'); circ(ctx, cx, sy + 17, 1.3, shade(q, -0.3));
        ctx.fillStyle = '#e8d8a8'; for (let k = -10; k <= 10; k += 2.5) { ctx.fillRect(cx + k - 0.3, sy + 6.5 + Math.abs(k) * 0.15, 0.6, 1.4); ctx.fillRect(cx + k - 0.3, sy + 26.2 - Math.abs(k) * 0.15, 0.6, 1.4); }
        break;
      }
      case 'bed': sprite(ctx, P => {
        P.rect(sx + 4, sy + 1, 24, 6, dk, 2);                 // headboard
        P.rect(sx + 5, sy + 4, 22, 23, wood, 2);              // frame
        P.rect(sx + 6.5, sy + 5.5, 19, 7, '#f2eee4', 2.5);    // pillow
        P.rect(sx + 6, sy + 11, 20, 15, q, 2);                // quilt
        P.detail(() => {
          ctx.fillStyle = shade(q, 0.2); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2) ctx.fillRect(sx + 6 + c * 5, sy + 11 + r * 5, 5, 5);
          ctx.fillStyle = '#f2eee4'; ctx.fillRect(sx + 6, sy + 11, 20, 2);
          ell(ctx, cx, sy + 8.5, 7, 2, '#ffffff');
          ctx.fillStyle = shade(wood, 0.2); ctx.fillRect(sx + 5, sy + 2, 22, 1);
        });
      }); break;
      case 'chest': sprite(ctx, P => {
        P.rect(sx + 5, sy + 12, 22, 15, '#7a4e2a', 1.5);
        P.rect(sx + 4.5, sy + 8, 23, 6, '#8a5a32', 3);
        P.detail(() => {
          ctx.fillStyle = '#5a5a62'; ctx.fillRect(sx + 9, sy + 8, 2.2, 19); ctx.fillRect(sx + 21, sy + 8, 2.2, 19); ctx.fillRect(sx + 5, sy + 13, 22, 1.6);
          ctx.fillStyle = '#d8b040'; ctx.fillRect(cx - 2, sy + 13, 4, 5); ctx.fillStyle = '#3a2a10'; ctx.fillRect(cx - 0.5, sy + 15, 1, 2);
          ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(sx + 6, sy + 9, 20, 1);
        });
      }); break;
      case 'plant': sprite(ctx, P => {
        P.poly([sx + 10, sy + 17, sx + 22, sy + 17, sx + 20, sy + 27, sx + 12, sy + 27], '#b8643a');
        P.rect(sx + 9, sy + 16, 14, 3, '#c87448', 1);
        for (const [a, b, r] of [[-5, 8, 4.5], [5, 8, 4.5], [0, 3, 5], [-3, 12, 3.5], [4, 12, 3.5]]) P.circ(cx + a, sy + b, r, '#4a9a3a');
        P.detail(() => { for (const [a, b] of [[-4, 6], [3, 2], [6, 9], [-1, 10]]) ell(ctx, cx + a, sy + b, 1.6, 0.9, '#6ac04a'); circ(ctx, cx + 1, sy + 1, 1.3, '#e86a8a'); circ(ctx, cx - 6, sy + 6, 1.1, '#e8d34a'); });
      }); break;
      case 'wardrobe': sprite(ctx, P => {
        P.rect(sx + 5, sy - 8, 22, 35, '#7a5030', 1.5);
        P.rect(sx + 4, sy - 10, 24, 3.5, dk, 1);
        P.detail(() => {
          ctx.fillStyle = '#5e3c20'; ctx.fillRect(cx - 0.5, sy - 6, 1, 30);
          ctx.strokeStyle = '#a87a48'; ctx.lineWidth = 0.7; ctx.strokeRect(sx + 7.5, sy - 4, 7, 26); ctx.strokeRect(sx + 17.5, sy - 4, 7, 26);
          circ(ctx, cx - 2.5, sy + 10, 1, '#d8b040'); circ(ctx, cx + 2.5, sy + 10, 1, '#d8b040');
          ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(sx + 6, sy - 6, 1.5, 32);
        });
      }); break;
      case 'stool': sprite(ctx, P => {
        P.line(cx - 5, sy + 18, cx - 7, sy + 27, dk, 1.6); P.line(cx + 5, sy + 18, cx + 7, sy + 27, dk, 1.6); P.line(cx, sy + 19, cx, sy + 28, dk, 1.6);
        P.ell(cx, sy + 17, 8, 4, wood, false);
        P.detail(() => { ell(ctx, cx - 1.5, sy + 16, 4.5, 1.6, shade(wood, 0.2)); ctx.strokeStyle = shade(wood, -0.2); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.ellipse(cx, sy + 17, 5, 2.4, 0, 0, PI * 2); ctx.stroke(); });
      }); break;
      case 'hearth': sprite(ctx, P => {
        P.rect(sx + 9, sy - 14, 14, 12, '#7a746c', 1);            // chimney breast
        P.rect(sx + 3, sy - 2, 26, 29, '#8a8478', 3);
        P.rect(sx + 2, sy - 4, 28, 4, '#6a5040', 1);              // mantel
        P.detail(() => {
          ctx.fillStyle = '#6e685e'; for (let r = 0; r < 5; r++) { const yy = sy + 1 + r * 5.5; ctx.fillRect(sx + 4, yy, 24, 0.8); for (let c = (r % 2 ? 4 : 0) + 4; c < 28; c += 8) ctx.fillRect(sx + c, yy, 0.8, 5.5); }
          ctx.fillStyle = '#1a0e08'; ctx.beginPath(); ctx.arc(cx, sy + 18, 8, PI, 0); ctx.lineTo(cx + 8, sy + 27); ctx.lineTo(cx - 8, sy + 27); ctx.fill();
          glow(ctx, cx, sy + 22, 11, '255,140,40', 0.7);
          ctx.fillStyle = '#4a3019'; ctx.fillRect(cx - 6, sy + 24, 12, 2.2);
          const f = Math.sin(now / 80 + o.seed * 10) * 1.5, f2 = Math.sin(now / 53) * 1;
          poly(ctx, [cx - 6, sy + 25, cx - 2 + f2, sy + 14 + f, cx, sy + 19, cx + 3 - f2, sy + 13 - f, cx + 6, sy + 25], '#ff7a2a');
          poly(ctx, [cx - 3, sy + 25, cx, sy + 18 - f, cx + 3, sy + 25], '#ffe08a');
          // a pot hanging over the fire and a candle on the mantel
          line(ctx, cx, sy + 10, cx, sy + 14, '#3a3a40', 0.6); ell(ctx, cx, sy + 15.5, 3.5, 2.2, '#2a2a30');
          ctx.fillStyle = '#f0e8d0'; ctx.fillRect(sx + 6, sy - 8, 2, 4); circ(ctx, sx + 7, sy - 9, 0.9, `rgba(255,200,80,${0.7 + Math.sin(now / 90) * 0.3})`);
          for (let i = 0; i < 2; i++) { const k = (now / 2600 + i / 2 + o.seed) % 1; circ(ctx, cx + Math.sin(k * 6) * 2, sy - 16 - k * 14, 2 + k * 3, `rgba(150,145,140,${0.35 * (1 - k)})`); }
        });
      }); break;
      case 'table': case 'desk': sprite(ctx, P => {
        P.rect(sx + 5, sy + 15, 3, 13, dk); P.rect(sx + 24, sy + 15, 3, 13, dk);
        P.rect(sx + 2, sy + 6, 28, 11, wood, 2);
        P.detail(() => {
          ctx.fillStyle = shade(wood, -0.18); for (let k = 9; k < 17; k += 3.5) ctx.fillRect(sx + 3, sy + k, 26, 0.6);
          ctx.fillStyle = shade(wood, 0.2); ctx.fillRect(sx + 3, sy + 6.5, 26, 1);
          if (o.type === 'table') {
            ell(ctx, sx + 10, sy + 11, 4, 2.6, '#e8e4dc'); ell(ctx, sx + 10, sy + 10.6, 2.4, 1.4, '#c8913f');
            ell(ctx, sx + 22, sy + 11.5, 2.5, 1.6, '#b0b4b8'); ctx.fillStyle = '#d8d0b8'; ctx.fillRect(sx + 20.6, sy + 6.5, 2.8, 5);
            ctx.fillStyle = '#f0e8d0'; ctx.fillRect(cx - 0.7, sy + 3.5, 1.4, 5); circ(ctx, cx, sy + 2.8, 0.9, `rgba(255,200,80,${0.7 + Math.sin(now / 90 + o.seed * 9) * 0.3})`);
          } else {
            ctx.fillStyle = '#f4f0e0'; ctx.fillRect(sx + 8, sy + 8, 10, 7); ctx.fillStyle = '#e0dac8'; ctx.fillRect(cx - 3, sy + 8, 0.6, 7);
            ctx.fillStyle = '#8a8a90'; for (let k = 0; k < 3; k++) ctx.fillRect(sx + 9, sy + 9.5 + k * 1.6, 4, 0.5);
            circ(ctx, sx + 23, sy + 11, 1.8, '#1a1a2a'); line(ctx, sx + 22, sy + 11, sx + 26, sy + 5, '#f0f0f0', 0.8);
          }
        });
      }); break;
      case 'barrel': sprite(ctx, P => {
        P.rect(sx + 8, sy + 9, 16, 18, '#8a5a32', 5);
        P.ell(cx, sy + 9.5, 7.5, 3, '#9a6a3a', false);
        P.detail(() => {
          ctx.fillStyle = '#5a5a62'; ctx.fillRect(sx + 8, sy + 13, 16, 1.4); ctx.fillRect(sx + 8, sy + 22, 16, 1.4);
          ctx.fillStyle = shade('#8a5a32', -0.25); for (let k = 11; k < 24; k += 3.5) ctx.fillRect(sx + k, sy + 11, 0.6, 15);
          ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(sx + 10, sy + 12, 1.5, 13);
          ctx.strokeStyle = '#6a4424'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(cx, sy + 9.5, 5.5, 2, 0, 0, PI * 2); ctx.stroke();
        });
      }); break;
      case 'crate': sprite(ctx, P => {
        P.rect(sx + 6, sy + 8, 20, 19, '#a07848', 1);
        P.detail(() => {
          ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 1.4; ctx.strokeRect(sx + 7, sy + 9, 18, 17);
          ctx.beginPath(); ctx.moveTo(sx + 7.5, sy + 9.5); ctx.lineTo(sx + 24.5, sy + 25.5); ctx.stroke();
          ctx.fillStyle = shade('#a07848', 0.2); ctx.fillRect(sx + 7, sy + 9, 18, 1);
          ctx.fillStyle = '#3a2a1a'; for (const [a, b] of [[8.5, 10.5], [23.5, 10.5], [8.5, 24.5], [23.5, 24.5]]) ctx.fillRect(sx + a - 0.5, sy + b - 0.5, 1, 1);
        });
      }); break;
      case 'shelf': case 'bookshelf': sprite(ctx, P => {
        P.rect(sx + 4, sy - 8, 24, 35, '#6b4426', 1.5);
        P.detail(() => {
          ctx.fillStyle = '#3a2412'; ctx.fillRect(sx + 6, sy - 6, 20, 31);
          for (let r = 0; r < 4; r++) {
            const by = sy - 6 + r * 8 + 7;
            ctx.fillStyle = '#8a5e36'; ctx.fillRect(sx + 5, by, 22, 1.5);
            if (o.type === 'bookshelf') { let bx = sx + 6.5; let i = 0; while (bx < sx + 25) { const w = 1.6 + ((i * 7 + r * 3 + (o.seed * 10 | 0)) % 3) * 0.6, h = 5 + ((i + r) % 3) * 0.8; ctx.fillStyle = ['#a83a3a', '#3a6aa8', '#4a8a4a', '#c89a3a', '#7a4a8a', '#5a5a5a'][(i + r * 2) % 6]; ctx.fillRect(bx, by - h, w, h); bx += w + 0.4; i++; } }
            else { const items = [() => { ell(ctx, sx + 11, by - 2.5, 3, 2.5, '#e8c860'); ctx.fillStyle = '#c8a840'; ctx.fillRect(sx + 8, by - 2.8, 6, 0.6); }, () => { ctx.fillStyle = '#c8b89a'; ctx.fillRect(sx + 8, by - 5, 5, 5); ctx.fillStyle = '#d0c0a0'; ctx.fillRect(sx + 18, by - 6, 5, 6); }, () => { for (let k = 0; k < 3; k++) { ctx.fillStyle = 'rgba(200,220,230,0.7)'; ctx.fillRect(sx + 8 + k * 5, by - 5, 3.5, 5); ctx.fillStyle = ['#c83a2a', '#e8a83a', '#6a9a3a'][k]; ctx.fillRect(sx + 8 + k * 5, by - 3, 3.5, 3); } }, () => { ell(ctx, sx + 12, by - 2, 4, 2, '#d8a050'); ell(ctx, sx + 20, by - 2, 3, 2, '#a8c060'); }];
              items[(r + (o.seed * 4 | 0)) % 4](); }
          }
        });
      }); break;
    }
  }

  function drawExtra(ctx, o, sx, sy, now) {
    const cx = sx + 16;
    switch (o.kind) {
      case 'home': G.home.draw(ctx, o, sx, sy, now); break;
      case 'workbench': sprite(ctx, P => {
        P.rect(sx + 4, sy + 14, 3.5, 14, '#5a3d22'); P.rect(sx + 24.5, sy + 14, 3.5, 14, '#5a3d22');
        P.rect(sx + 5, sy + 21, 22, 2.5, '#5a3d22');
        P.rect(sx + 1, sy + 9, 30, 6, '#8a5e36', 1);
        P.rect(sx + 4, sy + 4.5, 13, 4.5, '#c8a46a', 0.8);
        P.poly([sx + 19, sy + 8.5, sx + 29, sy + 3, sx + 30.5, sy + 5.5, sx + 21.5, sy + 9.5], '#9aa4ad');
        P.rect(sx + 26, sy + 1.5, 5, 3, '#6b4a2b', 1);
        P.detail(() => { planks(ctx, sx + 1, sy + 9, 30, 6, '#8a5e36'); ctx.fillStyle = '#a8865a'; ctx.fillRect(sx + 5, sy + 6, 11, 0.8);
          ctx.fillStyle = '#5a6068'; for (let k = 0; k < 5; k++) ctx.fillRect(sx + 21 + k * 1.8, sy + 8 - k * 1, 0.8, 1.4); });
      }); break;
      case 'shrine': {
        ctx.fillStyle = '#8a8680'; ctx.fillRect(sx + 6, sy + 18, 20, 10); ctx.fillStyle = '#a8a49e'; ctx.fillRect(sx + 10, sy + 2, 12, 17);
        const g = 0.5 + Math.sin(now / 500) * 0.25;
        circ(ctx, cx, sy + 8, 5, `rgba(255,240,180,${g})`); circ(ctx, cx, sy + 8, 2.5, '#fff8d8');
        break;
      }
      case 'stall': {
        const d = G.STALLS[o.type];
        if (d.pick) {   // someone to pickpocket: idles, glances about, and is on guard ("!") for a moment after being robbed
          const t = now / 1000 + o.seed * 37, glance = ['down', 'left', 'down', 'right'][Math.floor(t / 2.6) % 4];
          const SK = ['#f0d0b0', '#e0b48a', '#c99a76', '#a87050', '#8a5a3a'];
          drawHuman(ctx, cx, sy + 29, Object.assign({ skin: SK[(o.seed * 50 | 0) % SK.length], boots: '#2a1f18', dir: o.depleted ? 'down' : glance, walking: false, now, swing: 0 }, d.look));
          if (o.depleted) {
            ctx.fillStyle = '#ffd040'; ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 2.5; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
            ctx.strokeText('!', cx, sy - 8); ctx.fillText('!', cx, sy - 8);
          }
          break;
        }
        sprite(ctx, P => {
          P.rect(sx + 1, sy - 4, 3, 32, '#5a3d22'); P.rect(sx + 28, sy - 4, 3, 32, '#5a3d22');
          P.rect(sx - 0.5, sy + 13, 33, 15, '#7a5030', 1.5);
          awning(P, ctx, sx - 2.5, sy - 8, 37, 6.5, d.c, '#f2efe6');
          P.ell(cx, sy + 12.5, 12, 3.2, '#a07840', false);
          P.detail(() => {
            planks(ctx, sx - 0.5, sy + 13, 33, 15, '#7a5030');
            ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 0.6; for (let k = -9; k <= 9; k += 3) { ctx.beginPath(); ctx.moveTo(cx + k, sy + 10); ctx.lineTo(cx + k * 0.8, sy + 15); ctx.stroke(); }
          });
        });
        if (!o.depleted) {   // the goods on offer, drawn from the stall's own loot table
          const items = d.loot.map(l => l[0]);
          [[-8, 0], [0, -1.5], [8, 0], [-4, -5], [4, -5.5]].forEach(([dx, dy], i) => ctx.drawImage(R.icon(items[i % items.length]), cx + dx - 6, sy + 4 + dy, 12, 12));
        }
        break;
      }
      case 'glimmer': {   // Channelling: a knot of drifting light, hanging over a ring of pale stones
        const d = G.GLIMMERS[o.type], cx = sx + 16, dep = o.depleted, n = parseInt(d.c.slice(1), 16), rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
        const bob = Math.sin(now / 600 + o.seed * 9) * 2, cy = sy + 12 + bob;
        sprite(ctx, P => { for (let k = 0; k < 5; k++) { const a = k * 1.256 + o.seed * 3; P.ell(cx + Math.cos(a) * 10, sy + 26 + Math.sin(a) * 3.2, 2.6, 1.7, '#9a968c', false); } });
        ell(ctx, cx, sy + 26, 9, 2.6, 'rgba(0,0,0,0.18)');
        if (dep) { glow(ctx, cx, cy + 4, 7, rgb, 0.18); circ(ctx, cx, cy + 4, 1.4, `rgba(${rgb},0.5)`); break; }
        glow(ctx, cx, cy, 21, rgb, 0.5);
        circ(ctx, cx, cy, 7, `rgba(${rgb},0.9)`); circ(ctx, cx - 1.5, cy - 1.8, 3, 'rgba(255,255,255,0.9)');
        for (let k = 0; k < 6; k++) {   // motes circling the core
          const a = now / (700 + k * 90) + k * 1.05 + o.seed * 7, r = 7 + (k % 3) * 2.5;
          circ(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.55 - (k % 2) * 2, 1 + (k % 2) * 0.5, `rgba(${rgb},0.95)`);
        }
        break;
      }
      case 'dig': {   // Excavation: a staked-out trench with a spoil heap and a marker flag
        const d = G.DIGSITES[o.type], dep = o.depleted, soil = d.soil;
        sprite(ctx, P => {
          P.ell(sx + 16, sy + 21, 14, 7, shade(soil, 0.15), false);
          P.ell(sx + 16, sy + 21, 9.5, 4.5, dep ? shade(soil, 0.05) : shade(soil, -0.4), false);
          P.ell(sx + 27, sy + 15, 5, 3.6, shade(soil, 0.25));
          for (const [x, y] of [[3, 15], [29, 25], [3, 27]]) P.rect(sx + x - 1, sy + y - 7, 2, 8, '#8a6a42');
          P.line(sx + 7, sy + 2, sx + 7, sy + 16, '#5a3d22', 1.2);
          P.poly([sx + 7.5, sy + 2, sx + 14, sy + 4.5, sx + 7.5, sy + 7], dep ? '#8a8a8a' : ['#d84a2a', '#3a8ad8', '#e8c14a'][d.tier % 3]);
        });
        ctx.strokeStyle = 'rgba(240,230,200,0.75)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(sx + 3, sy + 9); ctx.lineTo(sx + 29, sy + 19); ctx.lineTo(sx + 3, sy + 21); ctx.stroke();
        if (!dep) {   // something half-buried glints in the trench
          const tw = 0.5 + 0.5 * Math.sin(now / 500 + o.seed * 11);
          ell(ctx, sx + 15, sy + 21, 3, 1.6, shade(G.ITEMS[d.relics[0]].icon.c, -0.1));
          circ(ctx, sx + 14, sy + 20.5, 0.9 + tw * 0.6, `rgba(255,250,220,${0.4 + tw * 0.5})`);
        }
        break;
      }
      case 'tinkerbench': sprite(ctx, P => {   // Tinkering: a bench with a vice, a big cog and a lamp
        P.rect(sx + 3, sy + 15, 3.5, 13, '#4a3420'); P.rect(sx + 25.5, sy + 15, 3.5, 13, '#4a3420');
        P.rect(sx + 1, sy + 11, 30, 5, '#6a4a2e', 1);
        P.circ(sx + 22, sy + 6, 6, '#c8a050');
        P.rect(sx + 4, sy + 6, 7, 5, '#6a6e74', 0.8);
        P.line(sx + 13, sy + 11, sx + 13, sy + 3, '#3a3a3a', 1);
        P.detail(() => {
          planks(ctx, sx + 1, sy + 11, 30, 5, '#6a4a2e');
          const a0 = now / 900;
          for (let k = 0; k < 8; k++) { const a = a0 + k * PI / 4; line(ctx, sx + 22 + Math.cos(a) * 5, sy + 6 + Math.sin(a) * 5, sx + 22 + Math.cos(a) * 7.5, sy + 6 + Math.sin(a) * 7.5, '#a8803a', 2); }
          circ(ctx, sx + 22, sy + 6, 2, '#8a6a2a');
          glow(ctx, sx + 13, sy + 3, 6, '255,220,140', 0.5); circ(ctx, sx + 13, sy + 3, 1.6, '#ffe8a0');
          for (const [x, c] of [[17, '#9aa4ad'], [27, '#c8a050']]) circ(ctx, sx + x, sy + 10, 1.2, c);
        });
      }); break;
      case 'hunt': drawHunt(ctx, o, sx, sy, now); break;
      case 'course': drawCourse(ctx, o, sx, sy, now); break;
      case 'altar': drawAltar(ctx, o, sx, sy, now); break;
      case 'decor': drawDecor(ctx, o, sx, sy, now); break;
      case 'patch': {
        // a raised bed: plank border, corner posts, dark tilled furrows
        sprite(ctx, P => {
          P.rect(sx + 0.5, sy + 2.5, 31, 27, '#7a5530', 2);
          P.rect(sx + 3, sy + 5, 26, 22, '#4a3018', 1);
          for (const [a, b] of [[0, 1.5], [28.5, 1.5], [0, 26.5], [28.5, 26.5]]) P.rect(sx + a, sy + b, 3.5, 3.5, '#5a3d22', 0.8);
          P.detail(() => {
            ctx.fillStyle = '#946a3c'; ctx.fillRect(sx + 1.5, sy + 3, 29, 1); ctx.fillStyle = '#5e3f20'; ctx.fillRect(sx + 1.5, sy + 28, 29, 1);
            for (let y = 8; y < 27; y += 5) { ctx.fillStyle = '#3a2410'; ctx.fillRect(sx + 4, sy + y, 24, 2); ctx.fillStyle = '#5a3c20'; ctx.fillRect(sx + 4, sy + y - 1.2, 24, 1); }
            const rnd = G.mulberry(o.x * 31 + o.y);
            for (let i = 0; i < 6; i++) circ(ctx, sx + 5 + rnd() * 22, sy + 7 + rnd() * 19, 0.6, '#6a4a2a');
            if (!o.crop) for (let i = 0; i < 2; i++) { const wx = sx + 6 + rnd() * 20, wy = sy + 10 + rnd() * 14; line(ctx, wx, wy, wx - 1, wy - 3, '#5a8a3a', 0.8); line(ctx, wx, wy, wx + 1.5, wy - 2.5, '#5a8a3a', 0.8); }
          });
        });
        if (o.crop) {
          const c = G.CROPS[o.crop], st = Math.max(0, Math.min(1, 1 - o.growLeft / c.grow)), ripe = st >= 1, sway = Math.sin(now / 800 + o.x) * 0.6;
          for (let k = 0; k < 6; k++) {
            const px = sx + 8 + (k % 3) * 8, py = sy + 13 + Math.floor(k / 3) * 10;
            drawCrop(ctx, o.crop, c, px, py, st, sway + (k % 2) * 0.3);
          }
          if (ripe) { const k = (now / 700 + o.x * 0.3) % 1; circ(ctx, sx + 6 + ((o.x * 7) % 20), sy + 6 + k * 3, 1, `rgba(255,250,200,${Math.sin(k * PI)})`); }
        }
        break;
      }
      case 'dock': {
        const d = o.dock;
        ctx.fillStyle = '#5a3d22'; ctx.fillRect(sx + 3, sy + 2, 4, 26); ctx.fillRect(sx + 25, sy + 2, 4, 26);
        ctx.fillStyle = '#c9b37a'; ctx.fillRect(sx + 2, sy + 2, 6, 2); ctx.fillRect(sx + 24, sy + 2, 6, 2);
        const bx = sx + 16 + d.dir[0] * T * 1.6, by = sy + 20 + d.dir[1] * T * 1.6;
        drawBoat(ctx, bx, by, d.dir[0] < 0, now, true);
        break;
      }
      case 'gate': {
        // an iron-banded wooden gate between two stone posts; swung open when you may enter
        const open = !o.block;
        ctx.fillStyle = '#7a756c'; ctx.fillRect(sx - 1, sy - 6, 6, 34); ctx.fillRect(sx + 27, sy - 6, 6, 34);
        ctx.fillStyle = '#9a958a'; ctx.fillRect(sx - 2, sy - 9, 8, 4); ctx.fillRect(sx + 26, sy - 9, 8, 4);
        if (open) { ctx.fillStyle = '#6b4423'; ctx.fillRect(sx + 5, sy + 2, 4, 24); ctx.fillRect(sx + 23, sy + 2, 4, 24); }
        else {
          ctx.fillStyle = '#6b4423'; ctx.fillRect(sx + 5, sy + 2, 22, 24);
          ctx.fillStyle = '#4a2e18'; for (let k = 0; k < 4; k++) ctx.fillRect(sx + 8 + k * 5, sy + 2, 1.5, 24);
          ctx.fillStyle = '#5a5a60'; ctx.fillRect(sx + 5, sy + 7, 22, 2.5); ctx.fillRect(sx + 5, sy + 19, 22, 2.5);
        }
        const sk = G.SKILL_INFO[o.guild.skill];
        ctx.fillStyle = '#e8dcb0'; ctx.fillRect(sx + 9, sy - 14, 14, 9); ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 1; ctx.strokeRect(sx + 9, sy - 14, 14, 9);
        if (sk && sk.icon) { ctx.font = '8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(sk.icon, sx + 16, sy - 6.5); }
        break;
      }
      case 'shipwright': G.ship.drawWright(ctx, cx, sy, now); break;
      case 'tradepost': sprite(ctx, P => {
        // the trading post: a marble pavilion with a blue roof, columns and gold scales over the counter
        P.rect(sx - 5, sy + 23, 42, 5.5, '#9a948a', 1);
        P.rect(sx - 3, sy + 19.5, 38, 4, '#b8b2a6', 1);
        P.rect(sx + 1, sy - 4, 30, 24, '#4a3424');
        P.rect(sx + 3, sy + 10, 26, 9.5, '#7a5030', 1);
        for (const k of [-2, 8.5, 19.5, 30]) { P.rect(sx + k - 0.5, sy - 5, 4.5, 25, '#ece6d8'); P.rect(sx + k - 1.3, sy + 17.5, 6, 2.5, '#d8d0bc'); P.rect(sx + k - 1.3, sy - 6, 6, 2.2, '#d8d0bc'); }
        P.rect(sx - 6, sy - 9, 44, 4, '#d8d0bc', 1);
        P.poly([sx - 7, sy - 9, cx, sy - 24, sx + 39, sy - 9], '#2a6a9a');
        P.circ(cx, sy - 25.5, 3, '#e8c14a', false);
        P.detail(() => {
          ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (const k of [-2, 8.5, 19.5, 30]) ctx.fillRect(sx + k + 2.6, sy - 3.5, 1.4, 21);
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (const k of [-2, 8.5, 19.5, 30]) ctx.fillRect(sx + k + 0.2, sy - 3.5, 0.9, 21);
          ctx.strokeStyle = '#1e5078'; ctx.lineWidth = 0.7; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sx - 7 + k * 5.5, sy - 9 - k * 3.4); ctx.lineTo(sx + 39 - k * 5.5, sy - 9 - k * 3.4); ctx.stroke(); }
          ctx.fillStyle = '#e0b84a'; ctx.fillRect(sx - 6, sy - 6, 44, 0.9);
          circ(ctx, cx, sy - 14, 3.5, '#f4f0e4'); circ(ctx, cx, sy - 14, 2.4, '#e8c14a'); circ(ctx, cx, sy - 14, 1.2, '#b08a2a');
          planks(ctx, sx + 3, sy + 10, 26, 9.5, '#7a5030');
          // scales
          ctx.fillStyle = '#c9a43a'; ctx.fillRect(cx - 0.6, sy + 1, 1.2, 9); line(ctx, cx - 7, sy + 2, cx + 7, sy + 1, '#e0c060', 1.2);
          line(ctx, cx - 7, sy + 2, cx - 7, sy + 6, '#c9a43a', 0.6); line(ctx, cx + 7, sy + 1, cx + 7, sy + 5, '#c9a43a', 0.6);
          ell(ctx, cx - 7, sy + 6.5, 3.5, 1.3, '#e0c060'); ell(ctx, cx + 7, sy + 5.5, 3.5, 1.3, '#e0c060');
          for (let i = 0; i < 3; i++) { ell(ctx, sx + 6, sy + 9.5 - i * 1.5, 2.4, 1, '#b08a2a'); ell(ctx, sx + 6, sy + 9 - i * 1.5, 2.4, 0.9, '#f0cc5a'); }
          circ(ctx, sx + 26, sy + 8, 2.2, '#7d93c8'); circ(ctx, sx + 25.3, sy + 7.3, 0.7, '#cfe0ff');
          glow(ctx, cx, sy + 4, 14, '255,220,140', 0.12);
        });
      }); break;
      case 'lodestone': {
        const on = G.lodeActive(o.town), pulse = 0.5 + Math.sin(now / 450 + o.seed * 6) * 0.3;
        ell(ctx, cx, sy + 27, 15, 5, '#6e6a62'); ell(ctx, cx, sy + 25, 13, 4, '#8a857c');
        if (on) ell(ctx, cx, sy + 25, 11, 3, `rgba(90,176,255,${pulse * 0.6})`);
        poly(ctx, [cx - 7, sy + 25, cx - 5, sy - 10, cx, sy - 16, cx + 5, sy - 10, cx + 7, sy + 25], '#5e5a64');
        poly(ctx, [cx, sy - 16, cx + 5, sy - 10, cx + 7, sy + 25, cx + 1, sy + 25], '#4a4650');
        const rc = on ? `rgba(120,200,255,${0.6 + pulse * 0.4})` : '#3a3740';
        ctx.strokeStyle = rc; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx, sy - 8); ctx.lineTo(cx - 3, sy); ctx.lineTo(cx, sy + 8); ctx.lineTo(cx + 3, sy); ctx.closePath(); ctx.stroke();
        line(ctx, cx, sy + 10, cx, sy + 18, rc, 1.4);
        if (on) { ell(ctx, cx, sy - 2, 12, 20, `rgba(90,176,255,${pulse * 0.12})`); circ(ctx, cx, sy - 18 - pulse * 3, 1.6, `rgba(190,230,255,${pulse})`); }
        break;
      }
      case 'npc':
        if (o.type === 'quest') {
          const g = G.QUEST_GIVERS[o.giver];
          drawHuman(ctx, cx, sy + 29, { dir: 'down', walking: false, now, skin: g.skin, hair: g.hair, body: g.body, legs: g.legs, belt: g.belt, weapon: g.weapon, swing: 0 });
          const mk = G.questMarker(o.giver);
          if (mk) {
            const by = sy - 4 + Math.sin(now / 300 + o.x) * 2;
            ctx.save(); ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
            ctx.fillStyle = '#000'; ctx.fillText(mk, cx + 1, by + 1);
            ctx.fillStyle = mk === '?' ? '#8aff6a' : '#ffd84a'; ctx.fillText(mk, cx, by); ctx.restore();
          }
          break;
        }
        drawHuman(ctx, cx, sy + 29, { dir: 'down', walking: false, now, skin: '#c99a76', hair: '#d8d8d8', body: '#2a2a32', legs: '#1a1a20', belt: '#8a1a1a', weapon: { shape: 'sword', c: '#cfd6dd' }, swing: 0 });
        break;
      case 'fire': {
        ctx.fillStyle = '#4a3019'; ctx.save(); ctx.translate(cx, sy + 24); ctx.rotate(0.4); ctx.fillRect(-10, -2, 20, 4); ctx.rotate(-0.8); ctx.fillRect(-10, -2, 20, 4); ctx.restore();
        const f = Math.sin(now / 80 + o.seed * 10) * 2, f2 = Math.sin(now / 53) * 1.5;
        poly(ctx, [cx - 9, sy + 23, cx - 3 + f2, sy + 4 + f, cx + 2, sy + 14, cx + 6 - f2, sy + 6 - f, cx + 9, sy + 23], '#ff6a1a');
        poly(ctx, [cx - 5, sy + 23, cx - 1, sy + 11 - f, cx + 5, sy + 23], '#ffc23a');
        circ(ctx, cx, sy + 20, 2.5, '#fff0b0');
        ell(ctx, cx, sy + 16, 16, 12, 'rgba(255,160,60,0.12)');
        break;
      }
    }
  }
  // a striped awning with scalloped edge, used by shops and stalls
  function awning(P, ctx, x0, y0, w, h, c1, c2) {
    const n = Math.round(w / 6), sw = w / n;
    P.rect(x0, y0, w, h, c1, 1.5);
    for (let i = 0; i < n; i++) P.half(x0 + sw * i + sw / 2, y0 + h + 0.01, sw / 2, i % 2 ? c2 : c1);
    P.detail(() => {
      for (let i = 1; i < n; i += 2) { ctx.fillStyle = c2; ctx.fillRect(x0 + sw * i, y0, sw, h); ctx.beginPath(); ctx.arc(x0 + sw * i + sw / 2, y0 + h, sw / 2, 0, PI); ctx.fill(); }
      for (let i = 0; i < n; i += 2) { ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(x0 + sw * i + sw / 2, y0 + h, sw / 2, 0, PI); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x0, y0, w, 1.5);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x0, y0 + h - 2, w, 2);
    });
  }
  function planks(ctx, x, y, w, h, c) { ctx.fillStyle = shade(c, -0.22); for (let k = 4; k < h; k += 4) ctx.fillRect(x + 1, y + k, w - 2, 0.8); ctx.fillStyle = shade(c, 0.18); ctx.fillRect(x + 1, y + 1, w - 2, 1); }
  function drawStation(ctx, o, sx, sy, now) {
    if (!['bank', 'shop', 'furnace', 'anvil', 'range'].includes(o.kind)) { if (o.kind !== 'npc' && o.kind !== 'fire' && o.kind !== 'decor' && o.kind !== 'home') shadow(ctx, sx + 16, sy + 28, 14, 4); drawExtra(ctx, o, sx, sy, now); return; }
    const cx = sx + 16;
    shadow(ctx, cx, sy + 28, 15, 4.5);
    switch (o.kind) {
      case 'bank': sprite(ctx, P => {
        // a stone-and-oak teller's booth with a brass grille and a coin sign
        P.rect(sx + 1, sy + 17, 30, 11, '#7a746c', 1.5);
        P.rect(sx + 2, sy + 1, 28, 17, '#6b4426', 1.5);
        P.rect(sx - 0.5, sy - 3, 33, 5, '#8a5a30', 1.5);
        P.rect(sx - 1.5, sy + 14, 35, 4, '#9a6a3a', 1);
        P.rect(sx + 9.5, sy - 10, 13, 8, '#c9a441', 2);
        P.detail(() => {
          ctx.fillStyle = '#5f5a54'; for (let r = sy + 21; r < sy + 28; r += 3.5) ctx.fillRect(sx + 2, r, 28, 0.8);
          for (let r = 0; r < 2; r++) for (let c = (r ? 4 : 0); c < 30; c += 8) ctx.fillRect(sx + 1 + c, sy + 17.5 + r * 3.5 + 3.5, 0.8, 3.5);
          ctx.fillStyle = '#24160c'; ctx.beginPath(); ctx.roundRect(sx + 6, sy + 3.5, 20, 10.5, [5, 5, 0, 0]); ctx.fill();
          ctx.fillStyle = 'rgba(255,210,130,0.18)'; ctx.fillRect(sx + 7, sy + 9, 18, 5);
          ctx.fillStyle = '#c9a441'; for (let k = sx + 9; k < sx + 25; k += 3.5) ctx.fillRect(k, sy + 4.5, 0.9, 9.5);
          ctx.fillStyle = '#e0b84a'; ctx.fillRect(sx - 0.5, sy + 1, 33, 1); ctx.fillRect(sx - 1.5, sy + 14, 35, 1);
          ctx.fillStyle = '#b8854a'; ctx.fillRect(sx - 1.5, sy + 15, 35, 0.8);
          for (const [k, n] of [[sx + 4, 3], [sx + 27, 2]]) for (let i = 0; i < n; i++) { ell(ctx, k, sy + 13.5 - i * 1.6, 2.6, 1.1, '#b08a2a'); ell(ctx, k, sy + 13 - i * 1.6, 2.6, 1, '#f0cc5a'); }
          circ(ctx, cx, sy - 6, 2.8, '#ffe08a'); circ(ctx, cx, sy - 6, 1.6, '#b08a2a'); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(cx - 0.4, sy - 7.6, 0.8, 3.2);
          line(ctx, sx + 12, sy - 10, sx + 12, sy - 13, '#5a3d22', 0.8); line(ctx, sx + 20, sy - 10, sx + 20, sy - 13, '#5a3d22', 0.8);
        });
      }); break;
      case 'shop': sprite(ctx, P => {
        P.rect(sx + 1, sy - 5, 3, 32, '#5a3d22'); P.rect(sx + 28, sy - 5, 3, 32, '#5a3d22');
        P.rect(sx - 0.5, sy + 12, 33, 16, '#7a5030', 1.5);
        awning(P, ctx, sx - 2.5, sy - 9, 37, 7, '#3d6fb0', '#f2efe6');
        P.ell(sx + 8, sy + 10.5, 4.5, 2.6, '#c8913f');
        P.circ(sx + 16, sy + 10, 2.6, '#d04a3a', false);
        P.rect(sx + 21.5, sy + 4.5, 5, 7.5, '#4a8ad0', 1.5);
        P.rect(sx + 22.7, sy + 2.5, 2.6, 2.4, '#a87a48');
        P.detail(() => {
          planks(ctx, sx - 0.5, sy + 12, 33, 16, '#7a5030');
          ctx.fillStyle = '#e8b870'; ctx.fillRect(sx + 5.5, sy + 9, 1, 2); ctx.fillRect(sx + 8, sy + 8.6, 1, 2); ctx.fillRect(sx + 10.5, sy + 9, 1, 2);
          ctx.fillStyle = '#4a8a2a'; ctx.fillRect(sx + 16, sy + 6.6, 1, 1.8);
          ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(sx + 22.5, sy + 6, 1, 4);
          ctx.fillStyle = '#c9a43a'; circ(ctx, sx + 6, sy + 20, 1.8, '#e8c14a'); circ(ctx, sx + 26, sy + 20, 1.8, '#e8c14a');
        });
      }); break;
      case 'furnace': sprite(ctx, P => {
        P.rect(sx + 19, sy - 17, 8, 13, '#5a5550', 1); P.rect(sx + 18, sy - 19, 10, 3.5, '#7a756e', 1);
        P.rect(sx + 1, sy - 6, 30, 34, '#6a6560', 5);
        P.detail(() => {
          for (let r = 0; r < 6; r++) { const yy = sy - 5 + r * 5.6; ctx.fillStyle = '#57524c'; ctx.fillRect(sx + 2, yy, 28, 0.9); for (let c = (r % 2 ? 4 : 0) + 2; c < 30; c += 8) ctx.fillRect(sx + c, yy, 0.9, 5.6); }
          ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(sx + 2.5, sy - 4, 3, 30);
          ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(sx + 26, sy - 4, 4, 30);
          const fl = 0.75 + Math.sin(now / 90) * 0.15 + Math.sin(now / 37) * 0.08;
          ctx.fillStyle = '#4a4540'; ctx.beginPath(); ctx.arc(cx, sy + 20, 10, PI, 0); ctx.lineTo(cx + 10, sy + 28); ctx.lineTo(cx - 10, sy + 28); ctx.fill();
          ctx.fillStyle = '#1a0e08'; ctx.beginPath(); ctx.arc(cx, sy + 20, 8, PI, 0); ctx.lineTo(cx + 8, sy + 28); ctx.lineTo(cx - 8, sy + 28); ctx.fill();
          glow(ctx, cx, sy + 25, 10, '255,140,40', fl * 0.8);
          for (let i = 0; i < 5; i++) circ(ctx, cx - 6 + i * 3, sy + 26.5 - (i % 2), 1.8, i % 2 ? '#ff8a2a' : '#ffc84a');
          const f = Math.sin(now / 70) * 1.5;
          poly(ctx, [cx - 5, sy + 26, cx - 2, sy + 17 + f, cx, sy + 21, cx + 2.5, sy + 16 - f, cx + 5, sy + 26], `rgba(255,150,40,${fl})`);
          poly(ctx, [cx - 2.5, sy + 26, cx, sy + 20 - f, cx + 2.5, sy + 26], '#ffe08a');
          for (let i = 0; i < 3; i++) { const k = (now / 2400 + i / 3 + o.seed) % 1; circ(ctx, sx + 23 + Math.sin(k * 6 + i) * 2 + k * 4, sy - 20 - k * 22, 2.5 + k * 4, `rgba(150,145,140,${0.45 * (1 - k)})`); }
        });
      }); break;
      case 'anvil': sprite(ctx, P => {
        P.ell(cx, sy + 25, 9, 3.5, '#5a3d22', false);
        P.rect(cx - 8, sy + 14, 16, 11, '#6b4a2b', 1);
        P.ell(cx, sy + 14, 8, 2.8, '#a87a48', false);
        P.poly([sx + 7, sy + 5, sx + 27, sy + 5, sx + 30, sy + 6.5, sx + 25, sy + 9.5, sx + 21.5, sy + 10.5, sx + 21, sy + 14, sx + 12, sy + 14, sx + 11.5, sy + 10.5, sx + 8, sy + 9.5], '#3d3d45');
        P.poly([sx + 7.5, sy + 5, sx - 2, sy + 6.3, sx + 8.5, sy + 9.5], '#3d3d45');
        P.line(sx + 24, sy + 4, sx + 30, sy - 3, '#6b4a2b', 1.6); P.rect(sx + 27.5, sy - 6, 6, 3.5, '#6a6a72', 0.8);
        P.detail(() => {
          ctx.strokeStyle = '#8a6438'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(cx, sy + 14, 5, 1.6, 0, 0, PI * 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, sy + 14, 2.4, 0.8, 0, 0, PI * 2); ctx.stroke();
          ctx.fillStyle = '#5a3d22'; for (let k = cx - 6; k < cx + 7; k += 4) ctx.fillRect(k, sy + 16, 0.8, 8);
          ctx.fillStyle = '#80808e'; ctx.fillRect(sx + 3, sy + 5, 25, 1.4);
          ctx.fillStyle = '#2a2a30'; ctx.fillRect(sx + 12, sy + 10.5, 9, 3.5);
          const k = (now / 1000 + o.seed * 3) % 2.6;
          if (k < 0.35) for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * 0.5 + o.seed, r = k * 40; circ(ctx, sx + 18 + Math.cos(a) * r, sy + 4 + Math.sin(a) * r + k * k * 30, 0.9, `rgba(255,${200 - i * 20},80,${1 - k / 0.35})`); }
        });
      }); break;
      case 'range': sprite(ctx, P => {
        P.rect(sx + 21, sy - 15, 5, 16, '#3a3634'); P.rect(sx + 20, sy - 17, 7, 3, '#4a4644', 0.8);
        P.rect(sx + 2, sy + 2, 28, 26, '#4a4644', 3);
        P.rect(sx + 1, sy - 0.5, 30, 4, '#2e2a28', 1);
        P.rect(sx + 4, sy - 6, 11, 7, '#3a3a40', 2); P.ell(sx + 9.5, sy - 6, 6, 1.8, '#4e4e56', false);
        P.detail(() => {
          ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(sx + 3.5, sy + 4, 2.5, 22);
          ctx.fillStyle = '#1a1612'; ctx.beginPath(); ctx.roundRect(sx + 8, sy + 12, 16, 12, 2); ctx.fill();
          glow(ctx, cx, sy + 21, 9, '255,140,40', 0.55);
          const f = Math.sin(now / 70) * 1.5;
          poly(ctx, [sx + 10.5, sy + 23, sx + 14, sy + 15 + f, sx + 16, sy + 19, sx + 18.5, sy + 14.5 - f, sx + 21.5, sy + 23], '#ff8a2a');
          poly(ctx, [sx + 13.5, sy + 23, sx + 16, sy + 18 - f, sx + 18.5, sy + 23], '#ffe08a');
          ctx.fillStyle = '#7a7672'; for (const [a, b] of [[4, 6], [27, 6], [4, 25], [27, 25]]) circ(ctx, sx + a, sy + b, 0.9, '#7a7672');
          ctx.fillStyle = '#8a8682'; ctx.fillRect(sx + 12, sy + 9.5, 8, 1.4);
          for (let i = 0; i < 3; i++) { const k = (now / 1800 + i / 3 + o.seed) % 1; circ(ctx, sx + 9.5 + Math.sin(k * 7 + i * 2) * 2.5, sy - 9 - k * 16, 1.6 + k * 3, `rgba(240,240,240,${0.4 * (1 - k)})`); }
        });
      }); break;
    }
  }

  // ------------------------------------------------------------ characters
  function drawWeapon(ctx, hx, hy, ang, wep) {
    if (!wep) return;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
    const c = wep.c || '#999';
    switch (wep.shape) {
      case 'sword':
        ctx.fillStyle = '#4a3019'; ctx.fillRect(-1, -1, 2, 5);
        ctx.fillStyle = '#6b5a3a'; ctx.fillRect(-3.5, -2, 7, 2);
        ctx.fillStyle = c; ctx.fillRect(-1.3, -15, 2.6, 13);
        ctx.fillStyle = shade(c, 0.4); ctx.fillRect(-1.3, -15, 1, 13);
        break;
      case 'axe':
        ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-1, -13, 2, 17);
        poly(ctx, [1, -13, 7, -15, 7, -7, 1, -9], c);
        break;
      case 'pickaxe':
        ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-1, -13, 2, 17);
        ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -6, 8, -PI * 0.85, -PI * 0.15); ctx.stroke();
        break;
      case 'rod':
        line(ctx, 0, 3, 0, -20, '#8a5a2e', 1.5);
        break;
      case 'harpoon':
        line(ctx, 0, 3, 0, -16, '#7a6a5a', 1.8); poly(ctx, [0, -22, -2.5, -15, 2.5, -15], c);
        break;
      case 'cage':
        ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(-5, -16, 10, 9); line(ctx, 0, -16, 0, -7, c, 1); line(ctx, 0, 3, 0, -7, '#8a5a2e', 1.2);
        break;
      case 'bignet':
      case 'net':
        line(ctx, 0, 3, 0, -10, '#8a5a2e', 1.5);
        ctx.strokeStyle = '#d8c48a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, -14, 5, 0, PI * 2); ctx.stroke();
        break;
      case 'hammer':
        ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-1, -10, 2, 13); ctx.fillStyle = '#777'; ctx.fillRect(-4, -13, 8, 4);
        break;
    }
    ctx.restore();
  }
  // x = center, y = feet line
  function drawHuman(ctx, x, y, o) {
    const dir = o.dir || 'down';
    shadow(ctx, x, y, 9, 3.5);
    ctx.save();
    if (dir === 'left') { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); }
    const ph = o.walking ? Math.sin(o.now / 95) : 0, bob = o.walking ? Math.abs(ph) * 1.2 : 0;
    const side = dir === 'left' || dir === 'right', up = dir === 'up';
    const by = y - 22 - bob, hy = by - 5, arm = ph * 2.2;
    const skin = o.skin, body = o.body, legs = o.legs, boots = o.boots || '#2a1f18', hand = o.gloves || skin;
    sprite(ctx, P => {
      if (o.cape && !up) P.poly([x - 6, by + 1, x + 6, by + 1, x + 8.5 + ph, y - 4, x - 8.5 + ph, y - 4], shade(o.cape, -0.22));
      if (o.shield && up) P.rect(x - 12, by + 2, 7, 11, o.shield, 2);
      // legs and boots
      if (side) {
        P.rect(x - 2.2 - ph * 3.5, y - 11, 4.5, 10, shade(legs, -0.2), 1.5); P.rect(x - 2.6 - ph * 3.5, y - 3.5, 6, 3.5, shade(boots, -0.15), 1.2);
        P.rect(x - 2.2 + ph * 3.5, y - 11, 4.5, 10, legs, 1.5); P.rect(x - 2.6 + ph * 3.5, y - 3.5, 6.5, 3.5, boots, 1.2);
        P.rect(x - 2.5 - arm * 0.7, by + 1, 4, 9, shade(body, -0.32), 2);   // far arm
      } else {
        const l1 = Math.max(0, ph) * 2, l2 = Math.max(0, -ph) * 2;
        P.rect(x - 5.5, y - 11, 4.5, 11 - l1, legs, 1.5); P.rect(x + 1, y - 11, 4.5, 11 - l2, legs, 1.5);
        P.rect(x - 6, y - 3.5 - l1, 5.5, 3.5, boots, 1.2); P.rect(x + 0.5, y - 3.5 - l2, 5.5, 3.5, boots, 1.2);
      }
      // torso: broader at the shoulders
      P.poly([x - 7.5, by + 1.5, x - 5.5, by, x + 5.5, by, x + 7.5, by + 1.5, x + 6.5, by + 13, x - 6.5, by + 13], body);
      P.detail(() => {
        ctx.fillStyle = shade(body, 0.16); ctx.fillRect(x - 6.2, by + 1.5, 2.2, 10);
        ctx.fillStyle = shade(body, -0.22); ctx.fillRect(x + 3.6, by + 1.5, 2.8, 11.5); ctx.fillRect(x - 6.5, by + 10.8, 13, 2.2);
        if (!up && !side) poly(ctx, [x - 2.6, by, x + 2.6, by, x, by + 3.2], skin);
        if (o.belt) { ctx.fillStyle = o.belt; ctx.fillRect(x - 6.7, by + 9, 13.4, 2.1); if (!up) { ctx.fillStyle = '#e0bc4a'; ctx.fillRect(side ? x + 2 : x - 1.1, by + 8.6, 2.2, 2.8); } }
        if (o.amulet && !up) { line(ctx, x - 2.5, by + 0.5, side ? x + 3 : x, by + 3.5, '#c9a43a', 0.6); circ(ctx, side ? x + 3 : x, by + 4, 1.7, o.amulet); }
      });
      if (o.cape && up) P.poly([x - 7, by - 0.5, x + 7, by - 0.5, x + 8.5 + ph * 0.5, by + 17, x - 8.5 + ph * 0.5, by + 17], o.cape);
      // arms
      if (side) P.rect(x - 1.5 + arm * 0.7, by + 1, 4, 8.5, shade(body, -0.1), 2);
      else {
        P.rect(x - 10.5, by + 1 + arm * 0.5, 3.6, 9, shade(body, -0.08), 1.6); P.rect(x + 6.9, by + 1 - arm * 0.5, 3.6, 9, shade(body, -0.08), 1.6);
        P.circ(x - 8.7, by + 10.6 + arm * 0.5, 2, hand, false); P.circ(x + 8.7, by + 10.6 - arm * 0.5, 2, hand, false);
      }
      // head
      P.rect(x - 2, hy + 3, 4, 3, shade(skin, -0.15));
      if (side) P.circ(x + 5.6, hy + 1, 1.4, skin, false);   // nose
      P.circ(x, hy, 6, skin, false);
      const hat = o.hat && o.hat.shape;
      if (!o.helm && !o.cowl) {
        if (up) P.circ(x, hy, 6.3, o.hair, false);
        else if (side) P.poly([x - 6.4, hy + 3, x - 6.4, hy - 3, x - 3, hy - 6.6, x + 3, hy - 6.6, x + 6.4, hy - 2.5, x + 2, hy - 3, x, hy - 1, x - 2.5, hy + 4], o.hair);
        else P.poly([x - 6.5, hy + 1.5, x - 6.3, hy - 3, x - 3, hy - 6.6, x + 3, hy - 6.6, x + 6.3, hy - 3, x + 6.5, hy + 1.5, x + 4.6, hy - 2, x + 2.5, hy - 1.2, x + 0.5, hy - 2.6, x - 1.8, hy - 1.2, x - 4.6, hy - 2], o.hair);
      }
      if (o.helm) {
        P.half(x, hy - 0.5, 7, o.helm); P.rect(x - 7.2, hy - 1.5, 14.4, 2.6, shade(o.helm, -0.15), 1);
        if (dir === 'down') P.rect(x - 0.9, hy - 1, 1.8, 4.6, shade(o.helm, -0.1));
        P.detail(() => { ctx.fillStyle = shade(o.helm, 0.4); ctx.fillRect(x - 4.5, hy - 5.5, 3, 1.8); ctx.fillStyle = shade(o.helm, 0.25); for (const k of [-5, 0, 5]) ctx.fillRect(x + k - 0.5, hy - 0.8, 1, 1); });
      }
      if (hat) {   // hats from treasure maps
        const c = o.hat.c, c2 = o.hat.c2;
        if (hat === 'bonnet') {   // a round knitted bonnet stuck all over with burrs
          P.half(x, hy - 1, 7.4, c); P.rect(x - 7.6, hy - 2.4, 15.2, 3, shade(c, -0.2), 1.4);
          for (const [a, b, r] of [[-5, -5.4, 1.7], [0.5, -8.2, 2], [5.2, -4.8, 1.7], [-1.6, -4.2, 1.3]]) P.circ(x + a, hy + b, r, c2, false);
        } else if (hat === 'tricorne') {   // three turned-up corners edged in brass
          P.half(x, hy - 2.5, 5.6, shade(c, -0.12));
          if (side) P.poly([x - 9, hy - 5, x - 2, hy - 4, x + 10.5, hy - 2.6, x + 5, hy - 0.4, x - 6, hy - 0.8], c);
          else P.poly([x - 11, hy - 6, x - 4, hy - 4, x, hy - (up ? 7.5 : 3.2), x + 4, hy - 4, x + 11, hy - 6, x + 6.5, hy - 0.6, x - 6.5, hy - 0.6], c);
          P.detail(() => { if (side) line(ctx, x - 8.4, hy - 4.6, x + 10, hy - 2.5, c2, 1); else { line(ctx, x - 10.4, hy - 5.6, x - 4, hy - 3.8, c2, 1); line(ctx, x + 10.4, hy - 5.6, x + 4, hy - 3.8, c2, 1); if (!up) circ(ctx, x, hy - 1.9, 1.2, c2); } });
        } else if (hat === 'antlers') {   // a ring of wood with two budding branches
          for (const s of side ? [1] : [-1, 1]) {
            const bx = x + s * (side ? -1 : 4.4);
            P.poly([bx - 1, hy - 4, bx + 1, hy - 4, bx + s * 4.6, hy - 13, bx + s * 3.4, hy - 13.4], c);
            P.poly([bx + s * 1.6, hy - 7, bx + s * 2, hy - 8.4, bx + s * 6.4, hy - 9, bx + s * 6.2, hy - 8], c);
            P.circ(bx + s * 4, hy - 13.2, 1.5, c2, false); P.circ(bx + s * 6.4, hy - 8.6, 1.3, c2, false);
          }
          P.rect(x - 6.9, hy - 4.8, 13.8, 2.6, c, 1.2);
        } else {   // circlet: a thin silver band with a crescent over the brow
          P.rect(x - 6.7, hy - 4, 13.4, 1.9, c, 0.9);
          if (side) P.circ(x + 6, hy - 3.6, 1.7, c2, false);
          else if (!up) { P.circ(x, hy - 5.6, 2.9, c2, false); P.circ(x + 1.1, hy - 6.5, 2.1, o.hair, false); }
        }
      }
      if (o.cowl) {   // the Duskwatch hood: a tall leaning cowl over the shoulders, with a brass crescent clasp
        const c = o.cowl, trim = '#c98f3a';
        P.poly([x - 9.5, by + 4.5, x - 7, hy + 4, x + 7, hy + 4, x + 9.5, by + 4.5, x, by + 6.5], shade(c, -0.18));
        if (up) P.poly([x - 7.6, hy + 5, x - 7.6, hy - 2, x - 3, hy - 8, x + 3.5, hy - 10.5, x + 7.6, hy - 2, x + 7.6, hy + 5], c);
        else if (side) P.poly([x - 8, hy + 5, x - 8.4, hy - 3, x - 10.5, hy - 8.5, x - 2, hy - 8.6, x + 5.5, hy - 5.5, x + 6.8, hy - 2, x + 1.2, hy - 2.6, x + 0.4, hy + 5], c);
        else {
          P.poly([x - 7.6, hy + 5, x - 7.6, hy - 2, x - 3, hy - 8, x + 3.5, hy - 10.5, x + 7.6, hy - 2, x + 7.6, hy + 5, x + 4.4, hy + 5, x + 4.8, hy - 1.6, x, hy - 3.8, x - 4.8, hy - 1.6, x - 4.4, hy + 5], c);
          P.circ(x, by + 3.6, 1.9, trim, false); P.circ(x + 0.8, by + 3, 1.3, shade(c, -0.18), false);
        }
        P.detail(() => { if (!up) { if (side) line(ctx, x + 1.4, hy - 2.4, x + 6.4, hy - 1.9, trim, 1); else { line(ctx, x - 4.8, hy - 1.7, x, hy - 3.9, trim, 1); line(ctx, x, hy - 3.9, x + 4.8, hy - 1.7, trim, 1); } } });
      }
      if (o.bandana) { P.rect(x - 6.6, hy - 3.6, 13.2, 2.8, o.bandana, 1); if (side || up) P.poly([x - 6, hy - 2.8, x - 10, hy + 1, x - 7.5, hy + 1.6], o.bandana); }
      P.detail(() => {
        if (up) return;
        if (dir === 'down') {
          ctx.fillStyle = '#f4f0e8'; ctx.fillRect(x - 3.6, hy - 0.4, 2.2, 2.3); ctx.fillRect(x + 1.4, hy - 0.4, 2.2, 2.3);
          ctx.fillStyle = '#1a1410'; ctx.fillRect(x - 2.6, hy, 1.2, 1.9); ctx.fillRect(x + 2.4, hy, 1.2, 1.9);
          ctx.fillStyle = 'rgba(220,110,100,0.25)'; ctx.fillRect(x - 4.8, hy + 2.2, 2, 1.2); ctx.fillRect(x + 2.8, hy + 2.2, 2, 1.2);
          ctx.fillStyle = shade(skin, -0.35); ctx.fillRect(x - 1, hy + 3.3, 2, 0.8);
        } else { ctx.fillStyle = '#f4f0e8'; ctx.fillRect(x + 2.2, hy - 0.4, 2, 2.3); ctx.fillStyle = '#1a1410'; ctx.fillRect(x + 3.2, hy, 1.1, 1.9); }
      });
      // shield in front
      if (o.shield && !up) {
        if (side) { P.rect(x - 3, by + 1, 7.5, 11.5, o.shield, 2); P.detail(() => { ctx.fillStyle = shade(o.shield, 0.3); ctx.fillRect(x - 2, by + 2, 5.5, 1.4); circ(ctx, x + 0.8, by + 7, 1.4, shade(o.shield, 0.45)); }); }
        else { P.poly([x - 13.5, by + 1, x - 6, by + 1, x - 6, by + 8, x - 9.75, by + 13.5, x - 13.5, by + 8], o.shield); P.detail(() => { line(ctx, x - 9.75, by + 2, x - 9.75, by + 11.5, shade(o.shield, 0.35), 1); line(ctx, x - 12.5, by + 5, x - 7, by + 5, shade(o.shield, 0.35), 1); }); }
      }
    });
    // weapon / tool
    const ang = -0.5 + (o.swing || 0) * 1.4;
    if (side) { drawWeapon(ctx, x + 2 + arm * 0.7, by + 9, ang + 0.3, o.weapon); circ(ctx, x + 0.6 + arm * 0.7, by + 9.4, 1.9, hand); }
    else drawWeapon(ctx, x + 8.5, by + 10 - arm * 0.5, ang, o.weapon);
    ctx.restore();
  }
  R.drawHuman = drawHuman;

  function drawMonster(ctx, m, x, y, now) {
    const d = m.d, pal = d.pal, K = c => (pal && pal[c]) || c, moving = m.x !== m.px || m.y !== m.py;
    const bob = moving ? Math.abs(Math.sin(now / 110)) * 2 : 0;
    const atk = Math.max(0, 1 - (now - m.swingAt) / 250);
    if (d.shape === 'human') {
      if (d.boss) { ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(now / 300) * 0.15; ell(ctx, x, y - 1, 22, 8, '#d0201a'); ctx.restore(); ctx.save(); ctx.translate(x, y); ctx.scale(d.scale || 1.5, d.scale || 1.5); ctx.translate(-x, -y); }
      drawHuman(ctx, x, y, { dir: m.dir, walking: moving, now, skin: '#c99a76', hair: '#2a1a10', body: d.c, legs: '#3b2f2a', boots: '#2a1f18',
        bandana: d.boss ? null : '#a02020', helm: d.boss ? '#2a1a2a' : null, cape: d.boss ? '#8a1a2a' : null, belt: '#2a1f18', weapon: { shape: 'sword', c: d.boss ? '#d83a6a' : '#8d9196' }, swing: atk });
      if (d.boss) ctx.restore();
      return;
    }
    if (d.boss) {   // bosses: a pulsing red aura and a bigger body
      ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(now / 300) * 0.15;
      ell(ctx, x, y - 1, 16 * (d.scale || 1.6), 6 * (d.scale || 1.6), '#d0201a'); ctx.restore();
    }
    shadow(ctx, x, y, 10 * d.size, 3.5);
    ctx.save();
    if (d.scale) { ctx.translate(x, y); ctx.scale(d.scale, d.scale); ctx.translate(-x, -y); }
    if (m.dir === 'left') { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); }
    x += atk * 3;
    const gait = moving ? Math.sin(now / 95) : 0;
    switch (d.shape) {
      case 'hen': sprite(ctx, P => {
        const b = bob, st = gait * 1.6;
        P.line(x - 2, y - 5, x - 2 - st, y, K('#e0a030'), 1.3); P.line(x + 2, y - 5, x + 2 + st, y, K('#e0a030'), 1.3);
        P.ell(x - 7, y - 13 - b, 4, 5.5, K('#e8e4da'));
        P.ell(x, y - 9 - b, 8, 6, K('#f4f1ea'));
        P.ell(x - 1.5, y - 9 - b, 4.5, 3, K('#dcd6c8'), false);
        P.circ(x + 6, y - 15 - b, 4, K('#f4f1ea'));
        P.poly([x + 3.5, y - 18.5 - b, x + 5, y - 22 - b, x + 6.5, y - 20 - b, x + 8, y - 22.5 - b, x + 8.5, y - 18.5 - b], K('#d83a2a'));
        P.poly([x + 9.5, y - 16 - b, x + 13, y - 15 - b, x + 9.5, y - 13.5 - b], K('#e8b030'));
        P.ell(x + 9, y - 12.5 - b, 1.2, 1.8, K('#d83a2a'), false);
        P.detail(() => eye(ctx, x + 7, y - 16 - b, 1));
      }); break;
      case 'rat': sprite(ctx, P => {
        const b = bob * 0.5, st = gait * 2;
        P.curve(x - 9, y - 5, x - 17, y - 2, x - 15, y - 11, K('#d89a9a'), 1.3);
        P.ell(x - 5 + st, y - 1, 2.2, 1.3, K('#d89a9a'), false); P.ell(x + 5 - st, y - 1, 2.2, 1.3, K('#d89a9a'), false);
        P.ell(x, y - 6 - b, 10, 5.5, K('#7a7570'));
        P.circ(x + 9, y - 7 - b, 4, K('#85807a'));
        P.circ(x + 6.5, y - 11 - b, 2.4, K('#85807a'), false);
        P.circ(x + 13, y - 6.5 - b, 1.1, K('#d89a9a'), false);
        P.detail(() => { circ(ctx, x + 6.5, y - 11 - b, 1.3, K('#d8a8a8')); eye(ctx, x + 10.5, y - 8 - b, 0.95);
          line(ctx, x + 12, y - 6.5 - b, x + 16, y - 8 - b, 'rgba(230,230,230,0.6)', 0.5); line(ctx, x + 12, y - 6 - b, x + 16, y - 5 - b, 'rgba(230,230,230,0.6)', 0.5); });
      }); break;
      case 'boar': sprite(ctx, P => {
        const b = bob * 0.5;
        P.curve(x - 12, y - 13 - b, x - 16, y - 17 - b, x - 15, y - 11 - b, K('#3a2818'), 1.2);
        [[-8, 1], [-4, -1], [4, -1], [8, 1]].forEach(([lx, s]) => P.rect(x + lx - 1.7, y - 7 - Math.max(0, gait * s) * 2, 3.4, 7, K('#3a2818'), 1));
        P.ell(x, y - 11 - b, 13, 8.5, K('#6b4a2f'));
        P.detail(() => ell(ctx, x + 1, y - 6.5 - b, 9, 2.6, shade(K('#6b4a2f'), -0.18)));
        for (let i = -8; i <= 6; i += 3) P.line(x + i, y - 18.5 - b, x + i + 1, y - 21.5 - b, K('#3a2818'), 1.3);
        P.circ(x + 11, y - 11 - b, 6, K('#5e4129'));
        P.poly([x + 7.5, y - 15.5 - b, x + 8.5, y - 21 - b, x + 12, y - 16.5 - b], K('#3a2818'));
        P.ell(x + 16.5, y - 10 - b, 3, 3.5, K('#c89080'));
        P.line(x + 13, y - 8 - b, x + 15.5, y - 13.5 - b, K('#f2ecd8'), 1.6);
        P.detail(() => { circ(ctx, x + 17.4, y - 11 - b, 0.7, '#3a2018'); circ(ctx, x + 17.4, y - 9 - b, 0.7, '#3a2018'); eye(ctx, x + 11.5, y - 14 - b, 1.1, '#2a0a08'); });
      }); break;
      case 'wolf': sprite(ctx, P => {
        const b = bob * 0.5, g = gait * 2.5;
        P.rect(x - 10.6 + g, y - 8, 3.2, 8, shade(K('#5d5d62'), -0.15), 1); P.rect(x + 3.4 - g, y - 8, 3.2, 8, shade(K('#5d5d62'), -0.15), 1);
        P.poly([x - 11, y - 13 - b, x - 21, y - 18 - b + g * 0.4, x - 19, y - 13.5 - b, x - 12, y - 9 - b], K('#7d7d82'));
        P.ell(x - 1, y - 11 - b, 13, 6.5, K('#8d8d92'));
        P.ell(x - 1, y - 8 - b, 9, 3, K('#b8b8bc'), false);
        P.rect(x - 6.6 - g, y - 8, 3.2, 8, K('#5d5d62'), 1); P.rect(x + 7.4 + g, y - 8, 3.2, 8, K('#5d5d62'), 1);
        P.ell(x + 8, y - 13 - b, 5, 6, K('#9d9da2'), false);
        P.poly([x + 8.5, y - 18 - b, x + 9.5, y - 25 - b, x + 12.5, y - 19.5 - b], K('#6d6d72'));
        P.circ(x + 12, y - 15 - b, 5.5, K('#8d8d92'));
        P.poly([x + 11.5, y - 19.5 - b, x + 13.5, y - 25 - b, x + 15.5, y - 18.5 - b], K('#6d6d72'));
        P.poly([x + 14, y - 16.5 - b, x + 21.5, y - 14 - b, x + 21, y - 11.5 - b - (atk > 0.2 ? 0 : 0), x + 14, y - 10.5 - b], K('#9d9da2'));
        P.detail(() => {
          circ(ctx, x + 21.2, y - 13.8 - b, 1.2, '#1a1a1a');
          if (atk > 0.2) poly(ctx, [x + 15, y - 12 - b, x + 21, y - 11.8 - b, x + 15.5, y - 10.6 - b], '#7a1a1a');
          glow(ctx, x + 13.8, y - 16.6 - b, 3.5, '255,220,80', 0.35);
          circ(ctx, x + 13.8, y - 16.6 - b, 1.35, K('#f0d040')); ctx.fillStyle = '#111'; ctx.fillRect(x + 13.6, y - 17.6 - b, 0.6, 2);
        });
      }); break;
      case 'golem': sprite(ctx, P => {
        const b = bob * 0.3, sw = atk * 7, g = gait * 1.6;
        P.rect(x - 9.5, y - 10 - Math.max(0, g), 6.5, 10, K('#5a6050'), 1.5); P.rect(x + 3, y - 10 - Math.max(0, -g), 6.5, 10, K('#5a6050'), 1.5);
        P.rect(x - 19, y - 30 - b, 7, 17, K('#5f6652'), 2); P.rect(x - 20, y - 15 - b, 9, 7, K('#5a6050'), 2);
        P.rect(x - 13, y - 32 - b, 26, 24, K('#6e7560'), 4);
        P.detail(() => {
          ctx.fillStyle = shade(K('#6e7560'), -0.2); ctx.fillRect(x + 6, y - 30 - b, 6, 21);
          ctx.fillStyle = shade(K('#6e7560'), 0.15); ctx.fillRect(x - 11, y - 30 - b, 4, 20);
          line(ctx, x - 5, y - 28 - b, x - 1, y - 22 - b, shade(K('#6e7560'), -0.4), 1); line(ctx, x - 1, y - 22 - b, x - 4, y - 16 - b, shade(K('#6e7560'), -0.4), 1);
          ell(ctx, x - 6, y - 30 - b, 7, 2.6, K('#4f7a3a')); ell(ctx, x + 6, y - 12 - b, 4, 2, K('#4f7a3a')); ell(ctx, x - 8, y - 18 - b, 3, 2, K('#4f7a3a'));
          const pu = 0.5 + Math.sin(now / 400) * 0.3; glow(ctx, x + 2, y - 20 - b, 6, '200,255,140', pu * 0.35);
          ctx.strokeStyle = K('#b4ff6a'); ctx.globalAlpha = pu; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 2, y - 24 - b); ctx.lineTo(x - 1, y - 20 - b); ctx.lineTo(x + 2, y - 16 - b); ctx.lineTo(x + 5, y - 20 - b); ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 1;
        });
        P.rect(x + 12, y - 30 - b - sw, 7, 17, K('#5f6652'), 2); P.rect(x + 11, y - 15 - b - sw, 9, 7, K('#5a6050'), 2);
        P.rect(x - 7.5, y - 41 - b, 15, 11, K('#6e7560'), 3); P.rect(x - 7.5, y - 41.5 - b, 15, 3.5, K('#4f7a3a'), 1.5);
        P.detail(() => { glow(ctx, x - 2.5, y - 35 - b, 4, '200,255,140', 0.4); glow(ctx, x + 3.5, y - 35 - b, 4, '200,255,140', 0.4);
          ctx.fillStyle = K('#b4ff6a'); ctx.fillRect(x - 4, y - 36 - b, 3, 2); ctx.fillRect(x + 2, y - 36 - b, 3, 2); });
      }); break;
      case 'drake': sprite(ctx, P => {
        const flap = Math.sin(now / 180) * 6, b = bob * 0.3, g = gait * 2;
        P.poly([x - 11, y - 16 - b, x - 22, y - 13, x - 29, y - 7 + g * 0.5, x - 21, y - 9, x - 12, y - 9 - b], K('#7e2218'));
        P.poly([x - 29, y - 7 + g * 0.5, x - 33, y - 10 + g * 0.5, x - 31, y - 4 + g * 0.5], K('#e8d8b0'));
        P.rect(x - 8 + g, y - 9, 4.5, 9, shade(K('#6e1c14'), -0.1), 1.5);
        P.poly([x - 4, y - 20 - b, x - 14, y - 36 - flap, x - 21, y - 33 - flap, x - 17, y - 26, x - 2, y - 26 - b], K('#c2452e'));
        P.ell(x, y - 15 - b, 15, 9, K('#9e2b1f'));
        P.detail(() => { ell(ctx, x + 1, y - 11 - b, 10, 4, K('#d8a060')); for (let i = -6; i <= 8; i += 3.5) line(ctx, x + i, y - 14.5 - b, x + i + 0.5, y - 7.5 - b, shade(K('#d8a060'), -0.2), 0.8);
          for (let i = -8; i <= 6; i += 4) poly(ctx, [x + i, y - 23 - b, x + i + 2, y - 26.5 - b, x + i + 4, y - 23 - b], K('#7e2218')); });
        P.rect(x + 4 - g, y - 9, 4.5, 9, K('#6e1c14'), 1.5);
        P.poly([x + 7, y - 20 - b, x + 13, y - 28 - b, x + 18, y - 24 - b, x + 13, y - 14 - b], K('#9e2b1f'));
        P.poly([x + 2, y - 20 - b, x + 12, y - 42 + flap, x + 19, y - 39 + flap, x + 16, y - 31, x + 9, y - 23 - b], K('#d05238'));
        P.detail(() => { line(ctx, x + 12, y - 41 + flap, x + 6, y - 22 - b, shade(K('#d05238'), -0.25), 0.8); line(ctx, x + 19, y - 39 + flap, x + 10, y - 23 - b, shade(K('#d05238'), -0.25), 0.8); });
        P.ell(x + 16, y - 25 - b, 7.5, 5, K('#9e2b1f'));
        P.ell(x + 21.5, y - 23.5 - b, 4, 2.8, K('#9e2b1f'), false);
        P.poly([x + 12, y - 28 - b, x + 8.5, y - 36 - b, x + 15, y - 29.5 - b], K('#e8d8b0'));
        P.detail(() => {
          glow(ctx, x + 17.5, y - 26.5 - b, 3.5, '255,210,60', 0.35);
          circ(ctx, x + 17.5, y - 26.5 - b, 1.5, K('#ffd040')); ctx.fillStyle = '#111'; ctx.fillRect(x + 17.2, y - 27.8 - b, 0.7, 2.6);
          circ(ctx, x + 24.5, y - 24.5 - b, 0.7, '#2a0a08');
          if (atk > 0.3) for (let i = 0; i < 3; i++) glow(ctx, x + 27 + i * 4 * atk, y - 23 + i, (3 + i * 2) * atk, i ? '255,140,40' : '255,230,120', 0.85);
        });
      }); break;
    }
    ctx.restore();
  }

  // ------------------------------------------------------------ item icons
  R.iconCache = {};
  R.icon = function (id) {
    if (R.iconCache[id]) return R.iconCache[id];
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const it = G.ITEMS[id], x = c.getContext('2d');
    if (it.noted) {   // a banknote: a slip of paper with a small picture of the item
      x.fillStyle = '#8a7a52'; x.fillRect(3, 3, 26, 26);
      x.fillStyle = '#efe4c0'; x.fillRect(4, 4, 24, 24);
      x.fillStyle = '#d6c89c'; x.beginPath(); x.moveTo(20, 4); x.lineTo(28, 4); x.lineTo(28, 12); x.closePath(); x.fill();
      x.save(); x.translate(7, 7); x.scale(0.6, 0.6); drawIcon(x, it.icon || { shape: 'ore', c: '#888' }); x.restore();
    } else drawIcon(x, it.icon || { shape: 'ore', c: '#888' });
    c.url = c.toDataURL();
    R.iconCache[id] = c;
    return c;
  };
  R.drawMonster = drawMonster;
  function drawIcon(ctx, ic) {
    const c = ic.c || '#999', dk = shade(c, -0.35), lt = shade(c, 0.35);
    ctx.lineCap = 'round';
    switch (ic.shape) {
      case 'coins':
        for (const [x, y] of [[11, 22], [20, 22], [15, 17], [15, 11]]) { ell(ctx, x, y + 1.5, 7, 3.5, '#a8841e'); ell(ctx, x, y, 7, 3.5, c); ell(ctx, x - 1, y - 0.5, 3.5, 1.5, lt); }
        break;
      case 'feather':
        ctx.save(); ctx.translate(16, 16); ctx.rotate(-0.7);
        ell(ctx, 0, -2, 4.5, 11, c); ell(ctx, 1, -2, 2, 9, '#d8d8d8'); line(ctx, 0, 12, 0, -12, '#b8b0a0', 1);
        ctx.restore(); break;
      case 'bread':
        ell(ctx, 16, 19, 12, 7, dk); ell(ctx, 16, 17, 12, 7, c); ell(ctx, 13, 15, 6, 3, lt);
        for (const x of [10, 16, 22]) line(ctx, x - 2, 13, x + 2, 20, dk, 1.2);
        break;
      case 'hammer':
        line(ctx, 9, 25, 20, 12, '#7a5530', 3); ctx.save(); ctx.translate(21, 10); ctx.rotate(-0.8);
        ctx.fillStyle = c; ctx.fillRect(-7, -3.5, 14, 7); ctx.fillStyle = lt; ctx.fillRect(-7, -3.5, 14, 2); ctx.restore(); break;
      case 'net':
        line(ctx, 6, 27, 13, 18, '#7a5530', 2.5);
        ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(19, 12, 9, 8, 0, 0, PI * 2); ctx.stroke();
        ctx.lineWidth = 0.8;
        for (let i = -6; i <= 6; i += 3) { line(ctx, 19 + i, 5, 19 + i, 19, c, 0.8); line(ctx, 11, 12 + i, 27, 12 + i, c, 0.8); }
        break;
      case 'cage':
        ctx.fillStyle = shade(c, -0.35); ctx.fillRect(6, 22, 20, 4);
        ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(6, 22); ctx.lineTo(6, 13); ctx.arc(16, 13, 10, PI, 0); ctx.lineTo(26, 22); ctx.stroke();
        for (const x of [11, 16, 21]) line(ctx, x, 22, x, 5 + Math.abs(16 - x) * 0.6, c, 1.1);
        line(ctx, 6, 16, 26, 16, c, 1.1);
        break;
      case 'bait':
        for (const [x, y, r] of [[11, 20, 0.4], [19, 17, -0.5], [15, 24, 0.1]]) {
          ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-2, -5, 1, 0); ctx.quadraticCurveTo(4, 5, 7, 0); ctx.stroke(); ctx.restore();
        }
        ctx.lineCap = 'butt'; break;
      case 'rod':
        line(ctx, 5, 27, 26, 5, c, 2.2); line(ctx, 26, 5, 26, 18, '#ddd', 0.8);
        ctx.strokeStyle = '#ccc'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(24.5, 19, 1.8, 0, PI); ctx.stroke();
        circ(ctx, 9, 23, 2.5, '#555'); break;
      case 'harpoon':
        line(ctx, 5, 27, 22, 10, '#7a6a5a', 2.2); poly(ctx, [27, 5, 19, 9, 23, 13], c); poly(ctx, [21, 12, 17, 12, 19, 15], c); break;
      case 'log':
        ctx.save(); ctx.translate(16, 16); ctx.rotate(-0.5);
        ctx.fillStyle = c; ctx.fillRect(-11, -5, 20, 10); ctx.fillStyle = dk; ctx.fillRect(-11, 2, 20, 3);
        line(ctx, -8, -2, 4, -2, dk, 1);
        ell(ctx, 9, 0, 3.5, 5, ic.c2 || '#e0c08a'); ell(ctx, 9, 0, 1.8, 2.5, shade(ic.c2 || '#e0c08a', -0.25));
        ctx.restore(); break;
      case 'ore':
        poly(ctx, [6, 20, 9, 11, 17, 7, 25, 11, 27, 20, 20, 26, 11, 26], '#6e6a65');
        poly(ctx, [9, 13, 17, 9, 23, 12, 17, 15], '#8a8680');
        for (const [x, y] of [[12, 17], [19, 14], [21, 21], [14, 22], [17, 18]]) { circ(ctx, x, y, 2.3, c); circ(ctx, x - 0.6, y - 0.6, 0.8, lt); }
        break;
      case 'bar':
        poly(ctx, [4, 22, 9, 12, 27, 12, 28, 22], dk); poly(ctx, [6, 20, 10, 13, 25, 13, 26, 20], c);
        poly(ctx, [10, 13, 25, 13, 23, 15, 11, 15], lt); break;
      case 'fish': {
        const body = ic.cooked ? shade(c, -0.45) : c;
        poly(ctx, [5, 16, 1, 10, 1, 22], shade(body, -0.2));
        ell(ctx, 16, 16, 12, 6.5, body); ell(ctx, 15, 14, 8, 2.5, shade(body, 0.25));
        circ(ctx, 23, 15, 1.4, '#111');
        if (ic.cooked) for (const x of [11, 16, 21]) line(ctx, x - 2, 11, x + 2, 21, '#3a2010', 1.4);
        break;
      }
      case 'lobster': {   // seen from above, head up-right, tail down-left
        const body = ic.cooked ? '#d8402a' : '#3e5a78', dk2 = shade(body, -0.35), lt2 = shade(body, 0.3);
        ctx.save(); ctx.translate(16.5, 16.5); ctx.rotate(-0.78); ctx.scale(0.86, 0.86);
        ctx.lineCap = 'round';
        // walking legs
        for (const y of [-2, 1, 4]) { line(ctx, -3, y, -9, y + 3, dk2, 1.2); line(ctx, 3, y, 9, y + 3, dk2, 1.2); }
        // tail fan
        poly(ctx, [0, 10, -5, 15, -2, 15.5, 0, 13.5, 2, 15.5, 5, 15], dk2);
        // tail segments
        for (const [y, w] of [[9, 2.6], [6.5, 3], [4, 3.4]]) ell(ctx, 0, y, w, 1.6, body);
        // carapace
        ell(ctx, 0, -2, 4, 6, body); ell(ctx, -1, -4, 1.5, 3, lt2);
        // arms and claws
        line(ctx, -2.5, -7, -6, -10, body, 1.8); line(ctx, 2.5, -7, 6, -10, body, 1.8);
        ell(ctx, -6.5, -12.5, 2.6, 3.8, body); ell(ctx, 6.5, -12.5, 2.6, 3.8, body);
        line(ctx, -6.5, -16, -6.5, -13, dk2, 1); line(ctx, 6.5, -16, 6.5, -13, dk2, 1);
        // antennae and eyes
        ctx.strokeStyle = dk2; ctx.lineWidth = 0.8; ctx.beginPath();
        ctx.moveTo(-1, -8); ctx.quadraticCurveTo(-3, -14, -1.5, -15.5); ctx.moveTo(1, -8); ctx.quadraticCurveTo(3, -14, 1.5, -15.5); ctx.stroke();
        circ(ctx, -1.5, -7.5, 0.9, '#111'); circ(ctx, 1.5, -7.5, 0.9, '#111');
        ctx.restore(); ctx.lineCap = 'butt'; break;
      }
      case 'meat':
        line(ctx, 20, 20, 27, 27, '#f2ecd8', 3.5); circ(ctx, 27.5, 26, 2, '#f2ecd8'); circ(ctx, 26, 28, 2, '#f2ecd8');
        ell(ctx, 13, 13, 10, 8.5, c); ell(ctx, 11, 11, 5, 3, shade(c, 0.25)); break;
      case 'knife':
        line(ctx, 8, 25, 14, 19, '#6a4a2a', 3.5); poly(ctx, [14, 19, 27, 5, 24, 4, 12, 17], c); line(ctx, 15, 17, 25, 6, lt, 1); break;
      case 'chisel':
        line(ctx, 7, 26, 15, 18, '#8a5a2e', 4); line(ctx, 15, 18, 25, 8, c, 3); poly(ctx, [24, 6, 28, 5, 27, 9, 25, 10], lt); break;
      case 'needle':
        line(ctx, 7, 26, 25, 7, c, 1.6); ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(24.5, 7.5, 1.5, 2.5, 0.8, 0, PI * 2); ctx.stroke();
        ctx.strokeStyle = '#d04a4a'; ctx.beginPath(); ctx.moveTo(25, 8); ctx.quadraticCurveTo(30, 18, 18, 26); ctx.stroke(); break;
      case 'tinderbox':
        ctx.fillStyle = dk; ctx.fillRect(6, 12, 20, 13); ctx.fillStyle = c; ctx.fillRect(6, 10, 20, 5); ctx.fillStyle = '#c9a441'; ctx.fillRect(14, 15, 4, 3);
        poly(ctx, [22, 9, 25, 2, 28, 9], '#ff8a2a'); poly(ctx, [23.5, 9, 25, 5, 26.5, 9], '#ffe08a'); break;
      case 'trap':
        ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(16, 18, 10, PI, 0); ctx.stroke();
        line(ctx, 5, 26, 27, 26, dk, 2.5); for (let x = 8; x <= 24; x += 4) line(ctx, x, 26, x, 20, '#9aa4ad', 1.2);
        line(ctx, 16, 8, 16, 26, '#c9b37a', 1); break;
      case 'bones': {
        const big = ic.c2 === 'big';
        ctx.save(); ctx.translate(16, 16); ctx.rotate(-0.6);
        ctx.fillStyle = c; ctx.fillRect(-9, -2, 18, big ? 5 : 4);
        for (const sx2 of [-10, 10]) for (const sy2 of [-2.5, big ? 3.5 : 2.5]) circ(ctx, sx2, sy2, big ? 3.5 : 3, c);
        ctx.fillStyle = shade(c, 0.3); ctx.fillRect(-8, -1.5, 16, 1.2);
        ctx.restore(); break;
      }
      case 'hide':
        poly(ctx, [6, 9, 11, 5, 16, 8, 21, 5, 26, 9, 24, 16, 27, 24, 20, 27, 16, 24, 12, 27, 5, 24, 8, 16], c);
        poly(ctx, [10, 10, 16, 11, 22, 10, 20, 18, 16, 21, 12, 18], shade(c, 0.2)); break;
      case 'gem':
        if (ic.c2 === 'uncut') { poly(ctx, [8, 18, 12, 9, 21, 7, 26, 15, 22, 24, 12, 25], dk); poly(ctx, [11, 16, 14, 10, 20, 10, 22, 16, 18, 21, 13, 20], c); }
        else { poly(ctx, [6, 13, 11, 7, 21, 7, 26, 13, 16, 26], dk); poly(ctx, [8, 13, 12, 8, 20, 8, 24, 13, 16, 23], c); poly(ctx, [12, 8, 20, 8, 18, 13, 14, 13], lt); }
        break;
      case 'tmap':   // a torn, folded map with a dotted trail; the ribbon shows its grade
        poly(ctx, [4, 8, 11, 5, 18, 8, 27, 5, 28, 24, 21, 27, 13, 24, 5, 27], dk); poly(ctx, [5, 9, 11, 6.5, 18, 9, 26, 6.5, 27, 23, 21, 25.5, 13, 22.5, 6, 25.5], c);
        line(ctx, 11, 7, 13, 22, dk, 0.8); line(ctx, 18, 9, 21, 25, dk, 0.8);
        for (const [x, y] of [[8, 20], [11, 17], [14, 18], [17, 15]]) circ(ctx, x, y, 0.9, '#6a4a24');
        line(ctx, 19.5, 10.5, 23.5, 14.5, '#b3201c', 1.8); line(ctx, 23.5, 10.5, 19.5, 14.5, '#b3201c', 1.8);
        ctx.fillStyle = ic.c2; ctx.fillRect(4, 21, 24, 4); ctx.fillStyle = shade(ic.c2, -0.3); ctx.fillRect(4, 24, 24, 1); break;
      case 'tchest':   // a muddy little chest with straps in the grade's colour
        poly(ctx, [5, 14, 8, 6, 24, 6, 27, 14], lt); ctx.fillStyle = c; ctx.fillRect(5, 14, 22, 12); ctx.fillStyle = dk; ctx.fillRect(5, 13.5, 22, 1.8); ctx.fillRect(5, 24, 22, 2.5);
        ctx.fillStyle = ic.c2; ctx.fillRect(8, 7, 3, 19); ctx.fillRect(21, 7, 3, 19); ctx.fillStyle = '#e0bc4a'; ctx.fillRect(14, 12.5, 4, 5.5); ctx.fillStyle = '#3a2410'; ctx.fillRect(15.5, 14.5, 1, 2); break;
      case 'bonnet':
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(16, 20, 11, PI, 0); ctx.fill(); ctx.fillStyle = dk; ctx.fillRect(4, 19, 24, 5);
        for (const [x, y, r] of [[9, 14, 2.6], [17, 9, 3], [23, 15, 2.6], [15, 16, 2]]) { for (let a = 0; a < 6; a++) line(ctx, x, y, x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5, ic.c2, 0.9); circ(ctx, x, y, r, ic.c2); } break;
      case 'tricorne':
        ctx.fillStyle = dk; ctx.beginPath(); ctx.arc(16, 17, 8, PI, 0); ctx.fill(); poly(ctx, [2, 11, 11, 16, 16, 18, 21, 16, 30, 11, 24, 24, 8, 24], c);
        line(ctx, 2.5, 11.5, 11, 16, ic.c2, 1.6); line(ctx, 11, 16, 16, 18, ic.c2, 1.6); line(ctx, 16, 18, 21, 16, ic.c2, 1.6); line(ctx, 21, 16, 29.5, 11.5, ic.c2, 1.6); circ(ctx, 16, 21, 1.8, ic.c2); break;
      case 'antlers':
        for (const s of [-1, 1]) { line(ctx, 16 + s * 7, 22, 16 + s * 11, 5, c, 2.6); line(ctx, 16 + s * 8.5, 15, 16 + s * 3.5, 9, c, 2); line(ctx, 16 + s * 9.5, 11, 16 + s * 14, 10, c, 1.8); circ(ctx, 16 + s * 11, 5, 2, ic.c2); circ(ctx, 16 + s * 3.5, 9, 1.8, ic.c2); circ(ctx, 16 + s * 14, 10, 1.6, ic.c2); }
        ell(ctx, 16, 23, 10, 4.5, c); ell(ctx, 16, 22, 7.5, 2.4, '#1a1410'); break;
      case 'circlet':
        ctx.strokeStyle = dk; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.ellipse(16, 20, 11, 5.5, 0, 0, PI * 2); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = ic.c2; ctx.beginPath(); ctx.arc(16, 13, 6.5, 0.5, PI * 1.5); ctx.quadraticCurveTo(12, 13, 21.7, 16.1); ctx.fill(); circ(ctx, 21, 8, 1.1, '#fff'); break;
      case 'scroll':
        ctx.fillStyle = shade(c, -0.25); ctx.fillRect(7, 6, 18, 4); ctx.fillRect(7, 22, 18, 4);
        ctx.fillStyle = c; ctx.fillRect(9, 9, 14, 14);
        for (const y of [12, 15, 18]) line(ctx, 11, y, 21, y, '#6a5a3a', 0.8);
        ctx.fillStyle = '#b02a2a'; circ(ctx, 16, 22, 2.5, '#b02a2a'); break;
      case 'cloth':
        poly(ctx, [5, 9, 25, 6, 27, 22, 7, 26], dk); poly(ctx, [6, 9, 24, 7, 25, 20, 8, 23], c);
        for (const y of [12, 16, 20]) line(ctx, 8, y + 1, 24, y - 2, lt, 0.8); break;
      case 'hood':
        poly(ctx, [16, 3, 26, 14, 27, 27, 5, 27, 6, 14], c); ell(ctx, 16, 18, 6, 7, '#140f0c'); line(ctx, 9, 25, 23, 25, dk, 1.5); break;
      case 'robe':
        poly(ctx, [10, 4, 22, 4, 27, 12, 24, 14, 24, 28, 8, 28, 8, 14, 5, 12], c);
        line(ctx, 16, 5, 16, 28, dk, 1.2); ctx.fillStyle = lt; ctx.fillRect(8, 15, 16, 2); break;
      case 'skirt':
        poly(ctx, [10, 5, 22, 5, 27, 28, 5, 28], c); ctx.fillStyle = dk; ctx.fillRect(10, 5, 12, 3); line(ctx, 16, 8, 16, 27, dk, 1); break;
      case 'coif':
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(16, 17, 10, PI, 0); ctx.fill(); ctx.fillRect(6, 17, 4, 8); ctx.fillRect(22, 17, 4, 8);
        ell(ctx, 16, 19, 6, 5, '#1a1410'); line(ctx, 8, 13, 24, 13, dk, 1.2); break;
      case 'ring':
        ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(16, 18, 8, 7, 0, 0, PI * 2); ctx.stroke();
        if (ic.c2) { circ(ctx, 16, 10, 4, ic.c2); circ(ctx, 15, 9, 1.2, '#fff'); } break;
      case 'amulet':
        ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(16, 9, 9, 0.2, PI - 0.2); ctx.stroke();
        circ(ctx, 16, 22, 5.5, c); if (ic.c2) circ(ctx, 16, 22, 3.5, ic.c2); break;
      case 'shaft':
        for (let k = 0; k < 3; k++) line(ctx, 6 + k * 4, 26, 22 + k * 4, 6, c, 1.8); break;
      case 'tips':
        for (const [x, y] of [[10, 12], [20, 10], [15, 21], [23, 21]]) poly(ctx, [x, y - 6, x - 4, y + 3, x + 4, y + 3], c);
        break;
      case 'arrow':
        for (let k = 0; k < 3; k++) {
          const o2 = k * 4;
          line(ctx, 5 + o2, 27, 23 + o2, 9, '#b08a58', 1.6);
          poly(ctx, [25 + o2, 5, 20 + o2, 9, 24 + o2, 13], c);
          poly(ctx, [5 + o2, 27, 4 + o2, 21, 8 + o2, 25], '#f2f2f2');
        }
        break;
      case 'bow': {
        const long = ic.c2 === 'long';
        ctx.strokeStyle = c; ctx.lineWidth = 2.6; ctx.beginPath();
        if (long) { ctx.moveTo(7, 3); ctx.quadraticCurveTo(30, 6, 26, 29); } else { ctx.moveTo(9, 5); ctx.quadraticCurveTo(28, 8, 25, 27); }
        ctx.stroke(); line(ctx, long ? 7 : 9, long ? 3 : 5, long ? 26 : 25, long ? 29 : 27, '#e8e0cc', 0.9); break;
      }
      case 'shard':
        poly(ctx, [16, 3, 23, 14, 18, 29, 10, 20, 11, 10], dk); poly(ctx, [16, 5, 21, 14, 17, 26, 12, 19, 13, 11], c); line(ctx, 15, 8, 14, 18, '#fff', 1); break;
      case 'rune':
        poly(ctx, [16, 4, 27, 10, 27, 22, 16, 28, 5, 22, 5, 10], '#8a8680'); poly(ctx, [16, 6, 25, 11, 25, 21, 16, 26, 7, 21, 7, 11], '#a8a49e');
        circ(ctx, 16, 16, 5.5, c); circ(ctx, 16, 16, 2.5, shade(c, 0.5)); break;
      case 'staff':
        line(ctx, 7, 27, 23, 9, c, 3); circ(ctx, 24, 8, 4.5, ic.c2 || '#ffd84a'); circ(ctx, 23, 7, 1.5, '#fff'); break;
      case 'seed':
        for (const [x, y] of [[11, 13], [20, 11], [14, 21], [22, 20], [17, 16]]) { ell(ctx, x, y, 3, 2.2, '#6a4a2a'); ell(ctx, x - 0.5, y - 0.5, 1.4, 1, c); }
        break;
      case 'crop':
        circ(ctx, 16, 18, 9, c); ell(ctx, 13, 15, 3.5, 2.5, lt);
        poly(ctx, [16, 9, 12, 2, 15, 6, 17, 2, 18, 7, 22, 3, 18, 10], '#4a9a3a'); break;
      case 'herb':
        line(ctx, 16, 28, 16, 12, '#3a7a2a', 1.6);
        for (const [x, y, r] of [[11, 14, -0.6], [21, 12, 0.6], [12, 22, -0.8], [20, 20, 0.8], [16, 8, 0]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ell(ctx, 0, 0, 3, 5.5, c); ctx.restore(); }
        break;
      case 'vial':
        ctx.fillStyle = '#d8e8f0'; ctx.fillRect(13, 4, 6, 4); ell(ctx, 16, 19, 8, 9, 'rgba(220,235,245,0.8)'); ell(ctx, 16, 21, 6.5, 6, c); ell(ctx, 13, 17, 2, 3, '#fff'); break;
      case 'potion':
        ctx.fillStyle = '#8a6a3e'; ctx.fillRect(13, 3, 6, 4); ctx.fillStyle = '#d8e8f0'; ctx.fillRect(13.5, 7, 5, 4);
        ell(ctx, 16, 20, 9, 9, 'rgba(220,235,245,0.85)'); ell(ctx, 16, 21, 7.5, 7.5, c); ell(ctx, 13, 17, 2, 3, 'rgba(255,255,255,0.8)'); break;
      case 'plank':
        for (let k = 0; k < 3; k++) { ctx.fillStyle = k % 2 ? dk : c; ctx.fillRect(4, 8 + k * 6, 24, 5); ctx.fillStyle = lt; ctx.fillRect(4, 8 + k * 6, 24, 1); }
        break;
      case 'nails':
        for (const [x, y, r] of [[10, 14, 0.3], [18, 10, -0.4], [22, 20, 0.5], [13, 22, -0.2]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = c; ctx.fillRect(-1, -6, 2, 12); ctx.fillRect(-3, -7, 6, 2); ctx.restore(); }
        break;
      case 'chair':
        ctx.fillStyle = dk; ctx.fillRect(9, 4, 3, 24); ctx.fillRect(21, 16, 3, 12); ctx.fillRect(12, 16, 3, 12);
        ctx.fillStyle = c; ctx.fillRect(9, 4, 15, 4); ctx.fillRect(9, 14, 15, 4); break;
      case 'table':
        ctx.fillStyle = c; ctx.fillRect(3, 11, 26, 5); ctx.fillStyle = lt; ctx.fillRect(3, 11, 26, 1.5);
        ctx.fillStyle = dk; ctx.fillRect(5, 16, 3, 12); ctx.fillRect(24, 16, 3, 12); break;
      case 'bed':
        ctx.fillStyle = dk; ctx.fillRect(3, 7, 3, 20); ctx.fillRect(26, 14, 3, 13); ctx.fillStyle = c; ctx.fillRect(5, 17, 22, 6);
        ctx.fillStyle = '#f2eee4'; ctx.fillRect(6, 12, 7, 5); ctx.fillStyle = '#5a7aa8'; ctx.fillRect(13, 12, 13, 7); ctx.fillStyle = lt; ctx.fillRect(5, 22, 22, 1.5); break;
      case 'rug':
        ctx.fillStyle = dk; ctx.beginPath(); ctx.ellipse(16, 17, 13, 9, 0, 0, PI * 2); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(16, 17, 11, 7, 0, 0, PI * 2); ctx.fill();
        ctx.strokeStyle = '#e8d8a8'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(16, 17, 7, 4, 0, 0, PI * 2); ctx.stroke(); break;
      case 'plant':
        ctx.fillStyle = c; ctx.fillRect(9, 18, 14, 4); ctx.fillStyle = dk; ctx.fillRect(11, 22, 10, 7);
        ctx.strokeStyle = '#4a9a3a'; ctx.lineWidth = 2.4; for (const x of [5, 10, 16, 22, 27]) { ctx.beginPath(); ctx.moveTo(16, 18); ctx.quadraticCurveTo(16, 7, x, 5 + Math.abs(x - 16) * 0.5); ctx.stroke(); } break;
      case 'candle':
        ctx.fillStyle = dk; ctx.fillRect(10, 26, 12, 3); ctx.fillStyle = c; ctx.fillRect(14.5, 13, 3, 14); ctx.fillRect(10, 12, 12, 2.5);
        ctx.fillStyle = '#f0e8d0'; ctx.fillRect(14, 7, 4, 5); ctx.fillStyle = '#ffb03a'; ctx.beginPath(); ctx.ellipse(16, 4.5, 1.8, 3, 0, 0, PI * 2); ctx.fill(); break;
      case 'chest':
        ctx.fillStyle = c; ctx.fillRect(5, 9, 22, 7); ctx.fillStyle = dk; ctx.fillRect(5, 16, 22, 11); ctx.fillStyle = lt; ctx.fillRect(5, 9, 22, 1.5);
        ctx.fillStyle = '#5a5a62'; ctx.fillRect(8, 9, 2.5, 18); ctx.fillRect(21.5, 9, 2.5, 18); ctx.fillStyle = '#d8b040'; ctx.fillRect(14, 14, 4, 5); break;
      case 'clock':
        ctx.fillStyle = dk; ctx.fillRect(9, 2, 14, 28); ctx.fillStyle = c; ctx.fillRect(11, 4, 10, 24); ctx.fillStyle = '#f2ead0'; ctx.beginPath(); ctx.arc(16, 9.5, 4, 0, PI * 2); ctx.fill();
        ctx.fillStyle = '#1a1410'; ctx.fillRect(15.6, 6.5, 0.9, 3.4); ctx.fillRect(15.6, 9.2, 2.8, 0.9); ctx.fillStyle = '#d8b040'; ctx.fillRect(15.6, 15, 0.9, 7); ctx.beginPath(); ctx.arc(16, 23, 2, 0, PI * 2); ctx.fill(); break;
      case 'shelf':
        ctx.fillStyle = dk; ctx.fillRect(6, 3, 20, 26); ctx.fillStyle = c; ctx.fillRect(8, 5, 16, 22);
        for (const y of [11, 19]) { ctx.fillStyle = dk; ctx.fillRect(8, y, 16, 2); }
        for (const [x, y, col] of [[10, 6, '#a03030'], [13, 6, '#305090'], [16, 7, '#309050'], [11, 13, '#c0a030'], [15, 14, '#703070']]) { ctx.fillStyle = col; ctx.fillRect(x, y, 2.5, 5); }
        break;
      case 'sword':
        ctx.save(); ctx.translate(16, 16); ctx.rotate(PI / 4);
        ctx.fillStyle = c; ctx.fillRect(-2, -14, 4, 19); poly(ctx, [-2, -14, 0, -17, 2, -14], c);
        ctx.fillStyle = lt; ctx.fillRect(-2, -14, 1.5, 19);
        ctx.fillStyle = '#6b5a3a'; ctx.fillRect(-6, 5, 12, 2.5); ctx.fillStyle = '#4a3019'; ctx.fillRect(-1.5, 7.5, 3, 6);
        ctx.restore(); break;
      case 'axe':
        line(ctx, 8, 27, 22, 6, '#7a5530', 2.6);
        poly(ctx, [17, 6, 27, 4, 28, 16, 20, 13], c); poly(ctx, [27, 4, 28, 16, 26.5, 15, 25.5, 5], lt); break;
      case 'pickaxe':
        line(ctx, 8, 27, 20, 9, '#7a5530', 2.6);
        ctx.strokeStyle = c; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.arc(17, 17, 12, -PI * 0.85, -PI * 0.08); ctx.stroke(); break;
      case 'helm':
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(16, 18, 11, PI, 0); ctx.fill(); ctx.fillRect(5, 18, 22, 7);
        ctx.fillStyle = '#111'; ctx.fillRect(10, 19, 12, 2.5); ctx.fillStyle = lt; ctx.fillRect(11, 9, 4, 4); break;
      case 'body':
        poly(ctx, [7, 7, 12, 5, 20, 5, 25, 7, 28, 16, 24, 17, 23, 27, 9, 27, 8, 17, 4, 16], c);
        line(ctx, 16, 7, 16, 26, dk, 1.2); ell(ctx, 12, 12, 3, 4, lt); break;
      case 'legs':
        poly(ctx, [8, 5, 24, 5, 26, 28, 18, 28, 16, 13, 14, 28, 6, 28], c); ctx.fillStyle = dk; ctx.fillRect(8, 5, 16, 3); break;
      case 'box':
        ctx.fillStyle = shade(ic.c2, -0.3); ctx.fillRect(5, 11, 22, 16); ctx.fillStyle = ic.c2; ctx.fillRect(6, 12, 20, 14);
        ctx.fillStyle = c; ctx.fillRect(5, 9, 22, 4); ctx.fillRect(5, 17, 22, 2.5); ctx.fillRect(14, 9, 4, 18);
        ctx.fillStyle = lt; ctx.fillRect(5, 9, 22, 1.5); break;
      case 'gloves':
        poly(ctx, [9, 27, 9, 14, 7, 10, 9, 8, 11, 12, 11, 5, 14, 5, 14, 11, 15, 4, 18, 4, 18, 11, 19, 5, 22, 5, 22, 13, 24, 9, 26, 11, 23, 19, 23, 27], c);
        ctx.fillStyle = dk; ctx.fillRect(9, 23, 14, 4); line(ctx, 12, 16, 20, 16, lt, 1.2); break;
      case 'boots':
        poly(ctx, [8, 5, 17, 5, 17, 19, 27, 21, 28, 27, 6, 27, 6, 20, 8, 18], c);
        ctx.fillStyle = dk; ctx.fillRect(6, 25, 22, 2.5); ctx.fillRect(8, 5, 9, 3); line(ctx, 10, 10, 10, 18, lt, 1.3); break;
      case 'cape':
        poly(ctx, [11, 4, 21, 4, 26, 27, 16, 25, 6, 27], dk); poly(ctx, [12, 5, 20, 5, 24, 25, 16, 23, 8, 25], c);
        ctx.fillStyle = '#e8c860'; ctx.fillRect(11, 4, 10, 2.5); line(ctx, 14, 8, 11, 22, lt, 1.2); break;
      case 'dagger': case 'claws':
        if (ic.shape === 'claws') { for (const o of [-4, 0, 4]) line(ctx, 10 + o, 22, 22 + o, 6, c, 2); ctx.fillStyle = '#4a3019'; ctx.fillRect(7, 20, 14, 6); break; }
        poly(ctx, [19, 5, 22, 8, 13, 19, 11, 17], c); line(ctx, 20, 7, 12, 17, lt, 1);
        line(ctx, 9, 15, 15, 21, '#6b5a3a', 2.5); line(ctx, 11, 20, 7, 24, '#4a3019', 3); break;
      case 'maul':
        line(ctx, 6, 27, 20, 12, '#5a3c20', 3.2);
        ctx.save(); ctx.translate(21, 11); ctx.rotate(-0.8); ctx.fillStyle = dk; ctx.fillRect(-9, -6, 18, 12); ctx.fillStyle = c; ctx.fillRect(-8, -5, 16, 9); ctx.fillStyle = lt; ctx.fillRect(-8, -5, 16, 2.5); ctx.restore(); break;
      case 'cleaver':
        line(ctx, 7, 26, 13, 19, '#4a3019', 3); poly(ctx, [12, 20, 15, 23, 27, 10, 25, 4, 18, 8], c); poly(ctx, [25, 4, 27, 10, 25.5, 10, 24, 5], lt); break;
      case 'greatsword':
        poly(ctx, [24, 3, 28, 4, 27, 8, 11, 22, 9, 20], c); line(ctx, 26, 5, 11, 20, lt, 1.2);
        line(ctx, 6, 17, 14, 25, '#6b5a3a', 3); line(ctx, 10, 21, 4, 28, '#4a3019', 3.4); break;
      case 'shield':
        poly(ctx, [6, 6, 26, 6, 25, 18, 16, 28, 7, 18], dk); poly(ctx, [8, 8, 24, 8, 23, 17, 16, 25, 9, 17], c);
        line(ctx, 16, 8, 16, 25, lt, 1.5); break;
      case 'mote': {
        const n = parseInt(c.slice(1), 16), rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
        glow(ctx, 16, 16, 15, rgb, 0.55);
        for (const [x, y, r] of ic.c2 === 'charge' ? [[16, 16, 6]] : [[13, 17, 4.5], [20, 12, 3], [21, 21, 2.4]]) { circ(ctx, x, y, r, c); circ(ctx, x - r * 0.3, y - r * 0.35, r * 0.45, 'rgba(255,255,255,0.9)'); }
        if (ic.c2 === 'charge') { poly(ctx, [17, 9, 12, 17, 16, 17, 14, 24, 21, 14, 17, 14], '#2a4a6a'); }
        break;
      }
      case 'trowel':
        line(ctx, 7, 27, 14, 19, '#7a5530', 3.2); line(ctx, 14, 19, 16, 17, '#5a5e64', 1.6);
        poly(ctx, [15, 16, 24, 5, 28, 9, 17, 19], c); line(ctx, 17, 16, 25, 7, lt, 1); break;
      case 'relic':
        if (ic.c2) {   // still caked in soil
          ell(ctx, 16, 18, 11, 9, ic.c2); ell(ctx, 13, 15, 5, 3.5, shade(ic.c2, 0.2));
          ell(ctx, 19, 20, 4, 3, c); circ(ctx, 18, 19, 1.2, lt);
          for (const [x, y] of [[9, 20], [22, 13], [14, 24]]) circ(ctx, x, y, 1.3, shade(ic.c2, -0.3));
        } else {
          poly(ctx, [10, 26, 22, 26, 25, 14, 21, 6, 11, 6, 7, 14], dk); poly(ctx, [11, 24, 21, 24, 23, 14, 20, 8, 12, 8, 9, 14], c);
          line(ctx, 10, 14, 22, 14, dk, 1); line(ctx, 12, 19, 20, 19, lt, 1); ell(ctx, 14, 11, 2.5, 1.5, lt);
        }
        break;
      case 'cog': case 'gizmo': {
        const r = ic.shape === 'gizmo' ? 8 : 9, x0 = ic.shape === 'gizmo' ? 13 : 16, y0 = ic.shape === 'gizmo' ? 13 : 16;
        const gc = ic.shape === 'gizmo' ? '#c8a050' : c;
        for (let k = 0; k < 8; k++) { const a = k * PI / 4; line(ctx, x0 + Math.cos(a) * r * 0.7, y0 + Math.sin(a) * r * 0.7, x0 + Math.cos(a) * (r + 2.5), y0 + Math.sin(a) * (r + 2.5), shade(gc, -0.2), 3.4); }
        circ(ctx, x0, y0, r, gc); circ(ctx, x0, y0, r * 0.45, shade(gc, -0.4)); ell(ctx, x0 - 2.5, y0 - 3, 3, 1.6, shade(gc, 0.35));
        if (ic.c2 === 'old') for (const [x, y] of [[10, 20], [21, 11]]) circ(ctx, x, y, 1.8, '#6a8a5a');
        if (ic.shape === 'gizmo') {
          ctx.fillStyle = shade(c, -0.3); ctx.beginPath(); ctx.roundRect(15, 15, 14, 13, 2.5); ctx.fill();
          ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(16, 16, 12, 11, 2); ctx.fill();
          for (let k = 0; k < (ic.c2 || 1); k++) circ(ctx, 19 + k * 3, 21.5, 1.2, '#fff4c0');
        }
        break;
      }
      case 'strut':
        for (const [y, r] of [[12, -0.35], [18, -0.35], [24, -0.35]]) { ctx.save(); ctx.translate(16, y); ctx.rotate(r); ctx.fillStyle = dk; ctx.fillRect(-11, -2, 22, 4); ctx.fillStyle = c; ctx.fillRect(-11, -2, 22, 2.8); ctx.fillStyle = '#6a6e74'; ctx.fillRect(-10, -1, 2, 2); ctx.fillRect(8, -1, 2, 2); ctx.restore(); }
        break;
      case 'lens':
        ell(ctx, 16, 16, 10, 10, '#6a6e74'); ell(ctx, 16, 16, 8, 8, c); ell(ctx, 13, 13, 3.5, 2.5, 'rgba(255,255,255,0.75)');
        line(ctx, 22, 22, 27, 27, '#5a3d22', 3); break;
      default:
        circ(ctx, 16, 16, 9, c);
    }
  }

  // ------------------------------------------------------------ frame
  function hpBar(ctx, x, y, hp, max) {
    ctx.fillStyle = '#b01e1e'; ctx.fillRect(x - 13, y, 26, 4);
    ctx.fillStyle = '#2bd02b'; ctx.fillRect(x - 13, y, 26 * Math.max(0, hp / max), 4);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(x - 13, y, 26, 4);
  }
  function splats(ctx, ent, x, y, now) {
    ent.splats = ent.splats.filter(s => now - s.t < 1000);
    ent.splats.forEach((s, i) => {
      const yy = y - (now - s.t) / 60 - i * 4;
      circ(ctx, x, yy, 7.5, s.amt > 0 ? '#b81d1d' : '#2a5bd7');
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(s.amt), x, yy + 0.5);
    });
  }
  function playerLook(p, now) {
    const hood = G.slayer.hood(), head = p.equip.head && G.ITEMS[p.equip.head], hat = head && head.hat && !hood ? head.icon : null;
    const eq = p.equip, ic = id => id ? G.ITEMS[id].icon.c : null;
    const a = p.action, near = a && a.obj && G.cheb(p, a.obj) === 1 && !p.path.length;
    let weapon = eq.weapon ? { shape: G.ITEMS[eq.weapon].icon.shape, c: ic(eq.weapon) } : null;
    let swing = Math.max(0, 1 - (now - p.swingAt) / 250);
    if (near && a.type === 'gather') {
      if (a.obj.kind === 'tree') { const t = G.bestTool('axe'); weapon = t && { shape: 'axe', c: t.icon.c }; }
      else if (a.obj.kind === 'rock') { const t = G.bestTool('pickaxe'); weapon = t && { shape: 'pickaxe', c: t.icon.c }; }
      else if (a.obj.kind === 'fish') weapon = { shape: G.SPOTS[a.obj.type].tool, c: '#9aa4ad' };
      // stalls, hunting and agility courses have no tool to draw: keep whatever is wielded
      swing = a.obj.kind === 'fish' ? 0.3 + Math.sin(now / 400) * 0.15 : a.obj.kind === 'course' ? 0 : Math.max(0, Math.sin(now / 130));
    } else if (near && a.type === 'station' && a.recipe && a.recipe.station === 'anvil') {
      weapon = { shape: 'hammer' }; swing = Math.max(0, Math.sin(now / 110));
    }
    return {
      dir: p.dir, now, skin: '#e0b48c', hair: '#5a3418',
      body: eq.body ? ic(eq.body) : '#3f6fa8', legs: eq.legs ? ic(eq.legs) : '#5a4632', helm: hood || hat ? null : ic(eq.head), hat, cowl: hood ? G.slayer.COWL : null, shield: ic(eq.shield),
      belt: eq.body ? null : '#4a3420', weapon, swing, cape: ic(eq.cape), gloves: ic(eq.hands), boots: ic(eq.feet), amulet: ic(eq.neck),
    };
  }

  R.draw = function (alpha, now) {
    const ctx = R.ctx, z = R.zoom, p = G.player, W = G.W, H = G.H;
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    ctx.fillStyle = '#0b0a08'; ctx.fillRect(0, 0, R.vw, R.vh);
    const prx = lerp(p.px, p.x, alpha), pry = lerp(p.py, p.y, alpha);
    p.rx = prx; p.ry = pry;
    let camX = prx * T + T / 2 - R.vw / (2 * z), camY = pry * T + T / 2 - R.vh / (2 * z);
    camX = Math.max(0, Math.min(W * T - R.vw / z, camX)); camY = Math.max(0, Math.min(H * T - R.vh / z, camY));
    if (W * T < R.vw / z) camX = (W * T - R.vw / z) / 2;
    if (H * T < R.vh / z) camY = (H * T - R.vh / z) / 2;
    camX = Math.round(camX * z * R.dpr) / (z * R.dpr); camY = Math.round(camY * z * R.dpr) / (z * R.dpr);
    R.cam.x = camX; R.cam.y = camY;
    ctx.setTransform(R.dpr * z, 0, 0, R.dpr * z, -camX * R.dpr * z, -camY * R.dpr * z);
    ctx.imageSmoothingEnabled = false;

    const x0 = Math.max(0, Math.floor(camX / T)), y0 = Math.max(0, Math.floor(camY / T));
    const x1 = Math.min(W - 1, Math.ceil((camX + R.vw / z) / T)), y1 = Math.min(H - 1, Math.ceil((camY + R.vh / z) / T));
    R.drawTerrain(ctx, x0, y0, x1, y1);

    // water shimmer
    ctx.fillStyle = 'rgba(200,230,255,0.13)';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (G.tiles[y * W + x] !== TT.WATER) continue;
      const ph = (now / 2200 + x * 0.37 + y * 0.61) % 1;
      ctx.fillRect(x * T + 3 + ph * 18, y * T + 7 + ((x * 7 + y * 3) % 12), 8, 1.5);
      ctx.fillRect(x * T + 20 - ph * 14, y * T + 20 + ((x * 5 + y * 11) % 8), 6, 1.5);
    }

    // hover tile
    if (G.ui.hoverTile) {
      const h = G.ui.hoverTile;
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; ctx.strokeRect(h.x * T + 0.5, h.y * T + 0.5, T - 1, T - 1);
    }

    // ground items
    for (const g of G.ground) {
      if (g.x < x0 - 1 || g.x > x1 + 1 || g.y < y0 - 1 || g.y > y1 + 1) continue;
      ctx.drawImage(R.icon(g.id), g.x * T + 5, g.y * T + 7, 22, 22);
    }

    // y-sorted drawables
    const list = [];
    R.eachObj(x0 - 2, y0 - 1, x1 + 2, y1 + 3, o => list.push({ y: o.y, o }));
    for (const m of G.monsters) {
      if (m.dead) continue;
      m.rx = lerp(m.px, m.x, alpha); m.ry = lerp(m.py, m.y, alpha);
      if (m.rx < x0 - 2 || m.rx > x1 + 2 || m.ry < y0 - 2 || m.ry > y1 + 3) continue;
      list.push({ y: m.ry + 0.1, m });
    }
    list.push({ y: pry + 0.2, p });
    if (R.addDrawables) R.addDrawables(list, x0, y0, x1, y1, now);
    list.sort((a, b) => a.y - b.y);
    for (const d of list) {
      if (d.fn) { d.fn(ctx); continue; }
      if (d.o) {
        const o = d.o, sx = o.x * T, sy = o.y * T;
        if (o.kind === 'tree') drawTree(ctx, o, sx, sy, now);
        else if (o.kind === 'rock') drawRock(ctx, o, sx, sy, now);
        else if (o.kind === 'fish') drawFishSpot(ctx, o, sx, sy, now);
        else drawStation(ctx, o, sx, sy, now);
      } else if (d.m) drawMonster(ctx, d.m, d.m.rx * T + 16, d.m.ry * T + 29, now);
      else if (G.ship.at()) G.ship.drawOwn(ctx, prx * T + 16, pry * T + 18, p.dir === 'left', now, c => drawHuman(c, prx * T + 16, pry * T + 18, Object.assign(playerLook(p, now), { walking: false })));
      else if (p.sailing) { drawBoat(ctx, prx * T + 16, pry * T + 22, p.dir === 'left', now, true); drawHuman(ctx, prx * T + 16, pry * T + 18, Object.assign(playerLook(p, now), { walking: false })); }
      else {
        drawHuman(ctx, prx * T + 16, pry * T + 29, Object.assign(playerLook(p, now), { walking: p.x !== p.px || p.y !== p.py }));
        if (p.teleporting) {  // lodestone channel: rising blue rings
          const cx = prx * T + 16, base = pry * T + 30, k = 1 - p.teleporting.left / p.teleporting.total;
          for (let i = 0; i < 3; i++) {
            const ph = (now / 700 + i / 3) % 1;
            ctx.strokeStyle = `rgba(110,190,255,${(1 - ph) * (0.4 + k * 0.6)})`; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(cx, base - ph * 34, 13 - ph * 4, 4, 0, 0, PI * 2); ctx.stroke();
          }
          ell(ctx, cx, base - 14, 14, 22, `rgba(90,176,255,${0.08 + k * 0.25})`);
        }
      }
    }

    // arrows & spells in flight
    for (let i = G.projectiles.length - 1; i >= 0; i--) {
      const pr = G.projectiles[i], k = (now - pr.t) / 260;
      if (k >= 1 || pr.m.rx === undefined) { G.projectiles.splice(i, 1); continue; }
      const x0 = pr.fx * T + 16, y0 = pr.fy * T + 12, x1 = pr.m.rx * T + 16, y1 = pr.m.ry * T + 14;
      const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k - Math.sin(k * PI) * (pr.kind === 'ranged' ? 10 : 4);
      if (pr.kind === 'ranged') { const a = Math.atan2(y1 - y0, x1 - x0); line(ctx, x - Math.cos(a) * 7, y - Math.sin(a) * 7, x, y, pr.c, 1.6); }
      else { circ(ctx, x, y, 6, 'rgba(255,255,255,0.25)'); circ(ctx, x, y, 4, pr.c); circ(ctx, x, y, 1.8, '#fff'); }
    }

    if (R.fx) R.fx(ctx, now, camX, camY, z, x0, y0, x1, y1);

    // overlays: hp bars + hitsplats
    for (const m of G.monsters) {
      if (m.dead || m.rx === undefined) continue;
      const top = m.ry * T + 29 - (m.d.shape === 'golem' ? 46 : m.d.shape === 'drake' ? 44 : m.d.shape === 'human' ? 38 : 26);
      if (G.tickCount - m.lastHit < 16 || m.target) hpBar(ctx, m.rx * T + 16, top - 6, m.hp, m.d.hp);
      if (m.splats.length) splats(ctx, m, m.rx * T + 16, top + 10, now);
    }
    if (G.tickCount - p.lastHit < 16) hpBar(ctx, prx * T + 16, pry * T - 14, p.hp, G.maxHp());
    if (p.splats.length) splats(ctx, p, prx * T + 16, pry * T + 8, now);

    if (R.drawOverlays) R.drawOverlays(ctx);

    // path destination marker
    if (p.path.length) {
      const e = p.path[p.path.length - 1];
      ctx.strokeStyle = p.action ? 'rgba(255,80,60,0.8)' : 'rgba(255,230,80,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(e.x * T + 11, e.y * T + 11); ctx.lineTo(e.x * T + 21, e.y * T + 21);
      ctx.moveTo(e.x * T + 21, e.y * T + 11); ctx.lineTo(e.x * T + 11, e.y * T + 21); ctx.stroke();
    }
    R.drawMinimap();
  };

  // world map viewer: draw resources/stations inside tile bounds (caller sets a tile-pixel transform)
  R.drawObjectsFor = function (ctx, now, x0, y0, x1, y1) {
    const objs = []; R.eachObj(x0, y0, x1, y1, o => objs.push(o));
    objs.sort((a, b) => a.y - b.y);
    for (const o of objs) {
      const sx = o.x * T, sy = o.y * T;
      if (o.kind === 'tree') drawTree(ctx, o, sx, sy, now);
      else if (o.kind === 'rock') drawRock(ctx, o, sx, sy, now);
      else if (o.kind === 'fish') drawFishSpot(ctx, o, sx, sy, now);
      else drawStation(ctx, o, sx, sy, now);
    }
  };

  R.drawMinimap = function () {
    const c = R.mctx, S = 2, p = G.player, vw = R.mini.width / S, vh = R.mini.height / S;
    const ox = Math.max(0, Math.min(G.W - vw, Math.round(p.x - vw / 2))), oy = Math.max(0, Math.min(G.H - vh, Math.round(p.y - vh / 2)));
    R.miniOx = ox; R.miniOy = oy;
    const inV = (x, y) => x >= ox && y >= oy && x < ox + vw && y < oy + vh;
    c.imageSmoothingEnabled = false;
    c.drawImage(R.miniBase, ox, oy, vw, vh, 0, 0, vw * S, vh * S);
    for (const o of G.depleted) if (inV(o.x, o.y)) { c.fillStyle = '#5a4a3a'; c.fillRect((o.x - ox) * S, (o.y - oy) * S, S, S); }
    c.fillStyle = '#ffd23a';
    for (const m of G.monsters) if (!m.dead && inV(m.x, m.y)) c.fillRect((m.x - ox) * S, (m.y - oy) * S, S, S);
    c.font = 'bold 10px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const tw of G.TOWNS) {
      const bx = tw.box[0] + 5, by = tw.box[1] + 3;
      if (!inV(bx, by)) continue;
      c.fillStyle = '#e8c14a'; c.strokeStyle = '#000'; c.lineWidth = 2;
      c.strokeText('$', (bx - ox) * S, (by - oy) * S); c.fillText('$', (bx - ox) * S, (by - oy) * S);
    }
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1;
    c.strokeRect((R.cam.x / T - ox) * S, (R.cam.y / T - oy) * S, R.vw / R.zoom / T * S, R.vh / R.zoom / T * S);
    c.fillStyle = '#fff'; c.fillRect((p.x - ox) * S - 1, (p.y - oy) * S - 1, 4, 4);
    if (G.drawQuestArrow) G.drawQuestArrow(c, ox, oy, vw, vh, S);
  };
})();
