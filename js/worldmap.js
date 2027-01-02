'use strict';
// ---------------------------------------------------------------------------
// Full-screen world map viewer: drag to pan, wheel to zoom, tile coordinates
// under the cursor, area names, map icons, grid, monster areas, search,
// shareable #map?x=&y=&z= links and click-to-walk.
// ---------------------------------------------------------------------------
(function () {
  const M = G.map = { open: false, x: 0, y: 0, z: 8, show: { labels: true, icons: true, grid: false, monsters: true } };
  const ZMIN = 0.6, ZMAX = 40, PX = 3;   // PX = pixels per tile in the pre-rendered map image
  const T = () => G.TILE;

  // ------------------------------------------------------------ pre-rendered map image (hill-shaded)
  function buildImage() {
    const W = G.W, H = G.H, cv = document.createElement('canvas'); cv.width = W * PX; cv.height = H * PX;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(W * PX, H * PX), d = img.data;
    const rgb = {}; for (const k in G.R.MINI_COL) { const n = parseInt(G.R.MINI_COL[k].slice(1), 16); rgb[k] = [n >> 16, (n >> 8) & 255, n & 255]; }
    // distance from land for water shading
    const dist = new Uint8Array(W * H).fill(255), q = new Int32Array(W * H); let h = 0, t = 0;
    for (let i = 0; i < W * H; i++) if (G.tiles[i] !== G.T.WATER) { dist[i] = 0; q[t++] = i; }
    while (h < t) {
      const c = q[h++], cx = c % W, cy = (c / W) | 0, nd = dist[c] + 1; if (nd > 14) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const ni = ny * W + nx; if (dist[ni] > nd) { dist[ni] = nd; q[t++] = ni; }
      }
    }
    const e = G.elev, rnd = G.mulberry(4242);
    for (let y = 0; y < H; y++) for (let x = 0, dy = G.dY(y); x < W; x++) {   // dy: the row the map shows it on (the north sits on top)
      const i = y * W + x, tt = G.tiles[i];
      let c;
      if (tt === G.T.WATER) {
        const k = Math.min(1, (dist[i] - 1) / 12);
        c = [62 - 30 * k, 122 - 52 * k, 168 - 50 * k];
      } else {
        c = rgb[tt].slice();
        const ex = (e[i + 1] || 0) - (e[i - 1] || 0), ey = (e[i + W] || 0) - (e[i - W] || 0);
        let f = 1 + (-ex - ey) * 2.2 + (tt === G.T.MOUNTAIN ? (e[i] - 0.4) * 0.6 : 0);
        f = Math.max(0.7, Math.min(1.3, f));
        c = c.map(v => v * f);
      }
      const o = G.objAt[i];
      for (let py = 0; py < PX; py++) for (let px = 0; px < PX; px++) {
        const j = ((dy * PX + py) * W * PX + G.dX(x) * PX + px) * 4, n = (rnd() - 0.5) * 10;
        let r = c[0] + n, g = c[1] + n, b = c[2] + n;
        if (o && px === 1 && py === 1) {
          if (o.kind === 'tree') { r = 24; g = 62; b = 24; } else if (o.kind === 'rock') { r = 175; g = 172; b = 168; }
          else if (o.kind === 'fish') { r = 190; g = 228; b = 255; } else { r = 240; g = 200; b = 80; }
        } else if (o && o.kind === 'tree') { r *= 0.7; g *= 0.8; b *= 0.7; }
        d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    M.image = cv;
  }

  // ------------------------------------------------------------ points of interest
  function buildPois() {
    const pois = [];
    for (const tw of G.TOWNS) {
      const [x0, y0] = tw.box;
      pois.push({ x: tw.cx, y: tw.cy, icon: '🏦', col: '#e8c14a', name: tw.name, town: tw, maxZ: 10, r: 10 });
      pois.push({ x: x0 + 5, y: y0 + 2, icon: '🏦', col: '#e8c14a', name: 'Bank', minZ: 10 });
      pois.push({ x: x0 + 15.5, y: y0 + 2, icon: '🛒', col: '#e8c14a', name: 'General store', minZ: 10 });
      pois.push({ x: x0 + 3, y: y0 + 14, icon: '🔥', col: '#e8823a', name: 'Furnace', minZ: 10 });
      pois.push({ x: x0 + 6, y: y0 + 14, icon: '⚒️', col: '#a0a0a8', name: 'Anvils', minZ: 10 });
      pois.push({ x: x0 + 15, y: y0 + 14, icon: '🍳', col: '#c86a3a', name: 'Ranges', minZ: 10 });
    }
    for (const g of G.GUILDS || []) pois.push({ x: g.x, y: g.y, icon: '🏛️', col: '#c9a0ff', minZ: 0.9, labelZ: 1.8, name: `${g.name} (${G.SKILL_INFO[g.skill].name} ${g.lvl})` });
    const oreName = id => G.ROCKS[id].name.replace(/ rock$/i, '').toLowerCase();
    for (const m of G.MINES) {
      if (m.guild) continue;
      const lv = Math.max(...m.ores.map(o => G.ROCKS[o].lvl));
      const names = m.ores.map(oreName);
      pois.push({ x: m.x, y: m.y, icon: '⛏️', col: '#8a8a8a', minZ: 2.5, labelZ: 4.5, ores: m.ores,
        name: names.join(', ').replace(/^./, c => c.toUpperCase()) + ` (lvl ${lv})` });
    }
    // tree groves: the dominant tree type in each 32×32 chunk
    for (const list of G.chunkObjs) {
      const by = {};
      for (const o of list) if (o.kind === 'tree') (by[o.type] = by[o.type] || []).push(o);
      const best = Object.entries(by).sort((a, b) => b[1].length - a[1].length)[0];
      if (!best || best[1].length < 6) continue;
      const pts = best[1], d = G.TREES[best[0]];
      pois.push({ x: pts.reduce((a, o) => a + o.x, 0) / pts.length, y: pts.reduce((a, o) => a + o.y, 0) / pts.length, icon: '🌲', col: '#3e8a3a',
        minZ: 3, labelZ: 5.5, tree: best[0], name: `${d.name.replace(/ tree$/i, '')}s (lvl ${d.lvl})` });
    }
    for (const o of G.objects) if (o.kind === 'fish')
      pois.push({ x: o.x, y: o.y, icon: '🐟', col: '#4aa8e8', minZ: 4.5, labelZ: 9, name: `${G.SPOTS[o.type].name} (lvl ${Math.min(...G.SPOTS[o.type].fish.map(f => G.FISH[f].lvl))})`, small: 1 });
    for (const d of G.DOCKS) pois.push({ x: d.x, y: d.y, icon: '⚓', col: '#3a7ac8', minZ: 0.9, labelZ: d.island ? 2.5 : 99, name: d.name });
    for (const o of G.objects) {
      if (o.guild && (o.kind === 'altar' || o.kind === 'hunt')) continue;   // shown as the guild instead
      if (o.kind === 'altar' ) pois.push({ x: o.x, y: o.y, icon: '🌀', col: G.RUNES[o.type].c, minZ: 1.5, labelZ: 5, name: `${G.RUNES[o.type].name.replace(' rune', '')} altar (Runecraft ${G.RECIPE_BY_ID['rc_' + o.type].lvl})` });
      else if (o.kind === 'course') pois.push({ x: o.x, y: o.y, icon: '🏃', col: '#c8823a', minZ: 1.5, labelZ: 5, name: `${G.COURSES[o.type].name} (Agility ${G.COURSES[o.type].lvl})` });
      else if (o.kind === 'shipwright') pois.push({ x: o.x, y: o.y, icon: '⛵', col: '#3a7ac8', minZ: 2.5, labelZ: 5, name: 'Shipwright' });
      else if (o.kind === 'tradepost') pois.push({ x: o.x, y: o.y, icon: '⚖️', col: '#c9a43a', minZ: 6, labelZ: 99, name: 'Trading post' });
      else if (o.kind === 'lodestone') pois.push({ x: o.x, y: o.y, icon: '🔷', col: '#5ab0ff', minZ: 1.2, labelZ: 99, name: `${o.town} lodestone`, lode: o.town });
      else if (o.kind === 'shrine') pois.push({ x: o.x, y: o.y, icon: '🙏', col: '#b0b8d0', minZ: 10, name: 'Shrine' });
      else if (o.kind === 'home' && o.type === 'sign') pois.push({ x: o.x, y: o.y, icon: '🏠', col: '#c8823a', minZ: 3, labelZ: 7, name: 'Home plot' });
      else if (o.kind === 'workbench') pois.push({ x: o.x, y: o.y, icon: '🪚', col: '#a87a48', minZ: 10, name: 'Workbench' });
      else if (o.kind === 'stall') pois.push({ x: o.x, y: o.y, icon: G.STALLS[o.type].pick ? '👛' : '🦝', col: G.STALLS[o.type].c, minZ: 10, name: G.STALLS[o.type].pick ? `${G.STALLS[o.type].name} (pickpocket)` : G.STALLS[o.type].name });
      else if (o.kind === 'npc' && o.type === 'quest') pois.push({ x: o.x, y: o.y, icon: '❗', col: '#e8c14a', minZ: 6, labelZ: 10, name: G.QUEST_GIVERS[o.giver].name });
      else if (o.kind === 'npc') pois.push({ x: o.x, y: o.y, icon: '💀', col: '#6a2a2a', minZ: 6, labelZ: 10, name: 'Slayer master' });
    }
    for (const o of G.HUNT_GROUNDS) {
      if (o.guild) continue;
      pois.push({ x: o.x, y: o.y, icon: '🪤', col: '#6a8a3a', minZ: 3, labelZ: 7, name: `${G.CREATURES[o.type].name} (Hunter ${G.CREATURES[o.type].lvl})`, small: 1 });
    }
    // one marker per glimmer cluster / dig site (the first node of each), plus every tinker's bench
    for (const st of G.LORE_SITES || []) {
      const o = G.objAt[st.y * G.W + st.x]; if (!o) continue;
      if (st.kind === 'glimmer') { const d = G.GLIMMERS[o.type]; pois.push({ x: st.x, y: st.y, icon: '🔮', col: d.c, minZ: 3, labelZ: 7, name: `${d.name}s (Channelling ${d.lvl})`, small: 1 }); }
      else { const d = G.DIGSITES[o.type]; pois.push({ x: st.x, y: st.y, icon: '🏺', col: '#a8784a', minZ: 3, labelZ: 7, name: `${d.name} (Excavation ${d.lvl})`, small: 1 }); }
    }
    for (const o of G.objects) if (o.kind === 'tinkerbench') pois.push({ x: o.x, y: o.y, icon: '⚙️', col: '#c8a050', minZ: 10, name: "Tinker's bench" });
    for (let i = 0; i < G.PATCHES.length; i += 4) { const o = G.PATCHES[i]; pois.push({ x: o.x + 1, y: o.y, icon: '🌱', col: '#5a9a3a', minZ: 6, name: 'Farm patches' }); }
    M.pois = pois;
  }

  // ------------------------------------------------------------ DOM
  M.init = function () {
    const el = document.createElement('div');
    el.id = 'worldmap'; el.className = 'hidden';
    el.innerHTML = `
      <div class="wm-bar">
        <b class="wm-title">🗺️ World map</b>
        <input id="wm-search" list="wm-places" placeholder="Search a place…" autocomplete="off">
        <datalist id="wm-places"></datalist>
        <span class="wm-toggles">
          <label><input type="checkbox" data-k="labels">Labels</label>
          <label><input type="checkbox" data-k="icons">Icons</label>
          <label><input type="checkbox" data-k="monsters">Monsters</label>
          <label><input type="checkbox" data-k="grid">Grid</label>
        </span>
        <button id="wm-me" title="Centre on your character">📍 Me</button>
        <button id="wm-zin" title="Zoom in">＋</button><button id="wm-zout" title="Zoom out">－</button>
        <button id="wm-close" title="Close (M / Esc)">✕</button>
      </div>
      <div class="wm-stage"><canvas id="wm-canvas"></canvas>
      <div id="wm-coords"></div>
      <div id="wm-pop" class="hidden"></div>
      <div class="wm-legend">
        <div><span>🏦</span>Bank</div><div><span>🛒</span>Shop</div><div><span>🔥</span>Furnace</div><div><span>⚒️</span>Anvil</div>
        <div><span>🍳</span>Range</div><div><span>🌲</span>Trees</div><div><span>⛏️</span>Rocks</div><div><span>🐟</span>Fishing</div>
        <div><span>⚓</span>Dock</div><div><span>🌀</span>Altar</div><div><span>🏃</span>Agility</div><div><span>🪤</span>Hunter</div><div><span>🌱</span>Farming</div><div><span>🔷</span>Lodestone</div><div><span>⚖️</span>Trading post</div>
        <div><span class="lg-dot" style="background:#ffd23a"></span>Monster</div><div><span class="lg-dot" style="background:#fff"></span>You</div>
      </div></div>`;
    document.body.appendChild(el);
    M.el = el; M.cv = el.querySelector('#wm-canvas'); M.ctx = M.cv.getContext('2d');
    buildPois();

    const places = [...G.TOWNS.map(t => t.name), ...(G.GUILDS || []).map(g => g.name), ...G.KINGDOMS.map(k => k.name), ...G.SEAS.map(s => s.name),
      ...Object.values(G.MONSTERS).map(m => m.name), ...Object.values(G.ROCKS).map(r => r.name), ...Object.values(G.TREES).map(t => t.name)];
    el.querySelector('#wm-places').innerHTML = [...new Set(places)].map(n => `<option value="${n}">`).join('');
    el.querySelectorAll('.wm-toggles input').forEach(i => {
      i.checked = M.show[i.dataset.k];
      i.addEventListener('change', () => { M.show[i.dataset.k] = i.checked; });
    });
    const search = el.querySelector('#wm-search');
    search.addEventListener('change', () => M.find(search.value));
    search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') M.find(search.value); if (e.key === 'Escape') search.blur(); });
    el.querySelector('#wm-me').onclick = () => M.flyTo(G.player.x + 0.5, G.player.y + 0.5, Math.max(M.z, 12));
    el.querySelector('#wm-zin').onclick = () => M.zoomAt(1.5, M.cv.clientWidth / 2, M.cv.clientHeight / 2);
    el.querySelector('#wm-zout').onclick = () => M.zoomAt(1 / 1.5, M.cv.clientWidth / 2, M.cv.clientHeight / 2);
    el.querySelector('#wm-close').onclick = () => M.close();

    // pan / zoom / click
    const cv = M.cv;
    let drag = null;
    cv.addEventListener('pointerdown', e => {   // pointer events, so a finger can drag the map too
      if (e.button !== 0) return;
      drag = { sx: e.clientX, sy: e.clientY, x: M.x, y: M.y, moved: false };
      M.anim = null;
    });
    window.addEventListener('pointermove', e => {
      if (!M.open) return;
      const r = cv.getBoundingClientRect();
      M.mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (!drag) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      if (drag.moved) { M.x = drag.x - dx / M.z; M.y = drag.y - dy / M.z; M.clamp(); hidePop(); }
    });
    window.addEventListener('pointercancel', () => { drag = null; });
    window.addEventListener('pointerup', e => {
      if (!drag) return;
      const d = drag; drag = null;
      if (!d.moved && M.open) {
        const r = cv.getBoundingClientRect(), t = M.toTile(e.clientX - r.left, e.clientY - r.top);
        const lode = M.lodeAt(e.clientX - r.left, e.clientY - r.top);
        if (t) showPop(t, e.clientX - r.left, e.clientY - r.top, lode); else hidePop();
      }
      M.saveHash();
    });
    cv.addEventListener('mouseleave', () => { M.mouse = null; });
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      M.zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top);
      hidePop();
    }, { passive: false });
    cv.addEventListener('dblclick', e => {
      const r = cv.getBoundingClientRect();
      M.zoomAt(2, e.clientX - r.left, e.clientY - r.top);
    });
    cv.addEventListener('contextmenu', e => e.preventDefault());

    document.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.key === 'm' || e.key === 'M') { M.open ? M.close() : M.show_(); }
      else if (e.key === 'Escape' && M.open) M.close();
    });
    window.addEventListener('hashchange', () => { if (location.hash.startsWith('#map') && !M.open) M.show_(); });
    if (location.hash.startsWith('#map')) M.show_();
  };

  const pop = () => M.el.querySelector('#wm-pop');
  function hidePop() { pop().classList.add('hidden'); M.marker = null; }
  // the lodestone (by town name) whose map icon, or whose town's icon, is under a click
  M.lodeAt = function (px, py) {
    if (!M.show.icons || !M.pois) return null;
    const z = M.z, w = M.cv.clientWidth, h = M.cv.clientHeight, big = z >= 16;
    let best = null, bd = Infinity;
    for (const p of M.pois) {
      const town = p.lode || (p.town && p.town.lode ? p.town.name : null);
      if (!town || (p.minZ && z < p.minZ) || (p.maxZ && z >= p.maxZ)) continue;
      const r = p.r || (big ? 8 : Math.max(7, Math.min(12, z * 0.7)));
      const x = w / 2 + (G.dX(p.x + 0.5) - M.x) * z, y = h / 2 + (G.dY(p.y + 0.5) - M.y) * z;
      const d = Math.hypot(x - px, y - py);
      if (d <= r + 4 && d < bd) { bd = d; best = town; }
    }
    return best;
  };
  function showPop(t, px, py, lode) {
    M.marker = t;
    const sea = !!G.ship.at(), ok = sea ? G.ship.water(t.x, t.y) : G.walkable(t.x, t.y), el = pop(), on = lode && G.lodeActive(lode);
    const lodeHtml = !lode ? '' : on
      ? `<div class="wm-btns"><button data-a="lode">🔷 Teleport to the ${lode} lodestone</button></div>`
      : `<div class="wm-lock">🔒 Not attuned yet. Walk into ${lode} to unlock this lodestone.</div>`;
    el.innerHTML = `<div><b>${lode ? `🔷 ${lode}` : G.areaAt(t.x, t.y)}</b></div><div class="wm-c">X ${t.x}, Y ${t.y}</div>${lodeHtml}
      <div class="wm-btns">${ok ? `<button data-a="walk">${sea ? '⛵ Sail' : '🚶 Walk'} here</button>` : lode ? '' : `<span class="wm-c">${sea ? 'Land' : 'Not walkable'}</span>`}<button data-a="copy">📋 Copy link</button></div>`;
    el.style.left = Math.min(px + 12, M.cv.clientWidth - 190) + 'px';
    el.style.top = Math.min(py + 12, M.cv.clientHeight - (lode ? 130 : 90)) + 'px';
    el.classList.remove('hidden');
    el.onclick = ev => {
      const a = ev.target.dataset.a;
      if (a === 'lode') { G.ui.manual(); if (G.lodeTeleport(lode)) M.close(); }
      else if (a === 'walk') { G.ui.manual(); G.walkTo(t.x, t.y); if (!sea) G.msg(`Walking to ${G.areaAt(t.x, t.y)} (${t.x}, ${t.y}).`); M.close(); }
      else if (a === 'copy') {
        const url = location.href.split('#')[0] + `#map?x=${t.x}&y=${t.y}&z=${+M.z.toFixed(1)}`;
        navigator.clipboard && navigator.clipboard.writeText(url);
        ev.target.textContent = '✔ Copied';
      }
    };
  }

  // ------------------------------------------------------------ view math
  M.clamp = function () {
    M.z = Math.max(ZMIN, Math.min(ZMAX, M.z));
    M.x = Math.max(0, Math.min(G.W, M.x)); M.y = Math.max(0, Math.min(G.H, M.y));
  };
  M.toTile = function (px, py) {
    const x = Math.floor(M.x + (px - M.cv.clientWidth / 2) / M.z), y = Math.floor(M.y + (py - M.cv.clientHeight / 2) / M.z);
    return x >= 0 && y >= 0 && x < G.W && y < G.H ? { x: G.sX(x), y: G.sY(y) } : null;
  };
  M.zoomAt = function (f, px, py) {
    const w = M.cv.clientWidth, h = M.cv.clientHeight;
    const wx = M.x + (px - w / 2) / M.z, wy = M.y + (py - h / 2) / M.z;
    M.z = Math.max(ZMIN, Math.min(ZMAX, M.z * f));
    M.x = wx - (px - w / 2) / M.z; M.y = wy - (py - h / 2) / M.z;
    M.anim = null; M.clamp(); M.saveHash();
  };
  M.flyTo = function (x, y, z) { M.anim = { fx: M.x, fy: M.y, fz: M.z, tx: G.dX(x), ty: G.dY(y), tz: z || M.z, t0: performance.now() }; };   // x, y: world tiles
  M.find = function (q) {
    q = (q || '').trim().toLowerCase(); if (!q) return;
    const p = G.player, near = list => list.reduce((a, b) => Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a);
    const has = n => n.toLowerCase() === q || n.toLowerCase().includes(q);
    const tw = G.TOWNS.find(t => has(t.name)); if (tw) return M.flyTo(tw.cx + 0.5, tw.cy + 0.5, 14);
    const gu = (G.GUILDS || []).find(g => has(g.name)); if (gu) return M.flyTo(gu.x + 0.5, gu.y + 0.5, 10);
    const k = G.KINGDOMS.find(k => has(k.name)); if (k) return M.flyTo(k.x, k.y, Math.max(1.2, Math.min(8, 0.8 * M.cv.clientWidth / (k.rx * 2))));
    const sea = G.SEAS.find(s => has(s.name)); if (sea) return M.flyTo(sea.x, sea.y, 2);
    const mid = Object.keys(G.MONSTERS).find(id => has(G.MONSTERS[id].name));
    if (mid) { const zs = G.SPAWNS.filter(s => s.type === mid).map(s => ({ x: (s.box[0] + s.box[2]) / 2, y: (s.box[1] + s.box[3]) / 2 })); if (zs.length) return M.flyTo(...Object.values(near(zs)), 10); }
    const rid = Object.keys(G.ROCKS).find(id => has(G.ROCKS[id].name) || has(id));
    if (rid) { const ms = M.pois.filter(p => p.ores && p.ores.includes(rid)); if (ms.length) { const m = near(ms); return M.flyTo(m.x, m.y, 12); } }
    const tid = Object.keys(G.TREES).find(id => has(G.TREES[id].name) || has(id));
    if (tid) { const gs = M.pois.filter(p => p.tree === tid); if (gs.length) { const g = near(gs); return M.flyTo(g.x, g.y, 10); } }
    G.msg(`No place called "${q}" on the map.`, 'bad');
  };
  M.saveHash = function () {
    if (!M.open) return;
    history.replaceState(null, '', `#map?x=${G.sX(Math.round(M.x))}&y=${G.sY(Math.round(M.y))}&z=${+M.z.toFixed(1)}`);
  };

  M.show_ = function () {
    const q = new URLSearchParams((location.hash.split('?')[1]) || '');
    M.x = G.dX(q.has('x') ? +q.get('x') : G.player.x) + 0.5;
    M.y = G.dY(q.has('y') ? +q.get('y') : G.player.y) + 0.5;
    M.z = q.has('z') ? +q.get('z') : 4;
    if (q.has('x')) M.marker = { x: +q.get('x'), y: +q.get('y') };
    M.clamp();
    if (!M.image) buildImage();
    M.open = true; M.el.classList.remove('hidden');
    G.ui.hideMenu && G.ui.hideMenu();
    M.resize(); M.saveHash();
    requestAnimationFrame(M.frame);
  };
  // open the map centred on one world tile, with the marker on it
  M.showAt = function (x, y, z) {
    history.replaceState(null, '', `#map?x=${Math.round(x)}&y=${Math.round(y)}&z=${z || 10}`);
    M.show_();
  };
  M.close = function () {
    M.open = false; M.el.classList.add('hidden'); hidePop();
    history.replaceState(null, '', location.pathname + location.search);
  };
  M.resize = function () {
    const dpr = window.devicePixelRatio || 1, w = M.cv.clientWidth, h = M.cv.clientHeight;
    if (M.cv.width !== Math.round(w * dpr) || M.cv.height !== Math.round(h * dpr)) { M.cv.width = Math.round(w * dpr); M.cv.height = Math.round(h * dpr); }
    M.dpr = dpr;
  };

  // ------------------------------------------------------------ drawing
  let placed = [];
  function label(c, s, x, y, size, col, weight) {
    c.font = `${weight || 700} ${size}px system-ui, -apple-system, sans-serif`;
    const w = c.measureText(s).width / 2 + 3, h = size / 2 + 2;
    if (placed.some(b => x - w < b[2] && x + w > b[0] && y - h < b[3] && y + h > b[1])) return;
    placed.push([x - w, y - h, x + w, y + h]);
    text(c, s, x, y, size, col, weight);
  }
  function text(c, s, x, y, size, col, weight) {
    c.font = `${weight || 700} ${size}px system-ui, -apple-system, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = Math.max(2, size / 5); c.strokeStyle = 'rgba(0,0,0,.9)'; c.lineJoin = 'round';
    c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y);
  }

  M.frame = function (now) {
    if (!M.open) return;
    M.resize();
    if (M.anim) {
      const a = M.anim, k = Math.min(1, (now - a.t0) / 450), e = 1 - (1 - k) ** 3;
      M.x = a.fx + (a.tx - a.fx) * e; M.y = a.fy + (a.ty - a.fy) * e; M.z = a.fz * (a.tz / a.fz) ** e;
      if (k >= 1) { M.anim = null; M.saveHash(); }
    }
    const c = M.ctx, w = M.cv.clientWidth, h = M.cv.clientHeight, z = M.z;
    c.setTransform(M.dpr, 0, 0, M.dpr, 0, 0);
    placed = [];
    c.fillStyle = '#0d1a26'; c.fillRect(0, 0, w, h);
    const ox = w / 2 - M.x * z, oy = h / 2 - M.y * z;   // screen = o + tile * z
    const sx = t => ox + G.dX(t) * z, sy = t => oy + G.dY(t) * z, sxD = t => ox + t * z, syD = t => oy + t * z;   // sx/sy: a world column/row; sxD/syD: as the map shows it

    const vx0 = Math.max(0, Math.floor(-ox / z) - 1), vy0 = Math.max(0, Math.floor(-oy / z) - 1);
    const vx1 = Math.min(G.W - 1, Math.ceil((w - ox) / z) + 1), vy1 = Math.min(G.H - 1, Math.ceil((h - oy) / z) + 1);
    const inView = (x, y, m = 2) => { const d = G.dY(y), e = G.dX(x); return e >= vx0 - m && e <= vx1 + m && d >= vy0 - m && d <= vy1 + m; };

    if (z >= 16) {
      // zoomed right in: the real painted tiles and objects from the game
      c.imageSmoothingEnabled = false;
      // each band of world rows the view covers is drawn in its own place (the north sits above the old kingdoms)
      const bands = [];
      for (let d = vy0; d <= vy1;) { const y0 = G.sY(d); let d1 = d; while (d1 < vy1 && G.sY(d1 + 1) === G.sY(d1) + 1) d1++; bands.push([d, y0, d1 - d + y0]); d = d1 + 1; }
      const cols = [];   // and each band of columns (the Farrowmark sits west of the old kingdoms)
      for (let d = vx0; d <= vx1;) { const x0 = G.sX(d); let d1 = d; while (d1 < vx1 && G.sX(d1 + 1) === G.sX(d1) + 1) d1++; cols.push([d, x0, d1 - d + x0]); d = d1 + 1; }
      for (const [d0, y0, y1] of bands) for (const [e0, x0, x1] of cols) {
        c.save(); c.beginPath(); c.rect(sxD(e0), syD(d0), (x1 - x0 + 1) * z, (y1 - y0 + 1) * z); c.clip();
        c.translate(ox + (e0 - x0) * z, oy + (d0 - y0) * z); c.scale(z / T(), z / T());
        G.R.drawTerrain(c, x0, y0, x1, y1);
        G.R.drawObjectsFor(c, now, x0, y0, x1, y1);
        c.restore();
      }
    } else {
      c.imageSmoothingEnabled = z < PX;
      c.drawImage(M.image, ox, oy, G.W * z, G.H * z);
      if (z >= 4) for (const o of G.depleted) if (inView(o.x, o.y)) { c.fillStyle = 'rgba(70,45,25,.85)'; c.fillRect(sx(o.x) + z * .3, sy(o.y) + z * .3, z * .4, z * .4); }
    }

    // grid: 64-tile regions, 8-tile blocks, single tiles when close
    if (M.show.grid) {
      const lines = (step, col) => {
        c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
        for (let x = Math.floor(vx0 / step) * step; x <= vx1 + 1; x += step) { c.moveTo(Math.round(sxD(x)) + .5, syD(vy0)); c.lineTo(Math.round(sxD(x)) + .5, syD(vy1 + 1)); }
        for (let y = Math.floor(vy0 / step) * step; y <= vy1 + 1; y += step) { c.moveTo(sxD(vx0), Math.round(syD(y)) + .5); c.lineTo(sxD(vx1 + 1), Math.round(syD(y)) + .5); }
        c.stroke();
      };
      if (z >= 10) lines(1, 'rgba(255,255,255,.12)');
      if (z >= 3) lines(8, 'rgba(255,255,255,.25)');
      lines(64, 'rgba(255,255,255,.5)');
      const step = z * 8 >= 70 ? 8 : 64;
      c.font = '10px ui-monospace, monospace'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = 'rgba(255,255,255,.65)';
      for (let y = Math.floor(vy0 / step) * step; y <= vy1; y += step) for (let x = Math.floor(vx0 / step) * step; x <= vx1; x += step) c.fillText(`${G.sX(x)},${G.sY(y)}`, sxD(x) + 3, syD(y) + 3);
    }

    // monster areas + live monsters
    if (M.show.monsters && z >= 1.5) {
      for (const s of G.SPAWNS) {
        const b = s.box, m = G.MONSTERS[s.type];
        if (!inView(b[0], b[1], 20)) continue;
        c.fillStyle = 'rgba(220,40,30,.12)'; c.strokeStyle = 'rgba(255,90,70,.6)'; c.setLineDash([5, 4]); c.lineWidth = 1.5;
        c.fillRect(sx(b[0]), sy(b[1]), (b[2] - b[0] + 1) * z, (b[3] - b[1] + 1) * z);
        c.strokeRect(sx(b[0]), sy(b[1]), (b[2] - b[0] + 1) * z, (b[3] - b[1] + 1) * z);
        c.setLineDash([]);
        if (m.boss) { if (z >= 1.5) label(c, `👑 ${m.name} (lvl ${m.lvl})`, sx((b[0] + b[2] + 1) / 2), sy(b[1]) - 8, Math.max(10, Math.min(13, z * 0.8)), '#ffd060', 700); continue; }
        if (z >= 3) label(c, `${m.name} (lvl ${m.lvl})${m.aggressive ? ' ⚠' : ''}`, sx((b[0] + b[2] + 1) / 2), sy(b[3] + 1) + 8, Math.max(10, Math.min(13, z * 0.8)), '#ffb0a0', 600);
      }
      if (z >= 3) for (const m of G.monsters) if (!m.dead && inView(m.x, m.y)) {
        c.fillStyle = '#ffd23a'; c.strokeStyle = '#000'; c.lineWidth = 1;
        c.beginPath(); c.arc(sx(m.x + 0.5), sy(m.y + 0.5), Math.max(2, z * 0.28), 0, Math.PI * 2); c.fill(); c.stroke();
      }
    }

    const p0 = G.player;
    // sea routes
    if (M.show.icons && z < 16) {
      c.strokeStyle = 'rgba(200,235,255,.45)'; c.lineWidth = 1.5; c.setLineDash([6, 5]);
      for (const r of G.ROUTES) {
        const a = G.DOCKS[r.a], b = G.DOCKS[r.b];
        c.beginPath();
        if (r.path) { c.moveTo(sx(r.path[0].x + 0.5), sy(r.path[0].y + 0.5)); for (let i = 4; i < r.path.length; i += 4) c.lineTo(sx(r.path[i].x + 0.5), sy(r.path[i].y + 0.5)); c.lineTo(sx(b.sea.x + .5), sy(b.sea.y + .5)); }
        else { c.moveTo(sx(a.sea.x + .5), sy(a.sea.y + .5)); c.lineTo(sx(b.sea.x + .5), sy(b.sea.y + .5)); }
        c.stroke();
      }
      c.setLineDash([]);
      if (p0.sailing) { const s = p0.sailing; c.strokeStyle = 'rgba(255,230,80,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(p0.x + .5), sy(p0.y + .5)); for (let i = s.i; i < s.path.length; i += 3) c.lineTo(sx(s.path[i].x + .5), sy(s.path[i].y + .5)); c.stroke(); }
    }

    G.ship.drawMap(c, sx, sy, z, inView);

    // place names: kingdoms and seas when zoomed out, towns always
    if (M.show.labels) {
      for (const tw of G.TOWNS) {
        const big = tw.start;
        label(c, tw.name, sx(tw.cx + 0.5), sy(tw.box[1]) - (z >= 10 ? 10 : 16), big ? Math.max(13, Math.min(22, 10 + z)) : Math.max(11, Math.min(18, 9 + z)), big ? '#ffd65a' : '#ffffff', 800);
      }
      if (z < 10) for (const k of G.KINGDOMS) {
        if (k.small) { if (z >= 1.2) label(c, k.name, sx(k.x), sy(k.y), 11, '#e8ddb8', 700); continue; }
        label(c, k.name, sx(k.lx), sy(k.ly), Math.max(13, Math.min(24, 9 + z * 3.5)), '#f0a040', 800);
      }
      if (z < 7) for (const sea of G.SEAS) {
        const size = Math.max(12, Math.min(20, 9 + z * 3));
        if (sea.vertical) { c.save(); c.translate(sx(sea.x), sy(sea.y)); c.rotate(-Math.PI / 2); text(c, sea.name, 0, 0, size, '#6fe0ff', 600); c.restore(); }
        else label(c, sea.name, sx(sea.x), sy(sea.y), size, '#6fe0ff', 600);
      }
    }

    // map icons
    if (M.show.icons) {
      const big = z >= 16;
      for (const p of M.pois) {
        if ((p.minZ && z < p.minZ) || (p.maxZ && z >= p.maxZ) || (p.small && big)) continue;
        const r = p.r || (big ? 8 : Math.max(7, Math.min(12, z * 0.7)));
        const x = sx(p.x + 0.5), y = sy(p.y + 0.5) - (big && p.minZ === 10 ? z * 0.75 : 0);
        if (x < -40 || y < -40 || x > w + 40 || y > h + 40) continue;
        c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(x, y + 1, r + 1.5, 0, Math.PI * 2); c.fill();
        const lit = p.lode && G.lodeActive(p.lode);
        if (lit) { c.fillStyle = 'rgba(90,176,255,.35)'; c.beginPath(); c.arc(x, y, r + 4, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = p.lode && !lit ? '#555a66' : p.col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.stroke();
        c.font = `${Math.round(r * 1.15)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
        c.fillText(p.icon, x, y + 1);
        if (p.labelZ && M.show.labels && z >= p.labelZ) label(c, p.name, x, y + r + 9, 11, '#fff2c0', 600);
      }
    }

    // player, walk target and clicked marker
    const p = G.player, px = sx(p.x + 0.5), py = sy(p.y + 0.5);
    if (p.path.length) {
      c.strokeStyle = 'rgba(255,230,80,.8)'; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(px, py);
      for (const s of p.path) c.lineTo(sx(s.x + 0.5), sy(s.y + 0.5));
      c.stroke(); c.setLineDash([]);
    }
    const pulse = 1 + Math.sin(now / 250) * 0.25;
    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(px, py, Math.max(7, z * 0.6) * pulse, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(px, py, Math.max(4, z * 0.3), 0, Math.PI * 2); c.fill(); c.stroke();
    if (z >= 2) text(c, 'You', px, py - Math.max(12, z * 0.75), 11, '#fff', 700);
    if (M.marker) {
      const mx = sx(M.marker.x), my = sy(M.marker.y);
      c.strokeStyle = '#ff4a3a'; c.lineWidth = 2; c.strokeRect(mx, my, z, z);
    }
    // hovered tile highlight
    const ht = M.mouse && M.toTile(M.mouse.x, M.mouse.y);
    if (ht && z >= 6) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; c.strokeRect(sx(ht.x) + .5, sy(ht.y) + .5, z - 1, z - 1); }

    // scale bar
    const tiles = [1, 2, 5, 10, 20, 50, 100, 200].find(n => n * z >= 60) || 200;
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(w - tiles * z - 24, h - 30, tiles * z + 16, 22);
    c.fillStyle = '#fff'; c.fillRect(w - tiles * z - 16, h - 14, tiles * z, 3);
    c.font = '11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText(`${tiles} tile${tiles > 1 ? 's' : ''}`, w - tiles * z / 2 - 16, h - 18);

    M.el.querySelector('#wm-coords').innerHTML = ht
      ? `<b>X ${ht.x}, Y ${ht.y}</b> · ${G.areaAt(ht.x, ht.y)} <span>zoom ${z.toFixed(1)}</span>`
      : `Centre X ${G.sX(Math.floor(M.x))}, Y ${G.sY(Math.floor(M.y))} <span>zoom ${z.toFixed(1)}</span>`;
    requestAnimationFrame(M.frame);
  };
})();
