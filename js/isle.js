'use strict';
// ---------------------------------------------------------------------------
// Thalvaren, the great eastern island: its monsters (and two bosses), the gear
// they drop, its slayer master's tasks, and eight new quests.
// The land itself is built at the end of G.buildWorld (world.js).
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const I = (id, name, shape, c, o) => item(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));

  // ------------------------------------------------------------ gear dropped on the island
  I('trollhide_boots', 'Trollhide boots', 'boots', '#5a6a3a', { slot: 'feet', str: 4, def: 18, req: { defence: 60 }, value: 60000 });
  I('mossbound_ring', 'Mossbound ring', 'ring', '#4f7a3a', { slot: 'ring', acc: 6, str: 8, def: 4, value: 70000, c2: '#b4ff6a' });
  I('raptor_claws', 'Raptor claws', 'claws', '#8ac060', { slot: 'weapon', acc: 98, str: 86, speed: 5, req: { attack: 70 }, value: 180000 });
  I('raptor_boots', 'Raptorscale boots', 'boots', '#3a6a2a', { slot: 'feet', def: 16, racc: 10, rstr: 2, req: { defence: 65, ranged: 65 }, value: 90000 });
  I('glimmerfang', 'Glimmerfang', 'dagger', '#c8a8ff', { slot: 'weapon', acc: 104, str: 88, speed: 5, req: { attack: 72 }, value: 210000 });
  I('glimmer_cape', 'Glimmerpelt cape', 'cape', '#d8d0f8', { slot: 'cape', acc: 10, str: 10, def: 10, racc: 10, macc: 10, req: { defence: 65 }, value: 120000 });
  I('wraith_staff', 'Wraithwood staff', 'staff', '#22202e', { slot: 'weapon', magic: true, macc: 62, mdmg: 31, acc: 12, str: 12, speed: 10, req: { magic: 75 }, value: 230000, c2: '#7af0e0' });
  I('wraith_hood', 'Wraithcloth hood', 'hood', '#2a2836', { slot: 'head', def: 14, macc: 14, mdmg: 3, req: { magic: 70, defence: 60 }, value: 110000 });
  I('basilisk_bow', 'Basilisk bow', 'bow', '#c8a868', { slot: 'weapon', ranged: true, range: 9, speed: 5, racc: 112, rstr: 16, req: { ranged: 75 }, value: 260000, c2: 'long' });
  I('basilisk_boots', 'Basilisk boots', 'boots', '#a88a50', { slot: 'feet', acc: 4, str: 4, def: 22, racc: 6, req: { defence: 75 }, value: 150000 });
  I('ashen_greatsword', 'Ashen greatsword', 'greatsword', '#8a8480', { slot: 'weapon', acc: 120, str: 114, speed: 7, req: { attack: 80 }, value: 320000 });
  I('ashen_shield', 'Ashen bulwark', 'shield', '#4a4440', { slot: 'shield', acc: 4, def: 64, req: { defence: 80 }, value: 240000 });
  I('crystal_maul', 'Crystal maul', 'maul', '#86e0ff', { slot: 'weapon', acc: 72, str: 138, speed: 10, twoHanded: true, req: { attack: 80, strength: 80 }, value: 340000 });
  I('crystal_ring', 'Crystal ring', 'ring', '#86e0ff', { slot: 'ring', acc: 8, str: 8, def: 8, racc: 8, rstr: 4, macc: 8, mdmg: 4, value: 260000, c2: '#ffffff' });
  I('void_cleaver', 'Void cleaver', 'cleaver', '#7a3aa8', { slot: 'weapon', acc: 128, str: 122, speed: 6, req: { attack: 85 }, value: 420000 });
  I('void_amulet', 'Void amulet', 'amulet', '#2a0a3a', { slot: 'neck', acc: 18, str: 18, def: 10, racc: 18, rstr: 9, macc: 18, mdmg: 9, value: 400000, c2: '#c040ff' });
  I('stormheart_bow', 'Stormheart bow', 'bow', '#6ab0f0', { slot: 'weapon', ranged: true, range: 10, speed: 5, racc: 128, rstr: 20, req: { ranged: 85 }, value: 440000, c2: 'long' });
  I('stormscale_gloves', 'Stormscale gloves', 'gloves', '#3a6aa8', { slot: 'hands', acc: 10, str: 10, def: 12, racc: 12, req: { defence: 85 }, value: 300000 });
  // boss uniques
  I('hollow_blade', 'Hollow blade', 'sword', '#e8e0cc', { slot: 'weapon', acc: 142, str: 134, speed: 7, req: { attack: 90 }, value: 900000, unique: true });
  I('kingsbane_staff', 'Kingsbane staff', 'staff', '#e8e0cc', { slot: 'weapon', magic: true, macc: 82, mdmg: 42, acc: 14, str: 14, speed: 10, req: { magic: 90 }, value: 850000, c2: '#ffd040', unique: true });
  I('hollow_crown', 'Hollow crown', 'helm', '#ecc63a', { slot: 'head', acc: 10, str: 10, def: 42, racc: 8, macc: 8, req: { defence: 88 }, value: 800000, unique: true });
  I('tempest_bow', 'Tempest bow', 'bow', '#a8e0ff', { slot: 'weapon', ranged: true, range: 10, speed: 4, racc: 140, rstr: 24, req: { ranged: 90 }, value: 900000, c2: 'long', unique: true });
  I('tempest_cape', 'Tempest cape', 'cape', '#3a6aa8', { slot: 'cape', acc: 16, str: 16, def: 14, racc: 16, rstr: 6, macc: 16, mdmg: 6, req: { defence: 85 }, value: 700000, unique: true });
  I('tempest_ring', 'Tempest ring', 'ring', '#6ab0f0', { slot: 'ring', acc: 10, str: 12, def: 6, racc: 12, rstr: 6, macc: 12, mdmg: 6, value: 650000, c2: '#ffffff', unique: true });
  I('wraith_lantern', 'Wraith lantern', 'vial', '#7af0e0', { value: 0, questItem: true, noTrade: true });

  // ------------------------------------------------------------ monsters
  const PAL_GOLEM = (a, b, c, d, e) => ({ '#6e7560': a, '#5a6050': b, '#5f6652': c, '#4f7a3a': d, '#b4ff6a': e });
  const PAL_WOLF = (a, b, c, d, e, f, g) => ({ '#8d8d92': a, '#7d7d82': b, '#6d6d72': c, '#5d5d62': d, '#b8b8bc': e, '#9d9da2': f, '#f0d040': g });
  const PAL_DRAKE = (a, b, c, d, e, f, g) => ({ '#6e1c14': a, '#7e2218': b, '#9e2b1f': c, '#c2452e': d, '#d05238': e, '#d8a060': f, '#e8d8b0': g });
  const M = (id, o) => { G.MONSTERS[id] = Object.assign({ isle: true, respawn: 55 }, o); };
  M('mosstroll', { name: 'Moss troll', lvl: 60, hp: 90, att: 55, attBonus: 35, def: 55, defBonus: 40, maxHit: 10, speed: 9, shape: 'golem', size: 1.35,
    pal: PAL_GOLEM('#5a6a3a', '#4a5830', '#526236', '#7a9a3a', '#e8ff6a'),
    drops: [{ id: 'coins', min: 80, max: 240, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'yew_logs', min: 2, max: 5, chance: 0.4 }, { id: 'brightleaf', min: 1, max: 3, chance: 0.2 },
      { id: 'trollhide_boots', chance: 1 / 60 }, { id: 'mossbound_ring', chance: 1 / 90 }] });
  M('raptor', { name: 'Vale raptor', lvl: 70, hp: 95, att: 66, attBonus: 45, def: 55, defBonus: 40, maxHit: 12, speed: 5, aggressive: true, shape: 'drake', size: 1.1,
    pal: PAL_DRAKE('#24401a', '#2e5022', '#3a6a2a', '#6aa040', '#8ac060', '#d8e080', '#f0f0c0'),
    drops: [{ id: 'coins', min: 100, max: 300, chance: 1 }, { id: 'raw_meat', min: 1, max: 2, chance: 1 }, { id: 'jungle_silk', chance: 0.15 },
      { id: 'raptor_claws', chance: 1 / 90 }, { id: 'raptor_boots', chance: 1 / 70 }] });
  M('glimmerwolf', { name: 'Glimmer wolf', lvl: 66, hp: 88, att: 62, attBonus: 42, def: 52, defBonus: 40, maxHit: 11, speed: 6, aggressive: true, shape: 'wolf', size: 1.2,
    pal: PAL_WOLF('#b8b0e0', '#a098d0', '#8880c0', '#7068a8', '#f0ecff', '#d0c8f0', '#ff80ff'),
    drops: [{ id: 'coins', min: 90, max: 260, chance: 1 }, { id: 'raw_meat', chance: 1 }, { id: 'glacite_ore', min: 2, max: 5, chance: 0.12 },
      { id: 'glimmerfang', chance: 1 / 90 }, { id: 'glimmer_cape', chance: 1 / 70 }] });
  M('sablewraith', { name: 'Sable wraith', lvl: 74, hp: 100, att: 70, attBonus: 50, def: 60, defBonus: 45, maxHit: 13, speed: 7, aggressive: true, shape: 'human', c: '#22202e', size: 1,
    drops: [{ id: 'coins', min: 120, max: 340, chance: 1 }, { id: 'void_rune', min: 3, max: 10, chance: 0.3 }, { id: 'duskthorn', chance: 0.12 },
      { id: 'wraith_staff', chance: 1 / 100 }, { id: 'wraith_hood', chance: 1 / 70 }] });
  M('basilisk', { name: 'Shard basilisk', lvl: 82, hp: 125, att: 76, attBonus: 55, def: 78, defBonus: 65, maxHit: 14, speed: 8, shape: 'drake', size: 1.35,
    pal: PAL_DRAKE('#6a5030', '#806038', '#a07848', '#c8a868', '#d8b878', '#f0d8a0', '#fff0c8'),
    drops: [{ id: 'coins', min: 150, max: 420, chance: 1 }, { id: 'uncut_diamond', chance: 0.06 }, { id: 'umbrite_ore', min: 2, max: 6, chance: 0.12 },
      { id: 'basilisk_bow', chance: 1 / 110 }, { id: 'basilisk_boots', chance: 1 / 80 }] });
  M('ashknight', { name: 'Ashen knight', lvl: 88, hp: 130, att: 84, attBonus: 60, def: 86, defBonus: 70, maxHit: 15, speed: 7, aggressive: true, shape: 'human', c: '#4a4440', size: 1.05,
    drops: [{ id: 'coins', min: 200, max: 500, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'umbrite_bar', chance: 0.08 }, { id: 'shark', min: 2, max: 5, chance: 0.2 },
      { id: 'ashen_greatsword', chance: 1 / 110 }, { id: 'ashen_shield', chance: 1 / 90 }] });
  M('crystalgolem', { name: 'Crystal golem', lvl: 94, hp: 150, att: 86, attBonus: 60, def: 96, defBonus: 80, maxHit: 16, speed: 10, shape: 'golem', size: 1.45,
    pal: PAL_GOLEM('#86c8e0', '#6aa8c8', '#78b8d4', '#e8f8ff', '#ffffff'),
    drops: [{ id: 'coins', min: 200, max: 550, chance: 1 }, { id: 'solarite_ore', min: 2, max: 6, chance: 0.15 }, { id: 'coal', min: 3, max: 6, chance: 0.6 }, { id: 'uncut_diamond', chance: 0.08 },
      { id: 'crystal_maul', chance: 1 / 110 }, { id: 'crystal_ring', chance: 1 / 140 }] });
  M('voidreaver', { name: 'Void reaver', lvl: 102, hp: 160, att: 96, attBonus: 72, def: 90, defBonus: 75, maxHit: 18, speed: 6, aggressive: true, shape: 'human', c: '#2a0a3a', size: 1.1,
    drops: [{ id: 'coins', min: 300, max: 700, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'void_rune', min: 5, max: 15, chance: 0.4 }, { id: 'solarite_bar', min: 1, max: 4, chance: 0.06 },
      { id: 'void_cleaver', chance: 1 / 120 }, { id: 'void_amulet', chance: 1 / 160 }] });
  M('stormdrake', { name: 'Storm drake', lvl: 110, hp: 190, att: 104, attBonus: 80, def: 100, defBonus: 85, maxHit: 20, speed: 8, aggressive: true, shape: 'drake', size: 1.5,
    pal: PAL_DRAKE('#14243e', '#1a3050', '#22406a', '#3a6aa8', '#4a80c0', '#a8d0f0', '#e0f0ff'),
    drops: [{ id: 'coins', min: 400, max: 900, chance: 1 }, { id: 'drake_bones', chance: 1 }, { id: 'starmetal_ore', min: 2, max: 5, chance: 0.1 }, { id: 'shark', min: 3, max: 8, chance: 0.15 }, { id: 'storm_plume', chance: 0.2 },
      { id: 'stormheart_bow', chance: 1 / 130 }, { id: 'stormscale_gloves', chance: 1 / 100 }] });
  // bosses: each lives among its kin (placed by G.addBossSpawns)
  M('hollowking', { name: 'The Hollow King', boss: true, lair: 'voidreaver', respawn: 240, lvl: 135, hp: 900, att: 125, attBonus: 100, def: 115, defBonus: 100, maxHit: 28, speed: 7, shape: 'human', c: '#e8e0cc', size: 2, scale: 1.6,
    drops: [{ id: 'coins', min: 6000, max: 15000, chance: 1 }, { id: 'big_bones', min: 2, max: 3, chance: 1 }, { id: 'solarite_bar', min: 2, max: 4, chance: 0.6 },
      { id: 'hollow_blade', chance: 1 / 20 }, { id: 'kingsbane_staff', chance: 1 / 20 }, { id: 'hollow_crown', chance: 1 / 15 }] });
  M('stormwyrm', { name: 'The Tempest Wyrm', boss: true, lair: 'stormdrake', respawn: 240, lvl: 128, hp: 800, att: 115, attBonus: 95, def: 108, defBonus: 95, maxHit: 26, speed: 8, shape: 'drake', size: 2, scale: 1.9,
    pal: PAL_DRAKE('#0a1830', '#102440', '#183460', '#5a9ad8', '#7ab8f0', '#d0ecff', '#ffffff'),
    drops: [{ id: 'coins', min: 5000, max: 12000, chance: 1 }, { id: 'drake_bones', min: 2, max: 3, chance: 1 }, { id: 'starmetal_ore', min: 2, max: 4, chance: 0.6 },
      { id: 'tempest_bow', chance: 1 / 20 }, { id: 'tempest_cape', chance: 1 / 15 }, { id: 'tempest_ring', chance: 1 / 18 }] });
  // [type, danger the area should have, biomes] — read by the island's world builder
  G.ISLE_MON = [
    ['mosstroll', 0.5, 'temperate swamp'], ['raptor', 0.6, 'jungle temperate'], ['glimmerwolf', 0.72, 'snow'], ['sablewraith', 0.66, 'swamp'],
    ['basilisk', 0.78, 'desert'], ['ashknight', 0.84, 'ash'], ['crystalgolem', 0.86, 'snow temperate'], ['voidreaver', 0.95, 'blight'], ['stormdrake', 1, 'ash blight snow'],
  ];

  // ------------------------------------------------------------ slayer: the Heartwood master hands out island tasks
  const oldAssign = G.slayerAssign;
  G.slayerAssign = master => {
    const p = G.player;
    if (!(master && master.isle)) return oldAssign();   // the old masters never send you across the sea
    if (G.lvl('slayer') < 50 || G.combatLevel() < 60) {
      G.msg('Warden Kestrel looks you over: "Come back with Slayer 50 and combat level 60. Until then, here\'s something easier."', 'bad');
      return oldAssign();
    }
    const cb = G.combatLevel(), present = new Set(G.SPAWNS.map(z => z.type));
    let c = Object.keys(G.MONSTERS).filter(k => G.MONSTERS[k].isle && !G.MONSTERS[k].boss && present.has(k) && G.MONSTERS[k].lvl <= cb * 1.3 + 10);
    if (!c.length) c = ['mosstroll'];
    const type = c[Math.floor(Math.random() * c.length)], n = G.randInt(20, 40);
    p.slayer = { type, left: n, total: n, isle: true };
    G.msg(`Island slayer task: kill ${n} ${G.plural(G.MONSTERS[type].name)}. (Island tasks give double Slayer XP.)`, 'lvl');
    return p.slayer;
  };

  // ------------------------------------------------------------ quest givers and quests
  Object.assign(G.QUEST_GIVERS, {
    brannoc: { name: 'Harbourmaster Brannoc', town: 'Thalgard',    dx: -4, dy: 3, skin: '#c99a76', hair: '#5a5a5a', body: '#2a4a6a', legs: '#2a3040', belt: '#d8b040' },
    sefa:    { name: 'Warden Sefa',          town: 'Heartwood',   dx: -4, dy: 3, skin: '#8a5a3a', hair: '#1a1a1a', body: '#3a6a3a', legs: '#2a3a2a', belt: '#8a6a3a', weapon: { shape: 'bow', c: '#6a4a2a' } },
    orla:    { name: 'Orla Glimmerhand',     town: 'Glimmerhold', dx: 4,  dy: 3, skin: '#f0d0b8', hair: '#c8c0f0', body: '#5a5a8a', legs: '#3a3a5a', belt: '#c8a8ff', weapon: { shape: 'hammer', c: '#c8a8ff' } },
    mabyn:   { name: 'Mabyn of the Fen',     town: 'Sablemere',   dx: 4,  dy: 3, skin: '#b8a080', hair: '#2a2a2a', body: '#2a2836', legs: '#1a1a24', belt: '#7af0e0', weapon: { shape: 'staff', c: '#22202e' } },
    pip:     { name: 'Pip the Pathfinder',   town: 'Duskroot',    dx: 4,  dy: 3, skin: '#a87050', hair: '#6a3a1a', body: '#4a7a3a', legs: '#5a4a2a', belt: '#e8d080' },
    tamsin:  { name: 'Tamsin Shardseeker',   town: 'Shardfall',   dx: -4, dy: 3, skin: '#8a5a3a', hair: '#e8e0c0', body: '#c8a868', legs: '#8a6a3a', belt: '#3a5ad8' },
    corrin:  { name: 'Sir Corrin Ashborne',  town: 'Ashenvale',   dx: 4,  dy: 3, skin: '#d0a888', hair: '#3a2a1a', body: '#6a6460', legs: '#3a3430', belt: '#e0602a', weapon: { shape: 'sword', c: '#cfd6dd' } },
    ysolde:  { name: 'Ysolde the Unbowed',   town: 'Voidspire',   dx: -4, dy: 3, skin: '#e0c0a8', hair: '#f0f0f0', body: '#2a0a3a', legs: '#1a0a24', belt: '#c040ff', weapon: { shape: 'staff', c: '#e8e0cc' } },
  });
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));
  Q('wayfarer_signet', "Wayfarer's signet", 'ring', '#3a6a9a', { slot: 'ring', acc: 6, str: 6, def: 6, racc: 6, macc: 6, value: 40000, c2: '#ecc63a' });
  Q('heartwood_shield', 'Heartwood shield', 'shield', '#6a4a2a', { slot: 'shield', def: 52, acc: 6, racc: 6, macc: 6, req: { defence: 65 }, value: 90000 });
  Q('glimmer_gauntlets', 'Glimmer gauntlets', 'gloves', '#c8a8ff', { slot: 'hands', acc: 10, str: 12, def: 12, req: { defence: 65 }, value: 120000 });
  Q('fenwatch_amulet', 'Fenwatch amulet', 'amulet', '#22202e', { slot: 'neck', macc: 20, mdmg: 8, def: 6, req: { magic: 70 }, value: 140000, c2: '#7af0e0' });
  Q('pathfinder_boots', "Pathfinder's boots", 'boots', '#4a7a3a', { slot: 'feet', def: 18, racc: 12, rstr: 3, req: { ranged: 65 }, value: 120000 });
  Q('shardseer_cape', "Shardseer's cape", 'cape', '#c8a868', { slot: 'cape', def: 12, racc: 16, rstr: 6, macc: 10, req: { ranged: 70 }, value: 160000 });
  Q('oathkeeper_ring', 'Oathkeeper ring', 'ring', '#e0602a', { slot: 'ring', acc: 12, str: 14, def: 8, req: { attack: 75 }, value: 220000, c2: '#cfd6dd' });
  Q('unbowed_cape', 'Cape of the Unbowed', 'cape', '#2a0a3a', { slot: 'cape', acc: 20, str: 20, def: 18, racc: 20, rstr: 8, macc: 20, mdmg: 8, req: { defence: 85 }, value: 500000 });

  G.QUESTS.push(
    { id: 'landfall', name: 'Landfall', giver: 'brannoc', diff: 'Experienced', qp: 2, req: { skills: { sailing: 40 } },
      desc: "You've made the long crossing to Thalvaren. Brannoc wants someone to carry the harbour's news inland, and to see the island for themselves.",
      steps: [
        { type: 'visit', town: 'Heartwood', text: 'Travel inland to Heartwood.' },
        { type: 'talk', npc: 'sefa', text: "Give the harbour's news to Warden Sefa in Heartwood." },
        { type: 'visit', town: 'Glimmerhold', text: 'Climb north to Glimmerhold in the Glimmerpeaks.' },
        { type: 'visit', town: 'Sablemere', text: 'Cross to Sablemere in the fen.' },
      ],
      reward: { xp: { sailing: 12000, agility: 8000 }, coins: 15000, items: { wayfarer_signet: 1 } } },
    { id: 'trolltoll', name: 'The Troll Toll', giver: 'sefa', diff: 'Experienced', qp: 2, req: { skills: { attack: 60, construction: 50 }, quests: ['landfall'] },
      desc: "Moss trolls have torn down the bridges into Heartwood and demand a 'toll' from every traveller. Sefa has had enough.",
      steps: [
        { type: 'kill', mon: 'mosstroll', n: 10, text: 'Drive off 10 moss trolls.' },
        { type: 'give', items: { yew_plank: 10 }, text: 'Bring 10 yew planks to rebuild the bridges.' },
      ],
      reward: { xp: { attack: 20000, strength: 20000, construction: 12000 }, coins: 20000, items: { heartwood_shield: 1 } } },
    { id: 'glimmerlight', name: 'Glimmerlight', giver: 'orla', diff: 'Master', qp: 2, req: { skills: { smithing: 60, mining: 60 }, quests: ['landfall'] },
      desc: "Orla's mountain forge burns glimmer-blue, but the wolves of the peaks have scattered her miners.",
      steps: [
        { type: 'give', items: { coal: 20 }, text: 'Bring Orla 20 coal.' },
        { type: 'kill', mon: 'glimmerwolf', n: 8, text: 'Drive off 8 glimmer wolves.' },
        { type: 'give', items: { glacite_bar: 5 }, text: 'Smelt and bring 5 glacite bars.' },
      ],
      reward: { xp: { smithing: 30000, mining: 20000 }, coins: 25000, items: { glimmer_gauntlets: 1 } } },
    { id: 'wraithwatch', name: 'The Wraith Watch', giver: 'mabyn', diff: 'Master', qp: 2, req: { skills: { magic: 65, prayer: 40 }, quests: ['landfall'] },
      desc: "Every night the fen lights flicker closer to Sablemere. Mabyn believes one of the wraiths carries the lantern that calls them.",
      steps: [
        { type: 'kill', mon: 'sablewraith', n: 10, text: 'Banish 10 sable wraiths.' },
        { type: 'kill', mon: 'sablewraith', n: 5, loot: 'wraith_lantern', text: 'Keep hunting until one drops its lantern (5 more).' },
        { type: 'give', items: { wraith_lantern: 1 }, text: 'Bring the wraith lantern to Mabyn.' },
      ],
      reward: { xp: { magic: 30000, prayer: 15000 }, coins: 25000, items: { fenwatch_amulet: 1 } } },
    { id: 'rootandruin', name: 'Root and Ruin', giver: 'pip', diff: 'Master', qp: 2, req: { skills: { hunter: 60, ranged: 60 }, quests: ['landfall'] },
      desc: "Raptors are stalking the jungle trails out of Duskroot. Pip needs them thinned out, and silk to mend the rope bridges.",
      steps: [
        { type: 'kill', mon: 'raptor', n: 10, text: 'Hunt down 10 vale raptors.' },
        { type: 'give', items: { jungle_silk: 15 }, text: 'Bring 15 jungle silk for the rope bridges.' },
      ],
      reward: { xp: { hunter: 30000, ranged: 20000 }, coins: 25000, items: { pathfinder_boots: 1 } } },
    { id: 'eyesofstone', name: 'Eyes of Stone', giver: 'tamsin', diff: 'Master', qp: 2, req: { skills: { ranged: 70, defence: 65 }, quests: ['landfall'] },
      desc: "Tamsin's shard-diggers keep turning up as statues. The basilisks of the Shardwaste have to go.",
      steps: [
        { type: 'kill', mon: 'basilisk', n: 8, text: 'Slay 8 shard basilisks.' },
        { type: 'give', items: { shark: 10 }, text: 'Bring 10 cooked sharks to feed the diggers.' },
      ],
      reward: { xp: { ranged: 35000, defence: 25000 }, coins: 30000, items: { shardseer_cape: 1 } } },
    { id: 'ashenoath', name: 'The Ashen Oath', giver: 'corrin', diff: 'Master', qp: 3, req: { skills: { attack: 75, defence: 75 }, quests: ['landfall'] },
      desc: "The ashen knights were once Corrin's order, bound by an oath that outlived them. Free them, then take word to Voidspire.",
      steps: [
        { type: 'kill', mon: 'ashknight', n: 8, text: 'Lay 8 ashen knights to rest.' },
        { type: 'visit', town: 'Voidspire', text: 'Travel north to Voidspire.' },
        { type: 'talk', npc: 'ysolde', text: "Tell Ysolde the Unbowed that the oath is broken." },
      ],
      reward: { xp: { attack: 40000, defence: 40000, prayer: 20000 }, coins: 40000, items: { oathkeeper_ring: 1 } } },
    { id: 'hollowcrown', name: 'The Hollow Crown', giver: 'ysolde', diff: 'Grandmaster', qp: 5, req: { skills: { attack: 85, defence: 85, slayer: 60 }, quests: ['ashenoath'], qp: 30 },
      desc: "A king with no heart commands the void reavers from the wastes. Ysolde has waited a long time for someone who can face him.",
      steps: [
        { type: 'kill', mon: 'voidreaver', n: 12, text: 'Cut through 12 void reavers.' },
        { type: 'give', items: { solarite_bar: 5 }, text: 'Bring 5 solarite bars to forge the wardstones.' },
        { type: 'kill', mon: 'hollowking', n: 1, text: 'Defeat the Hollow King.' },
      ],
      reward: { xp: { attack: 80000, strength: 80000, defence: 80000, slayer: 40000 }, coins: 100000, items: { unbowed_cape: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();
