'use strict';
// ---------------------------------------------------------------------------
// The Rimewild: the northern continent, for the high levels (monsters ~82–114,
// bosses 114–148). Its monsters, bosses and their treasures, the Northwatch
// slayer master, quest givers and quests. The land is built in G.buildWorld.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const I = (id, name, shape, c, o) => item(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));
  const U = o => Object.assign({ unique: true }, o);

  // ------------------------------------------------------------ boss treasures
  I('aurora_fang', 'Aurora fang', 'dagger', '#7ae0c0', U({ slot: 'weapon', acc: 132, str: 116, speed: 5, req: { attack: 85 }, value: 700000 }));
  I('alphahide_cape', 'Alphahide cape', 'cape', '#4a6a8a', U({ slot: 'cape', def: 16, acc: 16, str: 16, racc: 16, rstr: 6, macc: 16, mdmg: 6, req: { defence: 80 }, value: 500000 }));
  I('rimetusk_maul', 'Rimetusk maul', 'maul', '#c8d8e8', U({ slot: 'weapon', acc: 96, str: 165, speed: 9, twoHanded: true, req: { attack: 85, strength: 85 }, value: 800000 }));
  I('rimeback_shield', 'Rimeback shield', 'shield', '#6a7a8a', U({ slot: 'shield', def: 90, str: 3, req: { defence: 85 }, value: 500000 }));
  I('crones_staff', "Crone's staff", 'staff', '#4a6a3a', U({ slot: 'weapon', magic: true, macc: 86, mdmg: 38, acc: 10, str: 10, speed: 9, req: { magic: 85 }, value: 800000, c2: '#a8e060' }));
  I('bogweave_hood', 'Bogweave hood', 'hood', '#3a4a2a', U({ slot: 'head', def: 26, macc: 22, mdmg: 6, req: { magic: 85 }, value: 450000 }));
  I('hrimfang_bow', 'Hrimfang bow', 'bow', '#a8d8f0', U({ slot: 'weapon', ranged: true, range: 8, speed: 4, racc: 134, rstr: 22, req: { ranged: 88 }, value: 900000, c2: 'short' }));
  I('fjordscale_body', 'Fjordscale body', 'body', '#6a9ab8', U({ slot: 'body', def: 92, racc: 28, rstr: 4, req: { defence: 85, ranged: 88 }, value: 650000 }));
  I('kilnheart_shield', 'Kilnheart shield', 'shield', '#d8602a', U({ slot: 'shield', def: 98, str: 5, acc: 3, req: { defence: 88 }, value: 700000 }));
  I('kilnforged_greatsword', 'Kilnforged greatsword', 'greatsword', '#e0803a', U({ slot: 'weapon', acc: 120, str: 175, speed: 8, twoHanded: true, req: { attack: 88, strength: 88 }, value: 950000 }));
  I('jarlsbane', 'Jarlsbane', 'sword', '#b8c0d0', U({ slot: 'weapon', acc: 142, str: 132, speed: 6, req: { attack: 90 }, value: 1100000 }));
  I('withered_crown', 'Withered crown', 'helm', '#8a7a5a', U({ slot: 'head', def: 72, acc: 8, str: 8, racc: 8, rstr: 3, macc: 8, mdmg: 3, req: { defence: 90 }, value: 1000000 }));
  I('aurora_shard', 'Aurora shard', 'shard', '#7ae0c0', { value: 1500, stack: true });

  // ------------------------------------------------------------ monsters
  const PAL_BOAR = (a, b, c) => ({ '#6b4a2f': a, '#5e4129': b, '#3a2818': c });
  const PAL_GOLEM = (a, b, c, d, e) => ({ '#6e7560': a, '#5a6050': b, '#5f6652': c, '#4f7a3a': d, '#b4ff6a': e });
  const PAL_WOLF = (a, b, c, d, e, f, g) => ({ '#8d8d92': a, '#7d7d82': b, '#6d6d72': c, '#5d5d62': d, '#b8b8bc': e, '#9d9da2': f, '#f0d040': g });
  const PAL_DRAKE = (a, b, c, d, e, f, g) => ({ '#6e1c14': a, '#7e2218': b, '#9e2b1f': c, '#c2452e': d, '#d05238': e, '#d8a060': f, '#e8d8b0': g });
  const RARE = (r, ...ids) => ids.map(id => ({ id, chance: r }));
  const M = (id, o) => { G.MONSTERS[id] = Object.assign({ north: true, respawn: 45 }, o); };
  M('rimeboar', { name: 'Rimeback boar', lvl: 82, hp: 118, att: 76, attBonus: 52, def: 72, defBonus: 56, maxHit: 13, speed: 8, shape: 'boar', size: 1.4,
    pal: PAL_BOAR('#6a7a8a', '#5a6a7a', '#2a323a'),
    drops: [{ id: 'coins', min: 80, max: 260, chance: 1 }, { id: 'raw_meat', chance: 1 }, { id: 'hide', min: 1, max: 2, chance: 0.6 }, { id: 'pumpkin_seed', chance: 0.05 },
      { id: 'aurora_shard', chance: 0.05 }, ...RARE(1 / 120, 'glacite_helm', 'glacite_body')] });
  M('aurorawolf', { name: 'Aurora wolf', lvl: 86, hp: 124, att: 80, attBonus: 56, def: 72, defBonus: 56, maxHit: 14, speed: 5, aggressive: true, shape: 'wolf', size: 1.25,
    pal: PAL_WOLF('#8ab8c8', '#7aa8b8', '#6a98a8', '#5a8898', '#c8f0f0', '#a8d8e0', '#7ae0c0'),
    drops: [{ id: 'coins', min: 90, max: 280, chance: 0.9 }, { id: 'raw_meat', chance: 0.8 }, { id: 'storm_rune', min: 5, max: 15, chance: 0.25 }, { id: 'owl_plume', chance: 0.1 },
      { id: 'aurora_shard', chance: 0.06 }, ...RARE(1 / 120, 'glacite_sword', 'glacite_helm')] });
  M('boglurker', { name: 'Mossmere lurker', lvl: 90, hp: 132, att: 84, attBonus: 60, def: 78, defBonus: 60, maxHit: 15, speed: 6, aggressive: true, shape: 'drake', size: 1.15,
    pal: PAL_DRAKE('#2a3a1e', '#344a24', '#3e5a2a', '#5a7a3a', '#6a8a44', '#a8b860', '#d8e0a0'),
    drops: [{ id: 'coins', min: 100, max: 320, chance: 1 }, { id: 'drake_scale', chance: 0.15 }, { id: 'growth_rune', min: 10, max: 25, chance: 0.3 }, { id: 'moonpetal', chance: 0.08 }, { id: 'frostcap_seed', chance: 0.04 },
      { id: 'aurora_shard', chance: 0.06 }, ...RARE(1 / 110, 'umbrite_helm', 'glacite_body')] });
  M('rimeraider', { name: 'Rime raider', lvl: 94, hp: 138, att: 88, attBonus: 64, def: 84, defBonus: 64, maxHit: 15, speed: 6, aggressive: true, shape: 'human', c: '#8a9aaa', size: 1.05,
    drops: [{ id: 'coins', min: 150, max: 420, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'glacite_ore', min: 1, max: 3, chance: 0.2 }, { id: 'shark', chance: 0.12 },
      { id: 'aurora_shard', chance: 0.07 }, ...RARE(1 / 100, 'glacite_sword', 'umbrite_sword')] });
  M('basaltgolem', { name: 'Basalt golem', lvl: 98, hp: 158, att: 88, attBonus: 64, def: 96, defBonus: 78, maxHit: 16, speed: 9, shape: 'golem', size: 1.5,
    pal: PAL_GOLEM('#3a3634', '#2e2a28', '#34302e', '#c85a2a', '#ff9a40'),
    drops: [{ id: 'coins', min: 160, max: 450, chance: 0.9 }, { id: 'coal', min: 2, max: 5, chance: 0.6 }, { id: 'umbrite_ore', min: 1, max: 2, chance: 0.2 }, { id: 'ember_rune', min: 15, max: 40, chance: 0.3 },
      { id: 'aurora_shard', chance: 0.07 }, ...RARE(1 / 100, 'umbrite_body', 'umbrite_helm')] });
  M('fjordwyvern', { name: 'Fjord wyvern', lvl: 104, hp: 168, att: 96, attBonus: 72, def: 90, defBonus: 72, maxHit: 17, speed: 8, aggressive: true, shape: 'drake', size: 1.4,
    pal: PAL_DRAKE('#3a5a7a', '#4a6a8a', '#5a7a9a', '#9ac8e8', '#b0d8f0', '#e0f0ff', '#ffffff'),
    drops: [{ id: 'coins', min: 200, max: 550, chance: 1 }, { id: 'drake_bones', chance: 1 }, { id: 'drake_scale', chance: 0.25 }, { id: 'manta_ray', chance: 0.12 },
      { id: 'aurora_shard', chance: 0.08 }, ...RARE(1 / 90, 'umbrite_body', 'solarite_helm')] });
  M('witherwolf', { name: 'Witherwolf', lvl: 106, hp: 166, att: 98, attBonus: 74, def: 90, defBonus: 72, maxHit: 18, speed: 5, aggressive: true, shape: 'wolf', size: 1.3,
    pal: PAL_WOLF('#5a5040', '#4a4234', '#3e3628', '#322a1e', '#8a7a5a', '#6a5e48', '#d0e040'),
    drops: [{ id: 'coins', min: 200, max: 560, chance: 0.9 }, { id: 'raw_meat', chance: 0.8 }, { id: 'void_rune', min: 5, max: 20, chance: 0.3 }, { id: 'moth_dust', chance: 0.12 },
      { id: 'aurora_shard', chance: 0.08 }, ...RARE(1 / 90, 'solarite_helm', 'umbrite_sword')] });
  M('kilnguard', { name: 'Kiln guardian', lvl: 110, hp: 190, att: 100, attBonus: 74, def: 106, defBonus: 88, maxHit: 18, speed: 9, shape: 'golem', size: 1.55,
    pal: PAL_GOLEM('#5a3020', '#4a2618', '#542a1c', '#ff7a2a', '#ffd060'),
    drops: [{ id: 'coins', min: 240, max: 640, chance: 0.9 }, { id: 'coal', min: 3, max: 6, chance: 0.6 }, { id: 'solarite_ore', min: 1, max: 2, chance: 0.2 }, { id: 'ember_rune', min: 20, max: 60, chance: 0.35 },
      { id: 'aurora_shard', chance: 0.09 }, ...RARE(1 / 85, 'solarite_body', 'solarite_sword')] });
  M('witherknight', { name: 'Witherbound knight', lvl: 114, hp: 190, att: 106, attBonus: 80, def: 106, defBonus: 86, maxHit: 19, speed: 6, aggressive: true, shape: 'human', c: '#5a5040', size: 1.1,
    drops: [{ id: 'coins', min: 260, max: 700, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'void_rune', min: 15, max: 40, chance: 0.35 }, { id: 'solarite_bar', chance: 0.1 },
      { id: 'aurora_shard', chance: 0.1 }, ...RARE(1 / 80, 'solarite_body', 'solarite_sword', 'solarite_helm')] });

  // bosses: each lives among its kin (placed by G.addBossSpawns)
  const B = (id, o) => M(id, Object.assign({ boss: true, respawn: 240 }, o));
  B('oldrimeback', { name: 'Old Rimeback', lair: 'rimeboar', lvl: 114, hp: 700, att: 104, attBonus: 82, def: 98, defBonus: 84, maxHit: 23, speed: 8, shape: 'boar', size: 2, scale: 2.1,
    pal: PAL_BOAR('#b8c8d8', '#98a8b8', '#3a4450'),
    drops: [{ id: 'coins', min: 4000, max: 9000, chance: 1 }, { id: 'aurora_shard', min: 3, max: 5, chance: 1 }, { id: 'shark', min: 4, max: 8, chance: 0.6 },
      { id: 'glacite_body', chance: 1 / 6 }, { id: 'rimetusk_maul', chance: 1 / 18 }, { id: 'rimeback_shield', chance: 1 / 15 }] });
  B('auroraalpha', { name: 'The Aurora Alpha', lair: 'aurorawolf', lvl: 120, hp: 760, att: 112, attBonus: 88, def: 100, defBonus: 84, maxHit: 24, speed: 5, aggressive: true, shape: 'wolf', size: 2, scale: 1.9,
    pal: PAL_WOLF('#c0f0f0', '#a0e0e8', '#80c8d8', '#60a8c0', '#f0ffff', '#d0f8ff', '#7affc0'),
    drops: [{ id: 'coins', min: 4500, max: 10000, chance: 1 }, { id: 'aurora_shard', min: 3, max: 6, chance: 1 }, { id: 'storm_rune', min: 50, max: 120, chance: 0.6 },
      { id: 'glacite_helm', chance: 1 / 6 }, { id: 'aurora_fang', chance: 1 / 20 }, { id: 'alphahide_cape', chance: 1 / 16 }] });
  B('mossmerecrone', { name: 'The Mossmere Crone', lair: 'boglurker', lvl: 124, hp: 780, att: 114, attBonus: 90, def: 104, defBonus: 88, maxHit: 25, speed: 7, aggressive: true, shape: 'human', c: '#4a5a3a', size: 2, scale: 1.7,
    drops: [{ id: 'coins', min: 5000, max: 11000, chance: 1 }, { id: 'aurora_shard', min: 3, max: 6, chance: 1 }, { id: 'growth_rune', min: 60, max: 140, chance: 0.6 }, { id: 'moonpetal', min: 3, max: 6, chance: 0.5 },
      { id: 'umbrite_helm', chance: 1 / 6 }, { id: 'crones_staff', chance: 1 / 20 }, { id: 'bogweave_hood', chance: 1 / 16 }] });
  B('hrimfang', { name: 'Hrimfang, Queen of the Fjords', lair: 'fjordwyvern', lvl: 134, hp: 900, att: 124, attBonus: 98, def: 112, defBonus: 94, maxHit: 27, speed: 8, aggressive: true, shape: 'drake', size: 2, scale: 2.1,
    pal: PAL_DRAKE('#1e3a5a', '#2a4a6a', '#3a5a7a', '#a8e0ff', '#c8f0ff', '#ffffff', '#ffffff'),
    drops: [{ id: 'coins', min: 7000, max: 15000, chance: 1 }, { id: 'aurora_shard', min: 4, max: 7, chance: 1 }, { id: 'drake_bones', min: 2, max: 4, chance: 1 }, { id: 'drake_scale', min: 2, max: 5, chance: 0.6 },
      { id: 'umbrite_body', chance: 1 / 6 }, { id: 'hrimfang_bow', chance: 1 / 22 }, { id: 'fjordscale_body', chance: 1 / 18 }] });
  B('livingkiln', { name: 'The Living Kiln', lair: 'kilnguard', lvl: 138, hp: 980, att: 124, attBonus: 98, def: 126, defBonus: 106, maxHit: 28, speed: 9, shape: 'golem', size: 2, scale: 2,
    pal: PAL_GOLEM('#3a1a10', '#2a120a', '#34160c', '#ff8a2a', '#fff080'),
    drops: [{ id: 'coins', min: 8000, max: 16000, chance: 1 }, { id: 'aurora_shard', min: 4, max: 7, chance: 1 }, { id: 'solarite_bar', min: 2, max: 6, chance: 0.6 },
      { id: 'solarite_helm', chance: 1 / 6 }, { id: 'kilnforged_greatsword', chance: 1 / 22 }, { id: 'kilnheart_shield', chance: 1 / 18 }] });
  B('witheredjarl', { name: 'The Withered Jarl', lair: 'witherknight', lvl: 148, hp: 1100, att: 132, attBonus: 106, def: 128, defBonus: 108, maxHit: 30, speed: 6, aggressive: true, shape: 'human', c: '#6a5a40', size: 2, scale: 1.7,
    drops: [{ id: 'coins', min: 12000, max: 26000, chance: 1 }, { id: 'aurora_shard', min: 5, max: 9, chance: 1 }, { id: 'solarite_bar', min: 3, max: 7, chance: 0.6 },
      { id: 'solarite_body', chance: 1 / 5 }, { id: 'jarlsbane', chance: 1 / 24 }, { id: 'withered_crown', chance: 1 / 22 }] });
  // [type, danger the area should have, biomes] — read by the world builder
  G.NORTH_MON = [
    ['rimeboar', 0.62, 'temperate'], ['aurorawolf', 0.66, 'temperate snow'], ['boglurker', 0.7, 'swamp'], ['rimeraider', 0.73, 'snow'],
    ['basaltgolem', 0.76, 'ash'], ['fjordwyvern', 0.82, 'snow'], ['witherwolf', 0.86, 'blight'], ['kilnguard', 0.83, 'ash'], ['witherknight', 0.94, 'blight'],
  ];

  // ------------------------------------------------------------ slayer: the Northwatch master hands out Rimewild tasks
  const prevAssign = G.slayerAssign;
  G.slayerAssign = master => {
    if (!(master && master.north)) return prevAssign(master);
    const p = G.player, cb = G.combatLevel();
    if (G.lvl('slayer') < 55 || cb < 80) {
      G.msg('Warden Skarde shakes her head: "Slayer 55 and combat level 80, then come back."', 'bad');
      return prevAssign(master);
    }
    const present = new Set(G.SPAWNS.map(z => z.type));
    let c = Object.keys(G.MONSTERS).filter(k => G.MONSTERS[k].north && !G.MONSTERS[k].boss && present.has(k) && G.MONSTERS[k].lvl <= cb * 1.3 + 8);
    if (!c.length) c = ['rimeboar'];
    const type = c[Math.floor(Math.random() * c.length)], n = G.randInt(20, 40);
    p.slayer = { type, left: n, total: n, isle: true };   // (isle: the bigger, double-XP kind of task)
    G.msg(`Rimewild slayer task: kill ${n} ${G.plural(G.MONSTERS[type].name)}. (These tasks give double Slayer XP.)`, 'lvl');
    return p.slayer;
  };

  // ------------------------------------------------------------ quest givers
  Object.assign(G.QUEST_GIVERS, {
    halla:  { name: 'Harbourmistress Halla', town: 'Northwatch',  dx: -4, dy: 3, skin: '#e8c8a8', hair: '#d8c8a0', body: '#3a4a6a', legs: '#2a2a3a', belt: '#7ae0c0', weapon: { shape: 'sword', c: '#cfd6dd' } },
    aurek:  { name: 'Lamplighter Aurek',     town: 'Lumenfall',   dx: 4,  dy: 3, skin: '#d8a880', hair: '#5a3a1a', body: '#5a6a3a', legs: '#3a3a2a', belt: '#e8c14a' },
    brynja: { name: 'Brynja Coldhand',       town: 'Rimehold',    dx: -4, dy: 3, skin: '#f0d0b8', hair: '#c8482e', body: '#4a4a52', legs: '#2a2a30', belt: '#a8e0f0', weapon: { shape: 'hammer', c: '#8d9196' } },
    tove:   { name: 'Woodwarden Tove',       town: 'Pinecrest',   dx: 4,  dy: 3, skin: '#c89a76', hair: '#3a2a1a', body: '#3a5a2a', legs: '#2a3a1e', belt: '#8a6a3a', weapon: { shape: 'axe', c: '#8d9196' } },
    iskra:  { name: 'Skywatcher Iskra',      town: 'Hoarspire',   dx: -4, dy: 3, skin: '#f0e0d0', hair: '#f0f0f0', body: '#2a3a5a', legs: '#1a2030', belt: '#7ae0c0', weapon: { shape: 'staff', c: '#a8e0f0' } },
    magnar: { name: 'Kilnmaster Magnar',     town: 'Kilnmouth',   dx: 4,  dy: 3, skin: '#8a5a3a', hair: '#1a1a1a', body: '#5a3020', legs: '#2a1a14', belt: '#ffb030', weapon: { shape: 'hammer', c: '#8d9196' } },
    nessa:  { name: 'Bogwife Nessa',         town: 'Mossmere',    dx: -4, dy: 3, skin: '#b8a080', hair: '#5a6a3a', body: '#4a5a3a', legs: '#2a3020', belt: '#a8e060', weapon: { shape: 'staff', c: '#5a4a2a' } },
    edric:  { name: 'Last Thane Edric',      town: 'Witherstead', dx: 4,  dy: 3, skin: '#d0b8a8', hair: '#8a8a8a', body: '#5a5040', legs: '#2a2620', belt: '#e8c14a', helm: '#6a6a72', weapon: { shape: 'sword', c: '#b8c0d0' } },
  });

  // ------------------------------------------------------------ quest rewards
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));
  Q('aurora_pendant', 'Aurora pendant', 'amulet', '#7ae0c0', { slot: 'neck', acc: 10, str: 10, def: 6, racc: 10, macc: 10, value: 90000, c2: '#2a3a5a' });
  Q('lamplighters_gloves', "Lamplighter's gloves", 'gloves', '#5a6a3a', { slot: 'hands', def: 18, acc: 9, str: 9, req: { defence: 70 }, value: 90000 });
  Q('aurora_coif', 'Aurora coif', 'coif', '#8ab8c8', { slot: 'head', def: 24, racc: 18, rstr: 3, req: { ranged: 75 }, value: 160000 });
  Q('coldforged_helm', 'Coldforged helm', 'helm', '#a8e0f0', { slot: 'head', def: 62, acc: 3, str: 3, req: { defence: 80 }, value: 180000 });
  Q('woodwardens_cloak', "Woodwarden's cloak", 'cape', '#3a5a2a', { slot: 'cape', def: 12, acc: 10, str: 10, racc: 12, macc: 10, value: 90000, c2: '#8a6a3a' });
  Q('skywatch_hood', 'Skywatch hood', 'hood', '#2a3a5a', { slot: 'head', def: 20, macc: 18, mdmg: 5, req: { magic: 80 }, value: 160000, c2: '#7ae0c0' });
  Q('icewind_ring', 'Icewind ring', 'ring', '#a8d8f0', { slot: 'ring', racc: 12, rstr: 4, acc: 8, str: 8, def: 6, value: 300000, c2: '#ffffff' });
  Q('kilnforged_gauntlets', 'Kilnforged gauntlets', 'gloves', '#5a3020', { slot: 'hands', def: 26, acc: 15, str: 17, req: { defence: 85 }, value: 260000 });
  Q('bogwife_amulet', "Bogwife's amulet", 'amulet', '#4a5a3a', { slot: 'neck', macc: 16, mdmg: 4, def: 6, acc: 4, str: 4, value: 200000, c2: '#a8e060' });
  Q('rimeback_boots', 'Rimeback boots', 'boots', '#6a7a8a', { slot: 'feet', def: 20, acc: 4, str: 5, racc: 5, req: { defence: 75 }, value: 140000 });
  Q('thanes_ring', "Thane's ring", 'ring', '#e8c14a', { slot: 'ring', acc: 14, str: 16, def: 10, racc: 14, rstr: 4, macc: 14, mdmg: 4, value: 1000000, c2: '#7ae0c0' });

  // ------------------------------------------------------------ quests
  G.QUESTS.push(
    { id: 'rimewild', name: 'Into the Rimewild', giver: 'halla', diff: 'Master', qp: 3, req: { skills: { sailing: 50, agility: 45 }, qp: 40 },
      desc: "Every winter the lights over the north grow brighter, and every winter fewer ships come back from under them. Halla wants the Rimewild walked and the towns counted.",
      steps: [
        { type: 'visit', town: 'Lumenfall', text: 'Walk up the vale to Lumenfall.' },
        { type: 'talk', npc: 'aurek', text: 'Ask Lamplighter Aurek how the vale fares.' },
        { type: 'visit', town: 'Rimehold', text: 'Cross west into the fjords to Rimehold.' },
        { type: 'visit', town: 'Kilnmouth', text: 'Climb east to Kilnmouth in the caldera.' },
        { type: 'talk', npc: 'halla', text: 'Report back to Harbourmistress Halla in Northwatch.' },
      ],
      reward: { xp: { sailing: 25000, agility: 20000 }, coins: 25000, items: { aurora_pendant: 1 } } },
    { id: 'valeboars', name: 'Boars of the Vale', giver: 'aurek', diff: 'Experienced', qp: 2, req: { skills: { attack: 70, strength: 70 }, quests: ['rimewild'] },
      desc: "The rimeback boars have started rooting up the lamp-posts on the Lumenfall road. Aurek needs them driven off and the lamps relit.",
      steps: [
        { type: 'kill', mon: 'rimeboar', n: 15, text: 'Drive off 15 rimeback boars.' },
        { type: 'give', items: { maple_logs: 20 }, text: 'Bring 20 maple logs to relight the lamps.' },
      ],
      reward: { xp: { attack: 40000, strength: 40000 }, coins: 30000, items: { lamplighters_gloves: 1 } } },
    { id: 'oldrimeback', name: 'Old Rimeback', giver: 'tove', diff: 'Master', qp: 2, req: { skills: { hunter: 70, attack: 75 }, quests: ['valeboars'] },
      desc: "Tove has tracked the oldest boar in Rimewood for twenty winters. Its tusks have finally grown too big for it to hide.",
      steps: [
        { type: 'give', items: { owl_plume: 10 }, text: 'Trap frost owls and bring 10 owl plumes for Tove\'s lures.' },
        { type: 'kill', mon: 'oldrimeback', n: 1, text: 'Bring down Old Rimeback.' },
      ],
      reward: { xp: { hunter: 60000, attack: 40000 }, coins: 40000, items: { rimeback_boots: 1 } } },
    { id: 'pinecrestfires', name: 'Fires of Pinecrest', giver: 'tove', diff: 'Experienced', qp: 2, req: { skills: { woodcutting: 70, firemaking: 70, construction: 60 }, quests: ['rimewild'] },
      desc: "Pinecrest keeps its winter fires burning on yew, and its hunters sleep in lodges that the snow keeps knocking down. The woodpile is low and the carpenter has gone south.",
      steps: [
        { type: 'give', items: { yew_logs: 25 }, text: 'Cut and bring 25 yew logs.' },
        { type: 'give', items: { maple_plank: 15 }, text: 'Bring 15 maple planks to rebuild the hunting lodges.' },
      ],
      reward: { xp: { woodcutting: 50000, firemaking: 40000, construction: 40000 }, coins: 30000, items: { woodwardens_cloak: 1 } } },
    { id: 'auroraalpha', name: 'Wolves Under the Aurora', giver: 'aurek', diff: 'Master', qp: 3, req: { skills: { ranged: 75, slayer: 60 }, quests: ['valeboars'] },
      desc: "When the lights burn green, the aurora wolves run with something bigger at their head. Aurek has seen its eyes from the lamp-tower.",
      steps: [
        { type: 'kill', mon: 'aurorawolf', n: 15, text: 'Thin the pack: 15 aurora wolves.' },
        { type: 'kill', mon: 'auroraalpha', n: 1, text: 'Slay the Aurora Alpha.' },
      ],
      reward: { xp: { ranged: 60000, slayer: 50000 }, coins: 50000, items: { aurora_coif: 1 } } },
    { id: 'coldforge', name: 'The Cold Forge', giver: 'brynja', diff: 'Master', qp: 3, req: { skills: { smithing: 80, mining: 75 }, quests: ['rimewild'] },
      desc: "Brynja's forge in Rimehold burns so hot it melts the fjord ice. The raiders want it, and she wants glacite before they get it.",
      steps: [
        { type: 'kill', mon: 'rimeraider', n: 10, text: 'Drive off 10 rime raiders.' },
        { type: 'give', items: { glacite_bar: 10 }, text: 'Smelt and bring 10 glacite bars.' },
        { type: 'give', items: { umbrite_bar: 5 }, text: 'Smelt and bring 5 umbrite bars for the forge-door.' },
      ],
      reward: { xp: { smithing: 70000, mining: 50000 }, coins: 50000, items: { coldforged_helm: 1 } } },
    { id: 'skywatcher', name: 'The Skywatcher', giver: 'iskra', diff: 'Master', qp: 3, req: { skills: { magic: 80, runecraft: 75, agility: 70 }, quests: ['rimewild'] },
      desc: "Iskra reads the aurora from the top of Hoarspire. Lately it has been spelling out a warning, and she needs storm runes to answer it.",
      steps: [
        { type: 'give', items: { storm_rune: 200 }, text: 'Bring 200 storm runes for the beacon.' },
        { type: 'visit', town: 'Rimehold', text: 'Carry the warning down to Rimehold.' },
        { type: 'kill', mon: 'fjordwyvern', n: 10, text: 'Clear 10 fjord wyverns from the sky-roads.' },
      ],
      reward: { xp: { magic: 60000, runecraft: 50000, agility: 40000 }, coins: 50000, items: { skywatch_hood: 1 } } },
    { id: 'hrimfang', name: 'Queen of the Fjords', giver: 'iskra', diff: 'Grandmaster', qp: 4, req: { skills: { attack: 85, defence: 85, ranged: 80, slayer: 70 }, quests: ['skywatcher'] },
      desc: "The warning in the sky had a name: Hrimfang. The fjord wyverns have a queen, and she has woken up hungry.",
      steps: [
        { type: 'kill', mon: 'fjordwyvern', n: 12, text: 'Kill 12 fjord wyverns to draw her out.' },
        { type: 'kill', mon: 'hrimfang', n: 1, text: 'Slay Hrimfang, Queen of the Fjords.' },
      ],
      reward: { xp: { attack: 80000, defence: 80000, ranged: 60000, slayer: 60000 }, coins: 80000, items: { icewind_ring: 1 } } },
    { id: 'livingkiln', name: 'The Living Kiln', giver: 'magnar', diff: 'Grandmaster', qp: 4, req: { skills: { strength: 85, defence: 85, smithing: 85 }, quests: ['coldforge'] },
      desc: "Kilnmouth was built around the hottest kiln in the world. Then the kiln got up and walked into the caldera. Magnar would like it back, or at least stopped.",
      steps: [
        { type: 'give', items: { solarite_bar: 8 }, text: 'Smelt and bring 8 solarite bars for the binding-plates.' },
        { type: 'kill', mon: 'kilnguard', n: 15, text: 'Break 15 kiln guardians.' },
        { type: 'kill', mon: 'livingkiln', n: 1, text: 'Put out the Living Kiln.' },
      ],
      reward: { xp: { strength: 90000, defence: 80000, smithing: 60000 }, coins: 90000, items: { kilnforged_gauntlets: 1 } } },
    { id: 'mosscrone', name: 'The Mossmere Crone', giver: 'nessa', diff: 'Master', qp: 3, req: { skills: { herblore: 75, magic: 75, prayer: 60 }, quests: ['rimewild'] },
      desc: "Nessa's grandmother went into the bog to gather herbs fifty years ago. Something wearing her face came out last spring.",
      steps: [
        { type: 'give', items: { moonpetal: 15, frostcap: 10 }, text: 'Bring 15 moonpetal and 10 frostcap for the warding brew.' },
        { type: 'kill', mon: 'boglurker', n: 10, text: 'Clear 10 Mossmere lurkers from the bog paths.' },
        { type: 'kill', mon: 'mossmerecrone', n: 1, text: 'Lay the Mossmere Crone to rest.' },
      ],
      reward: { xp: { herblore: 70000, magic: 50000, prayer: 40000 }, coins: 60000, items: { bogwife_amulet: 1 } } },
    { id: 'witheredjarl', name: 'The Withered Jarl', giver: 'edric', diff: 'Grandmaster', qp: 5, req: { skills: { attack: 90, defence: 90, prayer: 75, slayer: 80 }, quests: ['hrimfang', 'livingkiln'] },
      desc: "The Witherwold was a kingdom once, and Edric was the last thane to serve its jarl. The jarl never died. He just stopped being alive.",
      steps: [
        { type: 'kill', mon: 'witherwolf', n: 15, text: 'Cut through 15 witherwolves.' },
        { type: 'kill', mon: 'witherknight', n: 10, text: 'Break 10 Witherbound knights at the hall doors.' },
        { type: 'give', items: { big_bones: 20 }, text: 'Bring Edric 20 big bones for the burial rites.' },
        { type: 'kill', mon: 'witheredjarl', n: 1, text: 'Defeat the Withered Jarl.' },
        { type: 'talk', npc: 'halla', text: 'Tell Harbourmistress Halla in Northwatch the north is free.' },
      ],
      reward: { xp: { attack: 120000, defence: 120000, prayer: 80000, slayer: 100000 }, coins: 200000, items: { thanes_ring: 1 } } },
  );

  // ------------------------------------------------------------ a fifth shore for Maren's saga
  Q('aurora_mantle', 'Aurora mantle', 'cape', '#7ae0c0', { slot: 'cape', def: 22, acc: 22, str: 22, racc: 22, rstr: 6, macc: 22, mdmg: 6, req: { defence: 88 }, value: 900000, c2: '#2a3a5a' });
  G.QUESTS.push(
    { id: 'fifthshore', name: 'The Fifth Shore', giver: 'maren', diff: 'Grandmaster', qp: 4, req: { skills: { sailing: 85, magic: 88, agility: 82 }, quests: ['fourshores', 'rimewild', 'skywatcher'] },
      desc: "Maren's map ends at the top edge of the paper. Iskra in Hoarspire says there's more of it — and that the aurora can be seen from every shore if you know where to stand.",
      steps: [
        { type: 'talk', npc: 'iskra', text: 'Ask Skywatcher Iskra in Hoarspire to chart the north.' },
        { type: 'give', npc: 'iskra', items: { aurora_shard: 20 }, text: 'Bring Iskra 20 aurora shards for her lens.' },
        { type: 'talk', npc: 'ysolde', text: 'Watch the aurora with Ysolde the Unbowed in Voidspire.' },
        { type: 'talk', npc: 'ottilie', text: 'Watch it with Reeve-Queen Ottilie in Kingsreach.' },
        { type: 'talk', npc: 'harrow', text: 'Watch it with Portwarden Harrow in Southmoor.' },
        { type: 'talk', npc: 'maren', text: 'Bring the northern chart home to Maren in Idlemoor.' },
      ],
      reward: { xp: { sailing: 150000, magic: 120000, agility: 100000 }, coins: 250000, items: { aurora_mantle: 1 } } },
  );
  const legend = G.QUEST_BY_ID.fourshoreslegend || G.QUESTS.find(q => q.id === 'fourshoreslegend');
  if (legend) {
    legend.req.quests.push('fifthshore', 'witheredjarl');
    legend.steps.splice(4, 0, { type: 'talk', npc: 'edric', text: 'Have Last Thane Edric sign for the Rimewild in Witherstead.' });
  }
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();

// ---------------------------------------------------------------------------
// More Rimewild bosses: the raiders, the basalt golems and the witherwolves get
// leaders of their own, and something huge sleeps out on the Hoarfrost Shelf.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const I = (id, name, shape, c, o) => item(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));
  const U = o => Object.assign({ unique: true }, o);
  I('raidlords_axe', "Raidlord's axe", 'cleaver', '#8a9aaa', U({ slot: 'weapon', acc: 128, str: 140, speed: 7, req: { attack: 88 }, value: 850000 }));
  I('raidlords_helm', "Raidlord's helm", 'helm', '#6a7a8a', U({ slot: 'head', def: 66, acc: 6, str: 8, req: { defence: 88 }, value: 600000 }));
  I('obsidian_warhammer', 'Obsidian warhammer', 'maul', '#2a2628', U({ slot: 'weapon', acc: 104, str: 178, speed: 9, twoHanded: true, req: { attack: 88, strength: 90 }, value: 900000 }));
  I('basaltplate_legs', 'Basaltplate legs', 'legs', '#3a3634', U({ slot: 'legs', def: 108, str: 4, req: { defence: 90 }, value: 650000 }));
  I('packlord_claws', 'Packlord claws', 'claws', '#8a7a5a', U({ slot: 'weapon', acc: 150, str: 126, speed: 5, req: { attack: 90 }, value: 1000000 }));
  I('witherhide_boots', 'Witherhide boots', 'boots', '#5a5040', U({ slot: 'feet', def: 28, acc: 6, str: 7, racc: 8, macc: 6, req: { defence: 90 }, value: 700000 }));
  I('shelfbreaker_bow', 'Shelfbreaker bow', 'bow', '#e8f4ff', U({ slot: 'weapon', ranged: true, range: 9, speed: 4, racc: 146, rstr: 25, req: { ranged: 92 }, value: 1400000, c2: 'short' }));
  I('glacier_heart', 'Glacier heart', 'amulet', '#a8e0f0', U({ slot: 'neck', acc: 16, str: 16, def: 10, racc: 16, rstr: 4, macc: 16, mdmg: 4, value: 1200000, c2: '#ffffff' }));
  I('skarnscale_shield', 'Skarnscale shield', 'shield', '#c8e0f0', U({ slot: 'shield', def: 102, str: 4, racc: 4, req: { defence: 92 }, value: 950000 }));

  const PAL_GOLEM = (a, b, c, d, e) => ({ '#6e7560': a, '#5a6050': b, '#5f6652': c, '#4f7a3a': d, '#b4ff6a': e });
  const PAL_WOLF = (a, b, c, d, e, f, g) => ({ '#8d8d92': a, '#7d7d82': b, '#6d6d72': c, '#5d5d62': d, '#b8b8bc': e, '#9d9da2': f, '#f0d040': g });
  const PAL_DRAKE = (a, b, c, d, e, f, g) => ({ '#6e1c14': a, '#7e2218': b, '#9e2b1f': c, '#c2452e': d, '#d05238': e, '#d8a060': f, '#e8d8b0': g });
  const B = (id, o) => { G.MONSTERS[id] = Object.assign({ north: true, boss: true, respawn: 240 }, o); };
  B('raidlord', { name: 'Raidlord Ulfgar', lair: 'rimeraider', lvl: 128, hp: 820, att: 118, attBonus: 94, def: 108, defBonus: 90, maxHit: 26, speed: 6, aggressive: true, shape: 'human', c: '#6a7a8a', size: 2, scale: 1.7,
    drops: [{ id: 'coins', min: 6000, max: 13000, chance: 1 }, { id: 'aurora_shard', min: 3, max: 6, chance: 1 }, { id: 'glacite_bar', min: 3, max: 6, chance: 0.6 }, { id: 'big_bones', min: 3, max: 5, chance: 1 },
      { id: 'umbrite_sword', chance: 1 / 6 }, { id: 'raidlords_axe', chance: 1 / 20 }, { id: 'raidlords_helm', chance: 1 / 16 }] });
  B('obsidianwarden', { name: 'The Obsidian Warden', lair: 'basaltgolem', lvl: 130, hp: 950, att: 116, attBonus: 92, def: 122, defBonus: 104, maxHit: 26, speed: 9, shape: 'golem', size: 2, scale: 2.1,
    pal: PAL_GOLEM('#1a1618', '#121012', '#1e1a1c', '#9a4aff', '#e0b0ff'),
    drops: [{ id: 'coins', min: 6000, max: 14000, chance: 1 }, { id: 'aurora_shard', min: 3, max: 6, chance: 1 }, { id: 'umbrite_ore', min: 4, max: 8, chance: 0.6 }, { id: 'coal', min: 6, max: 12, chance: 0.6 },
      { id: 'umbrite_body', chance: 1 / 6 }, { id: 'obsidian_warhammer', chance: 1 / 20 }, { id: 'basaltplate_legs', chance: 1 / 16 }] });
  B('packlord', { name: 'Witherfang the Packlord', lair: 'witherwolf', lvl: 140, hp: 980, att: 128, attBonus: 102, def: 114, defBonus: 96, maxHit: 28, speed: 5, aggressive: true, shape: 'wolf', size: 2, scale: 2,
    pal: PAL_WOLF('#3a3226', '#30281e', '#262016', '#1c160e', '#6a5e48', '#4e4434', '#e0f040'),
    drops: [{ id: 'coins', min: 8000, max: 17000, chance: 1 }, { id: 'aurora_shard', min: 4, max: 7, chance: 1 }, { id: 'void_rune', min: 60, max: 150, chance: 0.6 },
      { id: 'solarite_helm', chance: 1 / 6 }, { id: 'packlord_claws', chance: 1 / 22 }, { id: 'witherhide_boots', chance: 1 / 18 }] });
  B('skarnwyrm', { name: 'Skarn, the Shelf-Breaker', lair: 'fjordwyvern', lairIndex: 2, lvl: 154, hp: 1250, att: 136, attBonus: 110, def: 132, defBonus: 112, maxHit: 31, speed: 8, aggressive: true, shape: 'drake', size: 2, scale: 2.4,
    pal: PAL_DRAKE('#5a7a9a', '#6a8aaa', '#8aaac8', '#d0ecff', '#e8f8ff', '#ffffff', '#a8e0f0'),
    drops: [{ id: 'coins', min: 14000, max: 30000, chance: 1 }, { id: 'aurora_shard', min: 6, max: 10, chance: 1 }, { id: 'drake_bones', min: 3, max: 5, chance: 1 }, { id: 'solarite_bar', min: 3, max: 7, chance: 0.6 },
      { id: 'solarite_body', chance: 1 / 5 }, { id: 'shelfbreaker_bow', chance: 1 / 24 }, { id: 'glacier_heart', chance: 1 / 24 }, { id: 'skarnscale_shield', chance: 1 / 20 }] });

  // a quest to hunt them
  item('rimewild_hunters_cape', { name: "Rimewild hunter's cape", value: 500000, questItem: true, icon: { shape: 'cape', c: '#4a6a8a', c2: '#7ae0c0' },
    slot: 'cape', def: 20, acc: 22, str: 22, racc: 22, rstr: 6, macc: 22, mdmg: 6, req: { defence: 88 } });
  G.QUESTS.push(
    { id: 'rimewildhunt', name: 'The Great Northern Hunt', giver: 'tove', diff: 'Grandmaster', qp: 5, req: { skills: { attack: 90, defence: 90, ranged: 85, slayer: 85 }, quests: ['oldrimeback', 'auroraalpha'] },
      desc: "Tove's grandfather kept a list of the great beasts of the north. Four names on it were never crossed off. Tove would like to finish the list before she's too old to hold a bow.",
      steps: [
        { type: 'kill', mon: 'raidlord', n: 1, text: 'Defeat Raidlord Ulfgar in the Shiverfjords.' },
        { type: 'kill', mon: 'obsidianwarden', n: 1, text: 'Shatter the Obsidian Warden in the caldera.' },
        { type: 'kill', mon: 'packlord', n: 1, text: 'Slay Witherfang the Packlord in the Witherwold.' },
        { type: 'kill', mon: 'skarnwyrm', n: 1, text: 'Bring down Skarn, the Shelf-Breaker.' },
        { type: 'talk', npc: 'tove', text: 'Tell Woodwarden Tove in Pinecrest the list is finished.' },
      ],
      reward: { xp: { attack: 100000, defence: 100000, ranged: 80000, slayer: 120000 }, coins: 200000, items: { rimewild_hunters_cape: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();

// ---------------------------------------------------------------------------
// More Rimewild quests: errands in every town, from the first steps off the
// boat to one last fight in the Witherwold.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));
  Q('netmenders_gloves', "Netmender's gloves", 'gloves', '#3a4a6a', { slot: 'hands', def: 14, acc: 6, str: 6, racc: 8, value: 60000 });
  Q('trappers_hood', "Trapper's hood", 'coif', '#8a6a3a', { slot: 'head', def: 20, racc: 14, rstr: 2, req: { ranged: 65 }, value: 80000 });
  Q('skywatchers_boots', "Skywatcher's boots", 'boots', '#2a3a5a', { slot: 'feet', def: 16, macc: 8, racc: 6, acc: 3, value: 90000, c2: '#7ae0c0' });
  Q('lumen_lantern', 'Lumen lantern', 'shield', '#e8c14a', { slot: 'shield', def: 30, macc: 14, mdmg: 3, req: { magic: 70 }, value: 140000, c2: '#fff0a0' });
  Q('prospectors_boots', "Prospector's boots", 'boots', '#5a4a3a', { slot: 'feet', def: 22, acc: 5, str: 6, req: { defence: 75 }, value: 120000 });
  Q('bogbrew_ring', 'Bogbrew ring', 'ring', '#a8e060', { slot: 'ring', macc: 12, mdmg: 3, def: 6, acc: 6, str: 6, value: 200000, c2: '#4a5a3a' });
  Q('kilnstone_ring', 'Kilnstone ring', 'ring', '#d8602a', { slot: 'ring', acc: 10, str: 14, def: 8, value: 220000, c2: '#ffd060' });
  Q('thanehold_plate', 'Thanehold platebody', 'body', '#6a6a72', { slot: 'body', def: 152, str: 4, acc: 2, req: { defence: 95 }, value: 2500000, c2: '#e8c14a' });

  G.QUESTS.push(
    { id: 'northwatchnets', name: 'Nets for Northwatch', giver: 'halla', diff: 'Experienced', qp: 2, req: { skills: { fishing: 70, cooking: 65, construction: 50 }, quests: ['rimewild'] },
      desc: "The harbour at Northwatch freezes at the edges every night. Halla needs the piers shored up and the smokehouse stocked before the ice closes in for good.",
      steps: [
        { type: 'give', items: { maple_plank: 10 }, text: 'Bring 10 maple planks to shore up the piers.' },
        { type: 'give', items: { shark: 15 }, text: 'Stock the smokehouse with 15 cooked sharks.' },
      ],
      reward: { xp: { fishing: 40000, cooking: 35000, construction: 25000 }, coins: 25000, items: { netmenders_gloves: 1 } } },
    { id: 'trapperswinter', name: "Trapper's Winter", giver: 'tove', diff: 'Experienced', qp: 2, req: { skills: { hunter: 65, ranged: 65 }, quests: ['rimewild'] },
      desc: "Pinecrest's trappers can't work while the aurora wolves follow them home. Tove needs furs for the winter and the wolves taught some manners.",
      steps: [
        { type: 'give', items: { fox_fur: 12 }, text: 'Trap foxes and bring 12 fox furs.' },
        { type: 'kill', mon: 'aurorawolf', n: 10, text: 'Drive off 10 aurora wolves.' },
      ],
      reward: { xp: { hunter: 45000, ranged: 35000 }, coins: 25000, items: { trappers_hood: 1 } } },
    { id: 'auroralights', name: 'Catching the Lights', giver: 'iskra', diff: 'Master', qp: 2, req: { skills: { hunter: 80, agility: 70 }, quests: ['rimewild'] },
      desc: "Iskra believes the storm hawks fly highest when the aurora burns. Their plumes, she says, hold a little of its light. She'd like a great many plumes.",
      steps: [
        { type: 'give', items: { storm_plume: 12 }, text: 'Bring 12 storm plumes.' },
        { type: 'give', items: { owl_plume: 12 }, text: 'Bring 12 frost owl plumes.' },
        { type: 'visit', town: 'Pinecrest', text: 'Watch the lights from the treetops of Pinecrest.' },
      ],
      reward: { xp: { hunter: 60000, agility: 40000 }, coins: 40000, items: { skywatchers_boots: 1 } } },
    { id: 'lastlamp', name: 'The Last Lamp', giver: 'aurek', diff: 'Master', qp: 3, req: { skills: { firemaking: 80, crafting: 70, magic: 70 }, quests: ['valeboars'] },
      desc: "Lumenfall's great lamp hasn't been lit since the Jarl's war. Aurek has found the old instructions: elder wood, sapphire lenses, and a little fire that isn't quite fire.",
      steps: [
        { type: 'give', items: { elder_logs: 15 }, text: 'Bring 15 elder logs.' },
        { type: 'give', items: { sapphire: 6 }, text: 'Cut and bring 6 sapphires for the lenses.' },
        { type: 'give', items: { ember_rune: 150 }, text: 'Bring 150 ember runes to light it.' },
      ],
      reward: { xp: { firemaking: 70000, crafting: 50000, magic: 40000 }, coins: 50000, items: { lumen_lantern: 1 } } },
    { id: 'deepseam', name: 'The Deep Seam', giver: 'brynja', diff: 'Master', qp: 3, req: { skills: { mining: 85, agility: 70, attack: 80 }, quests: ['coldforge'] },
      desc: "Under Rimehold runs a seam of emberite that never cools. Brynja wants it worked before the raiders find the way down.",
      steps: [
        { type: 'give', items: { emberite_ore: 20 }, text: 'Mine and bring 20 emberite ore.' },
        { type: 'kill', mon: 'rimeraider', n: 12, text: 'Turn back 12 rime raiders from the mine road.' },
        { type: 'give', items: { coal: 20 }, text: 'Bring 20 coal for the smelters.' },
      ],
      reward: { xp: { mining: 80000, agility: 40000, attack: 40000 }, coins: 60000, items: { prospectors_boots: 1 } } },
    { id: 'bogbrews', name: 'Brews of Mossmere', giver: 'nessa', diff: 'Master', qp: 3, req: { skills: { herblore: 85, farming: 80 }, quests: ['mosscrone'] },
      desc: "With the Crone gone, Mossmere's people are finally coming out of their houses. Most of them are ill. Nessa needs strong brews and stronger herbs.",
      steps: [
        { type: 'give', items: { champion_draught: 5 }, text: 'Brew 5 champion draughts.' },
        { type: 'give', items: { frostcap: 12 }, text: 'Bring 12 frostcap.' },
        { type: 'give', items: { growth_rune: 150 }, text: 'Bring 150 growth runes to bless the new beds.' },
      ],
      reward: { xp: { herblore: 90000, farming: 60000 }, coins: 60000, items: { bogbrew_ring: 1 } } },
    { id: 'kilnfire', name: 'Fire in the Kiln', giver: 'magnar', diff: 'Grandmaster', qp: 3, req: { skills: { smithing: 90, firemaking: 80, strength: 85 }, quests: ['livingkiln'] },
      desc: "The Living Kiln is out, but Kilnmouth still needs a kiln. Magnar means to build a new one that stays where it's put.",
      steps: [
        { type: 'kill', mon: 'basaltgolem', n: 10, text: 'Break 10 basalt golems for building stone.' },
        { type: 'give', items: { solarite_bar: 10 }, text: 'Smelt and bring 10 solarite bars for the frame.' },
        { type: 'give', items: { elder_logs: 15 }, text: 'Bring 15 elder logs for the first firing.' },
      ],
      reward: { xp: { smithing: 100000, firemaking: 60000, strength: 60000 }, coins: 90000, items: { kilnstone_ring: 1 } } },
    { id: 'thaneslegacy', name: "The Thane's Legacy", giver: 'edric', diff: 'Grandmaster', qp: 5, req: { skills: { attack: 95, strength: 95, defence: 95, prayer: 85 }, quests: ['witheredjarl', 'rimewildhunt'] },
      desc: "Edric is the last thane of a kingdom with no jarl. Before he lays down his sword, he wants the Witherwold cleared from end to end — and his old armour back from the hall.",
      steps: [
        { type: 'kill', mon: 'witherknight', n: 20, text: 'Clear the hall of 20 Witherbound knights.' },
        { type: 'kill', mon: 'packlord', n: 1, text: 'Slay Witherfang the Packlord again.' },
        { type: 'give', items: { aurora_shard: 30 }, text: 'Bring Edric 30 aurora shards to light the hall.' },
        { type: 'kill', mon: 'witheredjarl', n: 1, text: 'Put the Withered Jarl down for good.' },
        { type: 'talk', npc: 'halla', text: 'Tell Harbourmistress Halla in Northwatch that the Witherwold is free.' },
      ],
      reward: { xp: { attack: 150000, strength: 150000, defence: 150000, prayer: 100000 }, coins: 300000, items: { thanehold_plate: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();
