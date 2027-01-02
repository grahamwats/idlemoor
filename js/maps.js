'use strict';
// ---------------------------------------------------------------------------
// Treasure maps. Monsters and gathering skills now and then turn up a weathered map in one of
// four grades, set by the level of the monster or resource. A map is a chain of steps (a riddle,
// a sketch, coordinates, or an outfit to wear somewhere); digging at the right spot finishes a
// step, and the last one gives a chest of coins, supplies and sometimes a cosmetic piece.
// The map item is only the token: its steps are kept in player.maps.held[grade].
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const M = G.maps = {};
  const CHANCE = { kill: 1 / 150, boss: 1 / 25, gather: 1 / 300 }, WEAR_CHANCE = 0.28;
  const NEAR = { place: 3, person: 3, sketch: 2, coords: 1, wear: 3 };   // how close counts, in tiles
  M.CHANCE = CHANCE;

  // steps: how many [least, most]; gear: hardest recipe an outfit step may ask for; loot: supplies, [item, least, most]
  M.GRADES = {
    hedgerow: { name: 'Hedgerow', lo: 1, hi: 29, steps: [2, 3], gear: 19, coins: [400, 1200], c: '#7f9a4c',
      loot: [['trout', 10, 18], ['salmon', 8, 14], ['iron_bar', 6, 12], ['oak_logs', 15, 30], ['iron_arrows', 60, 120], ['spark_rune', 50, 100], ['sweetcorn_seed', 5, 10], ['sapphire', 2, 4], ['keen_draught', 2, 4]] },
    highroad: { name: 'Highroad', lo: 30, hi: 59, steps: [2, 4], gear: 39, coins: [2000, 5000], c: '#c08a3e',
      loot: [['lobster', 10, 18], ['swordfish', 8, 14], ['cobalt_bar', 5, 10], ['maple_logs', 20, 40], ['cobalt_arrows', 60, 120], ['ember_rune', 60, 120], ['pumpkin_seed', 6, 12], ['emerald', 3, 6], ['devotion_draught', 3, 5]] },
    wildland: { name: 'Wildland', lo: 60, hi: 89, steps: [3, 4], gear: 69, coins: [8000, 18000], c: '#5f7fa8',
      loot: [['monkfish', 15, 25], ['shark', 10, 18], ['emberite_bar', 6, 12], ['yew_logs', 30, 60], ['glacite_arrows', 50, 100], ['way_rune', 80, 150], ['frostcap_seed', 8, 15], ['ruby', 6, 12], ['hawkeye_draught', 4, 7]] },
    farthest: { name: 'Farthest', lo: 90, hi: Infinity, steps: [4, 5], gear: 99, coins: [25000, 60000], c: '#8f62b0',
      loot: [['manta_ray', 15, 25], ['gloomfin', 12, 20], ['umbrite_bar', 7, 14], ['elder_logs', 40, 70], ['solarite_arrows', 60, 120], ['void_rune', 150, 300], ['sunblossom_seed', 8, 14], ['diamond', 8, 14], ['champion_draught', 5, 9]] },
  };
  const ORDER = M.ORDER = Object.keys(M.GRADES);
  const mapId = g => 'map_' + g, chestId = g => 'mapchest_' + g;
  M.gradeOf = lvl => ORDER.find(g => lvl <= M.GRADES[g].hi) || 'farthest';

  // ------------------------------------------------------------ items
  for (const g of ORDER) {
    const d = M.GRADES[g];
    item(mapId(g), { name: `Weathered map (${d.name})`, value: 0, noTrade: true, tmap: g, about: 'Read it to see the next step. Drop it to give up.', icon: { shape: 'tmap', c: '#dcc48e', c2: d.c } });
    item(chestId(g), { name: `${d.name} chest`, value: 0, noTrade: true, stack: true, mapchest: g, about: 'Dug up at the end of a treasure map. Open it!', icon: { shape: 'tchest', c: '#8a5a30', c2: d.c } });
  }
  // cosmetics: looks only, no stats and no level needed. `hat` shapes have their own art in render.js
  const SLOT = { bonnet: 'head', tricorne: 'head', antlers: 'head', circlet: 'head', cape: 'cape', boots: 'feet', amulet: 'neck', body: 'body', robe: 'body', gloves: 'hands', legs: 'legs' };
  const HATS = ['bonnet', 'tricorne', 'antlers', 'circlet'];
  const WEAR = {
    hedgerow: [['burrdock_bonnet', 'Burrdock bonnet', 'bonnet', '#8a9a4e', '#b05a86'], ['bramblehem_cape', 'Bramblehem cape', 'cape', '#4f6b36', '#8c3550'], ['puddlehop_boots', 'Puddlehop boots', 'boots', '#d8a832', '#5a7a8a'], ['snailshell_charm', 'Snailshell charm', 'amulet', '#c99a6a', '#f0dcb8']],
    highroad: [['milepost_tricorne', 'Milepost tricorne', 'tricorne', '#6a4030', '#e0c060'], ['tollkeepers_coat', "Tollkeeper's coat", 'body', '#8a3c34', '#e0c060'], ['signpainters_gloves', "Signpainter's gloves", 'gloves', '#3f8a8a', '#e8e0c8'], ['patchroad_cape', 'Patchroad cape', 'cape', '#b8743a', '#3f6a8a']],
    wildland: [['antlerwood_crown', 'Antlerwood crown', 'antlers', '#7a5a38', '#8fae5a'], ['mossback_cloak', 'Mossback cloak', 'cape', '#5a7a4a', '#a8c070'], ['foxfire_gloves', 'Foxfire gloves', 'gloves', '#4ac0a0', '#c8ffe8'], ['thicketweave_trousers', 'Thicketweave trousers', 'legs', '#3f5a3a', '#7a5a38']],
    farthest: [['tidemoon_circlet', 'Tidemoon circlet', 'circlet', '#c8d8e8', '#5ac0e0'], ['skychart_robe', 'Skychart robe', 'robe', '#2c3470', '#e8d890'], ['comettail_cape', 'Comet-tail cape', 'cape', '#4a3a8a', '#ffd890'], ['edgewalker_boots', 'Edgewalker boots', 'boots', '#56607a', '#9ae0f0']],
  };
  M.COSMETICS = {};
  for (const g of ORDER) M.COSMETICS[g] = WEAR[g].map(([id, name, shape, c, c2]) => {
    item(id, { name, slot: SLOT[shape], value: 0, noTrade: true, cosmetic: g, hat: HATS.includes(shape), about: `Looks only. Found nowhere but in a ${M.GRADES[g].name} chest.`, icon: { shape, c, c2 } });
    return id;
  });
  const owns = id => { const p = G.player; return (p.bank[id] || 0) > 0 || G.invCount(id) > 0 || Object.values(p.equip).includes(id); };

  // ------------------------------------------------------------ the player's maps
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const held = () => G.player.maps.held;
  const stored = g => G.invCount(mapId(g)) > 0 || (G.player.bank[mapId(g)] || 0) > 0;
  M.carried = g => G.invCount(mapId(g)) > 0;
  M.has = g => stored(g) || G.ground.some(o => o.loot && o.id === mapId(g));   // one of each grade, wherever it is
  M.empty = () => ({ held: {} });
  M.load = (s, data) => {   // older saves have none
    if (!s || typeof s !== 'object') { if (data) data.newMaps = true; return M.empty(); }
    const out = M.empty();
    for (const g of ORDER) {
      const h = s.held && s.held[g];
      if (h && Array.isArray(h.steps) && h.steps.length && h.steps.length <= 5 && h.at >= 0 && h.at < h.steps.length && h.steps.every(x => x && typeof x === 'object')) out.held[g] = { steps: h.steps, at: h.at | 0 };
    }
    return out;
  };

  // ------------------------------------------------------------ finding one
  const tell = (g, where) => G.msg(`You find a weathered map (${M.GRADES[g].name})!${where}`, 'lvl');
  const toBank = g => { const p = G.player; p.bank[mapId(g)] = 1; G.dirty.bank = true; G.onGain(mapId(g), 1); };
  M.drop = m => {   // called for each kill
    if (Math.random() >= (m.d.boss ? CHANCE.boss : CHANCE.kill)) return;
    const g = M.gradeOf(m.d.lvl); if (M.has(g)) return;
    delete held()[g];
    if (G.bot.active && !G.bot.paused && !G.canAdd(mapId(g))) { toBank(g); tell(g, ' It is sent to your bank.'); return; }   // the autopilot has no room to fetch it
    G.spawnGround(mapId(g), 1, m.x, m.y, true); tell(g, ' It lies on the ground.');
  };
  const lastLvl = {};   // the level of what each skill gathered last, for time away
  M.gather = (skill, lvl) => {   // called for each thing gathered
    lastLvl[skill] = lvl;
    if (Math.random() >= CHANCE.gather) return;
    const g = M.gradeOf(lvl); if (M.has(g)) return;
    delete held()[g];
    if (G.invAdd(mapId(g), 1)) { G.onGain(mapId(g), 1); tell(g, ''); } else { toBank(g); tell(g, ' It is sent to your bank.'); }
  };
  // time away: one roll for each of n kills (kind is a monster) or gathering actions (kind is a skill)
  M.away = (kind, n) => {
    const mon = G.MONSTERS[kind], lvl = mon ? mon.lvl : lastLvl[kind]; if (!lvl) return;
    const g = M.gradeOf(lvl), chance = !mon ? CHANCE.gather : mon.boss ? CHANCE.boss : CHANCE.kill;
    if (M.has(g)) return;
    for (let i = 0; i < n; i++) if (Math.random() < chance) {
      const S = G.bot.stats; delete held()[g];
      G.player.bank[mapId(g)] = 1; G.dirty.bank = true; S.gained[mapId(g)] = (S.gained[mapId(g)] || 0) + 1; return;
    }
  };

  // dropping a map gives up on it, but its steps stay with the paper until someone picks it up again
  const dropSlot = G.dropSlot, pickup = G.pickup;
  G.dropSlot = slot => {
    const x = G.player.inv[slot], g = x && G.ITEMS[x.id].tmap;
    dropSlot(slot); if (!g || G.player.inv[slot] === x) return;
    const gi = G.ground[G.ground.length - 1]; gi.map = held()[g]; delete held()[g];
    G.msg(`You give up on the ${M.GRADES[g].name} map. Another may turn up now.`);
  };
  G.pickup = (gi, opts = {}) => {
    const g = G.ITEMS[gi.id].tmap;
    if (g && stored(g)) { gi.bad = true; if (!opts.silent) G.msg(`You already hold a ${M.GRADES[g].name} map. Finish it, or drop it, first.`); return false; }
    return pickup(gi, opts);
  };
  M.taken = gi => { const g = G.ITEMS[gi.id].tmap; if (g && gi.map) held()[g] = gi.map; };   // called when a ground item is picked up

  // ------------------------------------------------------------ places that suit a grade
  // a land's grade comes from the middle level of the ordinary monsters living there; empty isles have none
  let lands = null;
  M.lands = () => {
    if (lands) return lands;
    const lv = {};
    for (const s of G.SPAWNS) {
      const d = G.MONSTERS[s.type]; if (d.boss) continue;
      const o = G.owner[((s.box[1] + s.box[3]) >> 1) * G.W + ((s.box[0] + s.box[2]) >> 1)];
      if (o) for (let i = 0; i < (s.n || 1); i++) (lv[o] = lv[o] || []).push(d.lvl);
    }
    lands = {};
    for (const o in lv) { const a = lv[o].sort((x, y) => x - y); lands[o] = M.gradeOf(a[a.length >> 1]); }
    return lands;
  };
  const compAt = (x, y) => G.comp[y * G.W + x], ownerAt = (x, y) => G.owner[y * G.W + x];
  // the land mass an object stands on, read from the open ground beside it
  const landOf = o => {
    for (let r = 0; r <= 2; r++) for (let y = o.y - r; y <= o.y + r; y++) for (let x = o.x - r; x <= o.x + r; x++) if (compAt(x, y) >= 0) return compAt(x, y);
    return -1;
  };
  // the land masses the player can get to: home, here, lodestones they have, and every boat their Sailing allows
  M.comps = () => {
    const p = G.player, out = new Set([compAt(G.SPAWN.x, G.SPAWN.y)]), L = G.lvl('sailing');
    if (!G.afloat() && compAt(p.x, p.y) >= 0) out.add(compAt(p.x, p.y));
    for (const t of G.TOWNS) if (p.lodestones.includes(t.name)) out.add(landOf(stations(t.name).lodestone[0]));
    const dock = i => compAt(G.DOCKS[i].land.x, G.DOCKS[i].land.y);
    for (let more = true; more;) {
      more = false;
      for (const r of G.ROUTES) if (r.req <= L) { const a = dock(r.a), b = dock(r.b); if (out.has(a) !== out.has(b)) { out.add(a); out.add(b); more = true; } }
    }
    return out;
  };
  const KINDS = ['bank', 'shop', 'furnace', 'anvil', 'range', 'workbench', 'shrine', 'lodestone', 'tradepost', 'tinkerbench'];
  let byTown = null;
  const stations = town => {   // the town's landmarks by kind, without the ones behind a guild's gate
    if (!byTown) {
      byTown = {};
      for (const t of G.TOWNS) byTown[t.name] = {};
      for (const o of G.objects) if (KINDS.includes(o.kind) && !o.guild) { const t = G.townAt(o.x, o.y); if (t) (byTown[t.name][o.kind] = byTown[t.name][o.kind] || []).push(o); }
    }
    return byTown[town] || {};
  };
  const inBox = (b, x, y, pad = 0) => x >= b[0] - pad && x <= b[2] + pad && y >= b[1] - pad && y <= b[3] + pad;
  const roomy = (x, y) => {   // not a pocket shut in by trees or walls: plenty of ground can be walked from here
    const W = G.W, seen = new Set([y * W + x]), q = [y * W + x];
    for (let i = 0; i < q.length && q.length < 2500; i++) for (const d of [1, -1, W, -W]) { const k = q[i] + d; if (!seen.has(k) && G.walkable(k % W, (k / W) | 0)) { seen.add(k); q.push(k); } }
    return q.length >= 2500;
  };
  // may a step send someone to this tile?
  const fits = (x, y, g) => {
    if (!(x > 0 && y > 0 && x < G.W - 1 && y < G.H - 1) || !G.reach[y * G.W + x] || !G.walkable(x, y) || G.objAt[y * G.W + x] || G.tiles[y * G.W + x] === G.T.BRIDGE) return false;
    if (M.lands()[ownerAt(x, y)] !== g) return false;
    const P = G.HOME_PLOT; if (inBox([P.x, P.y, P.x + P.w, P.y + P.h], x, y, 2)) return false;
    if ((G.GUILDS || []).some(q => inBox(q.box, x, y, 1))) return false;
    const most = M.GRADES[g].hi + 10;
    return !G.SPAWNS.some(s => { const d = G.MONSTERS[s.type]; return (d.boss || d.aggressive && d.lvl > most) && inBox(s.box, x, y, 3); }) && roomy(x, y);
  };
  // the grade whose lands the player can reach: a map from a far stronger foe leads somewhere milder until they can sail
  const pool = (g, comps) => {
    for (let i = ORDER.indexOf(g); i >= 0; i--) {
      const towns = G.TOWNS.filter(t => { const l = stations(t.name).lodestone[0]; return comps.has(landOf(l)) && M.lands()[ownerAt(l.x, l.y)] === ORDER[i]; });
      if (towns.length) return { g: ORDER[i], towns };
    }
    return { g: ORDER[0], towns: [G.TOWNS[0]] };
  };

  // ------------------------------------------------------------ the steps
  const personTown = id => { const o = G.QUEST_GIVERS[id].obj; return o && G.townAt(o.x, o.y, 4); };
  const tileIn = (where, test) => {   // a random tile in those lands that passes
    for (let i = 0; i < 600; i++) {
      const t = pick(where.towns), r = test.far, x = t.cx + G.randInt(-r, r), y = t.cy + G.randInt(-r, r);
      if (!G.townAt(x, y, 2) && where.comps.has(compAt(x, y)) && test.ok(x, y) && fits(x, y, where.g)) return { x, y };
    }
    return null;
  };
  const VIEW = { w: 13, h: 9 };   // tiles shown on a sketch
  const telling = (x, y) => {   // is there enough round about to know the place by?
    let n = 0; const kinds = new Set(), ground = new Set();
    for (let j = y - 4; j <= y + 4; j++) for (let i = x - 6; i <= x + 6; i++) {
      if (i < 0 || j < 0 || i >= G.W || j >= G.H) return false;
      const o = G.objAt[j * G.W + i]; if (o) { n++; kinds.add(o.kind + o.type); } ground.add(G.tiles[j * G.W + i]);
    }
    return n >= 5 && kinds.size + ground.size >= 5;
  };
  const MAKE = {
    place: w => { const t = pick(w.towns), at = pick(Object.keys(stations(t.name))); return { k: 'place', town: t.name, at, v: G.randInt(0, 1) }; },
    person: w => {
      const names = w.towns.map(t => t.name), ids = Object.keys(G.QUEST_GIVERS).filter(id => { const t = personTown(id); return t && names.includes(t.name); });
      return ids.length ? { k: 'person', id: pick(ids), v: G.randInt(0, PERSON.length - 1) } : MAKE.place(w);
    },
    sketch: w => {
      const t = tileIn(w, { far: 34, ok: telling }); if (!t) return MAKE.coords(w);
      return { k: 'sketch', x: t.x, y: t.y, ox: G.randInt(-3, 3), oy: G.randInt(-2, 2) };
    },
    coords: w => { const t = tileIn(w, { far: 75, ok: () => true }); return t ? { k: 'coords', x: t.x, y: t.y } : MAKE.place(w); },
    wear: (w, g) => {
      const t = pick(w.towns), by = {};
      for (const id of wearable(g)) { const s = G.ITEMS[id].slot; (by[s] = by[s] || []).push(id); }
      return { k: 'wear', town: t.name, items: shuffle(Object.keys(by)).slice(0, g === 'hedgerow' ? 2 : 3).map(s => pick(by[s])) };
    },
  };
  // crafted clothing the player could put on now; all of it is also sold at trading posts
  const wearable = g => [...new Set(G.RECIPES.filter(r => {
    const it = G.ITEMS[r.out];
    return it && it.slot && !['weapon', 'ammo'].includes(it.slot) && it.value > 0 && !it.noTrade && !it.questItem && r.lvl <= M.GRADES[g].gear && !G.canEquip(it);
  }).map(r => r.out))];
  const makeStep = (kind, g) => {
    const comps = M.comps(), w = Object.assign(pool(g, comps), { comps });
    return kind === 'riddle' ? MAKE[Math.random() < 0.5 ? 'place' : 'person'](w) : MAKE[kind](w, g);
  };
  M.makeStep = makeStep;
  const family = k => k === 'place' || k === 'person' ? 'riddle' : k;
  const tileOk = s => Number.isInteger(s.x) && Number.isInteger(s.y) && s.x > 0 && s.y > 0 && s.x < G.W && s.y < G.H && fits(s.x, s.y, M.lands()[ownerAt(s.x, s.y)]);
  const valid = s => s.k === 'place' ? !!(stations(s.town)[s.at] && VERSE[s.at][s.v]) : s.k === 'person' ? !!(G.QUEST_GIVERS[s.id] && personTown(s.id) && PERSON[s.v])
    : s.k === 'sketch' ? Number.isInteger(s.ox) && Number.isInteger(s.oy) && tileOk(s) : s.k === 'coords' ? tileOk(s)
      : s.k === 'wear' ? !!stations(s.town).lodestone && Array.isArray(s.items) && s.items.length > 0 && s.items.every(id => G.ITEMS[id] && G.ITEMS[id].slot) : false;
  const checked = new WeakSet();
  M.state = g => {   // a map's steps, drawn up the first time it is read
    let h = held()[g];
    if (!h) {
      const n = G.randInt(...M.GRADES[g].steps), kinds = shuffle(['riddle', 'sketch', 'coords', 'wear']);
      h = held()[g] = { at: 0, steps: Array.from({ length: n }, (_, i) => makeStep(kinds[i % 4], g)) };
      checked.add(h);
    } else if (!checked.has(h)) {   // from a save: the world may have changed since, so a step that no longer works is replaced
      h.steps = h.steps.map(s => valid(s) ? s : makeStep(['riddle', 'sketch', 'coords', 'wear'].includes(family(s.k)) ? family(s.k) : 'riddle', g));
      checked.add(h);
    }
    return h;
  };
  M.step = g => { const h = M.state(g); return h.steps[h.at]; };

  // ------------------------------------------------------------ digging
  const nearAny = (list, r) => list.some(o => G.cheb(G.player, o) <= r && compAt(G.player.x, G.player.y) === landOf(o));
  M.wearing = s => s.items.map(id => G.player.equip[G.ITEMS[id].slot] === id);
  // is the player standing in the right place (for an outfit step, whatever they wear)?
  M.atSpot = g => {
    const p = G.player, s = M.step(g); if (G.afloat()) return false;
    if (s.k === 'place') return nearAny(stations(s.town)[s.at], NEAR.place);
    if (s.k === 'person') return nearAny([G.QUEST_GIVERS[s.id].obj], NEAR.person);
    if (s.k === 'wear') return nearAny(stations(s.town).lodestone, NEAR.wear);
    return G.cheb(p, s) <= NEAR[s.k];
  };
  M.refusal = g => {   // why digging would not finish the step, or ''
    if (!M.carried(g)) return 'You need the map with you.';
    if (G.afloat()) return "You can't dig at sea.";
    if (!M.atSpot(g)) return 'This is not the right spot.';
    const s = M.step(g);
    return s.k === 'wear' && M.wearing(s).includes(false) ? 'The place is right, but your outfit is not.' : '';
  };
  M.ready = () => ORDER.find(g => M.carried(g) && M.atSpot(g));   // a map whose spot this is
  M.dig = g => {
    const why = M.refusal(g); if (why) { G.msg(why); return false; }
    const h = M.state(g), p = G.player; p.path = []; p.action = null; h.at++;
    if (h.at < h.steps.length) { G.msg(`You dig, and find the next piece of the map. Step ${h.at + 1} of ${h.steps.length}.`, 'lvl'); return true; }
    G.invRemove(mapId(g), 1); delete held()[g];
    G.invAdd(chestId(g), 1) || (p.bank[chestId(g)] = (p.bank[chestId(g)] || 0) + 1);
    G.clog.act('map:' + g);
    G.msg(`Your spade strikes wood: you dig up a ${M.GRADES[g].name} chest!`, 'lvl');
    return true;
  };

  // ------------------------------------------------------------ the chest
  M.openChest = g => {
    if (!G.invRemove(chestId(g), 1)) return null;
    const d = M.GRADES[g], p = G.player, got = [], left = M.COSMETICS[g].filter(id => !owns(id));
    const rare = Math.random() < WEAR_CHANCE, coins = G.randInt(...d.coins) * (rare && !left.length ? 2 : 1);   // all four already: double coins instead
    G.invAdd('coins', coins); got.push(['coins', coins]);
    for (const [id, a, b] of shuffle(d.loot.slice()).slice(0, 3)) { const n = G.randInt(a, b); p.bank[id] = (p.bank[id] || 0) + n; got.push([id, n]); }
    if (rare && left.length) {
      const id = pick(left); if (!G.invAdd(id, 1)) p.bank[id] = (p.bank[id] || 0) + 1;
      G.clog.find('map:' + g, id); got.push([id, 1]); G.msg(`The chest holds something rare: ${G.ITEMS[id].name}!`, 'lvl');
    }
    G.dirty.inv = G.dirty.bank = true;
    return got;
  };

  // ------------------------------------------------------------ words
  const VERSE = {
    bank: ['I swallow coins and never spend them,\nI keep your goods and never lend them.\nDig before my counter in {t}.', 'Thick of door and slow to smile,\nI guard the hoards of {t} a while.\nDig where the savers queue.'],
    shop: ['A rope, a pot, a loaf, a pail:\nin {t} the whole of me is for sale.\nDig beside my door.', 'I buy it cheap, I sell it dear,\nand all of {t} still gathers here.\nDig where the shopping is done.'],
    furnace: ['I eat grey stone and spit out bright,\nmy belly red both day and night.\nDig by my heat in {t}.', 'Feed me rock and stand well clear:\nthe bars of {t} are all born here.\nDig before my mouth.'],
    anvil: ['Struck all day, I never cry,\nI only ring, and sparks go by.\nDig beside me in {t}.', 'I have a horn but cannot blow it,\nand every blade in {t} must know it.\nDig where the hammers fall.'],
    range: ['Raw I take and hot I give;\nby me the folk of {t} live.\nDig where supper is made.', 'I hiss, I spit, I brown, I burn,\nand in {t} each fish must take its turn.\nDig beside my flame.'],
    workbench: ['Scarred by saw and stained by hide,\nI hold the work of {t} with pride.\nDig at my side.', 'Four stout legs that never roam,\nin {t} the shavings make my home.\nDig where the planks are cut.'],
    shrine: ['Kneel to me with heavy heart\nand leave in {t} a lighter part.\nDig where the quiet is.', 'No voice have I, yet many speak\nto me in {t} the whole long week.\nDig where the candles stand.'],
    lodestone: ['Rooted deep, I send you far:\none step from me, and there you are.\nDig by the humming stone of {t}.', 'I am the door that has no wall,\nin {t} I stand, and hum for all.\nDig at my foot.'],
    tradepost: ['Strangers meet and never see\nthe hands they trade with, all through me.\nDig by the offers board of {t}.', 'Name your price and walk away:\nin {t} I may sell by end of day.\nDig where the offers hang.'],
    tinkerbench: ['Cog and spring and broken thing,\nI make the ruined relics sing.\nDig beside my vice in {t}.', 'I tick, I click, I come apart;\nin {t} they practise clever art.\nDig where the gears are spilled.'],
  };
  const PERSON = [
    'No wall, no well, no weathered stone:\nseek out a face, and one alone.\nDig at the feet of {n}.',
    'The ink has run, the paper is torn,\nbut still one name is plainly worn:\n{n}. Dig beside them.',
    'I hid it where I stopped to chat,\nand no one thought to look at that.\nDig where {n} stands.',
    'Two boots have stood above it years\nand never guessed what lay so near.\nThe boots belong to {n}.',
  ];
  const landName = (x, y) => { const o = ownerAt(x, y); return o ? G.KINGDOMS[o - 1].name.replace(/^(?=Kingdom)/, 'the ') : G.areaAt(x, y); };
  const compass = (from, x, y) => {
    const a = Math.round(Math.atan2(y - from.cy, x - from.cx) / (Math.PI / 4)) & 7;
    return ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][a];
  };
  M.text = s => {   // { kind, verse, say, hint }
    if (s.k === 'place') { const o = stations(s.town)[s.at][0]; return { kind: 'Riddle', verse: VERSE[s.at][s.v].replace('{t}', s.town), hint: `Somewhere in ${landName(o.x, o.y)}.` }; }
    if (s.k === 'person') { const o = G.QUEST_GIVERS[s.id].obj; return { kind: 'Riddle', verse: PERSON[s.v].replace('{n}', G.QUEST_GIVERS[s.id].name), hint: `Somewhere in ${landName(o.x, o.y)}.` }; }
    if (s.k === 'sketch') { const t = G.nearestTown(s.x, s.y); return { kind: 'Sketch', say: 'Dig where the cross is.', hint: `The back reads: "${compass(t, s.x, s.y)} of ${t.name}", in ${landName(s.x, s.y)}.` }; }
    if (s.k === 'coords') return { kind: 'Coordinates', verse: `X ${s.x}, Y ${s.y}`, say: 'The world map shows these numbers for the place you point at or tap.', hint: `Somewhere in ${landName(s.x, s.y)}.` };
    const l = stations(s.town).lodestone[0];
    return { kind: 'Outfit', say: `Stand by the ${s.town} lodestone wearing:`, hint: `${s.town} is in ${landName(l.x, l.y)}. Clothes can be crafted, or bought at a trading post.` };
  };

  // ------------------------------------------------------------ the windows
  const U = G.ui, $ = s => document.querySelector(s);
  if (!U) return;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const fmt = n => Math.floor(n).toLocaleString('en-US');
  const V = { g: null, html: '', sure: false, drawn: null, got: null };
  const icon = id => `<img src="${G.R.icon(id).url}" alt="" width="32" height="32">`;

  // the real world drawn small, faded to old ink, with a red cross
  M.drawSketch = (cv, s) => {
    const T = 32, c = cv.getContext && cv.getContext('2d'); if (!c) return;
    const x0 = s.x + s.ox - (VIEW.w >> 1), y0 = s.y + s.oy - (VIEW.h >> 1), w = cv.width = VIEW.w * T, h = cv.height = VIEW.h * T;
    c.fillStyle = '#e6d3a0'; c.fillRect(0, 0, w, h);
    c.save(); c.translate(-x0 * T, -y0 * T);
    G.R.drawTerrain(c, x0, y0, x0 + VIEW.w, y0 + VIEW.h); G.R.drawObjectsFor(c, 0, x0 - 2, y0 - 1, x0 + VIEW.w + 1, y0 + VIEW.h + 2);
    c.restore();
    c.globalCompositeOperation = 'color'; c.fillStyle = '#a87c40'; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'screen'; c.fillStyle = '#4a3a20'; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    const v = c.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.6); v.addColorStop(0, 'rgba(90,56,20,0)'); v.addColorStop(1, 'rgba(90,56,20,.55)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
    const px = (s.x - x0 + 0.5) * T, py = (s.y - y0 + 0.5) * T; c.lineCap = 'round';
    for (const [col, lw] of [['rgba(250,235,200,.85)', 11], ['#b3201c', 6]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(px - 11, py - 10); c.lineTo(px + 11, py + 10); c.moveTo(px + 10, py - 11); c.lineTo(px - 10, py + 11); c.stroke(); }
  };

  const mapHtml = g => {
    const h = M.state(g), s = h.steps[h.at], t = M.text(s), why = M.refusal(g);
    const worn = s.k === 'wear' ? M.wearing(s) : null;
    return `<div class="tm"><div class="tm-top"><span>Step ${h.at + 1} of ${h.steps.length}</span><span class="tm-pips" aria-hidden="true">${h.steps.map((_, i) => `<i class="${i < h.at ? 'done' : i === h.at ? 'now' : ''}"></i>`).join('')}</span><span>${t.kind}</span></div>
      <div class="tm-paper">${t.verse ? `<p class="tm-verse ${s.k === 'coords' ? 'big' : ''}">${esc(t.verse)}</p>` : ''}${s.k === 'sketch' ? '<canvas id="tm-sketch" role="img" aria-label="A sketch of a place, with a cross on it"></canvas>' : ''}${t.say ? `<p>${esc(t.say)}</p>` : ''}
      ${worn ? `<ul class="tm-wear">${s.items.map((id, i) => `<li class="${worn[i] ? 'on' : ''}">${icon(id)}<span>${esc(G.ITEMS[id].name)}</span><b>${worn[i] ? '✓ worn' : 'not worn'}</b></li>`).join('')}</ul>` : ''}</div>
      <div class="hint">${esc(t.hint)}</div>
      <button class="tm-dig" data-tm="dig" ${why ? 'disabled' : ''}>⛏️ Dig here</button><div class="tm-why" role="status">${esc(why || 'This is the spot!')}</div>
      <div class="tm-foot"><button data-tm="drop">${V.sure ? 'Tap again to drop the map' : 'Give up'}</button><small>Dropping it ends this map, so another ${M.GRADES[g].name} map can turn up.</small></div></div>`;
  };
  const show = html => { if (html === V.html) return; const b = $('#modal-body'), top = b.scrollTop; V.html = b.innerHTML = html; b.scrollTop = top; b.onclick = click; b.onchange = null; };
  const renderMap = () => {
    const was = V.html, s = M.step(V.g); show(mapHtml(V.g));
    const cv = V.html !== was && s.k === 'sketch' && $('#tm-sketch'); if (cv) M.drawSketch(cv, s);
  };
  M.open = g => {
    if (!M.carried(g)) return;
    Object.assign(V, { g, html: '', sure: false }); U.mode = 'maps'; U.openModal(G.ITEMS[mapId(g)].name); renderMap();
  };
  const chestHtml = () => {
    const g = V.g, d = M.GRADES[g], more = G.invCount(chestId(g));
    if (!V.got) return `<div class="tm tm-chest"><canvas id="tm-box" width="200" height="140" aria-label="A closed chest"></canvas><p>The lid is stiff with old mud.</p><button class="tm-dig" data-tm="open">Open the chest</button></div>`;
    return `<div class="tm tm-chest"><canvas id="tm-box" width="200" height="140" aria-label="An open chest"></canvas><ul class="tm-loot">${V.got.map(([id, n], i) => { const it = G.ITEMS[id];
      return `<li class="${it.cosmetic ? 'rare' : ''}" style="animation-delay:${0.45 + i * 0.3}s">${icon(id)}<span>${esc(it.name)}</span><b>${it.cosmetic ? '✨ New!' : '× ' + fmt(n)}</b></li>`; }).join('')}</ul>
      <div class="hint">Coins are in your pouch and supplies in your bank. ${M.COSMETICS[g].filter(owns).length} of ${M.COSMETICS[g].length} ${d.name} pieces owned.</div>
      <button class="tm-dig" data-tm="${more ? 'next' : 'close'}">${more ? 'Another chest' : 'Done'}</button></div>`;
  };
  const drawChest = now => {   // the lid swings up over the first half second
    const cv = $('#tm-box'), c = cv && cv.getContext && cv.getContext('2d'); if (!c) return;
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const k = !V.got ? 0 : still ? 1 : Math.min(1, (now - V.t) / 500), col = M.GRADES[V.g].c, lid = 34 * (1 - k) + 10 * k, ly = 62 - 30 * k;
    c.clearRect(0, 0, 200, 140);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(100, 124, 70, 9, 0, 0, 7); c.fill();
    if (k > 0) {
      const a = c.createRadialGradient(100, 66, 4, 100, 60, 80); a.addColorStop(0, `rgba(255,226,130,${0.85 * k})`); a.addColorStop(1, 'rgba(255,226,130,0)'); c.fillStyle = a; c.fillRect(0, 0, 200, 140);
      c.fillStyle = '#2a1a0e'; c.fillRect(46, 54, 108, 16);
      for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#e8c14a' : '#c99a2a'; c.beginPath(); c.ellipse(56 + i * 11, 66 - (i % 3) * 3, 8, 5, 0, 0, 7); c.fill(); }
    }
    c.fillStyle = '#6e4424'; c.fillRect(44, 68, 112, 52); c.fillStyle = '#8a5a30'; c.fillRect(44, 68, 112, 24); c.fillStyle = '#5a361c'; c.fillRect(44, 91, 112, 2);
    c.fillStyle = '#9c6a3a'; c.beginPath(); c.moveTo(40, ly + 8); c.lineTo(48, ly + 8 - lid); c.lineTo(152, ly + 8 - lid); c.lineTo(160, ly + 8); c.closePath(); c.fill(); c.fillStyle = '#6e4424'; c.fillRect(40, ly + 4, 120, 5);
    c.fillStyle = col; for (const x of [58, 130]) { c.fillRect(x, 68, 12, 52); c.fillRect(x, ly + 8 - lid, 12, lid); }
    c.fillStyle = '#e0bc4a'; c.fillRect(92, 68, 16, 18); c.fillStyle = '#3a2410'; c.fillRect(98, 74, 4, 7);
  };
  M.openWindow = g => { Object.assign(V, { g, html: '', got: null }); U.mode = 'mapchest'; U.openModal(G.ITEMS[chestId(g)].name); show(chestHtml()); drawChest(0); };
  const digNow = g => {
    U.manual(); if (!M.dig(g)) return;
    if (M.carried(g)) M.open(g); else M.openWindow(g);
  };
  const click = e => {
    const b = e.target.closest('button[data-tm]'); if (!b || (U.mode !== 'maps' && U.mode !== 'mapchest')) return;
    const a = b.dataset.tm, g = V.g, sure = V.sure; V.sure = false;
    if (a === 'dig') digNow(g);
    else if (a === 'drop') { if (!sure) { V.sure = true; renderMap(); } else { const i = G.player.inv.findIndex(x => x && x.id === mapId(g)); U.closeModal(); if (i >= 0) G.dropSlot(i); } }
    else if (a === 'open') { V.got = M.openChest(g); if (!V.got) return U.closeModal(); V.t = performance.now(); show(chestHtml()); }
    else if (a === 'next') M.openWindow(g);
    else if (a === 'close') U.closeModal();
  };
  // the item's own action, for a tap and for the menu: { verb, fn } or null
  M.use = id => { const it = G.ITEMS[id]; return it.tmap ? { verb: 'Read', fn: () => M.open(it.tmap) } : it.mapchest ? { verb: 'Open', fn: () => M.openWindow(it.mapchest) } : null; };

  // "Dig" when tapping your own tile, and a button over the world whenever you stand on the spot
  const optionsAt = U.optionsAt, update = U.update;
  U.optionsAt = (mx, my) => {
    const out = optionsAt(mx, my), g = M.ready(), p = G.player; if (!g) return out;
    const R = G.R, T = 32, tx = Math.floor((mx / R.zoom + R.cam.x) / T), ty = Math.floor((my / R.zoom + R.cam.y) / T);
    if (G.cheb(p, { x: tx, y: ty }) > 1) return out;
    const o = { label: 'Dig', html: `Dig <span class="itm">${M.GRADES[g].name} map</span>`, fn: () => digNow(g) };
    if (tx === p.x && ty === p.y && !out.some(q => /^Attack /.test(q.label))) out.unshift(o); else out.push(o);
    return out;
  };
  let next = 0, btn = null;
  U.update = now => {
    update(now);
    if (U.mode === 'mapchest' && V.got && now - V.t < 700) drawChest(now);
    if (now < next) return; next = now + 250;
    if (U.mode === 'maps') { if (M.carried(V.g)) renderMap(); else U.closeModal(); }
    const g = M.ready();
    if (!btn) { const v = $('#viewport'); if (!v) return; btn = document.createElement('button'); btn.id = 'digbtn'; btn.className = 'hidden'; btn.textContent = '⛏️ Dig'; btn.onclick = () => { const q = M.ready(); if (q) { if (M.refusal(q)) M.open(q); else digNow(q); } }; v.appendChild(btn); }
    btn.classList.toggle('hidden', !g || !!U.mode);
  };
})();
