'use strict';
// ---------------------------------------------------------------------------
// The player's own ship. A shipwright by the Idlemoor docks sells a small boat; board it at a
// dock, then click open water to sail there. The sea is split into zones by Sailing level: the
// rougher ones wear the hull down, and at zero the boat is towed to a dock for a fee. Wrecks,
// charting points and drifting crates are placed by a fixed seed, off the docks and fare routes.
// Saved as player.ship = { own, up, hp, cargo, chart, zones, sea }. While at sea, player.x/y is
// the boat, and ship.sea says where it boarded and what it is doing. Art and windows: shipui.js.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const S = G.ship = {};
  const C = 8;                       // sea zones are kept on a grid of 8 by 8 tiles
  const BUDGET = 24000;              // path search steps in one tick, so a long trip never stalls the game
  const SPREAD = 20;                 // how many grid cells from a dock before the sea turns a zone rougher
  S.LVL = 15; S.PRICE = 2500; S.REPAIR = 3; S.C = C;

  // wear: hull lost for each tile sailed. xp: for one haul. loot: [item, weight, least, most]
  S.ZONES = [
    { name: 'Hearth Waters', lvl: 15, wear: 0, xp: 28, c: '#5fb0d8', coins: [40, 120],
      loot: [['plank', 5, 1, 3], ['nails', 5, 4, 10], ['bronze_bar', 4, 1, 1], ['hare_wool', 3, 1, 2], ['leather', 3, 1, 2], ['oak_plank', 3, 1, 1]] },
    { name: 'The Gullsway', lvl: 30, wear: 0.05, xp: 42, c: '#3f8fc0', coins: [120, 350],
      loot: [['oak_plank', 5, 1, 3], ['nails', 5, 6, 16], ['iron_bar', 4, 1, 2], ['dune_silk', 2, 1, 1], ['cogs', 3, 2, 4], ['uncut_sapphire', 2, 1, 1]] },
    { name: 'The Long Swell', lvl: 45, wear: 0.1, xp: 58, c: '#3474a6', coins: [300, 800],
      loot: [['maple_plank', 5, 1, 2], ['steel_bar', 4, 1, 2], ['nails', 4, 10, 24], ['dune_silk', 3, 1, 2], ['cogs', 3, 3, 8], ['uncut_emerald', 2, 1, 1]] },
    { name: 'Greywrack Reach', lvl: 60, wear: 0.17, xp: 78, c: '#2c5a88', coins: [700, 1800],
      loot: [['yew_plank', 5, 1, 2], ['cobalt_bar', 4, 1, 1], ['ember_silk', 3, 1, 1], ['steel_bar', 4, 2, 3], ['cogs', 3, 5, 12], ['uncut_ruby', 2, 1, 2]] },
    { name: 'The Howling Deeps', lvl: 75, wear: 0.26, xp: 102, c: '#274568', coins: [1500, 4000],
      loot: [['yew_plank', 5, 2, 3], ['titanite_bar', 4, 1, 1], ['jungle_silk', 3, 1, 2], ['elder_plank', 3, 1, 1], ['cobalt_bar', 4, 1, 2], ['uncut_diamond', 2, 1, 1]] },
    { name: 'The Unlit Fathoms', lvl: 90, wear: 0.38, xp: 132, c: '#232f4c', coins: [3000, 8000],
      loot: [['elder_plank', 5, 1, 2], ['emberite_bar', 4, 1, 1], ['star_silk', 3, 1, 1], ['titanite_bar', 4, 1, 2], ['uncut_diamond', 3, 1, 2], ['glacite_bar', 2, 1, 1]] },
  ];
  const Z = S.ZONES;

  // the four parts, each with four upgrades. `need` is skill levels; `cost` comes from the pack, then the bank
  S.PARTS = {
    hull: { name: 'Hull', icon: '🛡️', about: n => `${S.hullMax(n)} hull strength${n ? `, ${n * 13}% less wear` : ''}`, tiers: [
      { name: 'Oak-ribbed hull', need: { construction: 20 }, cost: { oak_plank: 30, iron_bar: 10, nails: 60 } },
      { name: 'Steel-strapped hull', need: { construction: 45, smithing: 30 }, cost: { maple_plank: 40, steel_bar: 20, nails: 120 } },
      { name: 'Titanite-plated hull', need: { construction: 60, smithing: 45 }, cost: { yew_plank: 50, titanite_bar: 20, nails: 200 } },
      { name: 'Umbrite-keeled hull', need: { construction: 75, smithing: 70 }, cost: { elder_plank: 60, umbrite_bar: 20, nails: 300 } }] },
    sails: { name: 'Sails', icon: '⛵', about: n => `${S.speedOf(n)} tiles each tick`, tiers: [
      { name: 'Woolen mainsail', need: { construction: 20 }, cost: { oak_plank: 10, hare_wool: 25, nails: 20 } },
      { name: 'Dune silk sails', need: { construction: 45 }, cost: { maple_plank: 15, dune_silk: 30, nails: 40 } },
      { name: 'Jungle silk rig', need: { construction: 60 }, cost: { yew_plank: 20, jungle_silk: 30, iron_bar: 10 } },
      { name: 'Star silk rig', need: { construction: 75 }, cost: { elder_plank: 25, star_silk: 30, steel_bar: 10 } }] },
    hold: { name: 'Hold', icon: '📦', about: n => `room for ${S.holdOf(n)} salvaged items`, tiers: [
      { name: 'Planked hold', need: { construction: 25 }, cost: { oak_plank: 25, bronze_bar: 10, nails: 40 } },
      { name: 'Braced hold', need: { construction: 45 }, cost: { maple_plank: 35, iron_bar: 20, nails: 80 } },
      { name: 'Double-deck hold', need: { construction: 60 }, cost: { yew_plank: 45, steel_bar: 25, nails: 140 } },
      { name: 'Merchant hold', need: { construction: 75 }, cost: { elder_plank: 55, cobalt_bar: 25, nails: 200 } }] },
    hook: { name: 'Salvage hook', icon: '🪝', about: n => `a haul every ${(S.haulTicks(n) * 0.3).toFixed(1)} seconds${n ? `, ${n * 10}% chance of a double haul` : ''}`, tiers: [
      { name: 'Iron grapnel', need: { smithing: 20 }, cost: { iron_bar: 15, oak_plank: 5 } },
      { name: 'Steel winch hook', need: { smithing: 40 }, cost: { steel_bar: 25, cogs: 10 } },
      { name: 'Emberite claw', need: { smithing: 55 }, cost: { emberite_bar: 20, cogs: 30 } },
      { name: 'Solarite claw', need: { smithing: 80 }, cost: { solarite_bar: 20, cogs: 60 } }] },
  };
  const PART_XP = [200, 900, 2400, 6000];
  S.hullMax = n => 100 + n * 50;
  S.speedOf = n => 2 + n * 0.5;
  S.holdOf = n => [20, 40, 70, 110, 160][n];
  S.haulTicks = n => 20 - n * 2;

  // ------------------------------------------------------------ cosmetics: looks only
  const COSMETIC_CHANCE = S.COSMETIC_CHANCE = 1 / 400;
  const wear = (id, name, slot, shape, c, c2, about, hat) => { item(id, { name, slot, value: 0, noTrade: true, shipwear: true, hat: !!hat, about: 'Looks only. ' + about, icon: { shape, c, c2 } }); return id; };
  const HAULED = 'Hauled up from a wreck.';
  S.COSMETICS = [
    wear('wreckwatch_tricorne', 'Wreckwatch tricorne', 'head', 'tricorne', '#2f4a58', '#c8a860', HAULED, true),
    wear('brinewash_coat', 'Brinewash coat', 'body', 'body', '#3a6a7a', '#d8cfa8', HAULED),
    wear('kelpstitch_cape', 'Kelpstitch cape', 'cape', 'cape', '#3f6a4a', '#a8c86a', HAULED),
    wear('bargemans_gloves', "Bargeman's gloves", 'hands', 'gloves', '#8a6a44', '#e0d0a0', HAULED),
    wear('barnacle_boots', 'Barnacle boots', 'feet', 'boots', '#5a6470', '#d8d8cc', HAULED),
  ];
  S.CHARTWEAR = [
    wear('fathomline_charm', 'Fathomline charm', 'neck', 'amulet', '#c8a04a', '#6ac0d8', 'For charting half of the sea.'),
    wear('chartmakers_cape', "Chartmaker's cape", 'cape', 'cape', '#e0d0a0', '#3a6a9a', 'For charting all of the sea.'),
  ];

  // ------------------------------------------------------------ state
  const P = () => G.player, L = () => G.lvl('sailing');
  const st = () => P().ship;
  const fmt = n => n.toLocaleString();
  const say = (t, cls) => { if (!G.fastMode) G.msg(t, cls); };
  const no = (t, opts) => { if (!(opts && opts.silent)) G.msg(t, 'bad'); return false; };
  S.empty = () => ({ own: false, up: { hull: 0, sails: 0, hold: 0, hook: 0 }, hp: S.hullMax(0), cargo: {}, chart: [], zones: [], sea: null });
  S.at = () => st().sea;
  G.afloat = () => !!(P().sailing || st().sea);      // on any boat, fare or own
  S.max = () => S.hullMax(st().up.hull);
  S.cap = () => S.holdOf(st().up.hold);
  // small parts come in handfuls, and twenty of them take one space
  S.aboard = () => Object.entries(st().cargo).reduce((a, [id, q]) => a + (G.ITEMS[id].stack ? Math.ceil(q / 20) : q), 0);
  S.wearAt = z => Z[z].wear * (1 - st().up.hull * 0.13);
  S.rough = (z = L()) => { let k = -1; Z.forEach((d, i) => { if (z >= d.lvl) k = i; }); return k; };   // the roughest zone a Sailing level allows
  // at sea, the save keeps the boat's tile apart from player.x/y, which hold the dock it left
  S.save = p => Object.assign({}, p.ship, { sea: p.ship.sea ? { x: p.x, y: p.y, from: p.ship.sea.from } : null });
  S.load = (s, data) => {
    const r = S.empty(); if (!s || typeof s !== 'object') return r;
    r.own = !!s.own;
    for (const k in r.up) r.up[k] = Math.max(0, Math.min(4, (s.up && s.up[k]) | 0));
    r.hp = Math.max(1, Math.min(S.hullMax(r.up.hull), typeof s.hp === 'number' && s.hp === s.hp ? s.hp : S.hullMax(r.up.hull)));
    for (const id in s.cargo || {}) if (G.ITEMS[id] && s.cargo[id] > 0) r.cargo[id] = Math.floor(s.cargo[id]);
    const nums = a => Array.isArray(a) ? [...new Set(a.filter(n => Number.isInteger(n) && n >= 0))] : [];
    r.chart = nums(s.chart); r.zones = nums(s.zones).filter(z => z < Z.length);
    const a = s.sea;   // on a changed world, or if the tile is no longer water, stay on the dock instead
    if (r.own && a && data.world === G.WORLD_VERSION && G.DOCKS[a.from] && Number.isInteger(a.x) && Number.isInteger(a.y) && S.water(a.x, a.y)) r.sea = { from: a.from, x: a.x, y: a.y };
    return r;
  };
  // called by G.load once the player is otherwise ready
  S.restore = p => { const a = p.ship.sea; if (!a) return; p.x = p.px = a.x; p.y = p.py = a.y; p.ship.sea = seaState(a.from); };
  const seaState = from => ({ from, path: [], i: 0, frac: 0, goal: null, search: null, act: null });

  // ------------------------------------------------------------ the sea: zones, and what floats in them
  let grid = null, finds = null;
  S.water = (x, y) => { if (x < 0 || y < 0 || x >= G.W || y >= G.H) return false; const t = G.tiles[y * G.W + x]; return t === G.T.WATER || t === G.T.BRIDGE; };
  const dockZone = d => { const reqs = G.ROUTES.filter(r => r.a === d.id || r.b === d.id).map(r => r.req); return Math.max(0, S.rough(Math.min(...reqs))); };
  // each dock's water is no rougher than the easiest route to it; from there the sea gets rougher with distance
  const sea = () => {
    if (grid) return grid;
    const W = G.W, gw = Math.ceil(W / C), gh = Math.ceil(G.H / C), n = gw * gh, wet = new Uint8Array(n), zone = new Uint8Array(n).fill(255), far = new Int32Array(n).fill(1e9);
    for (let y = 0; y < G.H; y++) { const r = ((y / C) | 0) * gw, t0 = y * W; for (let x = 0; x < W; x++) { const t = G.tiles[t0 + x]; if (t === G.T.WATER || t === G.T.BRIDGE) wet[r + ((x / C) | 0)]++; } }
    const around = (c, fn) => { const x = c % gw, y = (c / gw) | 0; if (x) fn(c - 1); if (x < gw - 1) fn(c + 1); if (y) fn(c - gw); if (y < gh - 1) fn(c + gw); };
    const flood = (starts, ok, dist) => {   // starts: [cell, distance]; nearest first
      const rows = []; const put = (c, d) => { if (d < dist[c]) { dist[c] = d; (rows[d] = rows[d] || []).push(c); } };
      for (const [c, d] of starts) put(c, d);
      for (let d = 0; d < rows.length; d++) for (let k = 0; rows[d] && k < rows[d].length; k++) { const c = rows[d][k]; if (dist[c] === d) around(c, m => { if (ok(m)) put(m, d + 1); }); }
    };
    const cellOf = (x, y) => ((y / C) | 0) * gw + ((x / C) | 0), cost = new Int32Array(n).fill(1e9);
    const docks = G.DOCKS.map(d => [cellOf(d.sea.x, d.sea.y), dockZone(d)]);
    flood(docks.map(([c, z]) => [c, z * SPREAD]), c => wet[c] > 0, cost);
    flood(docks.map(([c]) => [c, 0]), c => wet[c] > 0, far);
    for (let c = 0; c < n; c++) if (cost[c] < 1e9) zone[c] = Math.min(Z.length - 1, (cost[c] / SPREAD) | 0);
    docks.forEach(([c, z]) => { zone[c] = Math.min(zone[c], z); });
    return grid = { gw, gh, wet, zone, far, around, cellOf };
  };
  S.grid = sea;
  S.zoneAt = (x, y) => { const g = sea(), z = g.zone[g.cellOf(x, y)]; return z === 255 ? -1 : z; };
  const WRECK_FIELDS = 6, PER_FIELD = 3, CHARTS = 8, CRATE_SPOTS = 24, CRATES = 7;
  S.ready = () => !!finds;
  // wrecks lie in small groups; chart points are spread out; each crate moves on to another seeded spot once taken
  S.finds = () => {
    if (finds) return finds;
    for (const r of G.ROUTES) if (r.path === undefined) r.path = G.seaPath(G.DOCKS[r.a].sea, G.DOCKS[r.b].sea);
    const g = sea(), n = g.gw * g.gh, rnd = G.mulberry(515107), shut = new Uint8Array(n);
    const shutNear = (x, y, r) => { const cx = (x / C) | 0, cy = (y / C) | 0; for (let b = Math.max(0, cy - r); b <= Math.min(g.gh - 1, cy + r); b++) for (let a = Math.max(0, cx - r); a <= Math.min(g.gw - 1, cx + r); a++) shut[b * g.gw + a] = 1; };
    for (const r of G.ROUTES) for (const t of r.path || []) shutNear(t.x, t.y, 1);
    for (const d of G.DOCKS) shutNear(d.x, d.y, 3);
    // only cells that are all water and joined to each other by more such cells, so every find can be reached
    const open = c => g.wet[c] === C * C, group = new Int32Array(n).fill(-1), sizes = [];
    for (let c = 0; c < n; c++) if (open(c) && group[c] < 0) { const q = [c]; group[c] = sizes.length; for (let k = 0; k < q.length; k++) g.around(q[k], m => { if (open(m) && group[m] < 0) { group[m] = sizes.length; q.push(m); } }); sizes.push(q.length); }
    const main = sizes.indexOf(Math.max(...sizes)), list = [], byZone = Z.map(() => []);
    for (let c = 0; c < n; c++) if (group[c] === main && !shut[c] && g.zone[c] < Z.length) { const x = c % g.gw, y = (c / g.gw) | 0; if (x > 1 && y > 1 && x < g.gw - 2 && y < g.gh - 2) byZone[g.zone[c]].push(c); }
    const gap = (a, b) => Math.max(Math.abs(a % g.gw - b % g.gw), Math.abs(((a / g.gw) | 0) - ((b / g.gw) | 0)));
    const used = [], free = (c, d) => used.every(u => gap(u, c) >= d);
    const pick = (cells, tries, d) => { let best = -1; for (let k = 0; k < tries; k++) { const c = cells[Math.floor(rnd() * cells.length)]; if (c !== undefined && free(c, d) && (best < 0 || g.far[c] < g.far[best])) best = c; } return best; };
    const add = (kind, zone, c, extra) => { used.push(c); const f = Object.assign({ kind, zone, x: (c % g.gw) * C + 4, y: ((c / g.gw) | 0) * C + 4, seed: rnd() }, extra); f.bx = f.x; f.by = f.y; list.push(f); return f; };
    let chartNo = 0; const crates = [];
    // most finds of a zone lie where a captain of just that level can sail from the home docks; the rest are for other coasts
    const homeCells = (all, z) => {
      const seen = new Uint8Array(n), q = [], ok = c => !seen[c] && open(c) && g.zone[c] <= z, go = c => { if (ok(c)) { seen[c] = 1; q.push(c); } };
      const hx = (G.DOCKS[0].sea.x / C) | 0, hy = (G.DOCKS[0].sea.y / C) | 0;
      for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (hx + a >= 0 && hx + a < g.gw && hy + b >= 0 && hy + b < g.gh) go((hy + b) * g.gw + hx + a);
      for (let k = 0; k < q.length; k++) g.around(q[k], go);
      const list = all.filter(c => seen[c]); return list.length >= 60 ? list : all;
    };
    byZone.forEach((all, z) => {
      const home = homeCells(all, z); let cells = home;
      for (let k = 0; k < WRECK_FIELDS; k++) {
        cells = k < 4 ? home : all; const mid = pick(cells, 10, 8); if (mid < 0) continue;
        add('wreck', z, mid, { left: 0, size: 8 + Math.floor(rnd() * 7), backAt: 0 });
        const near = cells.filter(c => gap(c, mid) <= 4);
        for (let j = 1; j < PER_FIELD; j++) { const c = pick(near, 12, 2); if (c >= 0) add('wreck', z, c, { left: 0, size: 8 + Math.floor(rnd() * 7), backAt: 0 }); }
      }
      for (let k = 0; k < CHARTS; k++) { cells = k < 5 ? home : all; const c = pick(cells, 3, 5); add('chart', z, c < 0 ? pick(cells, 400, 1) : c, { no: chartNo++ }); }
      const spots = []; for (let k = 0; k < CRATE_SPOTS; k++) { const c = pick(k % 3 < 2 ? home : all, 4, 2); if (c >= 0) { used.push(c); spots.push(c); } }
      for (let k = 0; k < Math.min(CRATES, spots.length); k++) crates.push({ z, spots, k });
    });
    for (const { z, spots, k } of crates) { const f = add('crate', z, spots[k], { spots, spot: k, backAt: 0 }); used.pop(); f.moor = () => { f.bx = (spots[f.spot] % g.gw) * C + 4; f.by = ((spots[f.spot] / g.gw) | 0) * C + 4; }; }
    for (const f of list) if (f.kind === 'wreck') f.left = f.size;
    finds = list; finds.charts = chartNo;
    return finds;
  };
  const DRIFT = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 2], [0, 2], [-1, 2], [-2, 1], [-2, 0], [-1, -1]];
  const drift = f => { const d = DRIFT[(Math.floor(G.tickCount / 30) + Math.floor(f.seed * 10)) % DRIFT.length]; f.x = f.bx + d[0]; f.y = f.by + d[1]; };
  // is it there to be used now? Spent wrecks and taken crates come back after a while
  S.there = f => {
    if (f.kind === 'chart') return !st().chart.includes(f.no);
    if (f.backAt && G.tickCount >= f.backAt) { f.backAt = 0; if (f.kind === 'wreck') f.left = f.size; }
    if (f.kind === 'crate' && !f.backAt) drift(f);
    return !f.backAt;
  };
  S.findAt = (x, y, r = 1) => { let best = null; if (finds) for (const f of finds) if (Math.abs(f.x - x) <= r && Math.abs(f.y - y) <= r && S.there(f) && (!best || G.cheb(f, { x, y }) < G.cheb(best, { x, y }))) best = f; return best; };
  S.label = f => f.kind === 'wreck' ? 'Sunken wreck' : f.kind === 'chart' ? 'Charting point' : 'Drifting crate';

  // ------------------------------------------------------------ buying, upgrades, repairs
  const have = id => G.invCount(id) + (P().bank[id] || 0);
  S.have = have;
  const take = (id, n) => { const k = G.invRemove(id, n), b = P().bank; if (k >= n || !b[id]) return; b[id] -= Math.min(b[id], n - k); if (!b[id]) delete b[id]; G.dirty.bank = true; };
  const bankAdd = (id, q) => { const b = P().bank; b[id] = (b[id] || 0) + q; G.dirty.bank = true; };
  const changed = () => { G.save(); if (S.redraw) S.redraw(); };
  S.near = () => !!S.wright && G.cheb(P(), S.wright) <= 3;
  S.buy = () => {
    if (st().own) return false;
    if (!S.near()) return no('Visit the shipwright by the Idlemoor docks.');
    if (L() < S.LVL) return no(`You need a Sailing level of ${S.LVL} to own a boat.`);
    if (have('coins') < S.PRICE) return no(`The boat costs ${fmt(S.PRICE)} coins.`);
    take('coins', S.PRICE); st().own = true; st().hp = S.max();
    G.msg('The boat is yours! Board it at any dock, then click open water to sail.', 'lvl');
    changed(); return true;
  };
  S.nextTier = k => S.PARTS[k].tiers[st().up[k]] || null;
  S.canUpgrade = k => { const t = S.nextTier(k); return !!t && st().own && Object.entries(t.need).every(([s, l]) => G.lvl(s) >= l) && Object.entries(t.cost).every(([id, n]) => have(id) >= n); };
  S.upgrade = k => {
    const s = st(), t = S.nextTier(k); if (!t || !s.own || s.sea) return false;
    if (!S.near()) return no('Visit the shipwright by the Idlemoor docks.');
    for (const sk in t.need) if (G.lvl(sk) < t.need[sk]) return no(`You need a ${G.SKILL_INFO[sk].name} level of ${t.need[sk]} to fit that.`);
    for (const id in t.cost) if (have(id) < t.cost[id]) return no(`You need ${t.cost[id]} × ${G.ITEMS[id].name.toLowerCase()}.`);
    for (const id in t.cost) take(id, t.cost[id]);
    const xp = PART_XP[s.up[k]], skills = Object.keys(t.need);
    s.up[k]++; if (k === 'hull') s.hp = S.max();
    for (const sk of skills) G.addXp(sk, Math.round(xp / skills.length));
    G.msg(`Fitted: ${t.name}.`, 'lvl');
    changed(); return true;
  };
  S.repairCost = () => Math.ceil(S.max() - st().hp) * S.REPAIR;
  S.repair = (opts = {}) => {   // in a dock. Short of coins, it mends what they pay for
    const s = st(), cost = S.repairCost(); if (!s.own || s.sea || cost <= 0) return false;
    const pay = Math.min(cost, have('coins')); if (pay < S.REPAIR) return no(`Repairs cost ${fmt(cost)} coins.`, opts);
    take('coins', pay); s.hp = pay === cost ? S.max() : Math.min(S.max(), s.hp + Math.floor(pay / S.REPAIR));
    if (!opts.silent) say(`The hull is mended for ${fmt(pay)} coins.`);
    changed(); return true;
  };

  // ------------------------------------------------------------ boarding, sailing and landing
  const compOf = d => G.comp[d.land.y * G.W + d.land.x];
  // docks where the boat may land: the one it left, and any the fare boats would already take the player to
  S.docks = from => {
    const lv = L(), reach = new Set([G.comp[G.SPAWN.y * G.W + G.SPAWN.x], compOf(G.DOCKS[from])]), ok = new Set([from]);
    const open = G.ROUTES.filter(r => r.req <= lv);
    for (let more = true; more;) { more = false; for (const r of open) { const a = compOf(G.DOCKS[r.a]), b = compOf(G.DOCKS[r.b]); if (reach.has(a) !== reach.has(b)) { reach.add(a); reach.add(b); more = true; } } }
    for (const r of open) if (reach.has(compOf(G.DOCKS[r.a]))) { ok.add(r.a); ok.add(r.b); }
    return [...ok].map(i => G.DOCKS[i]).filter(d => S.zoneAt(d.sea.x, d.sea.y) <= S.rough());
  };
  S.canLand = d => !!st().sea && S.docks(st().sea.from).includes(d);
  S.nearestDock = () => { const p = P(); let best = null, bd = 1e9; for (const d of S.docks(st().sea.from)) { const k = Math.hypot(d.sea.x - p.x, d.sea.y - p.y); if (k < bd) { bd = k; best = d; } } return best; };
  S.board = (dock, opts = {}) => {
    const p = P(), s = st();
    if (!s.own || s.sea || p.sailing) return false;
    if (G.cheb(p, dock) > 2 && G.cheb(p, dock.land) > 2) return no('Go to the dock to board your boat.', opts);
    const z = S.zoneAt(dock.sea.x, dock.sea.y);
    if (z > S.rough()) return no(`The water here is too rough. You need a Sailing level of ${Z[z].lvl}.`, opts);
    s.sea = seaState(dock.id);
    p.action = null; p.path = []; p.teleporting = null;
    p.x = p.px = dock.sea.x; p.y = p.py = dock.sea.y;
    for (const m of G.monsters) if (m.target === p) m.target = null;
    S.finds(); visit(z);
    if (!opts.silent) say('You cast off. Click open water to sail there, or a dock to land.');
    return true;
  };
  const visit = z => { const s = st(); if (z < 0 || (G.bot.active && !G.bot.paused) || s.zones.includes(z)) return; s.zones.push(z); s.zones.sort(); say(`You have reached ${Z[z].name}. The autopilot can now salvage here.`, 'lvl'); };
  const unload = () => { const s = st(), n = Object.values(s.cargo).reduce((a, q) => a + q, 0); for (const id in s.cargo) bankAdd(id, s.cargo[id]); s.cargo = {}; return n; };
  const ashore = d => { const p = P(); st().sea = null; p.x = p.px = d.land.x; p.y = p.py = d.land.y; p.path = []; p.action = null; return unload(); };
  const land = d => {
    const n = ashore(d);
    say(`You tie up at ${d.name}.${n ? ` ${n} salvaged item${n === 1 ? ' goes' : 's go'} to your bank.` : ''}`);
    if (!G.fastMode) changed();
  };
  // the hull gave out: towed to the nearest dock the player may use. Costs a fee, never more than they have; nothing aboard is lost
  const tow = z => {
    const s = st(), d = S.nearestDock(), fee = Math.min(have('coins'), 200 + z * 250 + S.max() * S.REPAIR);
    ashore(d); take('coins', fee); s.hp = S.max();
    G.msg(`Your hull gives out! You are towed to ${d.name}, and the repairs cost ${fmt(fee)} coins. Your salvage is safe in the bank.`, 'bad');
    if (!G.fastMode) changed();
  };
  const hurt = (z, n) => {
    const s = st(), was = s.hp; s.hp -= S.wearAt(z) * n;
    if (s.hp <= 0) { tow(z); return true; }
    if (was >= S.max() * 0.3 && s.hp < S.max() * 0.3) say('Your hull is creaking badly. Land at a dock for repairs soon.', 'bad');
    return false;
  };

  // opts.zones: stay inside these zones (the autopilot); otherwise any the player's level allows
  const course = (to, goal, opts) => {
    const p = P(), a = st().sea, top = S.rough(), g = sea(), W = G.W, ok = new Uint8Array(256);
    for (let z = 0; z < Z.length; z++) ok[z] = z <= top && (!opts.zones || opts.zones.includes(z)) ? 1 : 0;
    const pass = i => ok[g.zone[(((i / W) | 0) >> 3) * g.gw + ((i % W) >> 3)]] === 1;
    Object.assign(a, { goal, act: null, search: null, path: [], i: 0, silent: !!opts.silent });
    const n = Math.max(Math.abs(to.x - p.x), Math.abs(to.y - p.y)), line = [{ x: p.x, y: p.y }];
    for (let k = 1; k <= n; k++) { const x = Math.round(p.x + (to.x - p.x) * k / n), y = Math.round(p.y + (to.y - p.y) * k / n); if (!S.water(x, y) || !pass(y * W + x)) break; line.push({ x, y }); }
    if (line.length === n + 1) { a.path = line; return true; }
    a.search = G.seaSearch(to, { x: p.x, y: p.y }, pass);   // searched from the far end, so a lake or cove with no way out fails at once
    return true;
  };
  S.sailTo = (x, y, opts = {}) => {
    const f = S.findAt(x, y, 0); if (f) return S.goFind(f, opts);
    const d = G.DOCKS.find(k => G.cheb(k, { x, y }) <= 1); if (d) return S.goDock(d, opts);
    if (!S.water(x, y)) return no('You can only land at a dock.', opts);
    const z = S.zoneAt(x, y);
    if (z < 0) return no("Your boat can't get there.", opts);
    if (z > S.rough()) return no(`${Z[z].name}: too rough for you. You need a Sailing level of ${Z[z].lvl}.`, opts);
    return course({ x, y }, null, opts);
  };
  S.goDock = (d, opts = {}) => {
    if (!S.canLand(d)) return no(`You can't land at ${d.name} yet. You need the Sailing level for a fare route there.`, opts);
    return course(d.sea, { dock: d }, opts);
  };
  S.goFind = (f, opts = {}) => {
    const z = f.zone;
    if (z > S.rough()) return no(`${Z[z].name}: too rough for you. You need a Sailing level of ${Z[z].lvl}.`, opts);
    if (f.kind !== 'chart' && S.aboard() >= S.cap()) return no('Your hold is full. Land at a dock to unload it.', opts);
    return course({ x: f.bx + (P().x < f.bx ? -2 : 2), y: f.by }, { find: f }, opts);
  };

  // ------------------------------------------------------------ salvage, charting and crates
  const roll = z => { const t = Z[z].loot; let k = Math.random() * t.reduce((a, l) => a + l[1], 0); const l = t.find(e => (k -= e[1]) < 0) || t[0]; return [l[0], G.randInt(l[2], l[3])]; };
  const put = ([id, q]) => { const c = st().cargo, n = G.ITEMS[id].stack ? q : Math.min(q, S.cap() - S.aboard()); if (n > 0) { c[id] = (c[id] || 0) + n; G.onGain(id, n); } return Math.max(0, n); };
  const owns = id => have(id) > 0 || Object.values(P().equip).includes(id);
  S.missing = () => S.COSMETICS.filter(id => !owns(id));
  const award = (pid, id) => { bankAdd(id, 1); G.onGain(id, 1); G.clog.find(pid, id); G.msg(`You find something special: ${G.ITEMS[id].name}! It has been sent to your bank.`, 'lvl'); };
  S.giveCosmetic = () => { const m = S.missing(); if (m.length) award('act:salvage', m[G.randInt(0, m.length - 1)]); };
  const haul = f => {
    const s = st(), z = f.zone, got = [];
    G.clog.act('act:salvage');
    for (let k = 0, n = 1 + (Math.random() < s.up.hook * 0.1 ? 1 : 0); k < n; k++) { const r = roll(z), q = put(r); if (q) got.push(`${q} × ${G.ITEMS[r[0]].name.toLowerCase()}`); }
    G.addXp('sailing', Z[z].xp); G.botDone(G.bot.task && G.bot.task.kind === 'salvage' ? 1 : 0);
    if (Math.random() < COSMETIC_CHANCE) S.giveCosmetic();
    if (got.length && !s.sea.silent) say(`You haul up ${got.join(' and ')}.`);
    if (--f.left <= 0) f.backAt = G.tickCount + 300;
  };
  const chart = f => {
    const s = st(), all = S.finds().charts; if (s.chart.includes(f.no)) return;
    s.chart.push(f.no); G.clog.act('act:chart'); G.addXp('sailing', Z[f.zone].xp * 12);
    say(`You take soundings and mark your chart (${s.chart.length} of ${all}).`);
    const mine = S.finds().filter(k => k.kind === 'chart' && k.zone === f.zone);
    if (mine.every(k => s.chart.includes(k.no))) { const pay = Z[f.zone].coins[1] * 5; G.invAdd('coins', pay); G.addXp('sailing', Z[f.zone].xp * 40); G.msg(`${Z[f.zone].name} is fully charted! A mapmaker pays you ${fmt(pay)} coins for a copy.`, 'lvl'); }
    if (s.chart.length * 2 >= all && !owns(S.CHARTWEAR[0])) award('act:chart', S.CHARTWEAR[0]);
    if (s.chart.length >= all && !owns(S.CHARTWEAR[1])) award('act:chart', S.CHARTWEAR[1]);
    if (!G.fastMode) changed();
  };
  const crate = f => {
    const z = f.zone, pay = G.randInt(...Z[z].coins), got = [];
    G.invAdd('coins', pay); G.onGain('coins', pay); G.addXp('sailing', Z[z].xp * 2);
    for (let k = 0; k < 2; k++) { const r = roll(z), q = put(r); if (q) got.push(`${q} × ${G.ITEMS[r[0]].name.toLowerCase()}`); }
    say(`You fish out the crate: ${[fmt(pay) + ' coins', ...got].join(', ')}.`);
    f.backAt = G.tickCount + 500; f.spot = (f.spot + CRATES) % f.spots.length; f.moor();
  };
  const arrive = () => {
    const p = P(), a = st().sea, g = a.goal; a.goal = null; if (!g) return;
    if (g.dock) return land(g.dock);
    const f = g.find; if (!S.there(f)) { if (!a.silent) say(f.kind === 'crate' ? 'The crate has drifted off.' : 'Nothing is left here for now.'); return; }
    if (Math.max(Math.abs(p.x - f.x), Math.abs(p.y - f.y)) > 5) return;
    G.setDir(p, f.x - p.x, 0);
    a.act = { find: f, left: f.kind === 'wreck' ? S.haulTicks(st().up.hook) : f.kind === 'chart' ? 8 : 4 };
    if (!a.silent) say({ wreck: 'You cast the hook over the side.', chart: 'You lower a sounding line.', crate: 'You reach for the crate.' }[f.kind]);
  };
  const work = () => {
    const a = st().sea, w = a.act, f = w.find;
    if (!S.there(f)) { a.act = null; if (!a.silent) say('The wreck is picked clean for now.'); return; }
    if (--w.left > 0) return;
    if (f.kind === 'chart') { a.act = null; chart(f); return; }
    if (S.aboard() >= S.cap()) { a.act = null; if (!a.silent) say('Your hold is full. Land at a dock to unload it.', 'bad'); return; }
    if (f.kind === 'crate') { a.act = null; crate(f); return; }
    w.left = S.haulTicks(st().up.hook); haul(f); hurt(f.zone, 3);
  };
  S.busy = () => { const a = st().sea; return !!a && !!(a.search || a.act || a.i < a.path.length - 1); };
  S.stop = () => { const a = st().sea; if (a) Object.assign(a, { path: [], i: 0, goal: null, search: null, act: null }); };

  // one game tick at sea. True while the player is on the boat
  S.tick = () => {
    const p = P(), a = st().sea; if (!a) return false;
    p.action = null; p.path = [];
    if (p.eatCd > 0) p.eatCd--; if (p.attackTimer > 0) p.attackTimer--;
    if (a.act) { work(); return true; }
    if (a.search) {
      const r = a.search.step(Math.max(2000, Math.floor(BUDGET / (G.fastMode ? 1 : G.speed || 1))));
      if (r === undefined) return true;
      a.search = null;
      if (!r) { a.failed = a.goal; a.goal = null; if (!a.silent) G.msg('There is no way there through water you can sail.', 'bad'); return true; }
      a.path = r.reverse(); a.i = 0;
    }
    if (a.i >= a.path.length - 1) { if (a.goal) arrive(); return true; }
    a.frac += S.speedOf(st().up.sails);
    for (; a.frac >= 1 && a.i < a.path.length - 1; a.frac--) {
      const n = a.path[++a.i], z = S.zoneAt(n.x, n.y);
      G.setDir(p, n.x - p.x, n.y - p.y); p.x = n.x; p.y = n.y;
      visit(z);
      if (z > 0 && hurt(z, 1)) return true;
    }
    a.frac %= 1;
    if (a.i >= a.path.length - 1) { a.frac = 0; arrive(); }
    return true;
  };

  // ------------------------------------------------------------ the autopilot: salvage one zone, land to unload and mend, repeat
  // why the autopilot can't salvage a zone, or null
  S.botLock = z => !st().own ? 'You need a boat of your own. Visit the shipwright by the Idlemoor docks.'
    : L() < Z[z].lvl ? `You need Sailing level ${Z[z].lvl} for ${Z[z].name}.`
    : !st().zones.includes(z) ? `Sail into ${Z[z].name} yourself first.` : null;
  const calm = () => st().zones.filter(z => z <= S.rough());
  // places the last searches found no way to are left alone until the next landing
  const skips = () => { const a = st().sea; a.skip = a.skip || []; if (a.failed) { a.skip.push(a.failed.dock || a.failed.find); a.failed = null; } return a.skip; };
  S.homeward = (status, zones) => {
    const a = st().sea, p = P(); G.bot.status = status;
    if (a.goal && a.goal.dock) return;
    const skip = skips(), far = d => Math.hypot(d.sea.x - p.x, d.sea.y - p.y);
    const list = S.docks(a.from).filter(d => !skip.includes(d) && (!zones || zones.includes(S.zoneAt(d.sea.x, d.sea.y)))).sort((x, y) => far(x) - far(y));
    if (list.length) S.goDock(list[0], { silent: true, zones });
    else if (zones) S.homeward(status);   // no way home inside the visited zones: take any
    else tow(0);
  };
  S.botTick = t => {
    const B = G.bot, H = B._h, s = st(), p = P(), a = s.sea, zones = calm(), why = S.botLock(t.target), b = B.stats;
    if (why) return a ? S.homeward('Landing…') : B.stop(why);
    const wrecks = S.finds().filter(f => f.kind === 'wreck' && f.zone === t.target);
    if (!a) {
      if (b.out) { b.out = false; b.trips++; b.dry = b.done > b.outDone ? 0 : (b.dry || 0) + 1; if (b.dry >= 3) return B.stop(`your boat can't bring anything back from ${Z[t.target].name}. Try a stronger hull`); return; }
      if (H.busy('dock') || H.busy('bank')) return;
      const near = d => Math.min(...wrecks.map(f => Math.hypot(f.x - d.sea.x, f.y - d.sea.y))), here = H.compOf(p.x, p.y);
      const spot = d => ({ x: d.land.x, y: d.land.y, comp: compOf(d) });
      const bad = b.noWay || [], docks = G.DOCKS.filter(d => zones.includes(S.zoneAt(d.sea.x, d.sea.y)) && !bad.includes(d.id)), mine = docks.filter(d => compOf(d) === here);
      if (!docks.length) return B.stop(`no way to the wrecks of ${Z[t.target].name} through the zones you have visited`);
      if (!mine.length) { if (!H.voyage(docks.map(spot), 'your boat')) B.stop("can't get to a dock in waters you know"); return; }
      const cost = d => Math.hypot(d.land.x - p.x, d.land.y - p.y) + near(d) * 0.7;
      const d = mine.reduce((x, y) => cost(y) < cost(x) ? y : x), o = H.dockObj(d);
      if (B.lodeHop([spot(d)])) return;
      const cb = () => { S.repair({ silent: true }); if (S.board(d, { silent: true })) { b.out = true; b.outDone = b.done || 0; } };
      if (!o || !G.interact(o, { silent: true, cb })) return B.stop(`can't reach ${d.name}`);
      B.status = `Heading to ${d.name} to board your boat…`; return;
    }
    if (!b.out) { b.out = true; b.outDone = b.done || 0; }   // already at sea when the task began
    if (a.goal && a.goal.dock) { B.status = 'Sailing back to land…'; return; }
    if (S.aboard() >= S.cap()) return S.homeward('Hold full: sailing back…', zones);
    if (G.tickCount % 10 === 0 || !S.busy()) {
      const home = S.nearestDock(), way = (Math.hypot(home.sea.x - p.x, home.sea.y - p.y) * 1.5 + 12) * S.wearAt(t.target);
      if (s.hp < way) return S.homeward('Hull low: sailing back for repairs…', zones);
    }
    if (a.act) { B.status = `Hauling salvage (hold ${S.aboard()} of ${S.cap()})…`; return; }
    if (S.busy()) { B.status = `Sailing to a wreck in ${Z[t.target].name}…`; return; }
    const skip = skips(), far = f => Math.hypot(f.x - p.x, f.y - p.y);
    const go = wrecks.filter(f => S.there(f) && !skip.includes(f)).sort((x, y) => far(x) - far(y))[0];
    if (go) { S.goFind(go, { silent: true, zones }); B.status = `Sailing to a wreck in ${Z[t.target].name}…`; }
    else if (wrecks.every(f => skip.includes(f))) { b.outDone = -1; (b.noWay = b.noWay || []).push(a.from); S.homeward('No way to the wrecks: sailing back…', zones); }
    else B.status = 'Waiting for the sea to give up more salvage…';
  };

  // ------------------------------------------------------------ the shipwright, on the shore by the Idlemoor docks
  S.addShipwright = () => {
    const d = G.DOCKS[0], W = G.W;
    let at = null;
    for (let r = 2; r < 9 && !at; r++) for (let y = d.land.y - r; y <= d.land.y + r && !at; y++) for (let x = d.land.x - r; x <= d.land.x + r; x++) {
      if (Math.max(Math.abs(x - d.land.x), Math.abs(y - d.land.y)) !== r) continue;
      let n = 0; for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (G.walkable(x + c, y + b) && G.tiles[(y + b) * W + x + c] !== G.T.BRIDGE) n++;
      if (n === 9 && G.comp[y * W + x] === compOf(d)) { at = { x, y }; break; }
    }
    if (!at) return null;
    const o = { id: G.objects.length, kind: 'shipwright', type: 'shipwright', x: at.x, y: at.y, depleted: false, respawnAt: 0, block: true, seed: 0.4, comp: compOf(d) };
    G.objects.push(o); G.objAt[at.y * W + at.x] = o;
    G.chunkObjs[((at.y / G.CH) | 0) * G.CWc + ((at.x / G.CH) | 0)].push(o);
    return S.wright = o;
  };
})();
