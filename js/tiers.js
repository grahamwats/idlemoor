// Idlemoor — ranged and magic gear in tiers every 10 levels (1, 10, 20 … 90), like the metals.
// Each tier's material comes from a Hunter creature of that level: a hide for ranged gear, a fibre for magic gear.
// Crafting / Fletching levels for a tier run from the tier's level to 9 above it, and the gear is worn at the tier's level.
(function () {
  const G = window.G, item = G.item, recipe = G.recipe;
  const unrecipe = id => { const r = G.RECIPE_BY_ID[id]; if (!r) return; G.RECIPES.splice(G.RECIPES.indexOf(r), 1); delete G.RECIPE_BY_ID[id]; };
  const LV = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90];
  const C = G.CREATURES;

  // ------------------------------------------------------------ hunter: one creature per tier
  // `place` keeps the level the world generator used, so hunting grounds stay where they were
  const relevel = (k, lvl) => { C[k].place = C[k].lvl; C[k].lvl = lvl; };
  relevel('hare', 10); relevel('fox', 20); relevel('sandlizard', 30); relevel('frostowl', 40);
  relevel('embernewt', 50); relevel('salamander', 60); relevel('voidmoth', 70);
  C.stormhawk = { name: 'Storm hawk eyrie', lvl: 80, xp: 380, respawn: 44, biomes: 'snow desert', c: '#6a8ab8', post: true, loot: [] };
  C.starstag  = { name: 'Star stag glade',  lvl: 90, xp: 470, respawn: 50, biomes: 'blight ash', c: '#e8e4ff', post: true, loot: [] };

  // [creature, hide id, hide name, fibre id, fibre name, value, colour, ranged set, magic set]
  const TIERS = [
    ['quail',      'leather',        null,             'quail_down',  'Quail down',  14,  '#a8703a', 'Leather',    'Downweave'],
    ['hare',       'hare_pelt',      null,             'hare_wool',   'Hare wool',   18,  '#b8a080', 'Hareskin',   'Woolen'],
    ['fox',        'fox_fur',        null,             'fox_tuft',    'Fox tuft',    45,  '#d06a2a', 'Foxhide',    'Tuftweave'],
    ['sandlizard', 'lizard_skin',    null,             'dune_silk',   'Dune silk',   80,  '#d8b070', 'Lizardskin', 'Dunesilk'],
    ['frostowl',   'owl_pelt',       'Frost owl pelt', 'owl_plume',   null,          110, '#cfe0ee', 'Frostowl',   'Plumeweave'],
    ['embernewt',  'newt_scale',     null,             'ember_silk',  'Ember silk',  150, '#e05a2a', 'Newtscale',  'Embersilk'],
    ['salamander', 'salamander_hide', null,            'jungle_silk', 'Jungle silk', 210, '#2a9a5a', 'Salamander', 'Junglesilk'],
    ['voidmoth',   'moth_chitin',    'Void chitin',    'moth_dust',   null,          280, '#7a3a9a', 'Voidchitin', 'Duskweave'],
    ['stormhawk',  'stormhawk_hide', 'Storm hawk hide', 'storm_plume', 'Storm plume', 360, '#6a8ab8', 'Stormhawk',  'Stormweave'],
    ['starstag',   'starstag_hide',  'Star stag hide', 'star_silk',   'Star silk',   450, '#e8e4ff', 'Starstag',   'Starsilk'],
  ];
  TIERS.forEach(([cr, hide, hideName, fib, fibName, v, c], i) => {
    if (hideName) item(hide, { name: hideName, value: v, icon: { shape: 'hide', c } });
    if (fibName) item(fib, { name: fibName, value: v, icon: { shape: 'cloth', c } });
    G.ITEMS[fib].icon = { shape: 'cloth', c };
    G.ITEMS[fib].value = v; if (i) G.ITEMS[hide].value = v;
    const d = C[cr];
    const keep = d.loot.filter(l => l[0] === 'feather' || l[0] === 'raw_chicken' || l[0] === 'raw_meat');
    d.loot = (i ? [[hide, 1, 1]] : []).concat([[fib, 1, i ? 1 : 2]], keep);
  });
  G.CREATURE_TIERS = TIERS.map(t => t[0]);

  // logs for bows and staves: the best tree you can chop at the tier's level
  const logFor = L => { let best = 'pine'; for (const k in G.TREES) if (G.TREES[k].lvl <= L && G.TREES[k].lvl >= G.TREES[best].lvl) best = k; return G.TREES[best].log || best + '_logs'; };
  const XP = [14, 22, 32, 44, 58, 74, 92, 112, 134, 158];
  const reqFor = (skill, L) => L > 1 ? { [skill]: L, defence: L } : undefined;

  // ------------------------------------------------------------ ranged armour
  const RPIECES = [
    { key: 'coif',      name: 'coif',      slot: 'head',  n: 1, add: 0, shape: 'coif',   def: [2, 4, 7, 12, 18, 22, 27, 33, 40, 47],   racc: [2, 4, 6, 9, 12, 15, 19, 23, 27, 32] },
    { key: 'vambraces', name: 'vambraces', slot: 'hands', n: 1, add: 2, shape: 'gloves', def: [1, 2, 3, 4, 6, 8, 10, 12, 14, 17],     racc: [2, 4, 6, 8, 11, 14, 17, 20, 24, 28], rstr: [0, 0, 1, 1, 2, 2, 3, 3, 4, 5] },
    { key: 'boots',     name: 'boots',     slot: 'feet',  n: 1, add: 4, shape: 'boots',  def: [1, 2, 4, 6, 9, 11, 13, 15, 18, 21],     racc: [1, 2, 3, 5, 7, 9, 11, 13, 15, 18] },
    { key: 'chaps',     name: 'chaps',     slot: 'legs',  n: 2, add: 6, shape: 'legs',   def: [4, 8, 13, 20, 30, 36, 43, 51, 60, 70],   racc: [3, 5, 8, 12, 16, 20, 25, 30, 35, 41] },
    { key: 'body',      name: 'body',      slot: 'body',  n: 3, add: 9, shape: 'body',   def: [6, 11, 19, 30, 44, 53, 63, 74, 87, 102], racc: [4, 7, 11, 16, 22, 28, 34, 41, 48, 56], rstr: [0, 0, 0, 1, 1, 2, 2, 3, 3, 4] },
  ];
  // ------------------------------------------------------------ magic robes
  const MPIECES = [
    { key: 'hood',        name: 'hood',        slot: 'head',  n: 1, add: 0, shape: 'hood',   def: [1, 2, 4, 6, 9, 11, 14, 17, 20, 24],   macc: [2, 4, 6, 9, 12, 15, 19, 23, 27, 32] },
    { key: 'gloves',      name: 'gloves',      slot: 'hands', n: 1, add: 2, shape: 'gloves', def: [0, 1, 1, 2, 3, 4, 5, 6, 7, 8],        macc: [2, 3, 5, 7, 9, 12, 14, 17, 20, 23], mdmg: [0, 0, 1, 1, 1, 2, 2, 2, 3, 3] },
    { key: 'shoes',       name: 'shoes',       slot: 'feet',  n: 1, add: 4, shape: 'boots',  def: [0, 1, 2, 3, 4, 5, 6, 7, 8, 10],       macc: [1, 2, 3, 5, 7, 9, 11, 13, 15, 18] },
    { key: 'robe_bottom', name: 'robe bottom', slot: 'legs',  n: 2, add: 6, shape: 'skirt',  def: [2, 4, 7, 11, 16, 19, 23, 27, 32, 37],  macc: [3, 5, 8, 12, 16, 20, 25, 30, 35, 41], mdmg: [0, 0, 0, 1, 1, 1, 2, 2, 3, 3] },
    { key: 'robe_top',    name: 'robe top',    slot: 'body',  n: 3, add: 9, shape: 'robe',   def: [3, 6, 10, 15, 22, 27, 32, 38, 45, 52], macc: [4, 7, 11, 16, 22, 28, 34, 41, 48, 56], mdmg: [0, 0, 1, 1, 2, 2, 3, 3, 4, 5] },
  ];
  const STATS = ['def', 'racc', 'rstr', 'macc', 'mdmg'];
  const makePiece = (id, name, P, i, mat, matC, skill, tool) => {
    const o = { name, slot: P.slot, tierIdx: i, tierKind: skill, value: Math.round(G.ITEMS[mat].value * P.n * 2.2) + 10, icon: { shape: P.shape, c: matC } };
    for (const s of STATS) if (P[s] && P[s][i]) o[s] = P[s][i];
    const r = reqFor(skill, LV[i]); if (r) o.req = r;
    const old = G.ITEMS[id];
    if (old) { for (const s of ['acc', 'str', ...STATS, 'req']) delete old[s]; Object.assign(old, o); } else item(id, o);
    unrecipe('craft_' + id);
    recipe({ id: 'craft_' + id, name, station: null, skill: 'crafting', verb: 'Crafting', lvl: Math.min(99, LV[i] + P.add), xp: XP[i] * P.n,
      inputs: { [mat]: P.n }, out: id, tool, ticks: 6 });
  };
  TIERS.forEach(([, hide, , fib, , , c, rset, mset], i) => {
    for (const P of RPIECES) makePiece(rset.toLowerCase() + '_' + P.key, `${rset} ${P.name}`, P, i, hide, c, 'ranged', 'needle');
    for (const P of MPIECES) makePiece(mset.toLowerCase() + '_' + P.key, `${mset} ${P.name}`, P, i, fib, c, 'magic', 'needle');
  });

  // ------------------------------------------------------------ bows (Fletching): short at the tier's level, long 5 above
  const BOWS = [['pine', 'Pine', '#c8a46a'], ['hunters', "Hunter's", '#a8783a'], ['recurve', 'Recurve', '#b8b060'], ['composite', 'Composite', '#c06a30'],
    ['horn', 'Horn', '#e0d8c0'], ['ember', 'Ember', '#e0602a'], ['sylvan', 'Sylvan', '#3a9a4a'], ['dusk', 'Dusk', '#6a3a9a'], ['storm', 'Storm', '#6a8ab8'], ['star', 'Star', '#e8e4ff']];
  const SRACC = [8, 14, 22, 32, 44, 56, 68, 80, 94, 110], LRSTR = [2, 3, 4, 6, 8, 10, 12, 14, 17, 20];
  BOWS.forEach(([k, nm, c], i) => {
    const L = LV[i], log = logFor(L), hide = TIERS[i][1];
    const req = { ranged: L };
    const mk = (long) => {
      const id = k + (long ? '_longbow' : '_shortbow'), name = nm + (long ? ' longbow' : ' shortbow');
      const o = { name, slot: 'weapon', ranged: true, tierIdx: i, tierKind: 'ranged', range: long ? 9 : 7, speed: long ? 8 : 6,
        racc: long ? Math.round(SRACC[i] * 1.15) : SRACC[i], req, value: Math.round(G.ITEMS[hide].value * 2 + G.ITEMS[log].value * (long ? 3 : 2) + 10),
        icon: { shape: 'bow', c, c2: long ? 'long' : undefined } };
      if (long) o.rstr = LRSTR[i];
      if (G.ITEMS[id]) Object.assign(G.ITEMS[id], o); else item(id, o);
      unrecipe('fletch_' + id);
      recipe({ id: 'fletch_' + id, name, station: null, skill: 'fletching', verb: 'Fletching', lvl: Math.min(99, L + (long ? 5 : 0)), xp: XP[i] * (long ? 3 : 2),
        inputs: i ? { [log]: long ? 2 : 1, [hide]: 1 } : { [log]: long ? 2 : 1 }, out: id, tool: 'knife', ticks: 6 });
    };
    mk(false); mk(true);
  });
  // the old wood bows stay usable if you own them, but aren't made any more
  ['oak', 'willow', 'maple', 'yew', 'elder'].forEach(w => ['_shortbow', '_longbow'].forEach(s => { unrecipe('fletch_' + w + s); if (G.ITEMS[w + s]) G.ITEMS[w + s].legacy = true; }));

  // ------------------------------------------------------------ staves (Crafting at a workbench), made 8 levels into the tier
  const STAVES = [['apprentice', 'Apprentice', '#8a6a3e', '#ffd84a'], ['hazel', 'Hazel', '#9a7a4a', '#9ad86a'], ['runed', 'Runed', '#7a6a5a', '#e07ad0'], ['adept', 'Adept', '#c06a30', '#d0283a'],
    ['sage', 'Sage', '#5a7a5a', '#80d0f0'], ['pyre', 'Pyre', '#5a3020', '#ff7a30'], ['master', 'Master', '#7a5aa8', '#e8f4ff'], ['dusk', 'Dusk', '#3a2a4a', '#c040ff'],
    ['tempest', 'Tempest', '#4a5a7a', '#9a9af0'], ['astral', 'Astral', '#2a2a4a', '#fff8d0']];
  const SMACC = [6, 12, 18, 26, 34, 44, 54, 64, 76, 88], SMDMG = [0, 2, 4, 6, 9, 12, 15, 18, 22, 26];
  STAVES.forEach(([k, nm, c, c2], i) => {
    const L = LV[i], id = k + '_staff', name = nm + ' staff', log = logFor(L), fib = TIERS[i][3];
    const o = { name, slot: 'weapon', magic: true, tierIdx: i, tierKind: 'magic', macc: SMACC[i], acc: 2 + i, str: 2 + i, speed: 10,
      value: Math.round(G.ITEMS[fib].value * 3 + G.ITEMS[log].value * 2 + 30), icon: { shape: 'staff', c, c2 } };
    if (SMDMG[i]) o.mdmg = SMDMG[i];
    if (L > 1) o.req = { magic: L };
    if (G.ITEMS[id]) { delete G.ITEMS[id].req; Object.assign(G.ITEMS[id], o); } else item(id, o);
    unrecipe('craft_' + id);
    recipe({ id: 'craft_' + id, name, station: 'workbench', skill: 'crafting', verb: 'Crafting', lvl: Math.min(99, L + 8), xp: XP[i] * 3,
      inputs: { [log]: 1, [fib]: 2 }, out: id, tool: 'knife', ticks: 8 });
  });

  // ------------------------------------------------------------ arrows for all ten metals
  const ARROW_STR = [7, 10, 16, 22, 31, 40, 50, 61, 73, 86], AXP = [20, 38, 60, 85, 112, 140, 170, 205, 240, 280];
  G.TIERS.forEach((t, i) => {
    const a = G.ITEMS[t.key + '_arrows']; if (a) a.rstr = ARROW_STR[i];
    const r = G.RECIPE_BY_ID['fletch_' + t.key + '_arrows']; if (r) { r.lvl = t.lvl; r.xp = AXP[i]; }
  });

  // ------------------------------------------------------------ monster-dropped ranged and magic weapons sit just above their tier
  const set = (id, o) => G.ITEMS[id] && Object.assign(G.ITEMS[id], o);
  set('stalker_bow', { racc: 52, rstr: 4 });
  set('drakeheart_bow', { racc: 78, rstr: 13 });
  set('wyrmheart_bow', { racc: 96, rstr: 18 });
  set('blight_staff', { macc: 48, mdmg: 14 });
  set('cinder_staff', { macc: 62, mdmg: 19 });
  set('hex_staff', { macc: 74, mdmg: 28 });

  // ------------------------------------------------------------ the two new hunting grounds (no random numbers, so the world stays the same)
  // the hardest-to-reach grounds are shared out: every 4th becomes a star stag glade, the ones between storm hawk eyries
  G.addHuntTiers = () => {
    const hard = G.HUNT_GROUNDS.filter(g => g.x < (G.OLD_W || Infinity) && !g.guild).map(g => ({ g, d: G.diffAt(g.x, g.y) })).sort((a, b) => b.d - a.d).slice(0, 12);
    hard.forEach((e, i) => {
      const to = i % 4 === 0 ? 'starstag' : i % 4 === 2 ? 'stormhawk' : null; if (!to) return;
      const from = e.g.type;
      for (const o of G.objects) if (o.kind === 'hunt' && o.type === from && Math.abs(o.x - e.g.x) <= 6 && Math.abs(o.y - e.g.y) <= 6) o.type = to;
      e.g.type = to;
    });
  };
})();
