'use strict';
// ---------------------------------------------------------------------------
// The Solmarch: the sunrise lands east of Eldrenn, for the upper-middle levels
// (monsters ~60–92, bosses 96–122) — the step between Eldrenn and the far north
// and south. Monsters, bosses and treasures, the Dawnport slayer master, quest
// givers and quests. The land is built at the end of G.buildWorld.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const I = (id, name, shape, c, o) => item(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));
  const U = o => Object.assign({ unique: true }, o);

  // ------------------------------------------------------------ boss treasures
  I('sun_amber', 'Sun amber', 'gem', '#f0a830', { value: 900, stack: true });
  I('goldmane_cloak', 'Goldmane cloak', 'cape', '#d8a840', U({ slot: 'cape', def: 12, acc: 12, str: 12, racc: 12, rstr: 4, macc: 12, mdmg: 4, req: { defence: 65 }, value: 300000 }));
  I('steppe_fang', 'Steppe fang', 'dagger', '#e8d8a0', U({ slot: 'weapon', acc: 104, str: 92, speed: 5, req: { attack: 70 }, value: 350000 }));
  I('admirals_cutlass', "Admiral's cutlass", 'sword', '#c8c0b0', U({ slot: 'weapon', acc: 112, str: 104, speed: 6, req: { attack: 75 }, value: 450000 }));
  I('corsair_tricorne', 'Corsair tricorne', 'hood', '#3a2a2a', U({ slot: 'head', def: 34, acc: 6, str: 6, racc: 6, req: { defence: 70 }, value: 260000 }));
  I('basilisk_eye', 'Basilisk eye', 'amulet', '#7ac04a', U({ slot: 'neck', acc: 12, str: 12, def: 6, racc: 12, macc: 12, mdmg: 3, value: 500000, c2: '#f0e040' }));
  I('basiliskscale_shield', 'Basiliskscale shield', 'shield', '#4a7a3a', U({ slot: 'shield', def: 78, str: 2, req: { defence: 75 }, value: 380000 }));
  I('shadowpelt_bow', 'Shadowpelt bow', 'bow', '#2a2a2a', U({ slot: 'weapon', ranged: true, range: 8, speed: 4, racc: 114, rstr: 18, req: { ranged: 75 }, value: 480000, c2: 'short' }));
  I('prowler_boots', 'Prowler boots', 'boots', '#2a3a2a', U({ slot: 'feet', def: 18, acc: 4, str: 4, racc: 8, req: { defence: 70 }, value: 250000 }));
  I('saffron_staff', 'Saffron staff', 'staff', '#e8a030', U({ slot: 'weapon', magic: true, macc: 74, mdmg: 30, acc: 8, str: 8, speed: 9, req: { magic: 78 }, value: 520000, c2: '#ffe080' }));
  I('wyrmsand_robe', 'Wyrmsand robe', 'robe', '#d8b070', U({ slot: 'body', def: 40, macc: 24, mdmg: 4, req: { magic: 75 }, value: 300000 }));
  I('amber_maul', 'Amber maul', 'maul', '#f0a830', U({ slot: 'weapon', acc: 88, str: 150, speed: 9, twoHanded: true, req: { attack: 80, strength: 80 }, value: 600000 }));
  I('amberplate_body', 'Amberplate body', 'body', '#c88a2a', U({ slot: 'body', def: 128, str: 3, req: { defence: 82 }, value: 650000 }));
  I('sunwarden_blade', "Sunwarden's blade", 'greatsword', '#ffe080', U({ slot: 'weapon', acc: 124, str: 156, speed: 8, twoHanded: true, req: { attack: 85, strength: 85 }, value: 900000 }));
  I('sunwarden_helm', "Sunwarden's helm", 'helm', '#e8c14a', U({ slot: 'head', def: 64, acc: 6, str: 6, racc: 6, macc: 6, req: { defence: 85 }, value: 700000 }));

  // ------------------------------------------------------------ monsters
  const PAL_BOAR = (a, b, c) => ({ '#6b4a2f': a, '#5e4129': b, '#3a2818': c });
  const PAL_GOLEM = (a, b, c, d, e) => ({ '#6e7560': a, '#5a6050': b, '#5f6652': c, '#4f7a3a': d, '#b4ff6a': e });
  const PAL_WOLF = (a, b, c, d, e, f, g) => ({ '#8d8d92': a, '#7d7d82': b, '#6d6d72': c, '#5d5d62': d, '#b8b8bc': e, '#9d9da2': f, '#f0d040': g });
  const PAL_DRAKE = (a, b, c, d, e, f, g) => ({ '#6e1c14': a, '#7e2218': b, '#9e2b1f': c, '#c2452e': d, '#d05238': e, '#d8a060': f, '#e8d8b0': g });
  const RARE = (r, ...ids) => ids.map(id => ({ id, chance: r }));
  const M = (id, o) => { G.MONSTERS[id] = Object.assign({ east: true, respawn: 40 }, o); };
  M('steppestalker', { name: 'Steppe stalker', lvl: 60, hp: 84, att: 56, attBonus: 38, def: 50, defBonus: 38, maxHit: 10, speed: 5, aggressive: true, shape: 'wolf', size: 1.2,
    pal: PAL_WOLF('#c8a060', '#b89050', '#a88040', '#987030', '#e8d0a0', '#d0b080', '#f0a020'),
    drops: [{ id: 'coins', min: 40, max: 160, chance: 1 }, { id: 'raw_meat', chance: 0.9 }, { id: 'fox_fur', chance: 0.12 }, { id: 'sun_amber', chance: 0.04 }, ...RARE(1 / 140, 'cobalt_helm', 'cobalt_legs')] });
  M('hornboar', { name: 'Horned steppe boar', lvl: 64, hp: 96, att: 58, attBonus: 40, def: 56, defBonus: 42, maxHit: 11, speed: 8, shape: 'boar', size: 1.4,
    pal: PAL_BOAR('#8a5a2a', '#7a4e24', '#3a2414'),
    drops: [{ id: 'coins', min: 50, max: 180, chance: 1 }, { id: 'raw_meat', chance: 1 }, { id: 'hide', min: 1, max: 2, chance: 0.6 }, { id: 'sweetcorn_seed', min: 1, max: 3, chance: 0.08 }, { id: 'sun_amber', chance: 0.04 }, ...RARE(1 / 140, 'cobalt_body', 'cobalt_shield')] });
  M('sanddrake', { name: 'Saffron sand-drake', lvl: 70, hp: 104, att: 64, attBonus: 46, def: 60, defBonus: 46, maxHit: 12, speed: 7, aggressive: true, shape: 'drake', size: 1.2,
    pal: PAL_DRAKE('#8a5a1e', '#9a6a24', '#b8802a', '#e0a840', '#f0c050', '#f8e0a0', '#fff4d0'),
    drops: [{ id: 'coins', min: 70, max: 220, chance: 1 }, { id: 'drake_bones', chance: 1 }, { id: 'drake_scale', chance: 0.12 }, { id: 'sun_amber', chance: 0.05 }, ...RARE(1 / 130, 'titanite_helm', 'cobalt_sword')] });
  M('corsair', { name: 'Dune corsair', lvl: 74, hp: 108, att: 68, attBonus: 50, def: 64, defBonus: 50, maxHit: 12, speed: 6, aggressive: true, shape: 'human', c: '#a84a2a', size: 1.05,
    drops: [{ id: 'coins', min: 100, max: 300, chance: 1 }, { id: 'bones', chance: 1 }, { id: 'gold_bar', chance: 0.08 }, { id: 'uncut_emerald', chance: 0.06 }, { id: 'sun_amber', chance: 0.05 }, ...RARE(1 / 120, 'titanite_sword', 'titanite_helm')] });
  M('mirebasilisk', { name: 'Reedmire basilisk', lvl: 76, hp: 112, att: 70, attBonus: 50, def: 66, defBonus: 52, maxHit: 13, speed: 6, aggressive: true, shape: 'drake', size: 1.15,
    pal: PAL_DRAKE('#1e3a1a', '#284a22', '#345a2a', '#5a8a3a', '#6a9a44', '#c8d860', '#f0f0a0'),
    drops: [{ id: 'coins', min: 90, max: 280, chance: 1 }, { id: 'drake_scale', chance: 0.15 }, { id: 'moonpetal', chance: 0.08 }, { id: 'growth_rune', min: 5, max: 20, chance: 0.3 }, { id: 'sun_amber', chance: 0.05 }, ...RARE(1 / 120, 'titanite_legs', 'titanite_shield')] });
  M('prowler', { name: 'Tidewood prowler', lvl: 80, hp: 116, att: 74, attBonus: 54, def: 66, defBonus: 52, maxHit: 14, speed: 5, aggressive: true, shape: 'wolf', size: 1.2,
    pal: PAL_WOLF('#3a3a30', '#30302a', '#262620', '#1c1c18', '#5a5a48', '#484838', '#80f060'),
    drops: [{ id: 'coins', min: 100, max: 300, chance: 0.9 }, { id: 'raw_meat', chance: 0.8 }, { id: 'salamander_hide', chance: 0.08 }, { id: 'sunblossom_seed', chance: 0.04 }, { id: 'sun_amber', chance: 0.06 }, ...RARE(1 / 110, 'titanite_body', 'titanite_sword')] });
  M('ambergolem', { name: 'Amber golem', lvl: 84, hp: 138, att: 74, attBonus: 54, def: 82, defBonus: 66, maxHit: 14, speed: 9, shape: 'golem', size: 1.5,
    pal: PAL_GOLEM('#b8802a', '#a07024', '#ac7826', '#f0b040', '#fff0a0'),
    drops: [{ id: 'coins', min: 120, max: 340, chance: 0.9 }, { id: 'titanite_ore', min: 1, max: 2, chance: 0.25 }, { id: 'coal', min: 2, max: 4, chance: 0.5 }, { id: 'stone_rune', min: 20, max: 50, chance: 0.3 }, { id: 'sun_amber', chance: 0.07 }, ...RARE(1 / 110, 'emberite_helm', 'titanite_body')] });
  M('cinderhound', { name: 'Cinderhorn hound', lvl: 88, hp: 128, att: 82, attBonus: 60, def: 74, defBonus: 58, maxHit: 15, speed: 5, aggressive: true, shape: 'wolf', size: 1.25,
    pal: PAL_WOLF('#5a2a1a', '#4a2216', '#3a1a10', '#2a120a', '#a84a2a', '#7a3a20', '#ffa020'),
    drops: [{ id: 'coins', min: 130, max: 380, chance: 0.9 }, { id: 'raw_meat', chance: 0.8 }, { id: 'ember_rune', min: 10, max: 35, chance: 0.35 }, { id: 'newt_scale', chance: 0.08 }, { id: 'sun_amber', chance: 0.07 }, ...RARE(1 / 100, 'emberite_sword', 'emberite_helm')] });
  M('sunsentinel', { name: 'Sunspire sentinel', lvl: 92, hp: 136, att: 84, attBonus: 62, def: 82, defBonus: 64, maxHit: 15, speed: 6, aggressive: true, shape: 'human', c: '#e8c14a', size: 1.05,
    drops: [{ id: 'coins', min: 150, max: 420, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'storm_rune', min: 8, max: 25, chance: 0.3 }, { id: 'emberite_bar', chance: 0.08 }, { id: 'sun_amber', chance: 0.08 }, ...RARE(1 / 100, 'emberite_body', 'emberite_legs')] });

  // bosses: each lives among its kin (placed by G.addBossSpawns)
  const B = (id, o) => M(id, Object.assign({ boss: true, respawn: 200 }, o));
  B('goldmane', { name: 'Goldmane, the Steppe King', lair: 'steppestalker', lvl: 96, hp: 560, att: 88, attBonus: 70, def: 80, defBonus: 66, maxHit: 20, speed: 5, aggressive: true, shape: 'wolf', size: 2, scale: 2,
    pal: PAL_WOLF('#e8b850', '#d8a840', '#c89830', '#b88820', '#fff0b0', '#f0d080', '#ff6020'),
    drops: [{ id: 'coins', min: 2500, max: 6000, chance: 1 }, { id: 'sun_amber', min: 3, max: 6, chance: 1 }, { id: 'raw_meat', min: 3, max: 6, chance: 1 },
      { id: 'cobalt_body', chance: 1 / 6 }, { id: 'steppe_fang', chance: 1 / 18 }, { id: 'goldmane_cloak', chance: 1 / 15 }] });
  B('admiralsallow', { name: 'Admiral Sallow', lair: 'corsair', lvl: 100, hp: 600, att: 92, attBonus: 74, def: 86, defBonus: 70, maxHit: 21, speed: 6, aggressive: true, shape: 'human', c: '#6a2a2a', size: 2, scale: 1.7,
    drops: [{ id: 'coins', min: 4000, max: 9000, chance: 1 }, { id: 'sun_amber', min: 3, max: 6, chance: 1 }, { id: 'gold_bar', min: 2, max: 5, chance: 0.6 }, { id: 'emerald', min: 1, max: 3, chance: 0.4 },
      { id: 'titanite_body', chance: 1 / 6 }, { id: 'admirals_cutlass', chance: 1 / 18 }, { id: 'corsair_tricorne', chance: 1 / 14 }] });
  B('shadowpelt', { name: 'Shadowpelt', lair: 'prowler', lvl: 104, hp: 620, att: 98, attBonus: 78, def: 88, defBonus: 72, maxHit: 22, speed: 4, aggressive: true, shape: 'wolf', size: 2, scale: 1.9,
    pal: PAL_WOLF('#141414', '#101010', '#0c0c0c', '#080808', '#2a2a2a', '#1e1e1e', '#a0ff40'),
    drops: [{ id: 'coins', min: 4000, max: 9000, chance: 1 }, { id: 'sun_amber', min: 3, max: 6, chance: 1 }, { id: 'salamander_hide', min: 2, max: 4, chance: 0.6 },
      { id: 'titanite_legs', chance: 1 / 6 }, { id: 'shadowpelt_bow', chance: 1 / 18 }, { id: 'prowler_boots', chance: 1 / 14 }] });
  B('grandbasilisk', { name: 'The Grand Basilisk', lair: 'mirebasilisk', lvl: 106, hp: 660, att: 98, attBonus: 78, def: 94, defBonus: 76, maxHit: 22, speed: 6, aggressive: true, shape: 'drake', size: 2, scale: 2,
    pal: PAL_DRAKE('#0e2a0e', '#163a14', '#204a1c', '#4a8a2a', '#5aa030', '#f0e040', '#ffffa0'),
    drops: [{ id: 'coins', min: 4500, max: 10000, chance: 1 }, { id: 'sun_amber', min: 3, max: 6, chance: 1 }, { id: 'drake_bones', min: 2, max: 3, chance: 1 }, { id: 'growth_rune', min: 40, max: 100, chance: 0.6 },
      { id: 'titanite_shield', chance: 1 / 6 }, { id: 'basilisk_eye', chance: 1 / 20 }, { id: 'basiliskscale_shield', chance: 1 / 15 }] });
  B('saffronwyrm', { name: 'The Saffron Wyrm', lair: 'sanddrake', lvl: 110, hp: 700, att: 100, attBonus: 80, def: 96, defBonus: 78, maxHit: 23, speed: 7, aggressive: true, shape: 'drake', size: 2, scale: 2.2,
    pal: PAL_DRAKE('#6a3a0e', '#7a4a14', '#a0661e', '#e8a030', '#f8c040', '#fff0a0', '#ffffff'),
    drops: [{ id: 'coins', min: 5000, max: 11000, chance: 1 }, { id: 'sun_amber', min: 4, max: 7, chance: 1 }, { id: 'drake_bones', min: 2, max: 4, chance: 1 }, { id: 'drake_scale', min: 1, max: 3, chance: 0.6 },
      { id: 'emberite_helm', chance: 1 / 6 }, { id: 'saffron_staff', chance: 1 / 20 }, { id: 'wyrmsand_robe', chance: 1 / 15 }] });
  B('ambertitan', { name: 'The Amber Titan', lair: 'ambergolem', lvl: 114, hp: 820, att: 102, attBonus: 82, def: 112, defBonus: 94, maxHit: 24, speed: 9, shape: 'golem', size: 2, scale: 2.1,
    pal: PAL_GOLEM('#d8962a', '#c08624', '#cc8e28', '#ffd060', '#ffffff'),
    drops: [{ id: 'coins', min: 6000, max: 12000, chance: 1 }, { id: 'sun_amber', min: 4, max: 8, chance: 1 }, { id: 'titanite_bar', min: 3, max: 6, chance: 0.6 },
      { id: 'emberite_body', chance: 1 / 6 }, { id: 'amber_maul', chance: 1 / 20 }, { id: 'amberplate_body', chance: 1 / 16 }] });
  B('sunwarden', { name: 'The Sunspire Warden', lair: 'sunsentinel', lvl: 122, hp: 880, att: 110, attBonus: 88, def: 108, defBonus: 90, maxHit: 25, speed: 6, aggressive: true, shape: 'human', c: '#f0d060', size: 2, scale: 1.7,
    drops: [{ id: 'coins', min: 8000, max: 16000, chance: 1 }, { id: 'sun_amber', min: 5, max: 9, chance: 1 }, { id: 'emberite_bar', min: 3, max: 6, chance: 0.6 },
      { id: 'emberite_legs', chance: 1 / 5 }, { id: 'sunwarden_blade', chance: 1 / 22 }, { id: 'sunwarden_helm', chance: 1 / 18 }] });
  // [type, danger the area should have, biomes] — read by the world builder
  G.EAST_MON = [
    ['steppestalker', 0.46, 'temperate'], ['hornboar', 0.5, 'temperate'], ['sanddrake', 0.56, 'desert'], ['corsair', 0.6, 'desert'],
    ['mirebasilisk', 0.62, 'swamp'], ['prowler', 0.66, 'jungle'], ['ambergolem', 0.7, 'desert ash'], ['cinderhound', 0.74, 'ash'], ['sunsentinel', 0.8, 'snow'],
  ];

  // ------------------------------------------------------------ slayer: the Dawnport master hands out Solmarch tasks
  const prevAssign = G.slayerAssign;
  G.slayerAssign = master => {
    if (!(master && master.east)) return prevAssign(master);
    const p = G.player, cb = G.combatLevel();
    if (G.lvl('slayer') < 40 || cb < 60) {
      G.msg('Sabre-Captain Idra laughs: "Slayer 40 and combat level 60, friend. Then we talk."', 'bad');
      return prevAssign(master);
    }
    const present = new Set(G.SPAWNS.map(z => z.type));
    let c = Object.keys(G.MONSTERS).filter(k => G.MONSTERS[k].east && !G.MONSTERS[k].boss && present.has(k) && G.MONSTERS[k].lvl <= cb * 1.3 + 8);
    if (!c.length) c = ['steppestalker'];
    const type = c[Math.floor(Math.random() * c.length)], n = G.randInt(20, 40);
    p.slayer = { type, left: n, total: n, isle: true };   // (isle: the bigger, double-XP kind of task)
    G.msg(`Solmarch slayer task: kill ${n} ${G.plural(G.MONSTERS[type].name)}. (These tasks give double Slayer XP.)`, 'lvl');
    return p.slayer;
  };

  // ------------------------------------------------------------ quest givers
  Object.assign(G.QUEST_GIVERS, {
    oriel:   { name: 'Harbourmaster Oriel',  town: 'Dawnport',  dx: -4, dy: 3, skin: '#c89a70', hair: '#2a1a10', body: '#2a5a7a', legs: '#2a2a3a', belt: '#f0a830', weapon: { shape: 'sword', c: '#cfd6dd' } },
    sefton:  { name: 'Herdmaster Sefton',    town: 'Goldmere',  dx: 4,  dy: 3, skin: '#d8a880', hair: '#a87a3a', body: '#8a6a2a', legs: '#4a3a2a', belt: '#e8c14a', weapon: { shape: 'staff', c: '#8a6a3a' } },
    zahra:   { name: 'Glassblower Zahra',    town: 'Saffra',    dx: -4, dy: 3, skin: '#a87050', hair: '#1a1a1a', body: '#e8a030', legs: '#6a4a2a', belt: '#a8e0f0' },
    bram:    { name: 'Quarrymaster Bram',    town: 'Amberfall', dx: 4,  dy: 3, skin: '#c89a76', hair: '#5a5a5a', body: '#6a5a4a', legs: '#3a3028', belt: '#f0a830', weapon: { shape: 'pickaxe', c: '#8d9196' } },
    marisol: { name: 'Ranger Marisol',       town: 'Tidewatch', dx: -4, dy: 3, skin: '#b88a66', hair: '#3a2a1a', body: '#2a5a3a', legs: '#2a3a2a', belt: '#80f060', weapon: { shape: 'bow', c: '#7a5a3a' } },
    teodor:  { name: 'Reedwarden Teodor',    town: 'Reedholm',  dx: 4,  dy: 3, skin: '#d0b090', hair: '#7a6a4a', body: '#4a5a3a', legs: '#2a3020', belt: '#c8d860', weapon: { shape: 'staff', c: '#5a4a2a' } },
    liora:   { name: 'Sun-Priestess Liora',  town: 'Sunspire',  dx: -4, dy: 3, skin: '#f0d8c0', hair: '#f0e0a0', body: '#f0e0b0', legs: '#b89a5a', belt: '#e8c14a', weapon: { shape: 'staff', c: '#ffe080' } },
    vulcan:  { name: 'Smith-Elder Dorran',   town: 'Ashkettle', dx: 4,  dy: 3, skin: '#8a5a3a', hair: '#c8c8c8', body: '#5a3020', legs: '#2a1a14', belt: '#ffa020', weapon: { shape: 'hammer', c: '#8d9196' } },
  });

  // ------------------------------------------------------------ quest rewards
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));
  Q('dawnport_compass', 'Dawnport compass', 'amulet', '#f0a830', { slot: 'neck', acc: 8, str: 8, def: 5, racc: 8, macc: 8, value: 60000, c2: '#2a5a7a' });
  Q('herders_gloves', "Herder's gloves", 'gloves', '#8a6a2a', { slot: 'hands', def: 14, acc: 7, str: 7, req: { defence: 55 }, value: 50000 });
  Q('steppe_hood', 'Steppe-rider hood', 'coif', '#c8a060', { slot: 'head', def: 20, racc: 14, rstr: 2, req: { ranged: 60 }, value: 90000 });
  Q('saffron_lens', 'Saffron lens', 'ring', '#e8a030', { slot: 'ring', macc: 10, racc: 10, def: 4, value: 120000, c2: '#a8e0f0' });
  Q('privateers_boots', "Privateer's boots", 'boots', '#3a2a2a', { slot: 'feet', def: 18, acc: 5, str: 5, racc: 4, req: { defence: 65 }, value: 110000 });
  Q('tidewood_cloak', 'Tidewood cloak', 'cape', '#2a5a3a', { slot: 'cape', def: 12, acc: 10, str: 10, racc: 12, rstr: 3, macc: 10, value: 120000 });
  Q('reedwarden_amulet', "Reedwarden's amulet", 'amulet', '#4a5a3a', { slot: 'neck', macc: 12, mdmg: 3, def: 6, acc: 4, str: 4, value: 140000, c2: '#c8d860' });
  Q('quarry_gauntlets', 'Quarry gauntlets', 'gloves', '#6a5a4a', { slot: 'hands', def: 22, acc: 11, str: 13, req: { defence: 75 }, value: 160000 });
  Q('ashkettle_apron', 'Ashkettle apron', 'body', '#5a3020', { slot: 'body', def: 70, str: 4, req: { defence: 70 }, value: 150000 });
  Q('sunpriest_robe', 'Sun-priest robe', 'robe', '#f0e0b0', { slot: 'body', def: 46, macc: 26, mdmg: 5, req: { magic: 80 }, value: 260000 });
  Q('solar_crest', 'Solar crest', 'shield', '#e8c14a', { slot: 'shield', def: 96, str: 4, acc: 4, macc: 4, racc: 4, req: { defence: 88 }, value: 900000, c2: '#ff6020' });

  // ------------------------------------------------------------ quests
  G.QUESTS.push(
    { id: 'solmarch', name: 'Dawn over the Solmarch', giver: 'oriel', diff: 'Experienced', qp: 3, req: { skills: { sailing: 45 }, qp: 30, quests: ['farshore'] },
      desc: "Past the eastern edge of Eldrenn, the sun comes up over a country nobody has mapped. Oriel has a harbour, a ship and no idea what's inland.",
      steps: [
        { type: 'visit', town: 'Goldmere', text: 'Ride out across the steppe to Goldmere.' },
        { type: 'talk', npc: 'sefton', text: 'Meet Herdmaster Sefton.' },
        { type: 'visit', town: 'Saffra', text: 'Cross the dunes to Saffra.' },
        { type: 'visit', town: 'Tidewatch', text: 'Go south into the jungle to Tidewatch.' },
        { type: 'talk', npc: 'oriel', text: 'Report back to Harbourmaster Oriel in Dawnport.' },
      ],
      reward: { xp: { sailing: 15000, agility: 12000 }, coins: 15000, items: { dawnport_compass: 1 } } },
    { id: 'steppeherds', name: 'Herds of the Goldsteppe', giver: 'sefton', diff: 'Experienced', qp: 2, req: { skills: { attack: 60, strength: 60 }, quests: ['solmarch'] },
      desc: "The horned boars have taken to charging Sefton's herds. He needs the boars thinned and their hides for new tents.",
      steps: [
        { type: 'kill', mon: 'hornboar', n: 15, text: 'Thin out 15 horned steppe boars.' },
        { type: 'give', items: { hide: 12 }, text: 'Bring 12 hides for the tents.' },
      ],
      reward: { xp: { attack: 25000, strength: 25000 }, coins: 20000, items: { herders_gloves: 1 } } },
    { id: 'steppeking', name: 'The Steppe King', giver: 'sefton', diff: 'Master', qp: 3, req: { skills: { ranged: 65, slayer: 45 }, quests: ['steppeherds'] },
      desc: "Every herder on the steppe knows Goldmane: a stalker the size of a horse, with a mane like a grass fire. This year he's started taking the foals.",
      steps: [
        { type: 'kill', mon: 'steppestalker', n: 15, text: 'Break up his pack: 15 steppe stalkers.' },
        { type: 'kill', mon: 'goldmane', n: 1, text: 'Slay Goldmane, the Steppe King.' },
      ],
      reward: { xp: { ranged: 40000, slayer: 30000 }, coins: 35000, items: { steppe_hood: 1 } } },
    { id: 'saffronglass', name: 'Saffron Glass', giver: 'zahra', diff: 'Experienced', qp: 2, req: { skills: { crafting: 65, smithing: 55 }, quests: ['solmarch'] },
      desc: "Saffra's glass is coloured with amber from the dunes and set in gold. Zahra has an order from a queen and nothing to make it with.",
      steps: [
        { type: 'give', items: { gold_bar: 10 }, text: 'Smelt and bring 10 gold bars.' },
        { type: 'give', items: { sun_amber: 10 }, text: 'Bring 10 pieces of sun amber from the beasts of the Solmarch.' },
        { type: 'give', items: { emerald: 4 }, text: 'Cut and bring 4 emeralds.' },
      ],
      reward: { xp: { crafting: 35000, smithing: 25000 }, coins: 25000, items: { saffron_lens: 1 } } },
    { id: 'corsairs', name: 'Corsairs of the Dunes', giver: 'zahra', diff: 'Master', qp: 3, req: { skills: { attack: 70, defence: 65 }, quests: ['solmarch'] },
      desc: "The dune corsairs sail sand-skiffs across the desert and rob every caravan to Saffra. Their admiral has never once been seen on foot.",
      steps: [
        { type: 'kill', mon: 'corsair', n: 15, text: 'Sink the raids: defeat 15 dune corsairs.' },
        { type: 'kill', mon: 'admiralsallow', n: 1, text: 'Defeat Admiral Sallow.' },
      ],
      reward: { xp: { attack: 40000, defence: 35000 }, coins: 40000, items: { privateers_boots: 1 } } },
    { id: 'saffronwyrm', name: 'The Saffron Wyrm', giver: 'zahra', diff: 'Master', qp: 3, req: { skills: { magic: 72, ranged: 70 }, quests: ['corsairs'] },
      desc: "With the corsairs gone, the caravans are back — straight into the territory of something much larger than a corsair.",
      steps: [
        { type: 'kill', mon: 'sanddrake', n: 12, text: 'Drive off 12 saffron sand-drakes.' },
        { type: 'kill', mon: 'saffronwyrm', n: 1, text: 'Slay the Saffron Wyrm.' },
      ],
      reward: { xp: { magic: 45000, ranged: 40000 }, coins: 45000, items: { sun_amber: 15 } } },
    { id: 'tidewood', name: 'Under the Tidewood', giver: 'marisol', diff: 'Experienced', qp: 2, req: { skills: { woodcutting: 65, hunter: 60 }, quests: ['solmarch'] },
      desc: "The Tidewood floods twice a day, and the rangers of Tidewatch live on what the tide leaves behind. Marisol needs timber for new stilts and salamander hides for boots.",
      steps: [
        { type: 'give', items: { yew_logs: 15 }, text: 'Bring 15 yew logs for the stilts.' },
        { type: 'give', items: { salamander_hide: 6 }, text: 'Trap salamanders and bring 6 hides.' },
      ],
      reward: { xp: { woodcutting: 35000, hunter: 35000 }, coins: 20000, items: { tidewood_cloak: 1 } } },
    { id: 'shadowpelt', name: 'Shadowpelt', giver: 'marisol', diff: 'Master', qp: 3, req: { skills: { attack: 75, slayer: 55 }, quests: ['tidewood'] },
      desc: "The prowlers of the Tidewood hunt in silence. The biggest of them doesn't even leave tracks.",
      steps: [
        { type: 'kill', mon: 'prowler', n: 12, text: 'Hunt down 12 Tidewood prowlers.' },
        { type: 'kill', mon: 'shadowpelt', n: 1, text: 'Slay Shadowpelt.' },
      ],
      reward: { xp: { attack: 50000, slayer: 40000 }, coins: 45000, items: { sun_amber: 15 } } },
    { id: 'reedmire', name: 'The Reedmire Cure', giver: 'teodor', diff: 'Master', qp: 3, req: { skills: { herblore: 65, fishing: 65, defence: 70 }, quests: ['solmarch'] },
      desc: "A basilisk's stare turns you to stone, slowly. Half of Reedholm is already stiff in the joints. Teodor knows the cure; it starts with killing the thing.",
      steps: [
        { type: 'give', items: { moonpetal: 10 }, text: 'Bring 10 moonpetal for the cure.' },
        { type: 'give', items: { monkfish: 12 }, text: 'Bring 12 cooked monkfish to feed the sick.' },
        { type: 'kill', mon: 'mirebasilisk', n: 12, text: 'Kill 12 Reedmire basilisks.' },
        { type: 'kill', mon: 'grandbasilisk', n: 1, text: 'Slay the Grand Basilisk.' },
      ],
      reward: { xp: { herblore: 50000, fishing: 30000, defence: 40000 }, coins: 50000, items: { reedwarden_amulet: 1 } } },
    { id: 'ambertitan', name: 'The Amber Titan', giver: 'bram', diff: 'Master', qp: 3, req: { skills: { strength: 78, defence: 75, mining: 70 }, quests: ['solmarch'] },
      desc: "Amberfall's quarry hit something hard, glowing and awake. Bram would like his quarry back.",
      steps: [
        { type: 'give', items: { titanite_ore: 15 }, text: 'Mine and bring 15 titanite ore for the wedges.' },
        { type: 'kill', mon: 'ambergolem', n: 12, text: 'Break 12 amber golems.' },
        { type: 'kill', mon: 'ambertitan', n: 1, text: 'Topple the Amber Titan.' },
      ],
      reward: { xp: { strength: 55000, defence: 50000, mining: 40000 }, coins: 55000, items: { quarry_gauntlets: 1 } } },
    { id: 'ashkettle', name: 'The Ashkettle Forge', giver: 'vulcan', diff: 'Master', qp: 3, req: { skills: { smithing: 75, firemaking: 70 }, quests: ['solmarch'] },
      desc: "Ashkettle's forges sit on the slope of a live volcano, and the hounds that live in its vents don't like the noise.",
      steps: [
        { type: 'kill', mon: 'cinderhound', n: 10, text: 'Drive 10 Cinderhorn hounds from the vents.' },
        { type: 'give', items: { emberite_bar: 8 }, text: 'Smelt and bring 8 emberite bars.' },
        { type: 'give', items: { ember_rune: 120 }, text: 'Bring 120 ember runes to light the great forge.' },
      ],
      reward: { xp: { smithing: 60000, firemaking: 40000 }, coins: 50000, items: { ashkettle_apron: 1 } } },
    { id: 'sunspire', name: 'The Sunspire', giver: 'liora', diff: 'Grandmaster', qp: 5, req: { skills: { attack: 85, defence: 85, magic: 78, slayer: 65 }, quests: ['steppeking', 'corsairs', 'reedmire', 'ambertitan'] },
      desc: "The temple on the Sunspire was built to keep the dawn coming. Its guardians have stopped letting anyone in — even Liora, who is supposed to be in charge.",
      steps: [
        { type: 'give', items: { sun_amber: 25 }, text: 'Bring Liora 25 pieces of sun amber for the temple lamps.' },
        { type: 'kill', mon: 'sunsentinel', n: 15, text: 'Fight through 15 Sunspire sentinels.' },
        { type: 'kill', mon: 'sunwarden', n: 1, text: 'Defeat the Sunspire Warden.' },
        { type: 'talk', npc: 'oriel', text: 'Tell Harbourmaster Oriel in Dawnport that the dawn is safe.' },
      ],
      reward: { xp: { attack: 80000, defence: 80000, magic: 60000, slayer: 60000 }, coins: 120000, items: { sunpriest_robe: 1, solar_crest: 1 } } },
  );

  // ------------------------------------------------------------ a sixth shore for Maren's saga
  Q('sunrise_chart', 'Sunrise chart', 'scroll', '#f0a830', { value: 0, questItem: true, noTrade: true });
  Q('dawnward_cloak', 'Dawnward cloak', 'cape', '#f0a830', { slot: 'cape', def: 20, acc: 20, str: 20, racc: 20, rstr: 5, macc: 20, mdmg: 5, req: { defence: 85 }, value: 800000, c2: '#2a5a7a' });
  G.QUESTS.push(
    { id: 'sunrisechart', name: 'The Sunrise Chart', giver: 'maren', diff: 'Grandmaster', qp: 4, req: { skills: { sailing: 80, agility: 78, hunter: 75 }, quests: ['fourshores', 'solmarch', 'sunspire'] },
      desc: "Maren's map has a ragged eastern edge. The Solmarch fills it in — and Liora says the sun-temple keeps the oldest chart in the world.",
      steps: [
        { type: 'talk', npc: 'liora', text: 'Ask Sun-Priestess Liora in Sunspire for the temple chart.' },
        { type: 'give', npc: 'liora', items: { sun_amber: 20 }, text: 'Give Liora 20 pieces of sun amber for the temple.' },
        { type: 'talk', npc: 'bastian', text: 'Have Chancellor Bastian in Kingsreach compare it with the Eldrenn rolls.' },
        { type: 'talk', npc: 'halla', text: 'Have Harbourmistress Halla in Northwatch mark the northern sea-lanes.' },
        { type: 'talk', npc: 'maren', text: 'Bring the Sunrise Chart home to Maren in Idlemoor.' },
      ],
      reward: { xp: { sailing: 120000, agility: 100000, hunter: 80000 }, coins: 200000, items: { dawnward_cloak: 1 } } },
  );
  const legend = G.QUEST_BY_ID.fourshoreslegend || G.QUESTS.find(q => q.id === 'fourshoreslegend');
  if (legend) {
    legend.req.quests.push('sunrisechart');
    legend.steps.splice(legend.steps.length - 1, 0, { type: 'talk', npc: 'liora', text: 'Have Sun-Priestess Liora bless the map for the Solmarch in Sunspire.' });
  }
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();

// ---------------------------------------------------------------------------
// More Solmarch bosses: one for each beast that had none, plus a second for the
// corsairs and sentinels (in another of their camps), and a bounty to hunt them all.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const I = (id, name, shape, c, o) => item(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));
  const U = o => Object.assign({ unique: true }, o);
  I('tuskbreaker', 'Tuskbreaker', 'maul', '#a88a6a', U({ slot: 'weapon', acc: 92, str: 140, speed: 8, twoHanded: true, req: { attack: 75, strength: 75 }, value: 450000 }));
  I('ironhide_legs', 'Ironhide legs', 'legs', '#6a5a4a', U({ slot: 'legs', def: 74, str: 2, req: { defence: 72 }, value: 320000 }));
  I('reaver_claws', "Sandreaver's claws", 'claws', '#d8b070', U({ slot: 'weapon', acc: 116, str: 108, speed: 4, req: { attack: 80 }, value: 520000 }));
  I('sandreaver_hood', 'Sandreaver hood', 'hood', '#a84a2a', U({ slot: 'head', def: 32, racc: 18, rstr: 4, req: { ranged: 78 }, value: 340000 }));
  I('cinder_cleaver', 'Cinder cleaver', 'cleaver', '#ff6020', U({ slot: 'weapon', acc: 120, str: 124, speed: 6, req: { attack: 82 }, value: 600000 }));
  I('matriarch_pelt', "Matriarch's pelt", 'cape', '#5a2a1a', U({ slot: 'cape', def: 16, acc: 14, str: 16, racc: 10, macc: 8, req: { defence: 80 }, value: 520000, c2: '#ffa020' }));
  I('dawnless_staff', 'Dawnless staff', 'staff', '#3a2a4a', U({ slot: 'weapon', magic: true, macc: 86, mdmg: 36, acc: 10, str: 10, speed: 9, req: { magic: 85 }, value: 900000, c2: '#f0d060' }));
  I('dawnless_gauntlets', 'Dawnless gauntlets', 'gloves', '#3a2a4a', U({ slot: 'hands', def: 26, acc: 14, str: 14, racc: 8, macc: 8, req: { defence: 85 }, value: 700000 }));
  I('eclipse_plate', 'Eclipse platebody', 'body', '#2a2030', U({ slot: 'body', def: 140, str: 4, acc: 2, req: { defence: 88 }, value: 1100000 }));

  const PAL_BOAR = (a, b, c) => ({ '#6b4a2f': a, '#5e4129': b, '#3a2818': c });
  const PAL_WOLF = (a, b, c, d, e, f, g) => ({ '#8d8d92': a, '#7d7d82': b, '#6d6d72': c, '#5d5d62': d, '#b8b8bc': e, '#9d9da2': f, '#f0d040': g });
  const B = (id, o) => { G.MONSTERS[id] = Object.assign({ east: true, boss: true, respawn: 200 }, o); };
  B('ironhide', { name: 'Ironhide, the Old Tusker', lair: 'hornboar', lvl: 102, hp: 640, att: 92, attBonus: 72, def: 100, defBonus: 84, maxHit: 21, speed: 8, shape: 'boar', size: 2, scale: 2.2,
    pal: PAL_BOAR('#5a5048', '#4a4038', '#2a2018'),
    drops: [{ id: 'coins', min: 4000, max: 9000, chance: 1 }, { id: 'sun_amber', min: 3, max: 6, chance: 1 }, { id: 'raw_meat', min: 4, max: 8, chance: 1 }, { id: 'hide', min: 4, max: 8, chance: 1 },
      { id: 'titanite_legs', chance: 1 / 6 }, { id: 'tuskbreaker', chance: 1 / 18 }, { id: 'ironhide_legs', chance: 1 / 15 }] });
  B('sandreaver', { name: 'The Sandreaver', lair: 'corsair', lairIndex: 3, lvl: 112, hp: 700, att: 104, attBonus: 84, def: 96, defBonus: 78, maxHit: 23, speed: 5, aggressive: true, shape: 'human', c: '#c8902a', size: 2, scale: 1.7,
    drops: [{ id: 'coins', min: 6000, max: 12000, chance: 1 }, { id: 'sun_amber', min: 4, max: 7, chance: 1 }, { id: 'gold_bar', min: 3, max: 6, chance: 0.6 }, { id: 'uncut_emerald', min: 1, max: 3, chance: 0.5 },
      { id: 'emberite_sword', chance: 1 / 6 }, { id: 'reaver_claws', chance: 1 / 20 }, { id: 'sandreaver_hood', chance: 1 / 15 }] });
  B('cindermatriarch', { name: 'The Cinder Matriarch', lair: 'cinderhound', lvl: 118, hp: 760, att: 108, attBonus: 88, def: 100, defBonus: 82, maxHit: 24, speed: 4, aggressive: true, shape: 'wolf', size: 2, scale: 2.1,
    pal: PAL_WOLF('#7a2a10', '#6a220c', '#5a1a08', '#4a1204', '#ff6020', '#c84a18', '#fff080'),
    drops: [{ id: 'coins', min: 7000, max: 14000, chance: 1 }, { id: 'sun_amber', min: 4, max: 8, chance: 1 }, { id: 'ember_rune', min: 60, max: 150, chance: 0.7 },
      { id: 'emberite_helm', chance: 1 / 5 }, { id: 'cinder_cleaver', chance: 1 / 20 }, { id: 'matriarch_pelt', chance: 1 / 16 }] });
  B('dawnlessking', { name: 'The Dawnless King', lair: 'sunsentinel', lairIndex: 5, lvl: 132, hp: 980, att: 118, attBonus: 96, def: 116, defBonus: 98, maxHit: 27, speed: 6, aggressive: true, shape: 'human', c: '#2a2030', size: 2, scale: 1.8,
    drops: [{ id: 'coins', min: 10000, max: 20000, chance: 1 }, { id: 'sun_amber', min: 6, max: 10, chance: 1 }, { id: 'emberite_bar', min: 4, max: 8, chance: 0.6 }, { id: 'storm_rune', min: 50, max: 120, chance: 0.6 },
      { id: 'emberite_body', chance: 1 / 5 }, { id: 'dawnless_staff', chance: 1 / 22 }, { id: 'dawnless_gauntlets', chance: 1 / 18 }, { id: 'eclipse_plate', chance: 1 / 30 }] });

  item('bounty_sash', { name: "Bounty-hunter's sash", value: 900000, questItem: true, icon: { shape: 'cape', c: '#e8c14a', c2: '#3a2a4a' },
    slot: 'cape', def: 22, acc: 22, str: 22, racc: 22, rstr: 6, macc: 22, mdmg: 6, req: { defence: 88 } });
  G.QUESTS.push(
    { id: 'sunrisebounty', name: 'The Sunrise Bounty', giver: 'oriel', diff: 'Grandmaster', qp: 4,
      req: { skills: { attack: 88, strength: 88, defence: 88, ranged: 80, slayer: 75 }, quests: ['steppeherds', 'corsairs', 'ashkettle'] },
      desc: "Dawnport's harbour board has four bounties nobody will touch. Oriel will pay a fortune, and the temple of the Sunspire will pay more for the last one.",
      steps: [
        { type: 'kill', mon: 'ironhide', n: 1, text: 'Bring down Ironhide, the Old Tusker, on the Goldsteppe.' },
        { type: 'kill', mon: 'sandreaver', n: 1, text: 'Defeat the Sandreaver in the Saffron Dunes.' },
        { type: 'kill', mon: 'cindermatriarch', n: 1, text: 'Slay the Cinder Matriarch on the Cinderhorn.' },
        { type: 'kill', mon: 'dawnlessking', n: 1, text: 'Defeat the Dawnless King on the Sunspire Peaks.' },
        { type: 'talk', npc: 'liora', text: 'Tell Sun-Priestess Liora in Sunspire that the Dawnless King has fallen.' },
      ],
      reward: { xp: { attack: 90000, strength: 90000, defence: 90000, slayer: 70000 }, coins: 250000, items: { bounty_sash: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();

// ---------------------------------------------------------------------------
// More Solmarch quests: every town gets at least two, and the skills the
// region hadn't asked for yet (cooking, construction, farming, prayer, fletching,
// runecrafting, thieving) get their turn.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));
  Q('pierwright_gloves', "Pierwright's gloves", 'gloves', '#7a5a3a', { slot: 'hands', def: 12, acc: 6, str: 8, req: { defence: 50 }, value: 45000 });
  Q('harvest_hood', 'Harvest hood', 'hood', '#e8c14a', { slot: 'head', def: 16, macc: 6, racc: 6, req: { defence: 50 }, value: 40000 });
  Q('quarrymans_belt', "Quarryman's ring", 'ring', '#f0a830', { slot: 'ring', acc: 6, str: 8, def: 4, value: 90000, c2: '#6a5a4a' });
  Q('reedweave_robe', 'Reedweave robe', 'robe', '#4a5a3a', { slot: 'body', def: 40, macc: 22, mdmg: 4, req: { magic: 72 }, value: 180000 });
  Q('dawnhymn_amulet', 'Dawnhymn amulet', 'amulet', '#ffe080', { slot: 'neck', acc: 10, str: 10, def: 8, macc: 12, mdmg: 3, racc: 10, value: 200000, c2: '#f0d060' });
  Q('ashkettle_quiver', 'Ashkettle quiver', 'cape', '#5a3020', { slot: 'cape', def: 12, racc: 18, rstr: 6, acc: 6, str: 6, req: { ranged: 80 }, value: 240000, c2: '#ffa020' });
  Q('tiderunner_boots', 'Tiderunner boots', 'boots', '#2a5a3a', { slot: 'feet', def: 20, acc: 6, str: 6, racc: 8, req: { defence: 70 }, value: 180000 });
  Q('charter_signet', 'Solmarch charter signet', 'ring', '#e8c14a', { slot: 'ring', acc: 12, str: 12, def: 8, racc: 12, macc: 12, mdmg: 2, value: 600000, c2: '#2a5a7a' });

  G.QUESTS.push(
    { id: 'dawnpier', name: "Dawnport's New Pier", giver: 'oriel', diff: 'Experienced', qp: 2, req: { skills: { construction: 60, cooking: 60 }, quests: ['solmarch'] },
      desc: "Ships from Eldrenn are queueing outside Dawnport because the old pier can only take one at a time. Oriel needs timber, and a lot of hungry carpenters need feeding.",
      steps: [
        { type: 'give', items: { yew_plank: 15 }, text: 'Bring 15 yew planks for the new pier.' },
        { type: 'give', items: { swordfish: 15 }, text: 'Bring 15 cooked swordfish to feed the carpenters.' },
      ],
      reward: { xp: { construction: 30000, cooking: 25000 }, coins: 20000, items: { pierwright_gloves: 1 } } },
    { id: 'goldmerefeast', name: 'The Goldmere Harvest', giver: 'sefton', diff: 'Experienced', qp: 2, req: { skills: { farming: 55, cooking: 55 }, quests: ['solmarch'] },
      desc: "Once a year the herders of the Goldsteppe come down to Goldmere for one enormous meal. This year the corn failed and the cook quit.",
      steps: [
        { type: 'give', items: { sweetcorn: 20 }, text: 'Grow and bring 20 sweetcorn.' },
        { type: 'give', items: { cooked_meat: 20 }, text: 'Bring 20 pieces of cooked meat.' },
        { type: 'give', items: { pumpkin: 10 }, text: 'Bring 10 pumpkins for the pies.' },
      ],
      reward: { xp: { farming: 25000, cooking: 25000 }, coins: 15000, items: { harvest_hood: 1 } } },
    { id: 'amberroad', name: 'The Amber Road', giver: 'bram', diff: 'Experienced', qp: 2, req: { skills: { mining: 65, runecraft: 60 }, quests: ['solmarch'] },
      desc: "Amberfall's carts keep getting crushed by golems on the road to the quarry. Bram wants the golems gone and the road blessed with stone runes so it stays put.",
      steps: [
        { type: 'kill', mon: 'ambergolem', n: 10, text: 'Clear 10 amber golems off the quarry road.' },
        { type: 'give', items: { coal: 20 }, text: 'Bring 20 coal for the quarry forge.' },
        { type: 'give', items: { stone_rune: 150 }, text: 'Bring 150 stone runes to set the road.' },
      ],
      reward: { xp: { mining: 30000, runecraft: 25000 }, coins: 25000, items: { quarrymans_belt: 1 } } },
    { id: 'reedremedies', name: 'Reeds and Remedies', giver: 'teodor', diff: 'Master', qp: 3, req: { skills: { herblore: 75, farming: 70, magic: 70 }, quests: ['solmarch'] },
      desc: "The basilisk cure worked, but now everyone in Reedholm wants a tonic for everything. Teodor is out of sunblossom, out of patience and out of runes to keep the reeds growing.",
      steps: [
        { type: 'give', items: { sage_draught: 6 }, text: 'Brew and bring 6 sage draughts.' },
        { type: 'give', items: { sunblossom: 10 }, text: 'Grow and bring 10 sunblossom.' },
        { type: 'give', items: { growth_rune: 100 }, text: 'Bring 100 growth runes for the reed beds.' },
      ],
      reward: { xp: { herblore: 45000, farming: 35000, magic: 30000 }, coins: 35000, items: { reedweave_robe: 1 } } },
    { id: 'dawnhymns', name: 'Hymns of the Dawn', giver: 'liora', diff: 'Master', qp: 3, req: { skills: { prayer: 75, magic: 75 }, quests: ['solmarch'] },
      desc: "The Sunspire's morning hymn has to be sung over the bones of the faithful, with a storm rune for every verse. The sentinels keep interrupting.",
      steps: [
        { type: 'kill', mon: 'sunsentinel', n: 10, text: 'Quiet 10 Sunspire sentinels.' },
        { type: 'give', items: { big_bones: 15 }, text: 'Bring 15 big bones for the hymn.' },
        { type: 'give', items: { storm_rune: 150 }, text: 'Bring 150 storm runes, one for every verse.' },
      ],
      reward: { xp: { prayer: 50000, magic: 35000 }, coins: 35000, items: { dawnhymn_amulet: 1 } } },
    { id: 'ashkettleblades', name: 'Blades of Ashkettle', giver: 'vulcan', diff: 'Master', qp: 3, req: { skills: { smithing: 85, fletching: 75 }, quests: ['ashkettle'] },
      desc: "With the great forge lit again, Dorran has an order from every captain in Dawnport: swords, and more arrows than anyone can count.",
      steps: [
        { type: 'give', items: { emberite_sword: 3 }, text: 'Smith and bring 3 emberite swords.' },
        { type: 'give', items: { titanite_arrows: 300 }, text: 'Fletch and bring 300 titanite arrows for the ship crossbowmen.' },
        { type: 'give', items: { emberite_arrows: 300 }, text: 'Make and bring 300 emberite arrows.' },
      ],
      reward: { xp: { smithing: 60000, fletching: 45000 }, coins: 40000, items: { ashkettle_quiver: 1 } } },
    { id: 'tidesmugglers', name: 'Smugglers on the Tide', giver: 'marisol', diff: 'Master', qp: 3, req: { skills: { thieving: 70, agility: 75, attack: 75 }, quests: ['tidewood'] },
      desc: "Someone is running stolen amber out of the Tidewood at low tide. Marisol has tracked the boats to the dunes — and to a glassblower who isn't asking questions.",
      steps: [
        { type: 'kill', mon: 'prowler', n: 10, text: 'Clear the smugglers\' trail of 10 Tidewood prowlers.' },
        { type: 'visit', town: 'Reedholm', text: 'Follow the low-tide boats to Reedholm.' },
        { type: 'kill', mon: 'corsair', n: 12, text: 'Catch the smugglers: defeat 12 dune corsairs.' },
        { type: 'talk', npc: 'zahra', text: 'Ask Glassblower Zahra in Saffra where her amber comes from.' },
      ],
      reward: { xp: { thieving: 40000, agility: 40000, attack: 30000 }, coins: 40000, items: { tiderunner_boots: 1 } } },
    { id: 'solmarchcharter', name: 'The Solmarch Charter', giver: 'bram', diff: 'Grandmaster', qp: 5,
      req: { skills: { crafting: 85, smithing: 85, construction: 75 }, quests: ['saffronglass', 'ashkettle', 'ambertitan', 'sunspire'] },
      desc: "The eight towns of the Solmarch have never agreed on anything. Bram thinks they might sign a charter — if it's carved in amber, bound in emberite and set with diamonds.",
      steps: [
        { type: 'give', items: { sun_amber: 25 }, text: 'Bring 25 pieces of sun amber for the charter stone.' },
        { type: 'give', items: { emberite_bar: 10 }, text: 'Smelt and bring 10 emberite bars for the binding.' },
        { type: 'give', items: { diamond: 5 }, text: 'Cut and bring 5 diamonds for the seals.' },
        { type: 'talk', npc: 'sefton', text: 'Get Herdmaster Sefton of Goldmere to sign.' },
        { type: 'talk', npc: 'teodor', text: 'Get Reedwarden Teodor of Reedholm to sign.' },
        { type: 'talk', npc: 'vulcan', text: 'Get Smith-Elder Dorran of Ashkettle to sign.' },
        { type: 'talk', npc: 'oriel', text: 'Bring the charter to Harbourmaster Oriel in Dawnport to be sealed.' },
      ],
      reward: { xp: { crafting: 90000, smithing: 80000, construction: 60000 }, coins: 150000, items: { charter_signet: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();
