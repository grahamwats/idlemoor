'use strict';
// ---------------------------------------------------------------------------
// The Farrowmark: the lands across the western sea, for the low-to-middle levels
// (monsters ~24–62, bosses 48–86) — somewhere new to go long before the far
// regions. Monsters, bosses and treasures, the Farrowport slayer master, quest
// givers and quests. The land is built at the end of G.buildWorld.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const I = (id, name, shape, c, o) => item(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));
  const U = o => Object.assign({ unique: true }, o);

  // ------------------------------------------------------------ boss treasures
  I('hogking_tusk', "Hog King's tusk", 'dagger', '#e8dcc0', U({ slot: 'weapon', acc: 36, str: 34, speed: 5, req: { attack: 30 }, value: 15000 }));
  I('hogshide_boots', 'Hogshide boots', 'boots', '#6b4a2f', U({ slot: 'feet', def: 9, acc: 2, str: 2, req: { defence: 30 }, value: 9000 }));
  I('straw_crown', 'Straw crown', 'helm', '#d8c070', U({ slot: 'head', def: 14, macc: 6, racc: 6, req: { defence: 30 }, value: 12000 }));
  I('reapers_sickle', "Reaper's sickle", 'cleaver', '#a8b0b8', U({ slot: 'weapon', acc: 42, str: 40, speed: 6, req: { attack: 35 }, value: 22000 }));
  I('brine_maul', 'Brine maul', 'maul', '#e8f0f0', U({ slot: 'weapon', acc: 40, str: 66, speed: 9, twoHanded: true, req: { attack: 40, strength: 40 }, value: 40000 }));
  I('saltcrust_shield', 'Saltcrust shield', 'shield', '#d8e0e0', U({ slot: 'shield', def: 40, req: { defence: 42 }, value: 35000 }));
  I('sallow_staff', 'Sallow staff', 'staff', '#4a6a3a', U({ slot: 'weapon', magic: true, macc: 38, mdmg: 14, acc: 4, str: 4, speed: 9, req: { magic: 45 }, value: 45000, c2: '#a0e060' }));
  I('hagshroud', "Hag's shroud", 'robe', '#3a4a2a', U({ slot: 'body', def: 24, macc: 14, mdmg: 2, req: { magic: 42 }, value: 32000 }));
  I('tangle_bow', 'Tangleroot bow', 'bow', '#4a6a2a', U({ slot: 'weapon', ranged: true, range: 8, speed: 5, racc: 58, rstr: 8, req: { ranged: 48 }, value: 55000, c2: 'short' }));
  I('panther_cloak', 'Panther cloak', 'cape', '#2a3a1a', U({ slot: 'cape', def: 6, acc: 5, str: 5, racc: 7, macc: 4, req: { defence: 45 }, value: 40000 }));
  I('barrow_blade', 'Barrow blade', 'sword', '#b8c0d0', U({ slot: 'weapon', acc: 60, str: 54, speed: 7, req: { attack: 52 }, value: 70000 }));
  I('wightking_helm', "Wight-king's helm", 'helm', '#8a90a0', U({ slot: 'head', def: 30, acc: 3, str: 3, req: { defence: 52 }, value: 60000 }));
  I('barrow_ring', 'Barrow ring', 'ring', '#8a90a0', U({ slot: 'ring', acc: 4, str: 4, def: 4, racc: 4, macc: 4, value: 50000, c2: '#c0d0ff' }));
  I('smoulder_greatsword', 'Smoulder greatsword', 'greatsword', '#e06020', U({ slot: 'weapon', acc: 64, str: 90, speed: 8, twoHanded: true, req: { attack: 58, strength: 58 }, value: 110000 }));
  I('smoulderplate', 'Smoulderplate body', 'body', '#5a2a1a', U({ slot: 'body', def: 66, str: 2, req: { defence: 58 }, value: 120000 }));
  I('greyfang_tooth', "Greyfang's tooth", 'dagger', '#e8e8f0', U({ slot: 'weapon', acc: 46, str: 42, speed: 5, req: { attack: 38 }, value: 26000 }));
  I('greyfang_cloak', 'Greyfang cloak', 'cape', '#a8a8b0', U({ slot: 'cape', def: 6, acc: 4, str: 4, racc: 2, req: { defence: 35 }, value: 20000 }));
  I('fenwyrm_shield', 'Fenwyrm scale shield', 'shield', '#3a6a2a', U({ slot: 'shield', def: 36, macc: 2, req: { defence: 45 }, value: 38000 }));
  I('fenwyrm_bow', 'Fenwyrm bow', 'bow', '#2a5a22', U({ slot: 'weapon', ranged: true, range: 8, speed: 5, racc: 50, rstr: 6, req: { ranged: 42 }, value: 42000, c2: 'short' }));
  I('baron_cutlass', "Salt Baron's cutlass", 'sword', '#d8e0e0', U({ slot: 'weapon', acc: 54, str: 48, speed: 6, req: { attack: 45 }, value: 50000 }));
  I('baron_coat', "Salt Baron's coat", 'body', '#8a6a3a', U({ slot: 'body', def: 40, racc: 8, acc: 2, str: 2, req: { defence: 45 }, value: 45000 }));
  I('riders_visor', "Grey Rider's visor", 'helm', '#a8b0c0', U({ slot: 'head', def: 34, acc: 3, str: 3, racc: 3, req: { defence: 55 }, value: 75000 }));
  I('riders_greaves', "Grey Rider's greaves", 'legs', '#8a90a0', U({ slot: 'legs', def: 46, str: 2, req: { defence: 55 }, value: 85000 }));
  I('ashwing_shield', 'Ashwing shield', 'shield', '#3a3434', U({ slot: 'shield', def: 54, str: 2, req: { defence: 60 }, value: 130000 }));
  I('drakefire_staff', 'Drakefire staff', 'staff', '#e06020', U({ slot: 'weapon', magic: true, macc: 52, mdmg: 20, acc: 6, str: 6, speed: 9, req: { magic: 60 }, value: 140000, c2: '#ffd060' }));

  // ------------------------------------------------------------ monsters
  const PAL_BOAR = (a, b, c) => ({ '#6b4a2f': a, '#5e4129': b, '#3a2818': c });
  const PAL_GOLEM = (a, b, c, d, e) => ({ '#6e7560': a, '#5a6050': b, '#5f6652': c, '#4f7a3a': d, '#b4ff6a': e });
  const PAL_WOLF = (a, b, c, d, e, f, g) => ({ '#8d8d92': a, '#7d7d82': b, '#6d6d72': c, '#5d5d62': d, '#b8b8bc': e, '#9d9da2': f, '#f0d040': g });
  const PAL_DRAKE = (a, b, c, d, e, f, g) => ({ '#6e1c14': a, '#7e2218': b, '#9e2b1f': c, '#c2452e': d, '#d05238': e, '#d8a060': f, '#e8d8b0': g });
  const RARE = (r, ...ids) => ids.map(id => ({ id, chance: r }));
  const M = (id, o) => { G.MONSTERS[id] = Object.assign({ west: true, respawn: 40 }, o); };
  M('hedgeboar', { name: 'Hedge boar', lvl: 24, hp: 30, att: 22, attBonus: 12, def: 20, defBonus: 12, maxHit: 5, speed: 8, shape: 'boar', size: 1.1,
    pal: PAL_BOAR('#7a5a3a', '#6a4e30', '#3a2a1a'),
    drops: [{ id: 'coins', min: 8, max: 40, chance: 0.6 }, { id: 'raw_meat', chance: 1 }, { id: 'bones', chance: 1 }, { id: 'hide', chance: 0.5 }, { id: 'cabbage_seed', min: 1, max: 3, chance: 0.1 }, ...RARE(1 / 120, 'steel_helm', 'steel_sword')] });
  M('strawman', { name: 'Field scarecrow', lvl: 28, hp: 34, att: 26, attBonus: 14, def: 22, defBonus: 14, maxHit: 6, speed: 7, shape: 'human', c: '#c8a860', size: 1.05,
    drops: [{ id: 'coins', min: 15, max: 60, chance: 0.8 }, { id: 'turnip_seed', min: 1, max: 4, chance: 0.2 }, { id: 'sweetcorn_seed', min: 1, max: 2, chance: 0.1 }, { id: 'brightleaf_seed', chance: 0.06 }, ...RARE(1 / 110, 'steel_body', 'steel_legs')] });
  M('brinewalker', { name: 'Brine golem', lvl: 32, hp: 46, att: 28, attBonus: 16, def: 36, defBonus: 28, maxHit: 6, speed: 10, shape: 'golem', size: 1.2,
    pal: PAL_GOLEM('#d8dcd8', '#c0c8c8', '#ccd2d2', '#8ac8d8', '#e0ffff'),
    drops: [{ id: 'coins', min: 20, max: 70, chance: 0.8 }, { id: 'iron_ore', min: 1, max: 2, chance: 0.4 }, { id: 'coal', chance: 0.3 }, { id: 'tide_rune', min: 5, max: 15, chance: 0.3 }, ...RARE(1 / 110, 'cobalt_shield', 'steel_body')] });
  M('fenlizard', { name: 'Fen lizard', lvl: 34, hp: 42, att: 32, attBonus: 18, def: 28, defBonus: 18, maxHit: 6, speed: 6, aggressive: true, shape: 'drake', size: 0.95,
    pal: PAL_DRAKE('#2a3a1a', '#344a22', '#3e5a2a', '#5a7a3a', '#6a8a44', '#a8b860', '#d0e0a0'),
    drops: [{ id: 'coins', min: 20, max: 70, chance: 0.7 }, { id: 'bones', chance: 1 }, { id: 'brightleaf', chance: 0.12 }, { id: 'newt_scale', chance: 0.04 }, ...RARE(1 / 110, 'cobalt_helm', 'cobalt_sword')] });
  M('greywolf', { name: 'Greyhallow wolf', lvl: 38, hp: 44, att: 36, attBonus: 20, def: 30, defBonus: 20, maxHit: 7, speed: 6, aggressive: true, shape: 'wolf', size: 1.15,
    pal: PAL_WOLF('#a0a4a8', '#90949a', '#80848a', '#70747a', '#d8dce0', '#b8bcc0', '#80c0ff'),
    drops: [{ id: 'raw_meat', chance: 1 }, { id: 'bones', chance: 1 }, { id: 'hide', chance: 0.6 }, { id: 'coins', min: 20, max: 80, chance: 0.5 }, ...RARE(1 / 110, 'cobalt_legs', 'cobalt_body')] });
  M('tanglecat', { name: 'Tangle panther', lvl: 42, hp: 48, att: 40, attBonus: 24, def: 34, defBonus: 22, maxHit: 8, speed: 5, aggressive: true, shape: 'wolf', size: 1.2,
    pal: PAL_WOLF('#2a3a20', '#24321a', '#1e2a16', '#182212', '#4a6a30', '#3a5228', '#f0e040'),
    drops: [{ id: 'raw_meat', chance: 1 }, { id: 'bones', chance: 1 }, { id: 'fox_fur', chance: 0.15 }, { id: 'coins', min: 30, max: 100, chance: 0.6 }, { id: 'emberroot_seed', chance: 0.05 }, ...RARE(1 / 100, 'titanite_helm', 'cobalt_body')] });
  M('fenhag', { name: 'Sallow hag', lvl: 46, hp: 50, att: 42, attBonus: 26, def: 36, defBonus: 26, maxHit: 8, speed: 7, aggressive: true, shape: 'human', c: '#4a6a3a', size: 1,
    drops: [{ id: 'coins', min: 40, max: 120, chance: 0.9 }, { id: 'bones', chance: 1 }, { id: 'brightleaf', chance: 0.15 }, { id: 'emberroot', chance: 0.08 }, { id: 'growth_rune', min: 4, max: 12, chance: 0.3 }, ...RARE(1 / 100, 'titanite_legs', 'titanite_helm')] });
  M('dunebandit', { name: 'Brineflats raider', lvl: 48, hp: 54, att: 46, attBonus: 28, def: 38, defBonus: 28, maxHit: 8, speed: 7, aggressive: true, shape: 'human', c: '#8a6a3a', size: 1,
    drops: [{ id: 'coins', min: 50, max: 160, chance: 1 }, { id: 'bones', chance: 1 }, { id: 'gold_ring', chance: 0.04 }, { id: 'uncut_sapphire', chance: 0.06 }, ...RARE(1 / 100, 'titanite_sword', 'titanite_body')] });
  M('barrowwight', { name: 'Barrow wight', lvl: 54, hp: 60, att: 50, attBonus: 32, def: 46, defBonus: 34, maxHit: 9, speed: 7, aggressive: true, shape: 'human', c: '#a8b0c0', size: 1.05,
    drops: [{ id: 'coins', min: 60, max: 180, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'focus_rune', min: 10, max: 30, chance: 0.3 }, { id: 'silver_bar', chance: 0.05 }, ...RARE(1 / 100, 'titanite_body', 'emberite_helm')] });
  M('smoulderfiend', { name: 'Smoulder fiend', lvl: 60, hp: 70, att: 56, attBonus: 38, def: 52, defBonus: 38, maxHit: 10, speed: 7, aggressive: true, shape: 'golem', size: 1.2,
    pal: PAL_GOLEM('#5a2a1a', '#4a2216', '#52261a', '#e06020', '#ffd060'),
    drops: [{ id: 'coins', min: 80, max: 220, chance: 1 }, { id: 'coal', min: 1, max: 3, chance: 0.5 }, { id: 'ember_rune', min: 8, max: 25, chance: 0.35 }, { id: 'cobalt_ore', chance: 0.2 }, ...RARE(1 / 90, 'emberite_sword', 'emberite_helm')] });
  for (const id of Object.keys(G.MONSTERS)) if (G.MONSTERS[id].west) G.MONSTERS[id].drops = G.MONSTERS[id].drops.filter(d => G.ITEMS[d.id]);

  // bosses: each lives among its kin (placed by G.addBossSpawns)
  const B = (id, o) => M(id, Object.assign({ boss: true, respawn: 200 }, o));
  B('hogking', { name: 'The Hog King', lair: 'hedgeboar', lvl: 48, hp: 220, att: 42, attBonus: 26, def: 38, defBonus: 30, maxHit: 9, speed: 8, shape: 'boar', size: 2, scale: 2,
    pal: PAL_BOAR('#8a6a4a', '#7a5a3a', '#4a3020'),
    drops: [{ id: 'coins', min: 300, max: 800, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'raw_meat', min: 3, max: 6, chance: 1 },
      { id: 'steel_body', chance: 1 / 5 }, { id: 'hogking_tusk', chance: 1 / 14 }, { id: 'hogshide_boots', chance: 1 / 10 }] });
  B('strawlord', { name: 'The Straw Lord', lair: 'strawman', lvl: 56, hp: 260, att: 50, attBonus: 32, def: 44, defBonus: 34, maxHit: 10, speed: 7, aggressive: true, shape: 'human', c: '#e0c060', size: 2, scale: 1.6,
    drops: [{ id: 'coins', min: 500, max: 1200, chance: 1 }, { id: 'sweetcorn_seed', min: 3, max: 8, chance: 1 }, { id: 'pumpkin_seed', min: 1, max: 3, chance: 0.4 },
      { id: 'cobalt_body', chance: 1 / 6 }, { id: 'reapers_sickle', chance: 1 / 15 }, { id: 'straw_crown', chance: 1 / 12 }] });
  B('brinecolossus', { name: 'The Brine Colossus', lair: 'brinewalker', lvl: 62, hp: 320, att: 54, attBonus: 36, def: 64, defBonus: 52, maxHit: 11, speed: 10, shape: 'golem', size: 2, scale: 2,
    pal: PAL_GOLEM('#e8ecec', '#d0d8d8', '#dce2e2', '#60c0e0', '#ffffff'),
    drops: [{ id: 'coins', min: 700, max: 1600, chance: 1 }, { id: 'iron_ore', min: 4, max: 8, chance: 1 }, { id: 'tide_rune', min: 30, max: 80, chance: 0.6 },
      { id: 'cobalt_shield', chance: 1 / 6 }, { id: 'brine_maul', chance: 1 / 16 }, { id: 'saltcrust_shield', chance: 1 / 12 }] });
  B('sallowmother', { name: 'Mother Sallow', lair: 'fenhag', lvl: 66, hp: 330, att: 58, attBonus: 40, def: 52, defBonus: 40, maxHit: 12, speed: 7, aggressive: true, shape: 'human', c: '#2a4a1a', size: 2, scale: 1.6,
    drops: [{ id: 'coins', min: 800, max: 1800, chance: 1 }, { id: 'brightleaf', min: 2, max: 5, chance: 1 }, { id: 'emberroot', min: 1, max: 3, chance: 0.6 }, { id: 'growth_rune', min: 30, max: 80, chance: 0.6 },
      { id: 'titanite_helm', chance: 1 / 6 }, { id: 'sallow_staff', chance: 1 / 16 }, { id: 'hagshroud', chance: 1 / 12 }] });
  B('tanglequeen', { name: 'The Tangle Queen', lair: 'tanglecat', lvl: 70, hp: 340, att: 62, attBonus: 44, def: 54, defBonus: 42, maxHit: 12, speed: 5, aggressive: true, shape: 'wolf', size: 2, scale: 1.9,
    pal: PAL_WOLF('#1a2a12', '#16240e', '#121e0c', '#0e180a', '#3a5a22', '#2a4218', '#ffe040'),
    drops: [{ id: 'coins', min: 900, max: 2000, chance: 1 }, { id: 'raw_meat', min: 3, max: 6, chance: 1 }, { id: 'fox_fur', min: 2, max: 4, chance: 0.6 },
      { id: 'titanite_legs', chance: 1 / 6 }, { id: 'tangle_bow', chance: 1 / 16 }, { id: 'panther_cloak', chance: 1 / 12 }] });
  B('barrowking', { name: 'The Barrow King', lair: 'barrowwight', lvl: 78, hp: 400, att: 70, attBonus: 50, def: 66, defBonus: 52, maxHit: 14, speed: 7, aggressive: true, shape: 'human', c: '#c0c8d8', size: 2, scale: 1.7,
    drops: [{ id: 'coins', min: 1500, max: 3500, chance: 1 }, { id: 'big_bones', min: 2, max: 4, chance: 1 }, { id: 'focus_rune', min: 40, max: 100, chance: 0.6 },
      { id: 'titanite_body', chance: 1 / 6 }, { id: 'barrow_blade', chance: 1 / 16 }, { id: 'wightking_helm', chance: 1 / 12 }, { id: 'barrow_ring', chance: 1 / 20 }] });
  B('smoulderlord', { name: 'The Smoulderlord', lair: 'smoulderfiend', lvl: 86, hp: 460, att: 78, attBonus: 56, def: 72, defBonus: 58, maxHit: 15, speed: 7, aggressive: true, shape: 'golem', size: 2, scale: 2.1,
    pal: PAL_GOLEM('#4a1a0a', '#3a1408', '#42180a', '#ff6020', '#fff080'),
    drops: [{ id: 'coins', min: 2500, max: 5000, chance: 1 }, { id: 'coal', min: 4, max: 8, chance: 1 }, { id: 'ember_rune', min: 50, max: 120, chance: 0.6 },
      { id: 'emberite_helm', chance: 1 / 6 }, { id: 'smoulder_greatsword', chance: 1 / 18 }, { id: 'smoulderplate', chance: 1 / 14 }] });
  // more bosses, for the kin that had none (and a second lair deeper in two of the harder areas)
  B('greyfang', { name: 'Old Greyfang', lair: 'greywolf', lvl: 52, hp: 240, att: 48, attBonus: 30, def: 40, defBonus: 30, maxHit: 10, speed: 5, aggressive: true, shape: 'wolf', size: 2, scale: 1.9,
    pal: PAL_WOLF('#c8c8d0', '#b4b4bc', '#a0a0a8', '#8c8c94', '#ececf4', '#d8d8e0', '#80d0ff'),
    drops: [{ id: 'coins', min: 400, max: 1000, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'raw_meat', min: 3, max: 6, chance: 1 }, { id: 'fox_fur', min: 1, max: 3, chance: 0.5 },
      { id: 'cobalt_helm', chance: 1 / 6 }, { id: 'greyfang_tooth', chance: 1 / 14 }, { id: 'greyfang_cloak', chance: 1 / 10 }] });
  B('fenwyrm', { name: 'The Fen Wyrm', lair: 'fenlizard', lvl: 60, hp: 300, att: 54, attBonus: 36, def: 48, defBonus: 38, maxHit: 11, speed: 6, aggressive: true, shape: 'drake', size: 2, scale: 1.9,
    pal: PAL_DRAKE('#1a3a1a', '#224a22', '#2c5a2a', '#4a7a3a', '#5a8a44', '#b8c860', '#e8f0a0'),
    drops: [{ id: 'coins', min: 600, max: 1500, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'brightleaf', min: 1, max: 3, chance: 0.6 }, { id: 'growth_rune', min: 20, max: 60, chance: 0.6 },
      { id: 'cobalt_legs', chance: 1 / 6 }, { id: 'fenwyrm_shield', chance: 1 / 12 }, { id: 'fenwyrm_bow', chance: 1 / 15 }] });
  B('saltbaron', { name: 'The Salt Baron', lair: 'dunebandit', lvl: 64, hp: 320, att: 58, attBonus: 40, def: 50, defBonus: 40, maxHit: 12, speed: 6, aggressive: true, shape: 'human', c: '#a87a3a', size: 2, scale: 1.6,
    drops: [{ id: 'coins', min: 1200, max: 2800, chance: 1 }, { id: 'bones', chance: 1 }, { id: 'gold_ring', chance: 0.3 }, { id: 'uncut_sapphire', min: 1, max: 3, chance: 0.4 }, { id: 'uncut_emerald', chance: 0.2 },
      { id: 'titanite_sword', chance: 1 / 6 }, { id: 'baron_cutlass', chance: 1 / 15 }, { id: 'baron_coat', chance: 1 / 12 }] });
  B('greyrider', { name: 'The Grey Rider', lair: 'barrowwight', lairIndex: 2, lvl: 82, hp: 430, att: 74, attBonus: 54, def: 70, defBonus: 56, maxHit: 15, speed: 6, aggressive: true, shape: 'human', c: '#8a90a0', size: 2, scale: 1.8,
    drops: [{ id: 'coins', min: 2000, max: 4500, chance: 1 }, { id: 'big_bones', min: 2, max: 4, chance: 1 }, { id: 'focus_rune', min: 50, max: 120, chance: 0.6 }, { id: 'gold_bar', min: 2, max: 5, chance: 0.4 },
      { id: 'emberite_helm', chance: 1 / 6 }, { id: 'riders_visor', chance: 1 / 12 }, { id: 'riders_greaves', chance: 1 / 14 }] });
  B('ashendrake', { name: 'The Ashen Drake', lair: 'smoulderfiend', lairIndex: 2, lvl: 92, hp: 540, att: 84, attBonus: 62, def: 78, defBonus: 62, maxHit: 17, speed: 6, aggressive: true, shape: 'drake', size: 2, scale: 2.2,
    pal: PAL_DRAKE('#2a2424', '#3a3030', '#4a3c3a', '#6a4a40', '#7a5448', '#ff8030', '#ffe080'),
    drops: [{ id: 'coins', min: 3000, max: 6000, chance: 1 }, { id: 'big_bones', min: 2, max: 4, chance: 1 }, { id: 'ember_rune', min: 60, max: 150, chance: 0.6 }, { id: 'coal', min: 5, max: 10, chance: 0.6 },
      { id: 'emberite_body', chance: 1 / 6 }, { id: 'ashwing_shield', chance: 1 / 14 }, { id: 'drakefire_staff', chance: 1 / 16 }] });
  for (const id of ['greyfang', 'fenwyrm', 'saltbaron', 'greyrider', 'ashendrake']) G.MONSTERS[id].drops = G.MONSTERS[id].drops.filter(d => G.ITEMS[d.id]);
  // [type, danger the area should have, biomes] — read by the world builder
  G.WEST_MON = [
    ['hedgeboar', 0.22, 'temperate'], ['strawman', 0.28, 'temperate'], ['brinewalker', 0.3, 'desert'], ['fenlizard', 0.34, 'swamp'],
    ['greywolf', 0.38, 'snow'], ['tanglecat', 0.42, 'jungle'], ['fenhag', 0.46, 'swamp'], ['dunebandit', 0.48, 'desert'],
    ['barrowwight', 0.54, 'temperate snow'], ['smoulderfiend', 0.6, 'ash'],
  ];

  // ------------------------------------------------------------ slayer: the Farrowport master hands out Farrowmark tasks
  const prevAssign = G.slayerAssign;
  G.slayerAssign = master => {
    if (!(master && master.west)) return prevAssign(master);
    const p = G.player, cb = G.combatLevel();
    if (cb < 20) {
      G.msg('Huntswoman Bryony shakes her head: "Come back at combat level 20. The Farrowmark eats beginners."', 'bad');
      return prevAssign(master);
    }
    const present = new Set(G.SPAWNS.map(z => z.type));
    let c = Object.keys(G.MONSTERS).filter(k => G.MONSTERS[k].west && !G.MONSTERS[k].boss && present.has(k) && G.MONSTERS[k].lvl <= cb * 1.3 + 8);
    if (!c.length) c = ['hedgeboar'];
    const type = c[Math.floor(Math.random() * c.length)], n = G.randInt(15, 30);
    p.slayer = { type, left: n, total: n };
    G.msg(`Farrowmark slayer task: kill ${n} ${G.plural(G.MONSTERS[type].name)}.`, 'lvl');
    return p.slayer;
  };

  // ------------------------------------------------------------ quest givers
  Object.assign(G.QUEST_GIVERS, {
    hesketh:     { name: 'Portreeve Hesketh',    town: 'Farrowport', dx: -4, dy: 3, skin: '#e0b896', hair: '#6a4a2a', body: '#3a5a8a', legs: '#2a2a3a', belt: '#d8c070', weapon: { shape: 'sword', c: '#cfd6dd' } },
    goodwenna:   { name: 'Goodwife Wenna',       town: 'Haymere',    dx: 4,  dy: 3, skin: '#f0c8a0', hair: '#b8803a', body: '#8a6a3a', legs: '#5a4a2a', belt: '#e8c14a' },
    shepcorwin:  { name: 'Shepherd Corwin',      town: 'Greyhallow', dx: -4, dy: 3, skin: '#e8c0a0', hair: '#8a8a8a', body: '#8a8a7a', legs: '#4a4a3a', belt: '#5a3a2a', weapon: { shape: 'staff', c: '#8a6a3a' } },
    greenysolde: { name: 'Ysolde the Green',     town: 'Tangleholt', dx: 4,  dy: 3, skin: '#c89a70', hair: '#2a3a1a', body: '#3a5a2a', legs: '#2a3a1a', belt: '#a0e060', weapon: { shape: 'bow', c: '#6a4a2a' } },
    tobiah:      { name: 'Barrow-keeper Tobiah', town: 'Oldbarrow',  dx: -4, dy: 3, skin: '#d8c0a8', hair: '#d8d8d8', body: '#4a4a5a', legs: '#2a2a3a', belt: '#a8b0c0', weapon: { shape: 'staff', c: '#5a5a6a' } },
    agathe:      { name: 'Herbwife Agathe',      town: 'Sallowmere', dx: 4,  dy: 3, skin: '#d0a888', hair: '#4a3a2a', body: '#4a6a3a', legs: '#3a2a1a', belt: '#c8d860' },
    pellam:      { name: 'Saltwarden Pellam',    town: 'Saltcairn',  dx: -4, dy: 3, skin: '#b88a66', hair: '#3a2a1a', body: '#c8b890', legs: '#5a4a3a', belt: '#8ac8d8', weapon: { shape: 'sword', c: '#cfd6dd' } },
    brannagh:    { name: 'Forgewife Brannagh',   town: 'Emberwick',  dx: 4,  dy: 3, skin: '#9a6a4a', hair: '#a83a1a', body: '#5a3020', legs: '#2a1a14', belt: '#ffa020', weapon: { shape: 'hammer', c: '#8d9196' } },
  });

  // ------------------------------------------------------------ quest rewards
  item('bounty_horn', { name: "Bounty-hunter's horn", value: 25000, questItem: true, slot: 'neck', acc: 6, str: 6, def: 3, racc: 4, macc: 4, icon: { shape: 'amulet', c: '#e8dcc0', c2: '#6a4a2a' } });
  item('ashforged_ring', { name: 'Ashforged ring', value: 60000, questItem: true, slot: 'ring', acc: 6, str: 6, def: 4, racc: 4, macc: 4, icon: { shape: 'ring', c: '#3a3030', c2: '#ff8030' } });
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));
  Q('farrow_compass', 'Farrowmark compass', 'amulet', '#d8c070', { slot: 'neck', acc: 3, str: 3, def: 2, racc: 3, macc: 3, value: 4000, c2: '#3a5a8a' });
  Q('anglers_cap', "Farrowport angler's cap", 'hood', '#3a5a8a', { slot: 'head', def: 6, value: 2000 });
  Q('hogherd_gloves', "Hogherd's gloves", 'gloves', '#6b4a2f', { slot: 'hands', def: 5, acc: 3, str: 3, req: { defence: 25 }, value: 6000 });
  Q('harvest_sash', 'Harvest sash', 'cape', '#d8c070', { slot: 'cape', def: 4, acc: 3, str: 3, racc: 3, macc: 3, value: 8000 });
  Q('shepherds_crook', "Shepherd's crook", 'staff', '#8a6a3a', { slot: 'weapon', magic: true, macc: 24, mdmg: 6, acc: 10, str: 10, speed: 8, req: { magic: 30 }, value: 10000, c2: '#d8dce0' });
  Q('fenwife_ring', "Fenwife's ring", 'ring', '#4a6a3a', { slot: 'ring', macc: 4, def: 2, value: 12000, c2: '#a0e060' });
  Q('saltwarden_boots', "Saltwarden's boots", 'boots', '#c8b890', { slot: 'feet', def: 10, acc: 2, str: 2, racc: 2, req: { defence: 35 }, value: 14000 });
  Q('raider_mask', "Raider's mask", 'hood', '#8a6a3a', { slot: 'head', def: 14, racc: 6, acc: 3, str: 3, req: { defence: 35 }, value: 16000 });
  Q('tanglewood_quiver', 'Tanglewood quiver', 'cape', '#3a5a2a', { slot: 'cape', def: 5, racc: 8, rstr: 2, value: 20000, c2: '#a0e060' });
  Q('barrowkeeper_amulet', "Barrow-keeper's amulet", 'amulet', '#a8b0c0', { slot: 'neck', acc: 5, str: 5, def: 4, macc: 5, value: 30000, c2: '#c0d0ff' });
  Q('emberwick_gauntlets', 'Emberwick gauntlets', 'gloves', '#5a3020', { slot: 'hands', def: 14, acc: 7, str: 8, req: { defence: 50 }, value: 40000 });
  Q('farrow_crown', 'Crown of the Farrowmark', 'helm', '#d8c070', { slot: 'head', def: 36, acc: 5, str: 5, racc: 5, macc: 5, req: { defence: 60 }, value: 150000, c2: '#3a5a8a' });

  // ------------------------------------------------------------ quests
  G.QUESTS.push(
    { id: 'westeringsea', name: 'Across the Westering Sea', giver: 'hesketh', diff: 'Novice', qp: 2, req: { skills: { sailing: 20 } },
      desc: "Sail west from the old kingdoms and you reach the Farrowmark: green fields, grey hills and plenty of trouble. Hesketh runs the port and would like someone to look around.",
      steps: [
        { type: 'visit', town: 'Haymere', text: 'Walk up the farm road to Haymere.' },
        { type: 'talk', npc: 'goodwenna', text: 'Say hello to Goodwife Wenna.' },
        { type: 'visit', town: 'Oldbarrow', text: 'Go south-west to Oldbarrow.' },
        { type: 'talk', npc: 'hesketh', text: 'Report back to Portreeve Hesketh in Farrowport.' },
      ],
      reward: { xp: { sailing: 3000, agility: 2000 }, coins: 2500, items: { farrow_compass: 1 } } },
    { id: 'farrowfish', name: 'Fish for Farrowport', giver: 'hesketh', diff: 'Novice', qp: 1, req: { skills: { fishing: 20, cooking: 20 } },
      desc: "A ship full of hungry settlers has just landed and the harbour kitchen is empty.",
      steps: [
        { type: 'give', items: { shrimp: 10 }, text: 'Bring 10 cooked shrimp.' },
        { type: 'give', items: { trout: 10 }, text: 'Bring 10 cooked trout.' },
      ],
      reward: { xp: { fishing: 2500, cooking: 2500 }, coins: 1500, items: { anglers_cap: 1 } } },
    { id: 'hogking', name: 'The Hog King', giver: 'goodwenna', diff: 'Intermediate', qp: 2, req: { skills: { attack: 30, strength: 30 }, quests: ['westeringsea'] },
      desc: "The hedge boars of the Farrowmark have a king, and he has eaten Wenna's turnips for the last time.",
      steps: [
        { type: 'kill', mon: 'hedgeboar', n: 10, text: 'Drive off 10 hedge boars.' },
        { type: 'kill', mon: 'hogking', n: 1, text: 'Bring down the Hog King.' },
      ],
      reward: { xp: { attack: 6000, strength: 6000 }, coins: 4000, items: { hogherd_gloves: 1 } } },
    { id: 'strawmen', name: 'Straw Men', giver: 'goodwenna', diff: 'Intermediate', qp: 2, req: { skills: { farming: 25, firemaking: 30 }, quests: ['westeringsea'] },
      desc: "Haymere's scarecrows got up one night and walked off into the fields. They're not scaring crows any more; they're scaring farmers.",
      steps: [
        { type: 'kill', mon: 'strawman', n: 8, text: 'Put down 8 field scarecrows.' },
        { type: 'give', items: { oak_logs: 10 }, text: 'Bring 10 oak logs to burn what\'s left of them.' },
        { type: 'give', items: { cabbage: 10 }, text: 'Grow and bring 10 cabbages to replant the field.' },
      ],
      reward: { xp: { farming: 6000, firemaking: 5000 }, coins: 4000, items: { harvest_sash: 1 } } },
    { id: 'greyhallowflock', name: 'The Greyhallow Flock', giver: 'shepcorwin', diff: 'Intermediate', qp: 2, req: { skills: { hunter: 30, cooking: 30, attack: 35 }, quests: ['westeringsea'] },
      desc: "Wolves are taking Corwin's sheep off the high pastures. He needs the pack thinned, and the shepherds need feeding through the winter.",
      steps: [
        { type: 'kill', mon: 'greywolf', n: 10, text: 'Thin out 10 Greyhallow wolves.' },
        { type: 'give', items: { hide: 8 }, text: 'Bring 8 hides for the shepherds\' coats.' },
        { type: 'give', items: { cooked_meat: 10 }, text: 'Bring 10 pieces of cooked meat.' },
      ],
      reward: { xp: { hunter: 7000, cooking: 5000, attack: 6000 }, coins: 5000, items: { shepherds_crook: 1 } } },
    { id: 'sallowmother', name: 'Mother Sallow', giver: 'agathe', diff: 'Experienced', qp: 2, req: { skills: { herblore: 30, attack: 45, magic: 35 }, quests: ['westeringsea'] },
      desc: "The hags of the Sallowfens answer to one old woman in the deepest bog. Agathe wants her gone — and wants her herbs.",
      steps: [
        { type: 'give', items: { brightleaf: 10 }, text: 'Bring 10 brightleaf for Agathe\'s warding salve.' },
        { type: 'kill', mon: 'fenhag', n: 10, text: 'Defeat 10 Sallow hags.' },
        { type: 'kill', mon: 'sallowmother', n: 1, text: 'Defeat Mother Sallow.' },
      ],
      reward: { xp: { herblore: 10000, attack: 10000, magic: 8000 }, coins: 8000, items: { fenwife_ring: 1 } } },
    { id: 'saltandstone', name: 'Salt and Stone', giver: 'pellam', diff: 'Intermediate', qp: 2, req: { skills: { mining: 35, smithing: 30 }, quests: ['westeringsea'] },
      desc: "The salt pans of the Brineflats are crawling with golems made of the stuff. Pellam needs them broken, and iron to rebuild the pans.",
      steps: [
        { type: 'give', items: { iron_bar: 10 }, text: 'Smelt and bring 10 iron bars.' },
        { type: 'kill', mon: 'brinewalker', n: 8, text: 'Break 8 brine golems.' },
        { type: 'kill', mon: 'brinecolossus', n: 1, text: 'Topple the Brine Colossus.' },
      ],
      reward: { xp: { mining: 8000, smithing: 7000, strength: 6000 }, coins: 6000, items: { saltwarden_boots: 1 } } },
    { id: 'brineraiders', name: 'Raiders of the Brineflats', giver: 'pellam', diff: 'Intermediate', qp: 2, req: { skills: { thieving: 30, attack: 40 }, quests: ['westeringsea'] },
      desc: "Raiders rob the salt carts every time they leave Saltcairn. Pellam wants them stopped, and wants Hesketh to know it was his idea.",
      steps: [
        { type: 'kill', mon: 'dunebandit', n: 12, text: 'Defeat 12 Brineflats raiders.' },
        { type: 'talk', npc: 'hesketh', text: 'Tell Portreeve Hesketh in Farrowport the road is clear.' },
      ],
      reward: { xp: { thieving: 7000, attack: 8000 }, coins: 6000, items: { raider_mask: 1 } } },
    { id: 'tanglequeen', name: 'The Tangle Queen', giver: 'greenysolde', diff: 'Experienced', qp: 3, req: { skills: { woodcutting: 40, hunter: 35, ranged: 45 }, quests: ['westeringsea'] },
      desc: "Nobody cuts wood in the Tanglewood without Ysolde's say-so, and right now she won't say so: the panthers are hunting woodcutters.",
      steps: [
        { type: 'give', items: { willow_logs: 15 }, text: 'Bring 15 willow logs for the hunting hides.' },
        { type: 'give', items: { fox_fur: 5 }, text: 'Trap foxes and bring 5 fox furs.' },
        { type: 'kill', mon: 'tanglecat', n: 10, text: 'Hunt 10 tangle panthers.' },
        { type: 'kill', mon: 'tanglequeen', n: 1, text: 'Slay the Tangle Queen.' },
      ],
      reward: { xp: { woodcutting: 10000, hunter: 9000, ranged: 10000 }, coins: 9000, items: { tanglewood_quiver: 1 } } },
    { id: 'barrowking', name: 'The Barrow King', giver: 'tobiah', diff: 'Experienced', qp: 3, req: { skills: { attack: 50, defence: 50, prayer: 35 }, quests: ['westeringsea'] },
      desc: "The old kings of the Farrowmark are buried around Oldbarrow, and lately they have stopped staying buried.",
      steps: [
        { type: 'kill', mon: 'barrowwight', n: 12, text: 'Lay 12 barrow wights back to rest.' },
        { type: 'give', items: { big_bones: 8 }, text: 'Bring 8 big bones to rebury.' },
        { type: 'kill', mon: 'barrowking', n: 1, text: 'Defeat the Barrow King.' },
      ],
      reward: { xp: { attack: 14000, defence: 14000, prayer: 9000 }, coins: 12000, items: { barrowkeeper_amulet: 1 } } },
    { id: 'intothesmoulder', name: 'Into the Smoulder', giver: 'brannagh', diff: 'Experienced', qp: 3, req: { skills: { smithing: 40, firemaking: 40, attack: 55 }, quests: ['westeringsea'] },
      desc: "Emberwick's forges are fed by the Smoulder, and the Smoulder has started feeding back. Brannagh needs fiends cleared and cobalt for the new vents.",
      steps: [
        { type: 'give', items: { cobalt_bar: 8 }, text: 'Smelt and bring 8 cobalt bars.' },
        { type: 'kill', mon: 'smoulderfiend', n: 10, text: 'Quench 10 smoulder fiends.' },
        { type: 'kill', mon: 'smoulderlord', n: 1, text: 'Defeat the Smoulderlord.' },
      ],
      reward: { xp: { smithing: 14000, firemaking: 10000, attack: 14000 }, coins: 14000, items: { emberwick_gauntlets: 1 } } },
    { id: 'farrowcrown', name: 'The Farrowmark Crown', giver: 'hesketh', diff: 'Master', qp: 4,
      req: { skills: { attack: 60, strength: 60, defence: 60, slayer: 40 }, quests: ['hogking', 'sallowmother', 'barrowking', 'intothesmoulder'] },
      desc: "The Farrowmark hasn't had a ruler since the Barrow King. Hesketh thinks it needs one — and that whoever ends the Straw Lord's harvest should wear the crown.",
      steps: [
        { type: 'kill', mon: 'strawlord', n: 1, text: 'End the Straw Lord\'s harvest.' },
        { type: 'talk', npc: 'goodwenna', text: 'Win over Goodwife Wenna of Haymere.' },
        { type: 'talk', npc: 'shepcorwin', text: 'Win over Shepherd Corwin of Greyhallow.' },
        { type: 'talk', npc: 'tobiah', text: 'Ask Barrow-keeper Tobiah for the old crown.' },
        { type: 'talk', npc: 'hesketh', text: 'Be crowned by Portreeve Hesketh in Farrowport.' },
      ],
      reward: { xp: { attack: 25000, strength: 25000, defence: 25000, slayer: 15000 }, coins: 40000, items: { farrow_crown: 1 } } },
    { id: 'huntsbounty', name: "The Huntswoman's Bounty", giver: 'hesketh', diff: 'Experienced', qp: 3,
      req: { skills: { attack: 55, strength: 55, defence: 55, slayer: 35 }, quests: ['greyhallowflock', 'brineraiders'] },
      desc: "Huntswoman Bryony has pinned three bounties to the Farrowport harbour board: a wolf, a wyrm and a bandit lord. Hesketh will pay whoever takes them down.",
      steps: [
        { type: 'kill', mon: 'greyfang', n: 1, text: 'Hunt down Old Greyfang in the Greyhallow Highlands.' },
        { type: 'kill', mon: 'fenwyrm', n: 1, text: 'Slay the Fen Wyrm in the Sallowfens.' },
        { type: 'kill', mon: 'saltbaron', n: 1, text: 'Defeat the Salt Baron on the Brineflats.' },
        { type: 'talk', npc: 'hesketh', text: 'Claim the bounty from Portreeve Hesketh in Farrowport.' },
      ],
      reward: { xp: { attack: 20000, strength: 20000, defence: 20000, slayer: 15000 }, coins: 30000, items: { bounty_horn: 1 } } },
    { id: 'ashandiron', name: 'Ash and Iron', giver: 'brannagh', diff: 'Master', qp: 3,
      req: { skills: { attack: 70, strength: 70, defence: 70, slayer: 50 }, quests: ['barrowking', 'intothesmoulder', 'huntsbounty'] },
      desc: "Forgewife Brannagh wants scale from the Ashen Drake to temper a blade, and Tobiah says the Grey Rider still haunts the barrows. Both need ending.",
      steps: [
        { type: 'kill', mon: 'greyrider', n: 1, text: 'Lay the Grey Rider to rest in the barrows.' },
        { type: 'talk', npc: 'tobiah', text: 'Tell Barrow-keeper Tobiah in Oldbarrow that the Grey Rider is gone.' },
        { type: 'kill', mon: 'ashendrake', n: 1, text: 'Slay the Ashen Drake in the Smoulder.' },
        { type: 'talk', npc: 'brannagh', text: 'Bring the drake\'s scale to Forgewife Brannagh in Emberwick.' },
      ],
      reward: { xp: { attack: 40000, strength: 40000, defence: 40000, slayer: 30000, smithing: 15000 }, coins: 60000, items: { ashforged_ring: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();
