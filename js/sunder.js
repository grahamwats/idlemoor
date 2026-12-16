'use strict';
// ---------------------------------------------------------------------------
// The Sunderlands: the endgame continent south of the old kingdoms. Its monsters
// (levels ~95–125) and three bosses, the riftsteel gear they drop, the Southmoor
// slayer master, and its quest line. The land itself is built in G.buildWorld.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const I = (id, name, shape, c, o) => item(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));

  // ------------------------------------------------------------ riftsteel: the realm's own armour, dropped by its monsters
  const RIFT = '#5a8aa8';
  I('riftsteel_helm', 'Riftsteel helm', 'helm', RIFT, { slot: 'head', def: 70, acc: 2, str: 2, req: { defence: 92 }, value: 60000 });
  I('riftsteel_body', 'Riftsteel body', 'body', RIFT, { slot: 'body', def: 148, str: 3, req: { defence: 92 }, value: 140000 });
  I('riftsteel_legs', 'Riftsteel legs', 'legs', RIFT, { slot: 'legs', def: 104, str: 2, req: { defence: 92 }, value: 110000 });
  I('riftsteel_shield', 'Riftsteel shield', 'shield', RIFT, { slot: 'shield', def: 92, req: { defence: 92 }, value: 80000 });
  I('riftsteel_gauntlets', 'Riftsteel gauntlets', 'gloves', RIFT, { slot: 'hands', def: 26, acc: 17, str: 15, req: { defence: 92 }, value: 50000 });
  I('riftsteel_boots', 'Riftsteel boots', 'boots', RIFT, { slot: 'feet', def: 25, acc: 4, str: 5, racc: 6, req: { defence: 92 }, value: 50000 });
  I('riftsteel_sword', 'Riftsteel sword', 'sword', RIFT, { slot: 'weapon', acc: 118, str: 108, speed: 7, req: { attack: 92 }, value: 120000 });
  I('rift_shard', 'Rift shard', 'shard', '#7ad0ff', { value: 2500, stack: true });
  // boss treasures
  I('gloam_fang', 'Gloam fang', 'dagger', '#4a3a6a', { slot: 'weapon', acc: 150, str: 140, speed: 6, req: { attack: 95 }, value: 1200000, unique: true });
  I('gloamhide_cape', 'Gloamhide cape', 'cape', '#3a2a4a', { slot: 'cape', def: 20, acc: 22, str: 22, racc: 22, rstr: 9, macc: 22, mdmg: 9, req: { defence: 90 }, value: 800000, unique: true });
  I('tyrant_maul', "Tyrant's maul", 'maul', '#c8482e', { slot: 'weapon', acc: 110, str: 190, speed: 9, twoHanded: true, req: { attack: 95, strength: 95 }, value: 1400000, unique: true });
  I('cinderheart_shield', 'Cinderheart shield', 'shield', '#d86a2a', { slot: 'shield', def: 104, str: 6, acc: 4, req: { defence: 95 }, value: 900000, unique: true });
  I('sundered_crown', 'Sundered crown', 'helm', '#e8c14a', { slot: 'head', def: 78, acc: 10, str: 10, racc: 10, rstr: 4, macc: 10, mdmg: 4, req: { defence: 95 }, value: 2000000, unique: true });
  I('kingsbreak_bow', 'Kingsbreak bow', 'bow', '#e8c14a', { slot: 'weapon', ranged: true, range: 9, speed: 4, racc: 152, rstr: 27, req: { ranged: 95 }, value: 1800000, unique: true, c2: 'short' });
  I('sundered_staff', 'Sundered staff', 'staff', '#e8c14a', { slot: 'weapon', magic: true, macc: 96, mdmg: 46, acc: 15, str: 15, speed: 9, req: { magic: 95 }, value: 1800000, unique: true, c2: '#7ad0ff' });
  I('southern_chart', 'Southern chart', 'scroll', '#c8a868', { value: 0, questItem: true, noTrade: true });
  I('kings_seal', "The Sundered King's seal", 'ring', '#4a3a6a', { value: 0, questItem: true, noTrade: true });

  // ------------------------------------------------------------ monsters
  const PAL_BOAR = (a, b, c) => ({ '#6b4a2f': a, '#5e4129': b, '#3a2818': c });
  const PAL_GOLEM = (a, b, c, d, e) => ({ '#6e7560': a, '#5a6050': b, '#5f6652': c, '#4f7a3a': d, '#b4ff6a': e });
  const PAL_WOLF = (a, b, c, d, e, f, g) => ({ '#8d8d92': a, '#7d7d82': b, '#6d6d72': c, '#5d5d62': d, '#b8b8bc': e, '#9d9da2': f, '#f0d040': g });
  const PAL_DRAKE = (a, b, c, d, e, f, g) => ({ '#6e1c14': a, '#7e2218': b, '#9e2b1f': c, '#c2452e': d, '#d05238': e, '#d8a060': f, '#e8d8b0': g });
  const RIFT_DROPS = (r, ...ids) => ids.map(id => ({ id, chance: r }));
  const M = (id, o) => { G.MONSTERS[id] = Object.assign({ deep: true, respawn: 50 }, o); };
  M('tusker', { name: 'Starfall tusker', lvl: 96, hp: 140, att: 88, attBonus: 62, def: 84, defBonus: 66, maxHit: 15, speed: 8, shape: 'boar', size: 1.45,
    pal: PAL_BOAR('#3a4a6a', '#2e3c58', '#141c2a'),
    drops: [{ id: 'coins', min: 120, max: 400, chance: 1 }, { id: 'raw_meat', chance: 1 }, { id: 'hide', min: 1, max: 2, chance: 0.6 }, { id: 'shark', chance: 0.15 },
      { id: 'rift_shard', chance: 0.06 }, ...RIFT_DROPS(1 / 160, 'riftsteel_boots', 'riftsteel_gauntlets')] });
  M('gloamstalker', { name: 'Gloamstalker', lvl: 100, hp: 150, att: 94, attBonus: 68, def: 84, defBonus: 66, maxHit: 16, speed: 5, aggressive: true, shape: 'wolf', size: 1.3,
    pal: PAL_WOLF('#4a3a6a', '#3e3058', '#322648', '#261c38', '#7a6aa0', '#5e4e84', '#c040ff'),
    drops: [{ id: 'coins', min: 150, max: 450, chance: 0.9 }, { id: 'raw_meat', chance: 0.8 }, { id: 'void_rune', min: 5, max: 20, chance: 0.25 }, { id: 'moth_dust', chance: 0.15 },
      { id: 'rift_shard', chance: 0.07 }, ...RIFT_DROPS(1 / 150, 'riftsteel_helm', 'riftsteel_boots')] });
  M('veilviper', { name: 'Veil viper', lvl: 104, hp: 155, att: 98, attBonus: 72, def: 88, defBonus: 70, maxHit: 17, speed: 6, aggressive: true, shape: 'drake', size: 1.15,
    pal: PAL_DRAKE('#1a3a1a', '#22481e', '#2e5a24', '#4a8a2e', '#5a9a3a', '#c8e060', '#f0ffc0'),
    drops: [{ id: 'coins', min: 160, max: 480, chance: 1 }, { id: 'drake_scale', chance: 0.2 }, { id: 'growth_rune', min: 10, max: 30, chance: 0.3 },
      { id: 'rift_shard', chance: 0.07 }, ...RIFT_DROPS(1 / 150, 'riftsteel_gauntlets', 'riftsteel_shield')] });
  M('palewalker', { name: 'Pale walker', lvl: 108, hp: 160, att: 100, attBonus: 74, def: 96, defBonus: 78, maxHit: 18, speed: 7, aggressive: true, shape: 'human', c: '#d8dce4', size: 1.05,
    drops: [{ id: 'coins', min: 180, max: 520, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'storm_rune', min: 10, max: 40, chance: 0.3 }, { id: 'glacite_ore', min: 1, max: 3, chance: 0.2 },
      { id: 'rift_shard', chance: 0.08 }, ...RIFT_DROPS(1 / 140, 'riftsteel_helm', 'riftsteel_legs')] });
  M('cinderbrute', { name: 'Cinder brute', lvl: 112, hp: 185, att: 102, attBonus: 76, def: 108, defBonus: 90, maxHit: 19, speed: 9, shape: 'golem', size: 1.5,
    pal: PAL_GOLEM('#4a2a20', '#3a2018', '#44261c', '#d86a2a', '#ffb030'),
    drops: [{ id: 'coins', min: 200, max: 600, chance: 0.9 }, { id: 'coal', min: 3, max: 6, chance: 0.6 }, { id: 'solarite_ore', min: 1, max: 2, chance: 0.2 }, { id: 'ember_rune', min: 20, max: 60, chance: 0.3 },
      { id: 'rift_shard', chance: 0.08 }, ...RIFT_DROPS(1 / 140, 'riftsteel_body', 'riftsteel_shield')] });
  M('glasswyrm', { name: 'Glass wyrmling', lvl: 116, hp: 195, att: 108, attBonus: 82, def: 104, defBonus: 86, maxHit: 20, speed: 8, aggressive: true, shape: 'drake', size: 1.5,
    pal: PAL_DRAKE('#3a6a7a', '#4a7a8a', '#5a8a9a', '#a8e0f0', '#c0f0ff', '#e8ffff', '#ffffff'),
    drops: [{ id: 'coins', min: 250, max: 700, chance: 1 }, { id: 'drake_bones', chance: 1 }, { id: 'starmetal_ore', chance: 0.12 }, { id: 'manta_ray', chance: 0.15 },
      { id: 'rift_shard', chance: 0.09 }, ...RIFT_DROPS(1 / 130, 'riftsteel_legs', 'riftsteel_sword')] });
  M('crownguard', { name: 'Kingsfall crownguard', lvl: 120, hp: 200, att: 114, attBonus: 88, def: 112, defBonus: 92, maxHit: 21, speed: 6, aggressive: true, shape: 'human', c: '#3a2a4a', size: 1.1,
    drops: [{ id: 'coins', min: 300, max: 800, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'void_rune', min: 15, max: 45, chance: 0.35 }, { id: 'starmetal_bar', chance: 0.1 },
      { id: 'rift_shard', chance: 0.1 }, ...RIFT_DROPS(1 / 120, 'riftsteel_body', 'riftsteel_sword')] });
  M('riftsentinel', { name: 'Rift sentinel', lvl: 125, hp: 230, att: 112, attBonus: 86, def: 124, defBonus: 104, maxHit: 22, speed: 10, shape: 'golem', size: 1.6,
    pal: PAL_GOLEM('#2a3a4a', '#203040', '#263646', '#5a8aa8', '#7ad0ff'),
    drops: [{ id: 'coins', min: 300, max: 900, chance: 0.9 }, { id: 'starmetal_ore', min: 1, max: 2, chance: 0.25 }, { id: 'coal', min: 4, max: 8, chance: 0.5 },
      { id: 'rift_shard', min: 1, max: 2, chance: 0.15 }, ...RIFT_DROPS(1 / 110, 'riftsteel_body', 'riftsteel_legs', 'riftsteel_helm')] });
  // bosses: each lives among its kin (placed by G.addBossSpawns)
  M('gloammatriarch', { name: 'The Gloam Matriarch', boss: true, lair: 'gloamstalker', respawn: 240, lvl: 132, hp: 850, att: 124, attBonus: 98, def: 110, defBonus: 92, maxHit: 27, speed: 5, aggressive: true, shape: 'wolf', size: 2, scale: 1.9,
    pal: PAL_WOLF('#2a1a3a', '#22142e', '#1a0e24', '#12081a', '#5a4a80', '#40306a', '#ff40ff'),
    drops: [{ id: 'coins', min: 6000, max: 15000, chance: 1 }, { id: 'rift_shard', min: 3, max: 6, chance: 1 }, { id: 'void_rune', min: 60, max: 150, chance: 0.6 },
      { id: 'riftsteel_helm', chance: 1 / 6 }, { id: 'gloam_fang', chance: 1 / 22 }, { id: 'gloamhide_cape', chance: 1 / 18 }] });
  M('cindertyrant', { name: 'The Cinder Tyrant', boss: true, lair: 'cinderbrute', respawn: 240, lvl: 142, hp: 1000, att: 128, attBonus: 100, def: 132, defBonus: 112, maxHit: 29, speed: 9, shape: 'golem', size: 2, scale: 1.9,
    pal: PAL_GOLEM('#2a120c', '#200c08', '#2a100a', '#ff6a1a', '#ffe060'),
    drops: [{ id: 'coins', min: 8000, max: 18000, chance: 1 }, { id: 'rift_shard', min: 4, max: 8, chance: 1 }, { id: 'solarite_bar', min: 3, max: 8, chance: 0.6 },
      { id: 'riftsteel_body', chance: 1 / 6 }, { id: 'tyrant_maul', chance: 1 / 22 }, { id: 'cinderheart_shield', chance: 1 / 18 }] });
  M('sunderedking', { name: 'The Sundered King', boss: true, lair: 'crownguard', respawn: 300, lvl: 160, hp: 1300, att: 140, attBonus: 112, def: 135, defBonus: 115, maxHit: 32, speed: 6, aggressive: true, shape: 'human', c: '#4a3a6a', size: 2, scale: 1.7,
    drops: [{ id: 'coins', min: 15000, max: 35000, chance: 1 }, { id: 'rift_shard', min: 5, max: 10, chance: 1 }, { id: 'starmetal_bar', min: 3, max: 8, chance: 0.6 },
      { id: 'riftsteel_sword', chance: 1 / 5 }, { id: 'sundered_crown', chance: 1 / 25 }, { id: 'kingsbreak_bow', chance: 1 / 25 }, { id: 'sundered_staff', chance: 1 / 25 }] });
  // [type, danger the area should have, biomes] — read by the world builder
  G.DEEP_MON = [
    ['tusker', 0.8, 'temperate jungle'], ['gloamstalker', 0.84, 'swamp jungle'], ['veilviper', 0.86, 'jungle swamp'], ['palewalker', 0.88, 'snow'],
    ['cinderbrute', 0.9, 'ash'], ['glasswyrm', 0.93, 'desert'], ['crownguard', 0.97, 'blight'], ['riftsentinel', 1, 'blight snow ash'],
  ];

  // ------------------------------------------------------------ slayer: the Southmoor master hands out Sunderlands tasks
  const prevAssign = G.slayerAssign;
  G.slayerAssign = master => {
    if (!(master && master.deep)) return prevAssign(master);
    const p = G.player, cb = G.combatLevel();
    if (G.lvl('slayer') < 75 || cb < 90) {
      G.msg('Huntress Vey looks you over: "Slayer 75 and combat level 90. Until then, something gentler."', 'bad');
      return prevAssign(master);
    }
    const present = new Set(G.SPAWNS.map(z => z.type));
    let c = Object.keys(G.MONSTERS).filter(k => G.MONSTERS[k].deep && !G.MONSTERS[k].boss && present.has(k) && G.MONSTERS[k].lvl <= cb * 1.3 + 8);
    if (!c.length) c = ['tusker'];
    const type = c[Math.floor(Math.random() * c.length)], n = G.randInt(20, 40);
    p.slayer = { type, left: n, total: n, isle: true };   // (isle: the bigger, double-XP kind of task)
    G.msg(`Sunderlands slayer task: kill ${n} ${G.plural(G.MONSTERS[type].name)}. (These tasks give double Slayer XP.)`, 'lvl');
    return p.slayer;
  };

  // ------------------------------------------------------------ quest givers
  Object.assign(G.QUEST_GIVERS, {
    harrow:  { name: 'Portwarden Harrow',  town: 'Southmoor',    dx: -4, dy: 3, skin: '#c99a76', hair: '#5a5a5a', body: '#2a3a5a', legs: '#1a2030', belt: '#e8c14a', weapon: { shape: 'sword', c: '#cfd6dd' } },
    liesel:  { name: 'Steward Liesel',     town: 'Starfall',     dx: 4,  dy: 3, skin: '#f0d0b8', hair: '#e0c070', body: '#3a4a6a', legs: '#2a2a3a', belt: '#7ad0ff' },
    fenorla: { name: 'Fen-witch Orla',     town: 'Gloamwick',    dx: -4, dy: 3, skin: '#b8a080', hair: '#2a1a3a', body: '#3a2a4a', legs: '#1a1424', belt: '#c040ff', weapon: { shape: 'staff', c: '#4a3a6a' } },
    imre:    { name: 'Glazier Imre',       town: 'Glasshold',    dx: 4,  dy: 3, skin: '#a87050', hair: '#1a1a1a', body: '#a8e0f0', legs: '#4a5a6a', belt: '#e8c14a', weapon: { shape: 'hammer', c: '#a8e0f0' } },
    brann:   { name: 'Forgemaster Brann',  town: 'Cinderhollow', dx: -4, dy: 3, skin: '#8a5a3a', hair: '#c8482e', body: '#4a2a20', legs: '#2a1a14', belt: '#ffb030', weapon: { shape: 'hammer', c: '#8d9196' } },
    sigrun:  { name: 'Seer Sigrun',        town: 'Palefrost',    dx: 4,  dy: 3, skin: '#f0e0d0', hair: '#f0f0f0', body: '#d8dce4', legs: '#6a6e78', belt: '#7ad0ff', weapon: { shape: 'staff', c: '#a8e0f0' } },
    quill:   { name: 'Factor Quill',       town: 'Veilmarket',   dx: -4, dy: 3, skin: '#d0a07a', hair: '#5a3a1a', body: '#2a5a2a', legs: '#3a3a2a', belt: '#e8c14a' },
    vashra:  { name: 'Last Herald Vashra', town: 'Duskcrown',    dx: 4,  dy: 3, skin: '#c8b8b0', hair: '#1a1a1a', body: '#4a3a6a', legs: '#1a1424', belt: '#e8c14a', helm: '#4a3a6a' },
  });

  // ------------------------------------------------------------ quest rewards
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));
  Q('wardens_compass', "Warden's compass", 'amulet', '#2a3a5a', { slot: 'neck', acc: 12, str: 12, def: 8, racc: 12, macc: 12, value: 120000, c2: '#7ad0ff' });
  Q('starfall_mantle', 'Starfall mantle', 'cape', '#3a4a6a', { slot: 'cape', def: 16, acc: 14, str: 14, racc: 14, macc: 14, req: { defence: 80 }, value: 200000 });
  Q('fenwitch_hood', "Fen-witch's hood", 'hood', '#3a2a4a', { slot: 'head', def: 22, macc: 20, mdmg: 6, req: { magic: 85 }, value: 250000 });
  Q('glass_ring', 'Glasswork ring', 'ring', '#a8e0f0', { slot: 'ring', racc: 14, rstr: 4, def: 6, value: 250000, c2: '#ffffff' });
  Q('forgemasters_gauntlets', "Forgemaster's gauntlets", 'gloves', '#4a2a20', { slot: 'hands', def: 28, acc: 16, str: 18, req: { defence: 90 }, value: 300000 });
  Q('seers_robe', "Seer's robe", 'robe', '#d8dce4', { slot: 'body', def: 40, macc: 26, mdmg: 5, req: { magic: 85 }, value: 300000 });
  Q('factors_boots', "Factor's boots", 'boots', '#2a5a2a', { slot: 'feet', def: 24, acc: 6, str: 6, racc: 8, req: { defence: 85 }, value: 250000 });
  Q('sunderlands_ring', 'Ring of the Sunderlands', 'ring', '#e8c14a', { slot: 'ring', acc: 16, str: 18, def: 10, racc: 16, rstr: 5, macc: 16, mdmg: 5, value: 1500000, c2: '#7ad0ff' });

  // ------------------------------------------------------------ quests
  G.QUESTS.push(
    { id: 'southward', name: 'Southward', giver: 'harrow', diff: 'Master', qp: 3, req: { skills: { sailing: 60, slayer: 50 }, qp: 30 },
      desc: "Ships that sail past the Southern Ocean don't come back. Portwarden Harrow came back. He needs someone to chart the Sunderlands with him.",
      steps: [
        { type: 'visit', town: 'Starfall', text: 'Travel inland to Starfall.' },
        { type: 'talk', npc: 'liesel', text: "Show Steward Liesel the Portwarden's letter." },
        { type: 'visit', town: 'Veilmarket', text: 'Find Veilmarket under the Thornveil.' },
        { type: 'visit', town: 'Glasshold', text: 'Cross to Glasshold in the Glass Expanse.' },
      ],
      reward: { xp: { sailing: 30000, agility: 20000 }, coins: 40000, items: { wardens_compass: 1 } } },
    { id: 'tuskers', name: 'Stampede at Starfall', giver: 'liesel', diff: 'Master', qp: 2, req: { skills: { attack: 78, strength: 78 }, quests: ['southward'] },
      desc: "The tuskers of the basin have started charging the walls of Starfall. Liesel wants them turned, and the town fed while it waits.",
      steps: [
        { type: 'kill', mon: 'tusker', n: 15, text: 'Turn back 15 Starfall tuskers.' },
        { type: 'give', items: { shark: 15 }, text: 'Bring 15 sharks for the town stores.' },
      ],
      reward: { xp: { attack: 60000, strength: 60000 }, coins: 50000, items: { starfall_mantle: 1 } } },
    { id: 'gloamfen', name: 'Mother of the Gloam', giver: 'fenorla', diff: 'Grandmaster', qp: 4, req: { skills: { magic: 85, slayer: 75 }, quests: ['southward'] },
      desc: "Orla hears the Gloam Matriarch howling under the fen every night. The witch has the wards; she needs someone with the nerve to use them.",
      steps: [
        { type: 'give', items: { void_rune: 200 }, text: 'Bind and bring 200 void runes for the wards.' },
        { type: 'kill', mon: 'gloamstalker', n: 15, text: 'Thin out the pack: 15 gloamstalkers.' },
        { type: 'kill', mon: 'gloammatriarch', n: 1, text: 'Slay the Gloam Matriarch.' },
      ],
      reward: { xp: { magic: 80000, slayer: 60000 }, coins: 80000, items: { fenwitch_hood: 1 } } },
    { id: 'glasswork', name: 'Glass and Scale', giver: 'imre', diff: 'Master', qp: 3, req: { skills: { ranged: 80, smithing: 80 }, quests: ['southward'] },
      desc: "Imre makes the finest glass in the world from wyrmling scale and starmetal. Both are running out, and the wyrmlings don't give scales gladly.",
      steps: [
        { type: 'kill', mon: 'glasswyrm', n: 12, text: 'Hunt 12 glass wyrmlings.' },
        { type: 'give', items: { starmetal_bar: 8 }, text: 'Smelt and bring 8 starmetal bars.' },
      ],
      reward: { xp: { ranged: 70000, smithing: 60000 }, coins: 70000, items: { glass_ring: 1 } } },
    { id: 'cindertyrant', name: 'The Cinder Tyrant', giver: 'brann', diff: 'Grandmaster', qp: 4, req: { skills: { strength: 85, defence: 85, smithing: 80 }, quests: ['southward'] },
      desc: "Something huge walks the Cinderdeep, and the brutes follow it. Brann wants its heart for her forge — and the brutes gone from her door.",
      steps: [
        { type: 'give', items: { solarite_bar: 10 }, text: 'Smelt and bring 10 solarite bars for the ward-plates.' },
        { type: 'kill', mon: 'cinderbrute', n: 15, text: 'Break 15 cinder brutes.' },
        { type: 'kill', mon: 'cindertyrant', n: 1, text: 'Topple the Cinder Tyrant.' },
      ],
      reward: { xp: { strength: 90000, defence: 80000, smithing: 50000 }, coins: 90000, items: { forgemasters_gauntlets: 1 } } },
    { id: 'paleseer', name: 'The Pale Seer', giver: 'sigrun', diff: 'Master', qp: 3, req: { skills: { prayer: 75, firemaking: 80 }, quests: ['southward'] },
      desc: "Sigrun has seen the pale walkers in her fire, coming down from the Teeth. The fires must not go out.",
      steps: [
        { type: 'give', items: { elder_logs: 25 }, text: 'Bring 25 elder logs for the watch-fires.' },
        { type: 'kill', mon: 'palewalker', n: 15, text: 'Drive back 15 pale walkers.' },
        { type: 'give', items: { big_bones: 20 }, text: 'Bring 20 big bones for the rites.' },
      ],
      reward: { xp: { prayer: 70000, firemaking: 50000 }, coins: 70000, items: { seers_robe: 1 } } },
    { id: 'veiltrade', name: 'Trade Under the Veil', giver: 'quill', diff: 'Master', qp: 3, req: { skills: { fishing: 80, cooking: 80, construction: 70 }, quests: ['southward'] },
      desc: "Veilmarket lives on trade, and the vipers have cut the jungle roads. Quill needs the roads cleared and a market hall worth trading in.",
      steps: [
        { type: 'kill', mon: 'veilviper', n: 12, text: 'Clear the roads of 12 veil vipers.' },
        { type: 'give', items: { anglerfish: 20 }, text: 'Bring 20 cooked anglerfish for the traders.' },
        { type: 'give', items: { elder_plank: 20 }, text: 'Bring 20 elder planks for the market hall.' },
      ],
      reward: { xp: { fishing: 60000, cooking: 60000, construction: 40000 }, coins: 70000, items: { factors_boots: 1 } } },
    { id: 'sunderedking', name: 'The Sundered King', giver: 'vashra', diff: 'Grandmaster', qp: 6, req: { skills: { attack: 92, defence: 92, slayer: 85 }, quests: ['gloamfen', 'cindertyrant', 'paleseer'] },
      desc: "Vashra is the last herald of a king who split the land in two. He is still on his throne in Duskcrown, and he is still angry.",
      steps: [
        { type: 'kill', mon: 'crownguard', n: 15, loot: 'kings_seal', text: "Fight through the crownguard until one gives up the King's seal." },
        { type: 'give', items: { kings_seal: 1, rift_shard: 10 }, text: 'Bring Vashra the seal and 10 rift shards to open the throne room.' },
        { type: 'kill', mon: 'sunderedking', n: 1, text: 'Defeat the Sundered King.' },
        { type: 'talk', npc: 'harrow', text: 'Tell Portwarden Harrow in Southmoor that it is over.' },
      ],
      reward: { xp: { attack: 120000, strength: 120000, defence: 120000, slayer: 100000 }, coins: 250000, items: { sunderlands_ring: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();

// ---------------------------------------------------------------------------
// More Sunderlands bosses: one for each kind of beast that had no boss yet,
// each with its own unique drops, and a quest to hunt all five.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const I = (id, name, shape, c, o) => item(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));
  const U = o => Object.assign({ unique: true }, o);

  // ------------------------------------------------------------ boss treasures
  I('tuskbreaker', 'Tuskbreaker', 'greatsword', '#8a9ab8', U({ slot: 'weapon', acc: 128, str: 168, speed: 8, twoHanded: true, req: { attack: 92, strength: 92 }, value: 1000000 }));
  I('ironhide_legs', 'Ironhide legs', 'legs', '#3a4a6a', U({ slot: 'legs', def: 112, str: 4, acc: 2, req: { defence: 92 }, value: 700000 }));
  I('veilfang_bow', 'Veilfang bow', 'bow', '#4a8a2e', U({ slot: 'weapon', ranged: true, range: 8, speed: 4, racc: 140, rstr: 24, req: { ranged: 92 }, value: 1100000, c2: 'short' }));
  I('viperscale_body', 'Viperscale body', 'body', '#2e5a24', U({ slot: 'body', def: 96, racc: 30, rstr: 4, req: { defence: 88, ranged: 92 }, value: 800000 }));
  I('palefrost_staff', 'Palefrost staff', 'staff', '#d8dce4', U({ slot: 'weapon', magic: true, macc: 90, mdmg: 40, acc: 12, str: 12, speed: 9, req: { magic: 92 }, value: 1100000, c2: '#a8e0f0' }));
  I('shepherds_hood', "Pale Shepherd's hood", 'hood', '#d8dce4', U({ slot: 'head', def: 30, macc: 26, mdmg: 8, req: { magic: 90 }, value: 700000 }));
  I('prism_amulet', 'Prism amulet', 'amulet', '#a8e0f0', U({ slot: 'neck', acc: 18, str: 18, def: 8, racc: 18, rstr: 4, macc: 18, mdmg: 4, value: 1300000, c2: '#ffffff' }));
  I('prismscale_boots', 'Prismscale boots', 'boots', '#c0f0ff', U({ slot: 'feet', def: 30, acc: 6, str: 7, racc: 8, macc: 6, req: { defence: 92 }, value: 900000 }));
  I('riftwarden_claws', 'Riftwarden claws', 'claws', '#7ad0ff', U({ slot: 'weapon', acc: 160, str: 132, speed: 5, req: { attack: 95 }, value: 1500000 }));
  I('riftcore_gauntlets', 'Riftcore gauntlets', 'gloves', '#5a8aa8', U({ slot: 'hands', def: 30, acc: 20, str: 18, racc: 8, macc: 8, req: { defence: 95 }, value: 1000000 }));

  // ------------------------------------------------------------ the bosses (each placed among its kin by G.addBossSpawns)
  const PAL_BOAR = (a, b, c) => ({ '#6b4a2f': a, '#5e4129': b, '#3a2818': c });
  const PAL_GOLEM = (a, b, c, d, e) => ({ '#6e7560': a, '#5a6050': b, '#5f6652': c, '#4f7a3a': d, '#b4ff6a': e });
  const PAL_DRAKE = (a, b, c, d, e, f, g) => ({ '#6e1c14': a, '#7e2218': b, '#9e2b1f': c, '#c2452e': d, '#d05238': e, '#d8a060': f, '#e8d8b0': g });
  const M = (id, o) => { G.MONSTERS[id] = Object.assign({ deep: true, boss: true, respawn: 240 }, o); };
  M('grandsiretusk', { name: 'Grandsire Tusk', lair: 'tusker', lvl: 126, hp: 800, att: 116, attBonus: 90, def: 110, defBonus: 94, maxHit: 26, speed: 8, shape: 'boar', size: 2, scale: 2.1,
    pal: PAL_BOAR('#5a6a8a', '#4a5a78', '#202a3a'),
    drops: [{ id: 'coins', min: 5000, max: 12000, chance: 1 }, { id: 'rift_shard', min: 3, max: 5, chance: 1 }, { id: 'shark', min: 5, max: 10, chance: 0.6 },
      { id: 'riftsteel_boots', chance: 1 / 6 }, { id: 'tuskbreaker', chance: 1 / 20 }, { id: 'ironhide_legs', chance: 1 / 16 }] });
  M('veilqueen', { name: 'The Veil Queen', lair: 'veilviper', lvl: 136, hp: 900, att: 126, attBonus: 100, def: 114, defBonus: 96, maxHit: 28, speed: 5, aggressive: true, shape: 'drake', size: 2, scale: 1.9,
    pal: PAL_DRAKE('#0e2a0e', '#143a12', '#1e4a18', '#3a7a1e', '#58a030', '#f0e040', '#ffffa0'),
    drops: [{ id: 'coins', min: 6000, max: 15000, chance: 1 }, { id: 'rift_shard', min: 3, max: 6, chance: 1 }, { id: 'growth_rune', min: 60, max: 150, chance: 0.6 },
      { id: 'riftsteel_gauntlets', chance: 1 / 6 }, { id: 'veilfang_bow', chance: 1 / 22 }, { id: 'viperscale_body', chance: 1 / 18 }] });
  M('paleshepherd', { name: 'The Pale Shepherd', lair: 'palewalker', lvl: 138, hp: 900, att: 124, attBonus: 98, def: 120, defBonus: 100, maxHit: 28, speed: 7, aggressive: true, shape: 'human', c: '#f0f4fa', size: 2, scale: 1.7,
    drops: [{ id: 'coins', min: 7000, max: 16000, chance: 1 }, { id: 'rift_shard', min: 3, max: 6, chance: 1 }, { id: 'storm_rune', min: 60, max: 150, chance: 0.6 }, { id: 'big_bones', min: 3, max: 5, chance: 1 },
      { id: 'riftsteel_helm', chance: 1 / 6 }, { id: 'palefrost_staff', chance: 1 / 22 }, { id: 'shepherds_hood', chance: 1 / 18 }] });
  M('prismwyrm', { name: 'Prism, the Glass Wyrm', lair: 'glasswyrm', lvl: 148, hp: 1100, att: 132, attBonus: 106, def: 128, defBonus: 108, maxHit: 30, speed: 8, aggressive: true, shape: 'drake', size: 2, scale: 2.2,
    pal: PAL_DRAKE('#2a5a6a', '#3a6a7a', '#6aa8c0', '#c0f0ff', '#e0fcff', '#ffffff', '#ffffff'),
    drops: [{ id: 'coins', min: 10000, max: 22000, chance: 1 }, { id: 'rift_shard', min: 4, max: 8, chance: 1 }, { id: 'drake_bones', min: 2, max: 4, chance: 1 }, { id: 'starmetal_ore', min: 3, max: 6, chance: 0.6 },
      { id: 'riftsteel_legs', chance: 1 / 6 }, { id: 'prism_amulet', chance: 1 / 24 }, { id: 'prismscale_boots', chance: 1 / 18 }] });
  M('riftwarden', { name: 'The Riftwarden', lair: 'riftsentinel', lvl: 154, hp: 1200, att: 134, attBonus: 108, def: 138, defBonus: 118, maxHit: 31, speed: 9, shape: 'golem', size: 2, scale: 2,
    pal: PAL_GOLEM('#141e2a', '#0e1620', '#1a2634', '#7ad0ff', '#e0f8ff'),
    drops: [{ id: 'coins', min: 12000, max: 26000, chance: 1 }, { id: 'rift_shard', min: 5, max: 10, chance: 1 }, { id: 'starmetal_bar', min: 2, max: 6, chance: 0.6 },
      { id: 'riftsteel_shield', chance: 1 / 6 }, { id: 'riftwarden_claws', chance: 1 / 24 }, { id: 'riftcore_gauntlets', chance: 1 / 18 }] });

  // ------------------------------------------------------------ a quest to hunt them all
  item('southern_hunters_cape', { name: "Southern hunter's cape", value: 600000, questItem: true, icon: { shape: 'cape', c: '#2a3a5a', c2: '#e8c14a' },
    slot: 'cape', def: 22, acc: 24, str: 24, racc: 24, rstr: 6, macc: 24, mdmg: 6, req: { defence: 90 } });
  G.QUEST_GIVERS.hollis = { name: 'Huntmaster Hollis', town: 'Southmoor', dx: 4, dy: -3, skin: '#b88a66', hair: '#7a5a3a', body: '#4a5a3a', legs: '#2a2a1e', belt: '#e8c14a', weapon: { shape: 'bow', c: '#7a5a3a' } };
  G.QUESTS.push(
    { id: 'southernthrones', name: 'Five Thrones of the South', giver: 'hollis', diff: 'Grandmaster', qp: 6, req: { skills: { attack: 90, defence: 90, slayer: 85 }, quests: ['southward'] },
      desc: "Every beast of the Sunderlands answers to something bigger. Huntmaster Hollis keeps a list of the five that rule the wilds, and none of the names are crossed off yet.",
      steps: [
        { type: 'kill', mon: 'grandsiretusk', n: 1, text: 'Bring down Grandsire Tusk in Starfall Basin.' },
        { type: 'kill', mon: 'veilqueen', n: 1, text: 'Slay the Veil Queen under the Thornveil.' },
        { type: 'kill', mon: 'paleshepherd', n: 1, text: 'Put the Pale Shepherd to rest in the Pale Teeth.' },
        { type: 'kill', mon: 'prismwyrm', n: 1, text: 'Shatter Prism, the Glass Wyrm.' },
        { type: 'kill', mon: 'riftwarden', n: 1, text: 'Break the Riftwarden.' },
        { type: 'talk', npc: 'hollis', text: 'Report the five kills to Huntmaster Hollis.' },
      ],
      reward: { xp: { attack: 100000, strength: 100000, defence: 100000, ranged: 60000, magic: 60000, slayer: 120000 }, coins: 200000, items: { southern_hunters_cape: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();

// ---------------------------------------------------------------------------
// More Sunderlands quests: skilling errands in each town, and a last
// grandmaster fight in Duskcrown once the King and the five beasts are down.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));
  // seeds the old kingdoms never had a source for: the southern beasts carry them
  const addDrops = (mon, ...d) => G.MONSTERS[mon].drops.push(...d);
  addDrops('tusker', { id: 'pumpkin_seed', min: 1, max: 3, chance: 0.08 }, { id: 'strawberry_seed', min: 1, max: 2, chance: 0.06 });
  addDrops('veilviper', { id: 'sunblossom_seed', min: 1, max: 2, chance: 0.07 }, { id: 'sunblossom', chance: 0.06 });
  addDrops('gloamstalker', { id: 'duskthorn_seed', min: 1, max: 2, chance: 0.06 }, { id: 'duskthorn', chance: 0.06 });
  Q('harbour_boots', "Harbourwarden's boots", 'boots', '#2a3a5a', { slot: 'feet', def: 22, acc: 5, str: 5, racc: 6, req: { defence: 80 }, value: 200000 });
  Q('gloamwick_charm', 'Gloamwick charm', 'amulet', '#3a2a4a', { slot: 'neck', macc: 16, mdmg: 4, def: 6, acc: 6, str: 6, value: 220000, c2: '#c040ff' });
  Q('starstag_cowl', 'Starstag cowl', 'coif', '#e8e4ff', { slot: 'head', def: 28, racc: 22, rstr: 4, req: { ranged: 85 }, value: 260000 });
  Q('rimeglass_orb', 'Rimeglass orb', 'shield', '#a8e0f0', { slot: 'shield', def: 40, macc: 18, mdmg: 4, req: { magic: 85 }, value: 280000 });
  Q('smugglers_gloves', "Smuggler's gloves", 'gloves', '#2a5a2a', { slot: 'hands', def: 18, acc: 10, str: 8, racc: 10, req: { thieving: 80 }, value: 220000 });
  Q('duskcrown_aegis', 'Duskcrown aegis', 'shield', '#4a3a6a', { slot: 'shield', def: 112, str: 6, acc: 6, macc: 4, racc: 4, req: { defence: 95 }, value: 2200000, c2: '#e8c14a' });

  G.QUESTS.push(
    { id: 'southharbour', name: 'Harbour of the South', giver: 'harrow', diff: 'Master', qp: 2, req: { skills: { sailing: 70, fishing: 80, construction: 65 }, quests: ['southward'] },
      desc: "Southmoor's docks were built by sailors who didn't plan on staying. Harrow wants them rebuilt properly, and the harbour stores filled before the winter swells.",
      steps: [
        { type: 'give', items: { elder_plank: 15 }, text: 'Bring 15 elder planks to rebuild the piers.' },
        { type: 'give', items: { manta_ray: 15 }, text: 'Stock the harbour stores with 15 manta rays.' },
        { type: 'talk', npc: 'brann', text: 'Ask Forgemaster Brann in Cinderhollow for iron for the harbour chains.' },
        { type: 'give', npc: 'brann', items: { umbrite_bar: 6 }, text: 'Give Brann 6 umbrite bars to forge the chains.' },
      ],
      reward: { xp: { sailing: 50000, fishing: 40000, construction: 40000 }, coins: 50000, items: { harbour_boots: 1 } } },
    { id: 'gloamremedies', name: 'Gloamwick Remedies', giver: 'fenorla', diff: 'Master', qp: 2, req: { skills: { herblore: 80, farming: 75 }, quests: ['southward'] },
      desc: "The fen air rots the lungs of everyone in Gloamwick. Orla brews the cure, but her herb beds have drowned.",
      steps: [
        { type: 'give', items: { duskthorn: 15, sunblossom: 10 }, text: 'Bring 15 duskthorn and 10 sunblossom.' },
        { type: 'give', items: { champion_draught: 5 }, text: 'Brew 5 champion draughts for the fen-wardens.' },
        { type: 'give', items: { moth_dust: 10 }, text: 'Bring 10 pinches of moth dust for the smoke-cure.' },
      ],
      reward: { xp: { herblore: 70000, farming: 50000 }, coins: 50000, items: { gloamwick_charm: 1 } } },
    { id: 'starstags', name: 'The Starstag Hunt', giver: 'liesel', diff: 'Master', qp: 2, req: { skills: { hunter: 90, ranged: 80 }, quests: ['tuskers'] },
      desc: "Starfall is named for the stags that glow on the ridges at night. Liesel wants hides for the town's banners — and the tuskers kept off the hunters' backs.",
      steps: [
        { type: 'give', items: { starstag_hide: 8 }, text: 'Bring 8 star stag hides.' },
        { type: 'give', items: { storm_plume: 10 }, text: 'Bring 10 storm plumes for the banner trim.' },
        { type: 'kill', mon: 'tusker', n: 10, text: 'Keep 10 tuskers off the hunting grounds.' },
      ],
      reward: { xp: { hunter: 90000, ranged: 50000 }, coins: 60000, items: { starstag_cowl: 1 } } },
    { id: 'rimeglass', name: 'Rimeglass', giver: 'sigrun', diff: 'Master', qp: 3, req: { skills: { runecraft: 85, magic: 85, crafting: 75 }, quests: ['paleseer'] },
      desc: "Sigrun saw an orb of rimeglass in her fire: glass from Glasshold, charged with storm and void. She has never been wrong yet.",
      steps: [
        { type: 'talk', npc: 'imre', text: 'Ask Glazier Imre in Glasshold to blow the glass.' },
        { type: 'give', npc: 'imre', items: { diamond: 5 }, text: 'Give Imre 5 cut diamonds for the glass.' },
        { type: 'give', items: { storm_rune: 300, void_rune: 300 }, text: 'Bring Sigrun 300 storm runes and 300 void runes to charge it.' },
      ],
      reward: { xp: { runecraft: 80000, magic: 60000, crafting: 40000 }, coins: 60000, items: { rimeglass_orb: 1 } } },
    { id: 'smugglersrun', name: "The Smuggler's Run", giver: 'quill', diff: 'Master', qp: 2, req: { skills: { thieving: 80, agility: 80 }, quests: ['veiltrade'] },
      desc: "Quill's best goods come up the back trails, and she'd rather nobody in Duskcrown asked how. Run the trails once and come back with the gems.",
      steps: [
        { type: 'visit', town: 'Gloamwick', text: 'Slip through the fen to Gloamwick.' },
        { type: 'visit', town: 'Palefrost', text: 'Cross the Pale Teeth to Palefrost.' },
        { type: 'visit', town: 'Duskcrown', text: 'Make the drop in Duskcrown.' },
        { type: 'give', items: { ruby: 8, diamond: 4 }, text: 'Bring Quill 8 rubies and 4 diamonds.' },
      ],
      reward: { xp: { thieving: 80000, agility: 60000 }, coins: 90000, items: { smugglers_gloves: 1 } } },
    { id: 'kingsecho', name: 'Echoes of the Crown', giver: 'vashra', diff: 'Grandmaster', qp: 5, req: { skills: { attack: 95, defence: 95, prayer: 85, slayer: 90 }, quests: ['sunderedking', 'southernthrones'] },
      desc: "The Sundered King fell, but the rift under his throne didn't close. Vashra hears him still. Break what guards the rift, then break him again.",
      steps: [
        { type: 'kill', mon: 'riftsentinel', n: 20, text: 'Shatter 20 rift sentinels.' },
        { type: 'kill', mon: 'riftwarden', n: 1, text: 'Break the Riftwarden.' },
        { type: 'give', items: { rift_shard: 25 }, text: 'Bring Vashra 25 rift shards to seal the rift.' },
        { type: 'kill', mon: 'sunderedking', n: 1, text: 'Defeat the Sundered King a final time.' },
      ],
      reward: { xp: { attack: 150000, defence: 150000, prayer: 80000, slayer: 120000 }, coins: 300000, items: { duskcrown_aegis: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();
