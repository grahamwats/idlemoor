'use strict';
// ---------------------------------------------------------------------------
// Content for the full skill set: Ranged, Prayer, Magic, Runecraft,
// Construction, Agility, Herblore, Thieving, Crafting, Fletching, Slayer,
// Hunter, Firemaking, Farming and Sailing. All names are Idlemoor originals.
// Loaded after data.js (uses its item() / recipe() helpers).
// ---------------------------------------------------------------------------
(function () {
  const item = G.item, recipe = G.recipe;
  G.SKILLS = ['attack', 'hitpoints', 'mining', 'strength', 'agility', 'smithing', 'defence', 'herblore', 'fishing',
    'ranged', 'thieving', 'cooking', 'prayer', 'crafting', 'firemaking', 'magic', 'fletching', 'woodcutting',
    'runecraft', 'slayer', 'farming', 'construction', 'hunter', 'sailing'];
  Object.assign(G.SKILL_INFO, {
    ranged: { name: 'Ranged', icon: '🏹' }, prayer: { name: 'Prayer', icon: '🙏' }, magic: { name: 'Magic', icon: '✨' },
    runecraft: { name: 'Runecraft', icon: '🌀' }, construction: { name: 'Construction', icon: '🏠' }, agility: { name: 'Agility', icon: '🏃' },
    herblore: { name: 'Herblore', icon: '🌿' }, thieving: { name: 'Thieving', icon: '💰' }, crafting: { name: 'Crafting', icon: '🧵' },
    fletching: { name: 'Fletching', icon: '🪶' }, slayer: { name: 'Slayer', icon: '💀' }, hunter: { name: 'Hunter', icon: '🐾' },
    firemaking: { name: 'Firemaking', icon: '🔥' }, farming: { name: 'Farming', icon: '🌱' }, sailing: { name: 'Sailing', icon: '⛵' },
  });
  G.combatLevel = () => {
    const L = s => G.lvl(s);
    const base = (L('defence') + L('hitpoints') + Math.floor(L('prayer') / 2)) / 4;
    const melee = (L('attack') + L('strength')) * 0.325, rng = Math.floor(L('ranged') * 1.5) * 0.325, mag = Math.floor(L('magic') * 1.5) * 0.325;
    return Math.floor(base + Math.max(melee, rng, mag));
  };

  // ------------------------------------------------------------ tools & basics
  item('knife', { name: 'Knife', tool: 'knife', value: 6, icon: { shape: 'knife', c: '#9aa4ad' } });
  item('chisel', { name: 'Chisel', tool: 'chisel', value: 6, icon: { shape: 'chisel', c: '#9aa4ad' } });
  item('needle', { name: 'Needle', tool: 'needle', value: 4, icon: { shape: 'needle', c: '#c9c9cf' } });
  item('tinderbox', { name: 'Tinderbox', tool: 'tinderbox', value: 4, icon: { shape: 'tinderbox', c: '#8a6a3e' } });
  item('hunter_trap', { name: "Hunter's trap", tool: 'trap', value: 20, icon: { shape: 'trap', c: '#7a5a34' } });
  Object.assign(G.TOOL_NAMES, { knife: 'knife', chisel: 'chisel', needle: 'needle', tinderbox: 'tinderbox', trap: "hunter's trap" });

  // ------------------------------------------------------------ prayer: bones
  item('bones', { name: 'Bones', value: 4, bury: 5, icon: { shape: 'bones', c: '#e8e0cc' } });
  item('big_bones', { name: 'Big bones', value: 15, bury: 15, icon: { shape: 'bones', c: '#d8cfb0', c2: 'big' } });
  item('drake_bones', { name: 'Drake bones', value: 80, bury: 72, icon: { shape: 'bones', c: '#e8b890', c2: 'big' } });

  // ------------------------------------------------------------ crafting materials
  item('hide', { name: 'Animal hide', value: 8, icon: { shape: 'hide', c: '#8a5a3a' } });
  item('leather', { name: 'Leather', value: 14, icon: { shape: 'hide', c: '#b07a40' } });
  item('drake_scale', { name: 'Drake scale', value: 120, icon: { shape: 'hide', c: '#9e2b1f' } });
  const GEMS = [['sapphire', '#3a5ad8', 20, 50, 60], ['emerald', '#2aa850', 27, 68, 110], ['ruby', '#d0283a', 34, 85, 200], ['diamond', '#e8f4ff', 43, 108, 450]];
  for (const [g, c, lvl, xp, v] of GEMS) {
    item('uncut_' + g, { name: 'Uncut ' + g, value: Math.round(v * 0.5), icon: { shape: 'gem', c, c2: 'uncut' } });
    item(g, { name: G.cap(g), value: v, icon: { shape: 'gem', c } });
    recipe({ id: 'cut_' + g, name: G.cap(g), station: null, skill: 'crafting', verb: 'Cutting', lvl, xp, inputs: { ['uncut_' + g]: 1 }, out: g, tool: 'chisel', ticks: 4 });
  }
  // leather armour (ranged armour) + jewellery
  const LEATHER = [
    ['leather_coif', 'Leather coif', 'head', 'leather', 1, 1, 14, 2, 1, 3, 1],
    ['leather_chaps', 'Leather chaps', 'legs', 'leather', 1, 9, 27, 3, 4, 6, 1],
    ['leather_body', 'Leather body', 'body', 'leather', 1, 14, 30, 4, 6, 9, 1],
    ['drakehide_coif', 'Drakehide coif', 'head', 'drake_scale', 1, 60, 186, 10, 8, 10, 40],
    ['drakehide_chaps', 'Drakehide chaps', 'legs', 'drake_scale', 2, 66, 372, 16, 14, 18, 40],
    ['drakehide_body', 'Drakehide body', 'body', 'drake_scale', 3, 72, 558, 22, 20, 28, 40],
  ];
  for (const [id, name, slot, mat, n, lvl, xp, racc, , def, req] of LEATHER) {
    item(id, { name, slot, value: Math.round(G.ITEMS[mat].value * n * 2.2) + 10, racc, def, req: { defence: req, ...(req > 1 ? { ranged: req } : {}) },
      icon: { shape: slot === 'head' ? 'coif' : slot, c: mat === 'leather' ? '#a8703a' : '#9e2b1f' } });
    recipe({ id: 'craft_' + id, name, station: null, skill: 'crafting', verb: 'Crafting', lvl, xp, inputs: { [mat]: n }, out: id, tool: 'needle', ticks: 6 });
  }
  recipe({ id: 'tan_hide', name: 'Leather', station: 'workbench', skill: 'crafting', verb: 'Tanning', lvl: 1, xp: 3, inputs: { hide: 1 }, out: 'leather', ticks: 2 });
  item('gold_ring', { name: 'Gold ring', value: 350, icon: { shape: 'ring', c: '#ecc63a' } });
  item('gold_amulet', { name: 'Gold amulet', value: 380, icon: { shape: 'amulet', c: '#ecc63a' } });
  recipe({ id: 'craft_gold_ring', name: 'Gold ring', station: 'furnace', skill: 'crafting', verb: 'Crafting', lvl: 5, xp: 15, inputs: { gold_bar: 1 }, out: 'gold_ring', ticks: 6 });
  recipe({ id: 'craft_gold_amulet', name: 'Gold amulet', station: 'furnace', skill: 'crafting', verb: 'Crafting', lvl: 8, xp: 30, inputs: { gold_bar: 1 }, out: 'gold_amulet', ticks: 6 });
  for (const [g, c, lvl, xp, v] of GEMS) {
    item(g + '_ring', { name: G.cap(g) + ' ring', value: 350 + v * 3, icon: { shape: 'ring', c: '#ecc63a', c2: c } });
    item(g + '_amulet', { name: G.cap(g) + ' amulet', value: 400 + v * 3, icon: { shape: 'amulet', c: '#ecc63a', c2: c } });
    recipe({ id: 'craft_' + g + '_ring', name: G.cap(g) + ' ring', station: 'furnace', skill: 'crafting', verb: 'Crafting', lvl: lvl + 0, xp: xp + 10, inputs: { gold_bar: 1, [g]: 1 }, out: g + '_ring', ticks: 6 });
    recipe({ id: 'craft_' + g + '_amulet', name: G.cap(g) + ' amulet', station: 'furnace', skill: 'crafting', verb: 'Crafting', lvl: lvl + 4, xp: xp + 20, inputs: { gold_bar: 1, [g]: 1 }, out: g + '_amulet', ticks: 6 });
  }

  // ------------------------------------------------------------ fletching & ranged weapons
  item('arrow_shaft', { name: 'Arrow shaft', stack: true, value: 1, icon: { shape: 'shaft', c: '#b08a58' } });
  recipe({ id: 'fletch_shafts', name: 'Arrow shafts (15)', station: null, skill: 'fletching', verb: 'Fletching', lvl: 1, xp: 5, inputs: { pine_logs: 1 }, out: 'arrow_shaft', outQty: 15, tool: 'knife', ticks: 4 });
  const ARROW_STR = [7, 10, 16, 22, 31];
  G.TIERS.forEach((t, i) => {
    item(t.key + '_tips', { name: t.name + ' arrowtips', stack: true, value: Math.max(1, Math.round(t.barVal / 15)), icon: { shape: 'tips', c: t.c } });
    item(t.key + '_arrows', { name: t.name + ' arrows', stack: true, slot: 'ammo', rstr: ARROW_STR[i], value: Math.max(2, Math.round(t.barVal / 10)), icon: { shape: 'arrow', c: t.c } });
    recipe({ id: 'smith_' + t.key + '_tips', name: t.name + ' arrowtips (15)', station: 'anvil', skill: 'smithing', verb: 'Smithing', lvl: Math.min(99, t.smith + 4), xp: t.barXp, inputs: { [t.key + '_bar']: 1 }, out: t.key + '_tips', outQty: 15, tool: 'hammer', ticks: 8 });
    recipe({ id: 'fletch_' + t.key + '_arrows', name: t.name + ' arrows (15)', station: null, skill: 'fletching', verb: 'Fletching', lvl: [1, 15, 30, 45, 60][i], xp: [20, 38, 75, 112, 150][i],
      inputs: { arrow_shaft: 15, feather: 15, [t.key + '_tips']: 15 }, out: t.key + '_arrows', outQty: 15, ticks: 6 });
  });
  const BOWS = [['pine', 1, 5, 10, 5, 10], ['oak', 5, 20, 25, 17, 25], ['willow', 20, 35, 40, 33, 42], ['maple', 30, 50, 55, 50, 58], ['yew', 40, 65, 70, 68, 75], ['elder', 50, 80, 85, 83, 92]];
  BOWS.forEach(([w, req, sl, ll, sxp, lxp], i) => {
    const log = w + '_logs', c = { pine: '#c8a46a', oak: '#a8783a', willow: '#b8b060', maple: '#c06a30', yew: '#8a4a28', elder: '#7a5aa8' }[w];
    item(w + '_shortbow', { name: G.cap(w) + ' shortbow', slot: 'weapon', ranged: true, range: 7, speed: 6, racc: [8, 14, 20, 29, 47, 62][i], req: { ranged: req }, value: G.ITEMS[log].value * 2 + 10, icon: { shape: 'bow', c } });
    item(w + '_longbow', { name: G.cap(w) + ' longbow', slot: 'weapon', ranged: true, range: 9, speed: 8, racc: [10, 17, 24, 35, 55, 72][i], req: { ranged: req }, value: G.ITEMS[log].value * 3 + 15, icon: { shape: 'bow', c, c2: 'long' } });
    recipe({ id: 'fletch_' + w + '_shortbow', name: G.cap(w) + ' shortbow', station: null, skill: 'fletching', verb: 'Fletching', lvl: sl, xp: sxp * 2, inputs: { [log]: 1 }, out: w + '_shortbow', tool: 'knife', ticks: 6 });
    recipe({ id: 'fletch_' + w + '_longbow', name: G.cap(w) + ' longbow', station: null, skill: 'fletching', verb: 'Fletching', lvl: ll, xp: lxp * 2, inputs: { [log]: 1 }, out: w + '_longbow', tool: 'knife', ticks: 6 });
  });

  // ------------------------------------------------------------ magic: runes, staves, spells
  G.RUNES = {
    spark:  { name: 'Spark rune',  c: '#ffd84a', lvl: 1,  xp: 5 },
    focus:  { name: 'Focus rune',  c: '#e07ad0', lvl: 2,  xp: 5.5 },
    tide:   { name: 'Tide rune',   c: '#3a8ae0', lvl: 5,  xp: 6 },
    stone:  { name: 'Stone rune',  c: '#8a6a40', lvl: 9,  xp: 6.5 },
    ember:  { name: 'Ember rune',  c: '#e0502a', lvl: 14, xp: 7 },
    storm:  { name: 'Storm rune',  c: '#9a9af0', lvl: 35, xp: 8.5 },
    growth: { name: 'Growth rune', c: '#4ac04a', lvl: 44, xp: 9 },
    way:    { name: 'Way rune',    c: '#f0f0f0', lvl: 54, xp: 9.5 },
    void:   { name: 'Void rune',   c: '#5a2a7a', lvl: 65, xp: 10 },
  };
  G.ROCKS.aether = { name: 'Aether rock', lvl: 1, xp: 5, rate: 0.7, respawn: 1, value: 3, c: '#b8a8f0', infinite: true, ore: 'aether_shard' };
  item('aether_shard', { name: 'Aether shard', value: 3, icon: { shape: 'shard', c: '#b8a8f0' } });
  for (const k in G.RUNES) {
    const r = G.RUNES[k];
    item(k + '_rune', { name: r.name, stack: true, value: Math.round(4 + r.lvl * 1.5), icon: { shape: 'rune', c: r.c } });
    recipe({ id: 'rc_' + k, name: r.name, station: 'altar', stationType: k, skill: 'runecraft', verb: 'Binding', lvl: r.lvl, xp: r.xp,
      inputs: { aether_shard: 1 }, out: k + '_rune', multi: true, ticks: 1 });
  }
  item('apprentice_staff', { name: 'Apprentice staff', slot: 'weapon', magic: true, macc: 6, acc: 2, str: 2, speed: 10, value: 40, icon: { shape: 'staff', c: '#8a6a3e', c2: '#ffd84a' } });
  item('adept_staff', { name: 'Adept staff', slot: 'weapon', magic: true, macc: 14, acc: 5, str: 5, speed: 10, req: { magic: 30 }, value: 900, icon: { shape: 'staff', c: '#c06a30', c2: '#d0283a' } });
  item('master_staff', { name: 'Master staff', slot: 'weapon', magic: true, macc: 24, acc: 8, str: 8, speed: 10, req: { magic: 60 }, value: 4000, icon: { shape: 'staff', c: '#7a5aa8', c2: '#e8f4ff' } });
  recipe({ id: 'craft_adept_staff', name: 'Adept staff', station: 'workbench', skill: 'crafting', verb: 'Crafting', lvl: 50, xp: 150, inputs: { maple_logs: 2, ruby: 1 }, out: 'adept_staff', tool: 'knife', ticks: 8 });
  recipe({ id: 'craft_master_staff', name: 'Master staff', station: 'workbench', skill: 'crafting', verb: 'Crafting', lvl: 75, xp: 300, inputs: { elder_logs: 2, diamond: 1 }, out: 'master_staff', tool: 'knife', ticks: 8 });

  const E = ['spark', 'tide', 'stone', 'ember'];
  G.SPELLS = [];
  const spell = s => { G.SPELLS.push(s); return s; };
  [['Strike', 'focus', [1, 5, 9, 13], [2, 4, 6, 8], [5.5, 7.5, 9.5, 11.5]],
   ['Surge', 'storm', [35, 41, 48, 55], [10, 12, 14, 16], [17.5, 22.5, 27.5, 32.5]],
   ['Blast', 'void', [62, 68, 75, 82], [18, 20, 22, 24], [36, 40, 44, 48]]].forEach(([tier, cat, lv, mx, xp], ti) => {
    E.forEach((e, i) => {
      const runes = { [cat + '_rune']: 1 };
      runes['spark_rune'] = (runes['spark_rune'] || 0) + (i === 0 ? 1 + ti : 1 + ti + (i >= 2 ? 1 : 0));
      if (i > 0) runes[e + '_rune'] = (runes[e + '_rune'] || 0) + i + ti;
      spell({ id: e + '_' + tier.toLowerCase(), name: `${G.cap(e)} ${tier}`, type: 'combat', lvl: lv[i], max: mx[i], xp: xp[i], runes, c: G.RUNES[e].c });
    });
  });
  const TELE = [['Idlemoor', 25, 35, { way_rune: 1, spark_rune: 3, tide_rune: 1 }], ['Hollowmere', 31, 41, { way_rune: 1, stone_rune: 3, spark_rune: 1 }],
    ['Brackenford', 37, 48, { way_rune: 1, tide_rune: 3, spark_rune: 2 }], ['Eastmarch', 45, 55, { way_rune: 2, ember_rune: 2, spark_rune: 2 }],
    ['Sunhaven', 51, 61, { way_rune: 2, ember_rune: 3, stone_rune: 2 }], ['Windholt', 58, 68, { way_rune: 2, tide_rune: 4 }],
    ['Westwatch', 64, 74, { way_rune: 2, stone_rune: 4 }], ['Cinderport', 72, 82, { way_rune: 2, ember_rune: 5 }], ['Ravenscar', 80, 90, { way_rune: 3, void_rune: 1, ember_rune: 3 }]];
  for (const [town, lvl, xp, runes] of TELE) spell({ id: 'tele_' + town.toLowerCase(), name: `${town} Teleport`, type: 'teleport', town, lvl, xp, runes });
  spell({ id: 'transmute', name: 'Transmute', type: 'transmute', lvl: 21, xp: 31, runes: { growth_rune: 1, ember_rune: 3 }, rate: 0.6 });
  spell({ id: 'greater_transmute', name: 'Greater Transmute', type: 'transmute', lvl: 55, xp: 65, runes: { growth_rune: 1, ember_rune: 5 }, rate: 1.0 });
  G.SPELL_BY_ID = Object.fromEntries(G.SPELLS.map(s => [s.id, s]));

  // ------------------------------------------------------------ prayer
  G.PRAYERS = [
    ['stoneskin', 'Stoneskin', 1, 3, { def: 1.05 }], ['vigor', 'Vigor', 4, 3, { str: 1.05 }], ['focus', 'Focus', 7, 3, { att: 1.05 }],
    ['hawk_sight', 'Hawk Sight', 8, 3, { rng: 1.05 }], ['inner_fire', 'Inner Fire', 9, 3, { mag: 1.05 }],
    ['ironhide', 'Ironhide', 10, 6, { def: 1.1 }], ['surging_might', 'Surging Might', 13, 6, { str: 1.1 }], ['sharp_mind', 'Sharp Mind', 16, 6, { att: 1.1 }],
    ['rejuvenate', 'Rejuvenate', 22, 2, { regen: 2 }], ['eagle_sight', 'Eagle Sight', 26, 6, { rng: 1.1 }], ['arcane_fire', 'Arcane Fire', 27, 6, { mag: 1.1 }],
    ['steelskin', 'Steelskin', 28, 12, { def: 1.15 }], ['titans_might', "Titan's Might", 31, 12, { str: 1.15 }], ['clear_sight', 'Clear Sight', 34, 12, { att: 1.15 }],
    ['warding', 'Warding', 43, 12, { ward: 0.4 }], ['falcon_sight', 'Falcon Sight', 44, 12, { rng: 1.15 }], ['astral_fire', 'Astral Fire', 45, 12, { mag: 1.15 }],
    ['champion', 'Champion', 60, 24, { att: 1.15, str: 1.18, def: 1.2 }],
  ].map(([id, name, lvl, drain, fx]) => ({ id, name, lvl, drain, fx }));
  G.PRAYER_BY_ID = Object.fromEntries(G.PRAYERS.map(p => [p.id, p]));
  recipe({ id: 'offer_bones', name: 'Offer bones', station: 'shrine', skill: 'prayer', verb: 'Offering', lvl: 1, xp: 5 * 3, inputs: { bones: 1 }, out: null, ticks: 4 });
  recipe({ id: 'offer_big_bones', name: 'Offer big bones', station: 'shrine', skill: 'prayer', verb: 'Offering', lvl: 1, xp: 15 * 3, inputs: { big_bones: 1 }, out: null, ticks: 4 });
  recipe({ id: 'offer_drake_bones', name: 'Offer drake bones', station: 'shrine', skill: 'prayer', verb: 'Offering', lvl: 1, xp: 72 * 3, inputs: { drake_bones: 1 }, out: null, ticks: 4 });

  // ------------------------------------------------------------ farming + herblore
  G.CROPS = {
    turnip:     { name: 'Turnip',     lvl: 1,  grow: 220, plantXp: 8,   harvestXp: 9,   yield: [4, 7], food: 2, value: 3,  c: '#e8e0f0', seedVal: 3 },
    cabbage:    { name: 'Cabbage',    lvl: 7,  grow: 280, plantXp: 10,  harvestXp: 12,  yield: [4, 7], food: 3, value: 5,  c: '#8ac060', seedVal: 6 },
    sweetcorn:  { name: 'Sweetcorn',  lvl: 20, grow: 380, plantXp: 17,  harvestXp: 19,  yield: [4, 8], food: 5, value: 10, c: '#f0d040', seedVal: 14 },
    strawberry: { name: 'Strawberry', lvl: 31, grow: 480, plantXp: 26,  harvestXp: 29,  yield: [4, 8], food: 6, value: 18, c: '#e03a4a', seedVal: 25 },
    pumpkin:    { name: 'Pumpkin',    lvl: 47, grow: 620, plantXp: 48,  harvestXp: 54,  yield: [3, 6], food: 9, value: 40, c: '#e8862a', seedVal: 60 },
    brightleaf: { name: 'Brightleaf', lvl: 9,  grow: 420, plantXp: 11,  harvestXp: 13,  yield: [3, 6], herb: 1, value: 12, c: '#b8e040', seedVal: 15 },
    emberroot:  { name: 'Emberroot',  lvl: 19, grow: 460, plantXp: 18,  harvestXp: 21,  yield: [3, 6], herb: 1, value: 25, c: '#e07030', seedVal: 30 },
    moonpetal:  { name: 'Moonpetal',  lvl: 29, grow: 500, plantXp: 27,  harvestXp: 31,  yield: [3, 6], herb: 1, value: 45, c: '#c0c8f8', seedVal: 55 },
    frostcap:   { name: 'Frostcap',   lvl: 39, grow: 540, plantXp: 38,  harvestXp: 43,  yield: [3, 6], herb: 1, value: 80, c: '#80d0f0', seedVal: 90 },
    duskthorn:  { name: 'Duskthorn',  lvl: 52, grow: 600, plantXp: 56,  harvestXp: 64,  yield: [3, 6], herb: 1, value: 140, c: '#7a3a8a', seedVal: 160 },
    sunblossom: { name: 'Sunblossom', lvl: 66, grow: 680, plantXp: 85,  harvestXp: 98,  yield: [3, 6], herb: 1, value: 260, c: '#f8b830', seedVal: 300 },
  };
  for (const k in G.CROPS) {
    const c = G.CROPS[k];
    item(k + '_seed', { name: c.name + ' seed', stack: true, value: c.seedVal, seed: k, icon: { shape: 'seed', c: c.c } });
    item(k, { name: c.name, value: c.value, food: c.food, icon: { shape: c.herb ? 'herb' : 'crop', c: c.c } });
  }
  item('vial_water', { name: 'Vial of water', value: 4, icon: { shape: 'vial', c: '#6ab0f0' } });
  G.POTIONS = [
    ['keen_draught', 'Keen draught', 'brightleaf', 1, 25, '#4ac0e0', { attack: [3, 0.1] }],
    ['might_draught', 'Might draught', 'emberroot', 12, 50, '#e05a3a', { strength: [3, 0.1] }],
    ['stone_draught', 'Stone draught', 'moonpetal', 25, 75, '#a0a8b8', { defence: [3, 0.1] }],
    ['devotion_draught', 'Devotion draught', 'frostcap', 38, 87, '#40e0c0', { prayer: 'restore' }],
    ['hawkeye_draught', 'Hawkeye draught', 'duskthorn', 50, 112, '#3ac060', { ranged: [4, 0.1] }],
    ['sage_draught', 'Sage draught', 'sunblossom', 65, 142, '#9a6af0', { magic: [4, 0.1] }],
    ['champion_draught', 'Champion draught', 'sunblossom', 78, 175, '#f0c030', { attack: [5, 0.15], strength: [5, 0.15], defence: [5, 0.15] }],
  ];
  for (const [id, name, herb, lvl, xp, c, fx] of G.POTIONS) {
    item(id, { name, value: G.ITEMS[herb].value * 2 + 10, potion: fx, icon: { shape: 'potion', c } });
    const inputs = { vial_water: 1, [herb]: 1 };
    if (id === 'champion_draught') Object.assign(inputs, { duskthorn: 1, emberroot: 1 });
    recipe({ id: 'brew_' + id, name, station: null, skill: 'herblore', verb: 'Brewing', lvl, xp, inputs, out: id, ticks: 4 });
  }

  // ------------------------------------------------------------ construction
  const PLANKS = [['pine', 'Plank', 1, 3], ['oak', 'Oak plank', 15, 6], ['maple', 'Maple plank', 45, 12], ['yew', 'Yew plank', 60, 20], ['elder', 'Elder plank', 75, 30]];
  for (const [w, name, lvl, xp] of PLANKS) {
    const id = w === 'pine' ? 'plank' : w + '_plank';
    item(id, { name, value: G.ITEMS[w + '_logs'].value + 6, icon: { shape: 'plank', c: { pine: '#c8a46a', oak: '#a8783a', maple: '#c06a30', yew: '#8a4a28', elder: '#7a5aa8' }[w] } });
    recipe({ id: 'saw_' + id, name, station: 'workbench', skill: 'construction', verb: 'Sawing', lvl, xp, inputs: { [w + '_logs']: 1 }, out: id, ticks: 3 });
  }
  item('nails', { name: 'Nails', stack: true, value: 2, icon: { shape: 'nails', c: '#8d9196' } });
  recipe({ id: 'smith_nails', name: 'Nails (15)', station: 'anvil', skill: 'smithing', verb: 'Smithing', lvl: 4, xp: 12, inputs: { bronze_bar: 1 }, out: 'nails', outQty: 15, tool: 'hammer', ticks: 8 });
  const FURN = [
    ['wooden_chair', 'Wooden chair', 1, 58, { plank: 2, nails: 2 }, 'chair', '#c8a46a'],
    ['wooden_table', 'Wooden table', 8, 87, { plank: 3, nails: 3 }, 'table', '#c8a46a'],
    ['bookcase', 'Bookcase', 15, 115, { plank: 4, nails: 4 }, 'shelf', '#c8a46a'],
    ['oak_chair', 'Oak chair', 20, 120, { oak_plank: 2 }, 'chair', '#a8783a'],
    ['oak_table', 'Oak table', 27, 180, { oak_plank: 3 }, 'table', '#a8783a'],
    ['oak_wardrobe', 'Oak wardrobe', 35, 240, { oak_plank: 4 }, 'shelf', '#a8783a'],
    ['maple_bed', 'Maple bed', 45, 330, { maple_plank: 4 }, 'table', '#c06a30'],
    ['maple_cabinet', 'Maple cabinet', 52, 420, { maple_plank: 5 }, 'shelf', '#c06a30'],
    ['yew_throne', 'Yew throne', 65, 560, { yew_plank: 4 }, 'chair', '#8a4a28'],
    ['yew_desk', 'Yew desk', 72, 700, { yew_plank: 5 }, 'table', '#8a4a28'],
    ['elder_harp', 'Elder harp', 80, 900, { elder_plank: 4 }, 'shelf', '#7a5aa8'],
    ['elder_throne', 'Elder throne', 88, 1200, { elder_plank: 6 }, 'chair', '#7a5aa8'],
    // pieces for the player's home (home.js), at the levels in between
    ['plank_bed', 'Plank bed', 4, 80, { plank: 3, nails: 2 }, 'bed', '#c8a46a'],
    ['hide_rug', 'Hide rug', 11, 95, { plank: 2, leather: 2 }, 'rug', '#a87a4a'],
    ['candle_stand', 'Candle stand', 18, 110, { plank: 3, bronze_bar: 1 }, 'candle', '#c8a46a'],
    ['potted_fern', 'Potted fern', 23, 140, { oak_plank: 2, nails: 4 }, 'plant', '#a8783a'],
    ['oak_bed', 'Oak bed', 31, 215, { oak_plank: 4, leather: 1 }, 'bed', '#a8783a'],
    ['oak_chest', 'Oak chest', 39, 270, { oak_plank: 4, iron_bar: 1 }, 'chest', '#a8783a'],
    ['maple_lantern', 'Maple lantern', 48, 370, { maple_plank: 4, steel_bar: 1 }, 'candle', '#c06a30'],
    ['maple_planter', 'Maple planter', 56, 455, { maple_plank: 5, nails: 5 }, 'plant', '#c06a30'],
    ['gilded_rug', 'Gilded rug', 61, 500, { yew_plank: 3, leather: 3, gold_bar: 1 }, 'rug', '#8a3a4a'],
    ['yew_bed', 'Yew bed', 68, 620, { yew_plank: 5 }, 'bed', '#8a4a28'],
    ['elder_clock', 'Elder clock', 76, 800, { elder_plank: 4 }, 'clock', '#7a5aa8'],
  ];
  G.FURNITURE = FURN.map(f => f[0]);   // home.js says where each piece can stand
  for (const [id, name, lvl, xp, inputs, shape, c] of FURN) {
    const v = Object.entries(inputs).reduce((a, [k, q]) => a + G.ITEMS[k].value * q, 0);
    item(id, { name, value: Math.round(v * 1.4), icon: { shape, c } });
    recipe({ id: 'build_' + id, name, station: 'workbench', skill: 'construction', verb: 'Building', lvl, xp, inputs, out: id, tool: 'hammer', ticks: 8 });
  }

  // ------------------------------------------------------------ thieving stalls
  G.STALLS = {
    bakery: { name: 'Bakery stall', lvl: 1,  xp: 16,  respawn: 8,  dmg: 1, c: '#c8913f', loot: [['bread', 1, 1, 1]] },
    seed:   { name: 'Seed stall',   lvl: 10, xp: 25,  respawn: 12, dmg: 2, c: '#6ab04a', loot: [['turnip_seed', 1, 3, 4], ['cabbage_seed', 1, 2, 3], ['sweetcorn_seed', 1, 1, 2], ['brightleaf_seed', 1, 1, 2], ['emberroot_seed', 1, 1, 1]] },
    fur:    { name: 'Fur stall',    lvl: 25, xp: 36,  respawn: 15, dmg: 3, c: '#8a5a3a', loot: [['hide', 1, 1, 3], ['fox_fur', 1, 1, 1]] },
    herb:   { name: 'Herb stall',   lvl: 40, xp: 54,  respawn: 18, dmg: 4, c: '#3a8a3a', loot: [['brightleaf', 1, 1, 3], ['emberroot', 1, 1, 3], ['moonpetal', 1, 1, 2], ['frostcap', 1, 1, 1], ['moonpetal_seed', 1, 1, 1]] },
    jewel:  { name: 'Jewel stall',  lvl: 55, xp: 80,  respawn: 25, dmg: 6, c: '#3a5ad8', loot: [['uncut_sapphire', 1, 1, 4], ['uncut_emerald', 1, 1, 3], ['uncut_ruby', 1, 1, 2], ['gold_ring', 1, 1, 2], ['uncut_diamond', 1, 1, 1]] },
    rune:   { name: 'Rune stall',   lvl: 65, xp: 110, respawn: 30, dmg: 8, c: '#9a6af0', loot: [['ember_rune', 5, 15, 3], ['storm_rune', 2, 6, 3], ['growth_rune', 1, 3, 2], ['way_rune', 1, 2, 1], ['void_rune', 1, 1, 1]] },
    // added later: placed by hand in the towns (see the end of G.buildWorld)
    fish:   { name: 'Fish stall',       lvl: 15, xp: 30,  respawn: 12, dmg: 2, c: '#3a8ab8', loot: [['raw_herring', 1, 1, 4], ['raw_trout', 1, 1, 3], ['raw_salmon', 1, 1, 2], ['raw_tuna', 1, 1, 1]] },
    arrow:  { name: "Fletcher's stall", lvl: 22, xp: 34,  respawn: 14, dmg: 3, c: '#a8783a', loot: [['arrow_shaft', 10, 25, 3], ['feather', 10, 20, 3], ['bronze_arrows', 5, 15, 2], ['iron_arrows', 4, 10, 2], ['steel_tips', 3, 8, 1]] },
    silk:   { name: 'Cloth stall',      lvl: 32, xp: 45,  respawn: 16, dmg: 3, c: '#c86aa8', loot: [['quail_down', 1, 3, 3], ['hare_wool', 1, 2, 3], ['fox_tuft', 1, 1, 2], ['dune_silk', 1, 1, 1]] },
    potion: { name: 'Apothecary stall', lvl: 46, xp: 66,  respawn: 20, dmg: 5, c: '#4ab8a8', loot: [['vial_water', 1, 3, 4], ['keen_draught', 1, 1, 3], ['might_draught', 1, 1, 2], ['stone_draught', 1, 1, 1], ['devotion_draught', 1, 1, 1]] },
    exotic: { name: 'Exotic goods stall', lvl: 75, xp: 140, respawn: 34, dmg: 10, c: '#e86a2a', loot: [['drake_scale', 1, 1, 3], ['jungle_silk', 1, 1, 3], ['ember_silk', 1, 1, 2], ['storm_plume', 1, 1, 1], ['moth_chitin', 1, 1, 2]] },
    curio:  { name: 'Curio stall',      lvl: 85, xp: 175, respawn: 40, dmg: 12, c: '#e8c14a', loot: [['uncut_diamond', 1, 1, 3], ['solarite_ore', 1, 2, 3], ['starmetal_ore', 1, 1, 2], ['star_silk', 1, 1, 1], ['diamond_ring', 1, 1, 1]] },
    // pickpocketing: people who stand about town (pick: true). Mostly coins, plus a few pocket oddments
    p_farmer:   { pick: true, who: 'farmer',   name: 'Farmer',   lvl: 1,  xp: 9,   respawn: 5,  dmg: 1,  c: '#6a8a4a', loot: [['coins', 3, 9, 6], ['turnip_seed', 1, 2, 2], ['cabbage_seed', 1, 1, 1]],
      look: { body: '#6a8a4a', legs: '#5a4a3a', hair: '#8a5a2a', belt: '#7a5530', bandana: '#c8a860', weapon: { shape: 'pickaxe', c: '#8d9196' } } },
    p_citizen:  { pick: true, who: 'citizen',  name: 'Citizen',  lvl: 12, xp: 20,  respawn: 6,  dmg: 2,  c: '#4a6a9a', loot: [['coins', 10, 28, 6], ['bread', 1, 1, 1], ['feather', 3, 8, 1]],
      look: { body: '#4a6a9a', legs: '#3a3a4a', hair: '#2a1a10', belt: '#3a2a1a' } },
    p_guard:    { pick: true, who: 'guard',    name: 'Town guard', lvl: 28, xp: 40, respawn: 8, dmg: 4,  c: '#8d9196', loot: [['coins', 25, 70, 6], ['iron_arrows', 3, 8, 1], ['cooked_meat', 1, 1, 1]],
      look: { body: '#7a2a2a', legs: '#3a3a40', hair: '#3a2a1a', belt: '#5a3d22', helm: '#8d9196', weapon: { shape: 'sword', c: '#cfd6dd' }, shield: '#6a5a4a' } },
    p_merchant: { pick: true, who: 'merchant', name: 'Merchant', lvl: 42, xp: 62,  respawn: 9,  dmg: 5,  c: '#e8c14a', loot: [['coins', 50, 140, 6], ['gold_ring', 1, 1, 1], ['uncut_sapphire', 1, 1, 1], ['uncut_emerald', 1, 1, 1]],
      look: { body: '#7a2a4a', legs: '#3a1a2a', hair: '#5a3a1a', belt: '#e8c14a', cape: '#2a4a7a', amulet: '#e8c14a' } },
    p_knight:   { pick: true, who: 'knight',   name: 'Knight',   lvl: 58, xp: 90,  respawn: 10, dmg: 7,  c: '#cfd6dd', loot: [['coins', 110, 260, 6], ['steel_bar', 1, 1, 1], ['swordfish', 1, 1, 1], ['uncut_ruby', 1, 1, 1]],
      look: { body: '#9aa2aa', legs: '#6a7078', hair: '#2a1a10', belt: '#3a5ad8', helm: '#cfd6dd', weapon: { shape: 'sword', c: '#e8eef4' }, shield: '#3a5ad8', cape: '#3a5ad8' } },
    p_noble:    { pick: true, who: 'noble',    name: 'Noble',    lvl: 72, xp: 125, respawn: 11, dmg: 9,  c: '#9a3ad8', loot: [['coins', 220, 520, 6], ['ruby_ring', 1, 1, 1], ['emerald_amulet', 1, 1, 1], ['uncut_diamond', 1, 1, 1]],
      look: { body: '#5a2a7a', legs: '#2a1a3a', hair: '#e0c070', belt: '#e8c14a', cape: '#9a2a3a', amulet: '#e8c14a' } },
    p_mage:     { pick: true, who: 'archmage', name: 'Archmage', lvl: 86, xp: 170, respawn: 12, dmg: 12, c: '#60c8ff', loot: [['coins', 300, 700, 5], ['storm_rune', 10, 25, 2], ['void_rune', 3, 8, 2], ['aether_shard', 10, 30, 1]],
      look: { body: '#2a3a7a', legs: '#1a2a5a', hair: '#e8e8e8', belt: '#60c8ff', hood: '#2a3a7a', weapon: { shape: 'staff', c: '#60c8ff' } } },
  };

  // ------------------------------------------------------------ hunter creatures
  G.CREATURES = {
    quail:      { name: 'Quail nest',       lvl: 1,  xp: 20,  respawn: 10, biomes: 'temperate', c: '#a8885a', loot: [['feather', 5, 10], ['raw_chicken', 1, 1]] },
    hare:       { name: 'Hare burrow',      lvl: 12, xp: 40,  respawn: 14, biomes: 'temperate swamp', c: '#b8a080', loot: [['hare_pelt', 1, 1], ['raw_meat', 1, 1]] },
    fox:        { name: 'Fox den',          lvl: 27, xp: 70,  respawn: 18, biomes: 'temperate swamp jungle', c: '#d06a2a', loot: [['fox_fur', 1, 1]] },
    sandlizard: { name: 'Sand lizard nest', lvl: 40, xp: 105, respawn: 22, biomes: 'desert', c: '#d8b070', loot: [['lizard_skin', 1, 1]] },
    frostowl:   { name: 'Frost owl roost',  lvl: 52, xp: 140, respawn: 26, biomes: 'snow', c: '#e8f0f8', loot: [['owl_plume', 1, 2], ['feather', 10, 20]] },
    embernewt:  { name: 'Ember newt pool',  lvl: 63, xp: 180, respawn: 30, biomes: 'ash', c: '#e05a2a', loot: [['newt_scale', 1, 1]] },
    salamander: { name: 'Salamander nest',  lvl: 75, xp: 230, respawn: 34, biomes: 'jungle', c: '#2a9a5a', loot: [['salamander_hide', 1, 1]] },
    voidmoth:   { name: 'Void moth lure',   lvl: 85, xp: 300, respawn: 40, biomes: 'blight', c: '#7a3a9a', loot: [['moth_dust', 1, 2]] },
  };
  [['hare_pelt', 'Hare pelt', 18, '#b8a080'], ['fox_fur', 'Fox fur', 45, '#d06a2a'], ['lizard_skin', 'Lizard skin', 80, '#d8b070'], ['owl_plume', 'Owl plume', 110, '#e8f0f8'],
   ['newt_scale', 'Newt scale', 150, '#e05a2a'], ['salamander_hide', 'Salamander hide', 210, '#2a9a5a'], ['moth_dust', 'Moth dust', 280, '#7a3a9a']]
    .forEach(([id, name, value, c]) => item(id, { name, value, icon: { shape: id === 'owl_plume' ? 'feather' : id === 'moth_dust' ? 'shard' : 'hide', c } }));

  // ------------------------------------------------------------ agility courses
  G.COURSES = {
    meadow: { name: 'Meadow Run',        lvl: 1,  xp: 60,  lap: 30, dmg: 2, biome: 'temperate' },
    river:  { name: 'Riverside Scramble', lvl: 20, xp: 140, lap: 34, dmg: 3, biome: 'temperate' },
    frost:  { name: 'Frostmark Climb',   lvl: 35, xp: 230, lap: 38, dmg: 5, biome: 'snow' },
    dune:   { name: 'Dune Leap',         lvl: 50, xp: 330, lap: 40, dmg: 7, biome: 'desert' },
    ember:  { name: 'Ember Crags',       lvl: 65, xp: 460, lap: 44, dmg: 9, biome: 'ash' },
    blight: { name: 'Blight Gauntlet',   lvl: 80, xp: 620, lap: 48, dmg: 12, biome: 'blight' },
  };

  // ------------------------------------------------------------ firemaking
  G.FIRE_LOGS = { pine_logs: [1, 40], oak_logs: [15, 60], willow_logs: [30, 90], maple_logs: [45, 135], yew_logs: [60, 202], elder_logs: [75, 300] };

  // ------------------------------------------------------------ drops for the new skills
  const add = (ids, ...drops) => ids.forEach(id => G.MONSTERS[id] && G.MONSTERS[id].drops.push(...drops.map(d => Object.assign({}, d))));
  add(['hen', 'rat', 'bandit', 'marauder'], { id: 'bones', chance: 1 });
  add(['boar', 'wolf', 'mireboar', 'jackal', 'frostwolf', 'stalker', 'blightwolf'], { id: 'bones', chance: 1 }, { id: 'hide', chance: 0.6 });
  add(['golem', 'sandgolem', 'rimegolem', 'cindergolem', 'blightwolf', 'frostwolf', 'stalker'], { id: 'big_bones', chance: 1 });
  add(['drake'], { id: 'drake_bones', chance: 1 }, { id: 'drake_scale', chance: 0.5 });
  add(['rat', 'bandit'], { id: 'turnip_seed', min: 1, max: 3, chance: 0.15 }, { id: 'brightleaf_seed', chance: 0.05 }, { id: 'brightleaf', chance: 0.06 });
  add(['bandit', 'marauder'], { id: 'spark_rune', min: 4, max: 12, chance: 0.2 }, { id: 'focus_rune', min: 2, max: 8, chance: 0.15 }, { id: 'uncut_sapphire', chance: 0.03 });
  add(['golem', 'sandgolem', 'rimegolem'], { id: 'emberroot', chance: 0.08 }, { id: 'moonpetal_seed', chance: 0.04 }, { id: 'uncut_emerald', chance: 0.03 }, { id: 'stone_rune', min: 5, max: 15, chance: 0.15 });
  add(['marauder', 'blightwolf', 'cindergolem', 'drake'], { id: 'storm_rune', min: 2, max: 8, chance: 0.15 }, { id: 'frostcap', chance: 0.06 }, { id: 'duskthorn_seed', chance: 0.03 }, { id: 'uncut_ruby', chance: 0.03 }, { id: 'uncut_diamond', chance: 0.01 });

  // gems turn up while mining
  G.GEM_CHANCE = 1 / 180;
  G.GEM_TABLE = [['uncut_sapphire', 0.55], ['uncut_emerald', 0.27], ['uncut_ruby', 0.13], ['uncut_diamond', 0.05]];

  G.SHOP.push('knife', 'chisel', 'needle', 'tinderbox', 'hunter_trap', 'vial_water', 'turnip_seed', 'cabbage_seed', 'brightleaf_seed',
    'pine_shortbow', 'bronze_arrows', 'apprentice_staff', 'spark_rune', 'focus_rune', 'plank', 'nails');
  // a few fresh-character extras so the new skills can be tried straight away
  G.STARTER_EXTRAS = { inv: [['tinderbox', 1], ['knife', 1]], bank: { bronze_arrows: 50, pine_shortbow: 1, apprentice_staff: 1, spark_rune: 60, focus_rune: 60, turnip_seed: 6, vial_water: 5, chisel: 1, needle: 1, hunter_trap: 1 } };
  G.FOOD_IDS = Object.keys(G.ITEMS).filter(id => G.ITEMS[id].food).sort((a, b) => G.ITEMS[b].food - G.ITEMS[a].food);
})();
