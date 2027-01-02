// ---------------------------------------------------------------------------
// The player's ship on screen: how it, the sea finds and the shipwright are drawn, what a click on the sea offers,
// the shipwright's window, the sea chart, the bar shown while sailing, and the marks on both maps. Rules are in ship.js.
// ---------------------------------------------------------------------------
(function () {
  const S = G.ship, U = G.ui, R = G.R, T = R.T || 32, Z = S.ZONES, PI = Math.PI;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => n.toLocaleString();
  const P = () => G.player, st = () => P().ship;

  // ------------------------------------------------------------ the ship. Each part's tier (0 to 4) changes how it looks
  const HULL = [['#6b4423', '#8a5a2e'], ['#7a4a22', '#b07a3e'], ['#5c4a3e', '#a3adb8'], ['#4a5f6e', '#8fb6c4'], ['#3b2f4a', '#b58ae0']];
  const SAIL = [['#d8cdb0', '#b9ab88'], ['#efe6cf', '#a8523e'], ['#e6c06a', '#b8802e'], ['#5fa37a', '#2f6b4e'], ['#35477e', '#ffe9a0']];
  const HOOK = ['#7d8288', '#9aa1a8', '#c8d2dc', '#e0703a', '#ffd76a'];
  S.drawShip = (ctx, up, now, o = {}) => {   // drawn round 0,0 (the deck), bow to the right
    const h = up.hull, L = 30 + h * 1.5, [wood, rail] = HULL[h], [cloth, trim] = SAIL[up.sails], sp = R.sprite, top = -40 - up.sails * 2;
    // mast and sails, behind the crew
    sp(ctx, K => {
      K.line(-2, 6, -2, top, '#6b4a2a', 2.6);
      const sway = Math.sin(now / 900) * 1.5;
      K.poly([0, top + 2, 21 + sway, -10, 0, -8], cloth);
      if (up.sails >= 1) K.poly([-4, top + 7, -19 + sway * 0.6, -9, -4, -8], cloth);
      if (up.sails >= 3) K.poly([1, top - 1, L - 1, -5, 22 + sway, -12], trim);
      K.detail(() => {
        ctx.strokeStyle = trim; ctx.lineWidth = 1.6;
        if (up.sails === 0) { ctx.fillStyle = trim; ctx.fillRect(5, -19, 5, 5); }   // a patch
        else if (up.sails < 4) for (const y of [-24, -17]) { const w = (y - top) / (-10 - top) * 20; ctx.beginPath(); ctx.moveTo(1, y); ctx.lineTo(w, y + 1); ctx.stroke(); }
        else { ctx.fillStyle = trim; for (const [x, y] of [[4, -30], [8, -20], [4, -14], [14, -14], [-8, -14], [-7, -24]]) { ctx.beginPath(); ctx.arc(x, y, 1.1 + 0.4 * Math.sin(now / 300 + x), 0, PI * 2); ctx.fill(); } }
      });
      K.poly([-2, top - 1, -13, top + 2 + Math.sin(now / 200), -2, top + 6], h === 4 ? '#b58ae0' : '#c4573f');
    });
    // the hold: cargo on deck, more with each tier
    sp(ctx, K => {
      const box = (x, y, w, c) => { K.rect(x, y, w, 8, c, 1); K.detail(() => { ctx.strokeStyle = 'rgba(40,22,8,.55)'; ctx.lineWidth = 1; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, 5); }); };
      if (up.hold >= 1) box(-21, -3, 9, '#a87840');
      if (up.hold >= 2) box(12, -2, 9, '#966a38');
      if (up.hold >= 3) box(-19, -10, 8, '#b88848');
      if (up.hold >= 4) { box(14, -9, 7, '#c29a58'); K.rect(-29, -5, 7, 10, '#7a5a34', 1); K.detail(() => { ctx.fillStyle = '#ffd98a'; ctx.fillRect(-27, -2, 3, 3); }); }
    });
    if (o.crew) o.crew(ctx);
    // the hull in front
    sp(ctx, K => {
      K.poly([-L + 3, 2, L + 5, 0, L - 4, 14, L - 12, 18, -L + 10, 18, -L + 3, 13], wood);
      if (h >= 4) K.poly([L + 3, 0, L + 12, -5, L + 6, 5], rail);   // a figurehead
      K.rect(-L + 1, 0, L * 2 + 2, 3.4, rail, 1.5);
      K.detail(() => {
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,.28)';
        for (const y of [8, 12.5]) { ctx.beginPath(); ctx.moveTo(-L + 4, y); ctx.lineTo(L - 1, y); ctx.stroke(); }
        ctx.strokeStyle = ctx.fillStyle = rail;
        if (h === 1) { ctx.lineWidth = 2; for (let x = -20; x <= 20; x += 10) { ctx.beginPath(); ctx.moveTo(x, 3); ctx.lineTo(x * 0.94, 17); ctx.stroke(); } }
        if (h === 2) { ctx.lineWidth = 2.4; for (const x of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(x, 3); ctx.lineTo(x, 17); ctx.stroke(); } }
        if (h >= 3) { ctx.globalAlpha = 0.55; for (let x = -24; x < 24; x += 9) { ctx.fillRect(x, 5, 7.5, 4.5); ctx.fillRect(x + 3, 11, 6, 4); } ctx.globalAlpha = 1; }
        if (o.hurt) { ctx.fillStyle = '#17100a'; for (const [x, y] of [[-12, 9], [9, 12], [20, 7]]) { ctx.beginPath(); ctx.arc(x, y, 2.3, 0, PI * 2); ctx.fill(); } }   // a battered hull shows it
      });
    });
    // the salvage hook on its arm, over the bow side; it drops while hauling
    const c = HOOK[up.hook], drop = o.haul ? 20 + Math.sin(now / 260) * 7 : 5, r = 2.6 + up.hook * 0.45, ax = L + 6;
    sp(ctx, K => {
      K.line(L - 9, 2, ax, -13, up.hook >= 2 ? '#8a929a' : '#6b4a2a', 2.4);
      if (up.hook >= 1) K.circ(L - 9, 0, 3, c);   // the winch
      K.line(ax, -13, ax, -13 + drop, '#cbb98a', 1);
      K.curve(ax, -13 + drop, ax + r * 2.2, -13 + drop + r * 2.4, ax - r, -13 + drop + r * 1.9, c, 2);
      if (up.hook >= 3) K.curve(ax, -13 + drop, ax - r * 2.2, -13 + drop + r * 2.4, ax + r, -13 + drop + r * 1.9, c, 2);
    });
  };
  S.drawOwn = (ctx, cx, cy, flip, now, crew) => {
    const s = st(), a = s.sea, bob = Math.sin(now / 420) * 1.3, moving = a && a.i < a.path.length - 1;
    ctx.save(); ctx.translate(cx, cy + bob);
    ctx.fillStyle = 'rgba(8,24,40,.28)'; ctx.beginPath(); ctx.ellipse(0, 18, 36, 6, 0, 0, PI * 2); ctx.fill();
    ctx.save(); if (flip) ctx.scale(-1, 1);
    S.drawShip(ctx, s.up, now, { haul: !!(a && a.act), hurt: s.hp < S.max() * 0.3, crew: c => { c.save(); if (flip) c.scale(-1, 1); c.translate(-cx, -cy); crew(c); c.restore(); } });
    ctx.strokeStyle = 'rgba(235,248,255,.6)'; ctx.lineWidth = 1.5;
    for (let k = 0; k < (moving ? 4 : 2); k++) { const t = (now / 900 + k / 4) % 1, x = moving ? -28 - t * 24 : -24 + k * 42; ctx.globalAlpha = moving ? 1 - t : 0.5; ctx.beginPath(); ctx.ellipse(x, 18, 6 + t * 4, 1.8, 0, 0, PI); ctx.stroke(); }
    ctx.restore(); ctx.restore();
  };

  // ------------------------------------------------------------ what floats at sea
  const ripple = (ctx, now, seed, rx) => { const t = (now / 2200 + seed) % 1; ctx.strokeStyle = `rgba(225,244,255,${0.5 * (1 - t)})`; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(0, 6, rx * (0.7 + t * 0.5), rx * 0.3 * (0.7 + t * 0.5), 0, 0, PI * 2); ctx.stroke(); };
  const drawFind = (ctx, f, now) => {
    const bob = Math.sin(now / 500 + f.seed * 9) * 1.4;
    ctx.save(); ctx.translate(f.x * T + 16, f.y * T + 16);
    if (f.kind === 'wreck') {
      ripple(ctx, now, f.seed, 32); if (f.seed < 0.5) ctx.scale(-1, 1);
      ctx.fillStyle = 'rgba(8,26,40,.35)'; ctx.beginPath(); ctx.ellipse(0, 6, 28, 9, 0, 0, PI * 2); ctx.fill();
      R.sprite(ctx, K => {
        K.line(3, 4, 13, -25, '#5b4632', 3); K.line(4, -13, 17, -9, '#5b4632', 2);
        K.poly([-25, 7, -21, -6, -8, -2, 6, 1, 15, 8], '#4a3a2c');
        for (const x of [-19, -12, -5]) K.curve(x, 5, x - 5, -7, x + 1, -13 - f.seed * 4, '#6d543b', 2.4);
        K.poly([10, -20, 17, -11, 8, -12], '#8f8a78');
        K.detail(() => { ctx.fillStyle = '#5f8a62'; for (const [x, y] of [[-18, 2], [-8, 3], [3, 5]]) { ctx.beginPath(); ctx.ellipse(x, y, 3.4, 1.6, 0, 0, PI * 2); ctx.fill(); } });
      });
    } else if (f.kind === 'chart') {
      ripple(ctx, now, f.seed, 15); ctx.translate(0, bob);
      R.sprite(ctx, K => { K.ell(0, 4, 8, 5, '#c9a24a'); K.line(0, 3, 0, -19, '#d8d0bc', 2); K.poly([0, -19, 12, -15, 0, -10], '#3f7fb0'); });
      const g = 0.4 + 0.3 * Math.sin(now / 350); ctx.fillStyle = `rgba(255,236,150,${g})`; ctx.beginPath(); ctx.arc(0, -21, 3, 0, PI * 2); ctx.fill();
    } else {
      ripple(ctx, now, f.seed, 17); ctx.translate(0, bob); ctx.rotate(Math.sin(now / 800 + f.seed * 5) * 0.12);
      R.sprite(ctx, K => { K.rect(-10, -8, 20, 15, '#a5733c', 2); K.detail(() => { ctx.strokeStyle = '#5f3e1c'; ctx.lineWidth = 2; ctx.strokeRect(-8, -6, 16, 11); ctx.beginPath(); ctx.moveTo(-8, 5); ctx.lineTo(8, -6); ctx.stroke(); }); });
    }
    ctx.restore();
  };
  const drawables = R.addDrawables;
  R.addDrawables = (list, x0, y0, x1, y1, now) => {
    if (drawables) drawables(list, x0, y0, x1, y1, now);
    if (S.ready()) for (const f of S.finds()) if (f.x >= x0 - 2 && f.x <= x1 + 2 && f.y >= y0 - 2 && f.y <= y1 + 2 && S.there(f)) list.push({ y: f.y, fn: ctx => drawFind(ctx, f, now) });
  };
  S.drawWright = (ctx, cx, sy, now) => {   // the shipwright, with a small hull on trestles
    R.sprite(ctx, K => {
      K.line(cx + 12, sy + 30, cx + 15, sy + 20, '#7a5630', 2.4); K.line(cx + 30, sy + 30, cx + 27, sy + 20, '#7a5630', 2.4);
      K.poly([cx + 7, sy + 11, cx + 37, sy + 10, cx + 31, sy + 21, cx + 13, sy + 21], '#a8743c');
      K.rect(cx + 6, sy + 9, 31, 3, '#cf9c5a', 1);
    });
    R.drawHuman(ctx, cx - 4, sy + 29, { dir: 'down', walking: false, now, skin: '#a8714a', hair: '#d8d2c4', body: '#2f6178', legs: '#4a3a2c', belt: '#c9a24a', swing: 0 });
  };

  // ------------------------------------------------------------ clicking the sea
  const ZONE_LINE = z => `${Z[z].name} (Sailing ${Z[z].lvl})`;
  S.optionsAt = (tx, ty) => {
    if (!S.at()) return [];
    const out = [], f = S.findAt(tx, ty), d = G.DOCKS.find(k => G.cheb(k, { x: tx, y: ty }) <= 1 || G.cheb(k.sea, { x: tx, y: ty }) <= 1);
    if (f) { const verb = { wreck: 'Salvage', chart: 'Survey', crate: 'Collect' }[f.kind], n = S.label(f); out.push({ label: `${verb} ${n}`, html: `${verb} <span class="obj">${n}</span>`, fn: () => S.goFind(f) }); }
    if (d) out.push({ label: `Land at ${d.name}`, html: `Land at <span class="obj">${esc(d.name)}</span>`, fn: () => S.goDock(d) });
    if (S.water(tx, ty)) { const z = S.zoneAt(tx, ty); out.push({ label: 'Sail here', html: `Sail here${z >= 0 ? ` <span class="lv">${Z[z].name}</span>` : ''}`, fn: () => S.sailTo(tx, ty) }); }
    return out;
  };
  // the player's own boat, at the top of every dock's window
  S.dockRow = dock => {
    const s = st(); if (!s.own) return `<div class="hint">Want a boat of your own? The shipwright by the Idlemoor docks sells one at Sailing ${S.LVL}.</div>`;
    const cost = S.repairCost();
    return `<div class="hm" id="shipdock">${row('<span class="hm-e">⛵</span>', 'Your own boat', `Hull ${Math.ceil(s.hp)} of ${S.max()}`, (cost ? btn('repair', '', `Repair: ${fmt(cost)} gp`, S.have('coins') < S.REPAIR) : '') + btn('board', '', 'Board'))}</div>`;
  };
  S.dockWire = dock => {
    const el = document.getElementById('shipdock'); if (!el) return;
    el.onclick = e => {
      const b = e.target.closest('button[data-act]'); if (!b || b.disabled) return;
      if (b.dataset.act === 'repair') { S.repair(); U.openDock(dock); } else { U.closeModal(); U.manual(); S.board(dock); bar(); }
    };
  };

  // ------------------------------------------------------------ the shipwright's window and the sea chart
  let view = '';
  const body = () => document.getElementById('modal-body');
  const isOpen = () => U.mode === 'ship';
  const pic = id => `<img src="${R.icon(id).url}" alt="">`;
  const btn = (act, arg, text, off) => `<button data-act="${act}" data-arg="${esc(arg)}" ${off ? 'disabled' : ''}>${text}</button>`;
  const row = (icon, title, sub, buttons, cls = '') => `<div class="route ${cls}">${icon}<div class="rd"><b>${title}</b><small>${sub}</small></div>${buttons}</div>`;
  const tabs = () => `<div class="hm-top">${btn('view', 'yard', '⚒️ Boat', view === 'yard')}${btn('view', 'chart', '🧭 Sea chart', view === 'chart')}</div>`;
  const costHtml = t => Object.entries(t.need).map(([s, l]) => `<span class="${G.lvl(s) >= l ? '' : 'sh-no'}">${G.SKILL_INFO[s].name} ${l}</span>`).concat(Object.entries(t.cost).map(([id, n]) => `<span class="${S.have(id) >= n ? '' : 'sh-no'}">${fmt(n)} ${esc(G.ITEMS[id].name.toLowerCase())}</span>`)).join(' · ');
  const yardPage = () => {
    const s = st(), near = S.near();
    if (!s.own) return `<canvas id="shippic" width="300" height="170"></canvas><p class="hm-p">A small, sound boat of your own. Board it at any dock, then sail wherever the water is calm enough for your Sailing level. Rougher water wears the hull down.</p>
      <div class="routes">${row(pic('coins'), `The boat: ${fmt(S.PRICE)} coins`, `Sailing ${S.LVL} · you have ${fmt(S.have('coins'))} coins`, btn('buy', '', 'Buy', !near || G.lvl('sailing') < S.LVL || S.have('coins') < S.PRICE))}</div>`;
    const cost = S.repairCost(), away = !near || !!s.sea;
    const parts = Object.keys(S.PARTS).map(k => {
      const part = S.PARTS[k], n = s.up[k], t = S.nextTier(k);
      const now = `${part.name} <i>${n} of 4</i>`, about = `Now: ${part.about(n)}`;
      return row(`<span class="hm-e">${part.icon}</span>`, now, t ? `${about}<br>Next: <b>${t.name}</b>, ${part.about(n + 1)}<br>${costHtml(t)}` : `${about}<br>Finished`, t ? btn('fit', k, 'Fit', away || !S.canUpgrade(k)) : '');
    }).join('');
    return `<canvas id="shippic" width="300" height="170"></canvas>${away ? `<p class="hm-p">${s.sea ? 'You are at sea.' : 'You are away from the shipwright.'} Upgrades are fitted by the Idlemoor docks.</p>` : ''}
      <div class="routes">${row('<span class="hm-e">🛠️</span>', `Hull ${Math.ceil(s.hp)} of ${S.max()}`, cost ? `Repairs cost ${fmt(cost)} coins` : 'In good shape', cost ? btn('repair', '', 'Repair', !!s.sea || !near || S.have('coins') < S.REPAIR) : '')}${parts}</div>
      <div class="hint">Materials come from your pack, then your bank. What you salvage goes to your bank when you land.</div>`;
  };
  const chartPage = () => {
    const s = st(), F = S.finds(), lv = G.lvl('sailing');
    return `<canvas id="shipchart"></canvas><p class="hm-p">${s.chart.length} of ${F.charts} points charted. Sail to the small flagged buoys and survey them.</p>
      <div class="routes">${Z.map((z, i) => { const pts = F.filter(f => f.kind === 'chart' && f.zone === i), n = pts.filter(f => s.chart.includes(f.no)).length, seen = s.zones.includes(i);
        return row(`<span class="sh-z" style="background:${ZCOL[i]}"></span>`, z.name, `Sailing ${z.lvl}${lv < z.lvl ? ' 🔒' : ''} · ${z.wear ? `${S.wearAt(i).toFixed(2)} hull a tile` : 'calm water'} · ${n} of ${pts.length} charted${seen ? ' · visited' : ''}`, '', lv < z.lvl ? 'dim' : ''); }).join('')}</div>`;
  };
  const ZCOL = ['#7fc4d8', '#5aa6c8', '#3f84b0', '#4a6596', '#4d4a80', '#3a2f5c'];
  let chartBase = null;
  const paintChart = () => {
    const cv = document.getElementById('shipchart'); if (!cv) return;
    const g = S.grid(), F = S.finds(), s = st(), C = S.C, col = x => Math.floor(G.dX(x) / C), rowOf = y => Math.floor(G.dY(y) / C);
    cv.width = g.gw; cv.height = g.gh; const c = cv.getContext('2d');
    if (!chartBase) {
      chartBase = document.createElement('canvas'); chartBase.width = g.gw; chartBase.height = g.gh; const b = chartBase.getContext('2d');
      b.fillStyle = '#26415a'; b.fillRect(0, 0, g.gw, g.gh);
      for (let k = 0; k < g.zone.length; k++) { const x = k % g.gw, y = (k / g.gw) | 0; b.fillStyle = g.wet[k] < C * C / 2 ? '#c7b58a' : g.zone[k] < Z.length ? ZCOL[g.zone[k]] : '#26415a'; b.fillRect(col(x * C), rowOf(y * C), 1, 1); }
    }
    c.drawImage(chartBase, 0, 0);
    const dot = (o, k, r) => { c.fillStyle = '#1a1410'; c.beginPath(); c.arc(col(o.x) + 0.5, rowOf(o.y) + 0.5, r + 1, 0, PI * 2); c.fill(); c.fillStyle = k; c.beginPath(); c.arc(col(o.x) + 0.5, rowOf(o.y) + 0.5, r, 0, PI * 2); c.fill(); };
    for (const d of G.DOCKS) dot(d, '#fff', 1.6);
    for (const f of F) if (f.kind === 'chart' && (s.chart.includes(f.no) || s.zones.includes(f.zone))) dot(f, s.chart.includes(f.no) ? '#ffd23a' : '#e0603a', 2.2);
    dot(P(), '#5dff7a', 3);
  };
  const paintShip = () => {
    const cv = document.getElementById('shippic'); if (!cv) return;
    const c = cv.getContext('2d'), now = performance.now();
    c.clearRect(0, 0, 300, 170); c.fillStyle = '#9cc7d8'; c.fillRect(0, 0, 300, 118); c.fillStyle = '#3f84a8'; c.fillRect(0, 118, 300, 52);
    c.save(); c.translate(146, 98 + Math.sin(now / 420) * 2); c.scale(1.8, 1.8); S.drawShip(c, st().up, now, { hurt: st().own && st().hp < S.max() * 0.3 }); c.restore();
    c.fillStyle = 'rgba(63,132,168,.75)'; c.fillRect(0, 130, 300, 40);
  };
  S.redraw = () => {
    bar(); if (!isOpen()) return;
    const el = body(), top = el.scrollTop;
    el.innerHTML = `<div class="hm">${tabs()}${view === 'chart' ? chartPage() : yardPage()}</div>`;
    el.firstElementChild.onclick = e => { const b = e.target.closest('button[data-act]'); if (b && !b.disabled) act(b.dataset.act, b.dataset.arg); };
    el.scrollTop = top; paintShip(); paintChart();
  };
  const act = (a, arg) => {
    if (a === 'view') { view = arg; S.redraw(); body().scrollTop = 0; }
    else if (a === 'buy') { U.manual(); S.buy(); }
    else if (a === 'fit') { U.manual(); S.upgrade(arg); }
    else if (a === 'repair') S.repair();
  };
  const openWindow = v => { U.hideMenu(); U.openModal('⛵ Your boat', null); U.mode = 'ship'; view = v; S.redraw(); body().scrollTop = 0; };
  S.openYard = () => openWindow('yard');
  S.openChart = () => openWindow('chart');

  // ------------------------------------------------------------ the bar shown while at sea
  const strip = document.createElement('div');
  strip.id = 'shipbar'; strip.className = 'hidden';
  strip.innerHTML = '<span class="sh-t"></span><button data-b="chart">Chart</button><button data-b="dock">Dock</button><button data-b="stop">Stop</button>';
  strip.onclick = e => {
    const b = e.target.closest('button'); if (!b || !S.at()) return;
    if (b.dataset.b === 'chart') return S.openChart();
    U.manual();
    if (b.dataset.b === 'stop') S.stop(); else S.goDock(S.nearestDock());
    bar();
  };
  const vp = document.getElementById('viewport'); if (vp) vp.appendChild(strip);
  let was = '';
  const bar = () => {
    const p = P(), on = !!(p && p.ship && S.at()); let text = '';
    if (on) { const z = S.zoneAt(p.x, p.y); text = `<b>${z >= 0 ? Z[z].name : 'Open water'}</b><small>Hull ${Math.ceil(st().hp)}/${S.max()} · Hold ${S.aboard()}/${S.cap()}</small>`; }
    if (text === was) return; was = text;
    strip.classList.toggle('hidden', !on); if (on) strip.firstElementChild.innerHTML = text;
  };
  setInterval(() => { bar(); if (isOpen()) paintShip(); }, 250);

  // ------------------------------------------------------------ the automation tab
  S.pickInfo = i => {
    const z = Z[i], up = st().up, why = S.botLock(i);
    return { lvl: z.lvl, skill: 'sailing', rows: [why || 'Uses your own boat', `${z.xp} Sailing XP a haul · one haul takes ${(S.haulTicks(up.hook) * G.TICK_MS / 1000).toFixed(1)} seconds`, z.wear ? `Wears the hull ${S.wearAt(i).toFixed(2)} a tile; repairs cost ${S.REPAIR} gp a point` : 'Calm water: no wear', `Hold: ${S.cap()} spaces`], out: z.loot.map(l => l[0]) };
  };

  // ------------------------------------------------------------ the two maps
  const MARK = { wreck: '#c9b08a', chart: '#ff9a5a', crate: '#ffe08a' };
  const known = f => st().zones.includes(f.zone) && S.there(f);
  S.drawMap = (c, sx, sy, z, inView) => {
    const s = st(); if (!s.own) return;
    if (S.ready() && z >= 0.8) for (const f of S.finds()) if (known(f) && inView(f.x, f.y)) {
      c.fillStyle = MARK[f.kind]; c.strokeStyle = '#1a1410'; c.lineWidth = 1; c.beginPath(); c.arc(sx(f.x + 0.5), sy(f.y + 0.5), Math.max(2, Math.min(5, z * 1.2)), 0, PI * 2); c.fill(); c.stroke();
    }
    const a = s.sea, p = P(); if (!a || a.i >= a.path.length - 1) return;
    c.strokeStyle = 'rgba(255,230,80,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(p.x + 0.5), sy(p.y + 0.5));
    for (let i = a.i; i < a.path.length; i += 3) c.lineTo(sx(a.path[i].x + 0.5), sy(a.path[i].y + 0.5));
    const e = a.path[a.path.length - 1]; c.lineTo(sx(e.x + 0.5), sy(e.y + 0.5)); c.stroke();
  };
  const mini = R.drawMinimap;
  R.drawMinimap = function () {
    mini.apply(this, arguments);
    const c = R.mctx; if (!c || !S.ready() || !S.at()) return;
    for (const f of S.finds()) { const x = (f.x - R.miniOx) * 2, y = (f.y - R.miniOy) * 2; if (x < 0 || y < 0 || x > c.canvas.width || y > c.canvas.height || !S.there(f)) continue; c.fillStyle = '#1a1410'; c.fillRect(x - 2, y - 2, 6, 6); c.fillStyle = MARK[f.kind]; c.fillRect(x - 1, y - 1, 4, 4); }
  };
})();
