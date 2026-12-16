'use strict';
// ---------------------------------------------------------------------------
// Eldrenn, the far eastern realm (middle levels): its monsters and a boss, the
// gear they drop, the Kingsreach slayer master, and its quests. Also a batch of
// new quests for the old kingdoms. The land itself is built in G.buildWorld.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const I = (id, name, shape, c, o) => item(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));

  // ------------------------------------------------------------ gear dropped in Eldrenn
  I('thornback_shield', 'Thornback shield', 'shield', '#7a3a2a', { slot: 'shield', def: 38, str: 2, req: { defence: 40 }, value: 18000 });
  I('thornhide_boots', 'Thornhide boots', 'boots', '#6a3a2a', { slot: 'feet', def: 10, str: 2, req: { defence: 35 }, value: 9000 });
  I('bogwight_amulet', 'Bogwight amulet', 'amulet', '#3a5a3a', { slot: 'neck', macc: 12, mdmg: 4, def: 4, value: 26000, c2: '#a0ff9a' });
  I('highwolf_cloak', 'Highwolf cloak', 'cape', '#c8ccd4', { slot: 'cape', acc: 6, str: 6, def: 8, req: { defence: 40 }, value: 24000 });
  I('raider_scimitar', 'Raider scimitar', 'sword', '#d8c080', { slot: 'weapon', acc: 64, str: 58, speed: 6, req: { attack: 55 }, value: 42000 });
  I('raider_gloves', 'Raider gloves', 'gloves', '#8a5a2e', { slot: 'hands', acc: 6, str: 6, def: 6, req: { defence: 45 }, value: 20000 });
  I('lurker_bow', 'Lurker bow', 'bow', '#4a6a2a', { slot: 'weapon', ranged: true, range: 8, speed: 5, racc: 72, rstr: 8, req: { ranged: 55 }, value: 46000, c2: 'short' });
  I('warden_maul', "Warden's maul", 'maul', '#8a8a80', { slot: 'weapon', acc: 44, str: 86, speed: 10, twoHanded: true, req: { attack: 60, strength: 60 }, value: 60000 });
  I('warden_helm', "Warden's helm", 'helm', '#9a9a90', { slot: 'head', def: 26, acc: 2, str: 2, req: { defence: 55 }, value: 48000 });
  I('copperscale_body', 'Copperscale body', 'body', '#c8783a', { slot: 'body', def: 52, racc: 6, str: 2, req: { defence: 60 }, value: 90000 });
  I('copperscale_legs', 'Copperscale legs', 'legs', '#b06a32', { slot: 'legs', def: 38, racc: 4, req: { defence: 60 }, value: 70000 });
  // the Brass Wyrm's treasures
  I('brass_fang', 'Brass fang', 'sword', '#e8b84a', { slot: 'weapon', acc: 92, str: 86, speed: 6, req: { attack: 70 }, value: 400000, unique: true });
  I('wyrmbrass_helm', 'Wyrmbrass helm', 'helm', '#e8b84a', { slot: 'head', def: 34, acc: 6, str: 6, racc: 4, req: { defence: 70 }, value: 350000, unique: true });
  I('wyrmheart_ring', 'Wyrmheart ring', 'ring', '#e8783a', { slot: 'ring', acc: 6, str: 8, def: 4, racc: 6, rstr: 3, macc: 6, mdmg: 3, value: 300000, unique: true, c2: '#ffd040' });
  I('brine_lantern', 'Brine lantern', 'vial', '#a0ff9a', { value: 0, questItem: true, noTrade: true });
  I('cairn_seal', 'Cairn seal', 'ring', '#9a9a90', { value: 0, questItem: true, noTrade: true });

  // ------------------------------------------------------------ monsters
  const PAL_BOAR = (a, b, c) => ({ '#6b4a2f': a, '#5e4129': b, '#3a2818': c });
  const PAL_GOLEM = (a, b, c, d, e) => ({ '#6e7560': a, '#5a6050': b, '#5f6652': c, '#4f7a3a': d, '#b4ff6a': e });
  const PAL_WOLF = (a, b, c, d, e, f, g) => ({ '#8d8d92': a, '#7d7d82': b, '#6d6d72': c, '#5d5d62': d, '#b8b8bc': e, '#9d9da2': f, '#f0d040': g });
  const PAL_DRAKE = (a, b, c, d, e, f, g) => ({ '#6e1c14': a, '#7e2218': b, '#9e2b1f': c, '#c2452e': d, '#d05238': e, '#d8a060': f, '#e8d8b0': g });
  const M = (id, o) => { G.MONSTERS[id] = Object.assign({ realm: true, respawn: 45 }, o); };
  M('thornboar', { name: 'Thornback boar', lvl: 32, hp: 40, att: 30, attBonus: 16, def: 26, defBonus: 18, maxHit: 6, speed: 8, shape: 'boar', size: 1.3,
    pal: PAL_BOAR('#7a3a2a', '#6a3020', '#3a1a10'),
    drops: [{ id: 'raw_meat', chance: 1 }, { id: 'hide', chance: 0.6 }, { id: 'coins', min: 15, max: 60, chance: 0.7 }, { id: 'cabbage_seed', min: 1, max: 3, chance: 0.1 },
      { id: 'thornhide_boots', chance: 1 / 60 }, { id: 'thornback_shield', chance: 1 / 90 }] });
  M('bogwight', { name: 'Bogwight', lvl: 42, hp: 50, att: 38, attBonus: 22, def: 32, defBonus: 24, maxHit: 7, speed: 8, aggressive: true, shape: 'human', c: '#3a5a3a', size: 1,
    drops: [{ id: 'coins', min: 25, max: 90, chance: 1 }, { id: 'bones', chance: 1 }, { id: 'moonpetal', chance: 0.08 }, { id: 'storm_rune', min: 2, max: 8, chance: 0.2 },
      { id: 'bogwight_amulet', chance: 1 / 90 }] });
  M('highwolf', { name: 'Highland wolf', lvl: 45, hp: 52, att: 42, attBonus: 25, def: 34, defBonus: 24, maxHit: 8, speed: 6, aggressive: true, shape: 'wolf', size: 1.2,
    pal: PAL_WOLF('#a8aab0', '#94969c', '#80828a', '#6a6c74', '#dcdee4', '#c0c2c8', '#80c0ff'),
    drops: [{ id: 'raw_meat', chance: 1 }, { id: 'coins', min: 30, max: 90, chance: 0.6 }, { id: 'raw_salmon', chance: 0.15 },
      { id: 'highwolf_cloak', chance: 1 / 70 }] });
  M('canyonraider', { name: 'Canyon raider', lvl: 50, hp: 58, att: 48, attBonus: 30, def: 40, defBonus: 30, maxHit: 9, speed: 7, aggressive: true, shape: 'human', c: '#a8683a', size: 1,
    drops: [{ id: 'coins', min: 40, max: 140, chance: 1 }, { id: 'bones', chance: 1 }, { id: 'gold_ore', chance: 0.15 }, { id: 'steel_bar', chance: 0.1 }, { id: 'lobster', chance: 0.15 },
      { id: 'raider_gloves', chance: 1 / 70 }, { id: 'raider_scimitar', chance: 1 / 100 }] });
  M('canopylurker', { name: 'Canopy lurker', lvl: 54, hp: 60, att: 52, attBonus: 32, def: 42, defBonus: 30, maxHit: 10, speed: 6, aggressive: true, shape: 'wolf', size: 1.2,
    pal: PAL_WOLF('#6a4a2a', '#5a3e22', '#4a321a', '#3a2814', '#a8783a', '#8a6030', '#ffb030'),
    drops: [{ id: 'coins', min: 40, max: 130, chance: 0.9 }, { id: 'raw_meat', chance: 0.7 }, { id: 'fox_fur', chance: 0.2 }, { id: 'tuna', chance: 0.2 },
      { id: 'lurker_bow', chance: 1 / 100 }] });
  M('stonewarden', { name: 'Stone warden', lvl: 60, hp: 78, att: 54, attBonus: 34, def: 60, defBonus: 48, maxHit: 10, speed: 10, shape: 'golem', size: 1.35,
    pal: PAL_GOLEM('#8a8a80', '#6e6e66', '#7c7c72', '#c8c8b8', '#ffe08a'),
    drops: [{ id: 'coins', min: 50, max: 160, chance: 0.8 }, { id: 'coal', min: 2, max: 4, chance: 0.6 }, { id: 'cobalt_ore', chance: 0.25 }, { id: 'big_bones', chance: 0.5 },
      { id: 'warden_helm', chance: 1 / 80 }, { id: 'warden_maul', chance: 1 / 110 }] });
  M('copperdrake', { name: 'Copperscale drake', lvl: 66, hp: 90, att: 64, attBonus: 44, def: 58, defBonus: 50, maxHit: 12, speed: 8, aggressive: true, shape: 'drake', size: 1.35,
    pal: PAL_DRAKE('#5a2a10', '#6e3414', '#8a4418', '#c8783a', '#d8884a', '#f0c070', '#fff0c8'),
    drops: [{ id: 'coins', min: 80, max: 260, chance: 1 }, { id: 'drake_bones', chance: 1 }, { id: 'drake_scale', chance: 0.3 }, { id: 'titanite_ore', chance: 0.2 }, { id: 'swordfish', chance: 0.15 },
      { id: 'copperscale_legs', chance: 1 / 90 }, { id: 'copperscale_body', chance: 1 / 120 }] });
  M('brasswyrm', { name: 'The Brass Wyrm', boss: true, lair: 'copperdrake', respawn: 200, lvl: 96, hp: 600, att: 90, attBonus: 70, def: 82, defBonus: 70, maxHit: 20, speed: 8, shape: 'drake', size: 2, scale: 1.8,
    pal: PAL_DRAKE('#6a4010', '#80501a', '#a06820', '#e8b84a', '#f0c860', '#fff0a0', '#ffffff'),
    drops: [{ id: 'coins', min: 3000, max: 8000, chance: 1 }, { id: 'drake_bones', min: 2, max: 3, chance: 1 }, { id: 'titanite_bar', min: 3, max: 6, chance: 0.6 },
      { id: 'brass_fang', chance: 1 / 20 }, { id: 'wyrmbrass_helm', chance: 1 / 16 }, { id: 'wyrmheart_ring', chance: 1 / 18 }] });
  // [type, danger the area should have, biomes] — read by the realm's world builder
  G.REALM_MON = [
    ['thornboar', 0.3, 'temperate jungle'], ['bogwight', 0.4, 'swamp'], ['highwolf', 0.48, 'snow'], ['canyonraider', 0.52, 'desert'],
    ['canopylurker', 0.56, 'jungle'], ['stonewarden', 0.64, 'snow temperate'], ['copperdrake', 0.72, 'desert jungle'],
  ];

  // ------------------------------------------------------------ slayer: the Kingsreach master hands out realm tasks
  const prevAssign = G.slayerAssign;
  G.slayerAssign = master => {
    if (!(master && master.realm)) return prevAssign(master);
    const p = G.player, cb = G.combatLevel();
    if (G.lvl('slayer') < 20 || cb < 35) {
      G.msg('Marshal Brigid shakes her head: "Slayer 20 and combat level 35, then we\'ll talk. Here\'s something gentler for now."', 'bad');
      return prevAssign(master);
    }
    const present = new Set(G.SPAWNS.map(z => z.type));
    let c = Object.keys(G.MONSTERS).filter(k => G.MONSTERS[k].realm && !G.MONSTERS[k].boss && present.has(k) && G.MONSTERS[k].lvl <= cb * 1.3 + 8);
    if (!c.length) c = ['thornboar'];
    const type = c[Math.floor(Math.random() * c.length)], n = G.randInt(18, 36);
    p.slayer = { type, left: n, total: n, isle: true };   // (isle: the bigger, double-XP kind of task)
    G.msg(`Eldrenn slayer task: kill ${n} ${G.plural(G.MONSTERS[type].name)}. (Realm tasks give double Slayer XP.)`, 'lvl');
    return p.slayer;
  };

  // ------------------------------------------------------------ quest givers
  Object.assign(G.QUEST_GIVERS, {
    // Eldrenn
    ondine:  { name: 'Harbourmistress Ondine', town: 'Kingsreach', dx: -4, dy: 3, skin: '#c99a76', hair: '#2a1a10', body: '#2a5a7a', legs: '#2a3040', belt: '#e8c14a' },
    ottilie: { name: 'Reeve-Queen Ottilie',    town: 'Kingsreach', dx: 4,  dy: 3, skin: '#f0d0b8', hair: '#c8903a', body: '#7a2a4a', legs: '#3a1a2a', belt: '#e8c14a', helm: '#e8c14a' },
    aldous:  { name: 'Reeve Aldous',           town: 'Millbrook',  dx: -4, dy: 3, skin: '#d0a07a', hair: '#8a8a8a', body: '#6a8a4a', legs: '#4a3a2a', belt: '#8a6a3a' },
    brunhild:{ name: 'Brunhild Cairnsmith',    town: 'Highcairn',  dx: 4,  dy: 3, skin: '#e0b48a', hair: '#e0c070', body: '#5a5a62', legs: '#3a3a40', belt: '#c8783a', weapon: { shape: 'hammer', c: '#8d9196' } },
    sedge:   { name: 'Mother Sedge',           town: 'Brinewick',  dx: -4, dy: 3, skin: '#b8a080', hair: '#d8d8d8', body: '#3a5a3a', legs: '#2a3a2a', belt: '#a0ff9a', weapon: { shape: 'staff', c: '#5a4a2a' } },
    idris:   { name: 'Captain Idris',          town: 'Coppergate', dx: 4,  dy: 3, skin: '#8a5a3a', hair: '#1a1a1a', body: '#a8683a', legs: '#5a3a20', belt: '#e8c14a', weapon: { shape: 'sword', c: '#cfd6dd' } },
    maelis:  { name: 'Keeper Maelis',          town: 'Thornfield', dx: -4, dy: 3, skin: '#e0c0a8', hair: '#5a3a1a', body: '#8a8a80', legs: '#4a4a44', belt: '#ffe08a' },
    wyn:     { name: 'Ranger Wyn',             town: 'Larkspur',   dx: 4,  dy: 3, skin: '#a87050', hair: '#7a2a1a', body: '#4a6a2a', legs: '#3a3a2a', belt: '#a8783a', weapon: { shape: 'bow', c: '#6a4a2a' } },
    // the old kingdoms
    morwen:  { name: 'Old Morwen',             town: 'Ravenscar',  dx: -6, dy: 6, skin: '#e0c0a8', hair: '#1a1a1a', body: '#2a2a36', legs: '#1a1a24', belt: '#9a9ab0', weapon: { shape: 'staff', c: '#3a2a1a' } },
    ottar:   { name: 'Ottar the Angler',       town: 'Frosthaven', dx: 6,  dy: 6, skin: '#f0d0b0', hair: '#e0c070', body: '#3a6a8a', legs: '#2a3a4a', belt: '#e8e0cc', weapon: { shape: 'rod', c: '#8a5a2e' } },
    halvard: { name: 'Sage Halvard',           town: 'Frosthaven', dx: -6, dy: 6, skin: '#e0b48a', hair: '#e8e8e8', body: '#3a4a8a', legs: '#2a2a4a', belt: '#60c8ff', weapon: { shape: 'staff', c: '#60c8ff' } },
    nyra:    { name: 'Prospector Nyra',        town: 'Dustfall',   dx: 6,  dy: 6, skin: '#8a5a3a', hair: '#2a1a10', body: '#c8a868', legs: '#6a4a2a', belt: '#3a2a1a', weapon: { shape: 'pickaxe', c: '#8d9196' } },
    daven:   { name: 'Quartermaster Daven',    town: 'Westwatch',  dx: 6,  dy: 6, skin: '#c99a76', hair: '#5a3a1a', body: '#5a6a4a', legs: '#3a3a2a', belt: '#8a6a3a' },
    ilse:    { name: 'Herbalist Ilse',         town: 'Eastmarch',  dx: 6,  dy: 6, skin: '#f0d0b8', hair: '#8a5a2a', body: '#5a8a4a', legs: '#3a4a2a', belt: '#c8b080' },
    gertie:  { name: 'Foreman Gertie',         town: 'Brackenford', dx: -6, dy: 6, skin: '#d0a07a', hair: '#c8913f', body: '#c8a46a', legs: '#5a4a3a', belt: '#7a5230', weapon: { shape: 'hammer', c: '#8d9196' } },
  });

  // ------------------------------------------------------------ quest rewards
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));
  Q('farshore_charm', 'Farshore charm', 'amulet', '#2a5a7a', { slot: 'neck', acc: 5, str: 5, def: 5, racc: 5, macc: 5, value: 20000, c2: '#e8c14a' });
  Q('millbrook_gloves', 'Millbrook work gloves', 'gloves', '#8a6a3a', { slot: 'hands', def: 8, str: 4, req: { defence: 30 }, value: 15000 });
  Q('cairnforged_helm', 'Cairnforged helm', 'helm', '#7a7a84', { slot: 'head', def: 28, str: 3, req: { defence: 45 }, value: 40000 });
  Q('sedge_staff', "Sedge's staff", 'staff', '#3a5a3a', { slot: 'weapon', magic: true, macc: 44, mdmg: 18, acc: 8, str: 8, speed: 10, req: { magic: 50 }, value: 50000, c2: '#a0ff9a' });
  Q('copperguard_shield', 'Copperguard shield', 'shield', '#c8783a', { slot: 'shield', def: 46, acc: 4, req: { defence: 50 }, value: 45000 });
  Q('canopy_hood', 'Canopy hood', 'hood', '#4a6a2a', { slot: 'head', def: 12, racc: 12, rstr: 2, req: { ranged: 50 }, value: 40000 });
  Q('wardens_oath', "Warden's oath", 'ring', '#9a9a90', { slot: 'ring', acc: 5, str: 7, def: 7, value: 60000, c2: '#ffe08a' });
  Q('crown_of_eldrenn', 'Circlet of Eldrenn', 'helm', '#e8c14a', { slot: 'head', def: 32, acc: 8, str: 8, racc: 8, macc: 8, req: { defence: 65 }, value: 300000 });
  Q('ravens_cowl', "Raven's cowl", 'hood', '#2a2a36', { slot: 'head', def: 6, macc: 4, value: 4000 });
  Q('anglers_mitts', "Angler's mitts", 'gloves', '#3a6a8a', { slot: 'hands', def: 4, racc: 3, value: 4000 });
  Q('prospectors_lamp', "Prospector's ring", 'ring', '#c8a868', { slot: 'ring', acc: 3, str: 3, def: 3, value: 8000, c2: '#ffe08a' });
  Q('quartermasters_quiver', "Quartermaster's cape", 'cape', '#5a6a4a', { slot: 'cape', def: 5, racc: 8, rstr: 2, req: { ranged: 30 }, value: 9000 });
  Q('ilses_satchel', "Ilse's amulet", 'amulet', '#5a8a4a', { slot: 'neck', def: 3, macc: 6, acc: 3, value: 8000, c2: '#c8ff9a' });
  Q('foremans_belt', "Foreman's gauntlets", 'gloves', '#7a5230', { slot: 'hands', def: 6, str: 3, value: 6000 });
  Q('rimebound_staff', 'Rimebound staff', 'staff', '#60c8ff', { slot: 'weapon', magic: true, macc: 40, mdmg: 15, acc: 6, str: 6, speed: 10, req: { magic: 50 }, value: 45000, c2: '#ffffff' });

  // ------------------------------------------------------------ quests
  G.QUESTS.push(
    // ---- Eldrenn
    { id: 'farshore', name: 'The Far Shore', giver: 'ondine', diff: 'Intermediate', qp: 2, req: { skills: { sailing: 25 } },
      desc: "You've reached Eldrenn, the realm past Thalvaren. Ondine runs the harbour at Kingsreach and needs word carried to the inland towns.",
      steps: [
        { type: 'visit', town: 'Millbrook', text: 'Travel inland to Millbrook.' },
        { type: 'talk', npc: 'aldous', text: "Deliver the harbour's letters to Reeve Aldous in Millbrook." },
        { type: 'visit', town: 'Coppergate', text: 'Head east to Coppergate in the Copperwold.' },
        { type: 'visit', town: 'Highcairn', text: 'Climb north to Highcairn in the Greycairn Highlands.' },
      ],
      reward: { xp: { sailing: 6000, agility: 4000 }, coins: 6000, items: { farshore_charm: 1 } } },
    { id: 'thornback', name: 'Thornback Trouble', giver: 'aldous', diff: 'Intermediate', qp: 2, req: { skills: { attack: 30, farming: 20 }, quests: ['farshore'] },
      desc: "Thornback boars are rooting up Millbrook's fields faster than anyone can plant them. Aldous needs the herd thinned and the fields replanted.",
      steps: [
        { type: 'kill', mon: 'thornboar', n: 10, text: 'Drive off 10 thornback boars.' },
        { type: 'give', items: { cabbage: 10, sweetcorn: 5 }, text: 'Bring 10 cabbages and 5 sweetcorn to restock the granary.' },
      ],
      reward: { xp: { attack: 8000, strength: 6000, farming: 6000 }, coins: 8000, items: { millbrook_gloves: 1 } } },
    { id: 'coldseam', name: 'The Cold Seam', giver: 'brunhild', diff: 'Experienced', qp: 2, req: { skills: { mining: 40, smithing: 40 }, quests: ['farshore'] },
      desc: "The highland wolves have chased Brunhild's miners off the cold seam. Clear the slopes and keep the forges of Highcairn fed.",
      steps: [
        { type: 'kill', mon: 'highwolf', n: 8, text: 'Chase off 8 highland wolves.' },
        { type: 'give', items: { coal: 25 }, text: 'Bring 25 coal for the forges.' },
        { type: 'give', items: { cobalt_bar: 5 }, text: 'Smelt and bring 5 cobalt bars.' },
      ],
      reward: { xp: { mining: 15000, smithing: 15000 }, coins: 12000, items: { cairnforged_helm: 1 } } },
    { id: 'brinelights', name: 'Lights in the Brine', giver: 'sedge', diff: 'Experienced', qp: 2, req: { skills: { magic: 45, prayer: 30 }, quests: ['farshore'] },
      desc: "Green lights drift over Brineholt Marsh at night, and the bogwights follow them. Mother Sedge wants the lantern that leads them.",
      steps: [
        { type: 'kill', mon: 'bogwight', n: 10, text: 'Lay 10 bogwights to rest.' },
        { type: 'kill', mon: 'bogwight', n: 5, loot: 'brine_lantern', text: 'Keep hunting until one drops its lantern (5 more).' },
        { type: 'give', items: { brine_lantern: 1 }, text: 'Bring the brine lantern to Mother Sedge.' },
      ],
      reward: { xp: { magic: 16000, prayer: 10000 }, coins: 12000, items: { sedge_staff: 1 } } },
    { id: 'copperraiders', name: 'Raiders of the Copperwold', giver: 'idris', diff: 'Experienced', qp: 2, req: { skills: { attack: 45, defence: 45 }, quests: ['farshore'] },
      desc: "Canyon raiders strike Coppergate's caravans from the red cliffs. Captain Idris is short of blades and of supper.",
      steps: [
        { type: 'kill', mon: 'canyonraider', n: 12, text: 'Defeat 12 canyon raiders.' },
        { type: 'give', items: { lobster: 10 }, text: 'Bring 10 cooked lobsters for the garrison.' },
      ],
      reward: { xp: { attack: 18000, defence: 18000 }, coins: 15000, items: { copperguard_shield: 1 } } },
    { id: 'undercanopy', name: 'Under the Canopy', giver: 'wyn', diff: 'Experienced', qp: 2, req: { skills: { ranged: 45, hunter: 30 }, quests: ['farshore'] },
      desc: "Something stalks the trails of the Emberleaf Canopy, and Larkspur's trappers won't go out. Ranger Wyn wants a sharp eye at her side.",
      steps: [
        { type: 'kill', mon: 'canopylurker', n: 8, text: 'Hunt down 8 canopy lurkers.' },
        { type: 'give', items: { fox_fur: 8 }, text: 'Bring 8 fox furs to line the trappers\' coats.' },
      ],
      reward: { xp: { ranged: 18000, hunter: 12000 }, coins: 15000, items: { canopy_hood: 1 } } },
    { id: 'stonewardens', name: 'The Stone Wardens', giver: 'maelis', diff: 'Master', qp: 3, req: { skills: { slayer: 35, prayer: 40, strength: 50 }, quests: ['coldseam'] },
      desc: "The stone wardens once guarded Eldrenn's cairns. Now they wander, and crush anyone in their way. Maelis knows the words to quiet them, but needs them broken first.",
      steps: [
        { type: 'kill', mon: 'stonewarden', n: 10, text: 'Break 10 stone wardens.' },
        { type: 'give', items: { big_bones: 15 }, text: 'Bring 15 big bones for the cairn rites.' },
        { type: 'talk', npc: 'brunhild', text: 'Ask Brunhild in Highcairn to forge a new cairn seal.' },
      ],
      reward: { xp: { slayer: 20000, prayer: 20000, strength: 15000 }, coins: 20000, items: { wardens_oath: 1 } } },
    { id: 'brasswyrm', name: 'The Brass Wyrm', giver: 'ottilie', diff: 'Master', qp: 4, req: { skills: { attack: 60, defence: 60, slayer: 40 }, quests: ['copperraiders', 'stonewardens'] },
      desc: "A wyrm of living brass nests among the copperscale drakes, and the Reeve-Queen has run out of knights. She will crown whoever ends it.",
      steps: [
        { type: 'kill', mon: 'copperdrake', n: 10, text: 'Thin out 10 copperscale drakes.' },
        { type: 'give', items: { titanite_bar: 5 }, text: 'Bring 5 titanite bars to forge a wyrm-spear.' },
        { type: 'kill', mon: 'brasswyrm', n: 1, text: 'Slay the Brass Wyrm.' },
      ],
      reward: { xp: { attack: 40000, strength: 40000, defence: 40000, slayer: 20000 }, coins: 50000, items: { crown_of_eldrenn: 1 } } },
    // ---- the old kingdoms
    { id: 'ravenscall', name: "The Raven's Call", giver: 'morwen', diff: 'Intermediate', qp: 1, req: { skills: { prayer: 10 } },
      desc: "The ravens of Ravenscar have fallen silent, and Old Morwen says the dead are restless. She needs bones for the old rites, and the wolves kept away.",
      steps: [
        { type: 'give', items: { bones: 20 }, text: 'Bring Morwen 20 bones.' },
        { type: 'kill', mon: 'wolf', n: 6, text: 'Drive off 6 grey wolves.' },
      ],
      reward: { xp: { prayer: 3500, attack: 1500 }, coins: 1500, items: { ravens_cowl: 1 } } },
    { id: 'thinice', name: 'Thin Ice', giver: 'ottar', diff: 'Intermediate', qp: 1, req: { skills: { fishing: 30, cooking: 20 } },
      desc: "Ottar is too old to fish through the ice himself, but his stories are worth hearing — and he pays in fish.",
      steps: [
        { type: 'give', items: { raw_salmon: 10 }, text: 'Catch and bring 10 raw salmon.' },
        { type: 'give', items: { trout: 10 }, text: 'Cook and bring 10 trout.' },
      ],
      reward: { xp: { fishing: 4500, cooking: 3000 }, coins: 2000, items: { anglers_mitts: 1 } } },
    { id: 'dustandbone', name: 'Dust and Bone', giver: 'nyra', diff: 'Experienced', qp: 2, req: { skills: { mining: 35, smithing: 35, attack: 30 } },
      desc: "Nyra struck gold outside Dustfall, but the jackals keep dragging off her diggers' supper. Help her claim it.",
      steps: [
        { type: 'kill', mon: 'jackal', n: 10, text: 'Chase off 10 dune jackals.' },
        { type: 'give', items: { gold_ore: 10 }, text: 'Mine and bring 10 gold ore.' },
        { type: 'give', items: { gold_bar: 5 }, text: 'Smelt and bring 5 gold bars.' },
      ],
      reward: { xp: { mining: 7000, smithing: 6000 }, coins: 4000, items: { prospectors_lamp: 1 } } },
    { id: 'quartermaster', name: "The Quartermaster's List", giver: 'daven', diff: 'Intermediate', qp: 1, req: { skills: { fletching: 15, crafting: 16 } },
      desc: "The Westwatch garrison is short of everything. Daven has a list, and a deadline.",
      steps: [
        { type: 'give', items: { iron_arrows: 60 }, text: 'Fletch and bring 60 iron arrows.' },
        { type: 'give', items: { hide_cape: 2, leather_boots: 2 }, text: 'Craft and bring 2 hide capes and 2 pairs of leather boots.' },
      ],
      reward: { xp: { fletching: 3000, crafting: 3000 }, coins: 1800, items: { quartermasters_quiver: 1 } } },
    { id: 'tonics', name: 'Tonics for the Ward', giver: 'ilse', diff: 'Intermediate', qp: 1, req: { skills: { herblore: 25, farming: 29 } },
      desc: "A fever is going round Eastmarch and Ilse's shelves are bare. She needs draughts, and fresh herbs to make more.",
      steps: [
        { type: 'give', items: { emberroot: 5, moonpetal: 5 }, text: 'Grow and bring 5 emberroot and 5 moonpetal.' },
        { type: 'give', items: { might_draught: 3, stone_draught: 3 }, text: 'Brew and bring 3 might draughts and 3 stone draughts.' },
      ],
      reward: { xp: { herblore: 5000, farming: 3000 }, coins: 2000, items: { ilses_satchel: 1 } } },
    { id: 'raisingroof', name: 'Raising the Roof', giver: 'gertie', diff: 'Intermediate', qp: 1, req: { skills: { construction: 27, woodcutting: 15 } },
      desc: "A storm took the roof off Brackenford's meeting hall. Gertie's crew have the know-how, but not the timber.",
      steps: [
        { type: 'give', items: { oak_plank: 20, nails: 40 }, text: 'Bring 20 oak planks and 40 nails.' },
        { type: 'give', items: { oak_chair: 2, oak_table: 1 }, text: 'Build 2 oak chairs and an oak table for the hall.' },
      ],
      reward: { xp: { construction: 5000, woodcutting: 2000 }, coins: 2000, items: { foremans_belt: 1 } } },
    { id: 'rimeandreason', name: 'Rime and Reason', giver: 'halvard', diff: 'Experienced', qp: 2, req: { skills: { magic: 40, runecraft: 35 }, quests: ['thinice'] },
      desc: "Sage Halvard believes the rime golems are made, not born. To prove it he needs one broken open, and runes enough to study what's inside.",
      steps: [
        { type: 'kill', mon: 'rimegolem', n: 6, text: 'Break 6 rime golems.' },
        { type: 'give', items: { storm_rune: 50, ember_rune: 100 }, text: 'Bind and bring 50 storm runes and 100 ember runes.' },
      ],
      reward: { xp: { magic: 12000, runecraft: 8000 }, coins: 6000, items: { rimebound_staff: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();

// ---------------------------------------------------------------------------
// Eldrenn's other bosses: one for each wild region, each living among its kin
// (placed by G.addBossSpawns), and a quest line to hunt each of them down.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const I = (id, name, shape, c, o) => item(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));
  const M = (id, o) => { G.MONSTERS[id] = Object.assign({ realm: true, boss: true, respawn: 180, size: 2 }, o); };

  // ------------------------------------------------------------ boss treasures
  // The Thornmother (Millbrook's fields)
  I('thornmother_tusk', 'Thornmother tusk', 'dagger', '#e8dcc0', { slot: 'weapon', acc: 60, str: 56, speed: 5, req: { attack: 50 }, value: 90000, unique: true });
  I('thornhide_body', 'Thornhide body', 'body', '#7a3a2a', { slot: 'body', def: 40, str: 4, req: { defence: 45 }, value: 80000, unique: true });
  // The Drowned Reeve (Brineholt Marsh)
  I('drowned_staff', 'Drowned staff', 'staff', '#2a5a5a', { slot: 'weapon', magic: true, macc: 54, mdmg: 24, acc: 8, str: 8, speed: 10, req: { magic: 60 }, value: 140000, unique: true, c2: '#7affd8' });
  I('reeve_hood', "Reeve's hood", 'hood', '#2a4a4a', { slot: 'head', def: 14, macc: 12, mdmg: 3, req: { magic: 55 }, value: 90000, unique: true });
  I('brine_robe', 'Brine robe', 'robe', '#2a5a5a', { slot: 'body', def: 24, macc: 14, mdmg: 3, req: { magic: 55 }, value: 110000, unique: true });
  // Greymaw (the Greycairn Highlands)
  I('greymaw_pelt', 'Greymaw pelt', 'cape', '#a8aab0', { slot: 'cape', acc: 9, str: 9, def: 11, racc: 4, req: { defence: 55 }, value: 140000, unique: true });
  I('greymaw_fang', 'Greymaw fang necklace', 'amulet', '#dcdee4', { slot: 'neck', acc: 10, str: 10, def: 4, value: 160000, unique: true, c2: '#80c0ff' });
  // The Raider King (the Copperwold)
  I('redcliff_sabre', 'Redcliff sabre', 'sword', '#c8482e', { slot: 'weapon', acc: 80, str: 74, speed: 5, req: { attack: 65 }, value: 220000, unique: true });
  I('redcliff_gauntlets', 'Redcliff gauntlets', 'gloves', '#a8683a', { slot: 'hands', acc: 9, str: 9, def: 9, racc: 4, req: { defence: 60 }, value: 150000, unique: true });
  I('raider_map', "Raider's map", 'scroll', '#c8a868', { value: 0, questItem: true, noTrade: true });
  // The Cairn Colossus (the old cairns)
  I('cairnbreaker', 'Cairnbreaker', 'maul', '#7c7c72', { slot: 'weapon', acc: 52, str: 104, speed: 10, twoHanded: true, req: { attack: 70, strength: 70 }, value: 320000, unique: true });
  I('cairnstone_body', 'Cairnstone body', 'body', '#8a8a80', { slot: 'body', def: 64, str: 4, req: { defence: 70 }, value: 300000, unique: true });
  I('cairnstone_legs', 'Cairnstone legs', 'legs', '#7c7c72', { slot: 'legs', def: 46, str: 2, req: { defence: 70 }, value: 240000, unique: true });

  // ------------------------------------------------------------ the bosses
  M('thornmother', { name: 'The Thornmother', lair: 'thornboar', lvl: 60, hp: 320, att: 56, attBonus: 40, def: 50, defBonus: 40, maxHit: 12, speed: 8, shape: 'boar', size: 1.9, scale: 1.8,
    pal: { '#6b4a2f': '#8a3020', '#5e4129': '#6a2418', '#3a2818': '#2a0e08' },
    drops: [{ id: 'coins', min: 1200, max: 3000, chance: 1 }, { id: 'raw_meat', min: 3, max: 6, chance: 1 }, { id: 'hide', min: 3, max: 6, chance: 1 }, { id: 'sweetcorn_seed', min: 3, max: 8, chance: 0.5 },
      { id: 'thornback_shield', chance: 1 / 8 }, { id: 'thornhide_boots', chance: 1 / 6 }, { id: 'thornmother_tusk', chance: 1 / 18 }, { id: 'thornhide_body', chance: 1 / 14 }] });
  M('drownedreeve', { name: 'The Drowned Reeve', lair: 'bogwight', lvl: 72, hp: 400, att: 66, attBonus: 50, def: 58, defBonus: 50, maxHit: 15, speed: 7, aggressive: true, shape: 'human', c: '#2a5a5a', scale: 1.55,
    drops: [{ id: 'coins', min: 1800, max: 4500, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'storm_rune', min: 20, max: 60, chance: 0.6 }, { id: 'moonpetal', min: 2, max: 5, chance: 0.4 },
      { id: 'bogwight_amulet', chance: 1 / 8 }, { id: 'drowned_staff', chance: 1 / 20 }, { id: 'reeve_hood', chance: 1 / 14 }, { id: 'brine_robe', chance: 1 / 16 }] });
  M('greymaw', { name: 'Greymaw the Pack-Mother', lair: 'highwolf', lvl: 78, hp: 440, att: 74, attBonus: 56, def: 62, defBonus: 52, maxHit: 16, speed: 5, aggressive: true, shape: 'wolf', size: 1.9, scale: 1.8,
    pal: { '#8d8d92': '#d8dae0', '#7d7d82': '#c4c6cc', '#6d6d72': '#a8aab0', '#5d5d62': '#8a8c94', '#b8b8bc': '#f4f6fa', '#9d9da2': '#e0e2e8', '#f0d040': '#ff4030' },
    drops: [{ id: 'coins', min: 2000, max: 5000, chance: 1 }, { id: 'raw_meat', min: 4, max: 8, chance: 1 }, { id: 'raw_salmon', min: 5, max: 10, chance: 0.4 },
      { id: 'highwolf_cloak', chance: 1 / 8 }, { id: 'greymaw_pelt', chance: 1 / 16 }, { id: 'greymaw_fang', chance: 1 / 20 }] });
  M('raiderking', { name: 'The Raider King', lair: 'canyonraider', lvl: 84, hp: 500, att: 80, attBonus: 62, def: 70, defBonus: 60, maxHit: 18, speed: 6, aggressive: true, shape: 'human', c: '#c8482e', scale: 1.55,
    drops: [{ id: 'coins', min: 3000, max: 7000, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'gold_bar', min: 3, max: 8, chance: 0.6 }, { id: 'uncut_ruby', chance: 0.25 },
      { id: 'raider_scimitar', chance: 1 / 8 }, { id: 'raider_gloves', chance: 1 / 6 }, { id: 'redcliff_sabre', chance: 1 / 20 }, { id: 'redcliff_gauntlets', chance: 1 / 15 }] });
  M('cairncolossus', { name: 'The Cairn Colossus', lair: 'stonewarden', lvl: 92, hp: 620, att: 84, attBonus: 64, def: 92, defBonus: 80, maxHit: 20, speed: 10, shape: 'golem', size: 2, scale: 1.8,
    pal: { '#6e7560': '#5a5a52', '#5a6050': '#44443e', '#5f6652': '#4e4e48', '#4f7a3a': '#3a6a2a', '#b4ff6a': '#ffb030' },
    drops: [{ id: 'coins', min: 3500, max: 8000, chance: 1 }, { id: 'big_bones', min: 2, max: 4, chance: 1 }, { id: 'cobalt_bar', min: 3, max: 6, chance: 0.6 }, { id: 'titanite_ore', min: 4, max: 10, chance: 0.4 },
      { id: 'warden_helm', chance: 1 / 6 }, { id: 'warden_maul', chance: 1 / 8 }, { id: 'cairnbreaker', chance: 1 / 22 }, { id: 'cairnstone_body', chance: 1 / 16 }, { id: 'cairnstone_legs', chance: 1 / 14 }] });

  // ------------------------------------------------------------ new quest givers
  Object.assign(G.QUEST_GIVERS, {
    goodpell: { name: 'Goodwife Pell',        town: 'Millbrook',  dx: 4,  dy: 6, skin: '#e0b48a', hair: '#8a5a2a', body: '#a8783a', legs: '#4a3a2a', belt: '#6a8a4a' },
    corwin:  { name: 'Ferryman Corwin',      town: 'Brinewick',  dx: 4,  dy: 6, skin: '#c99a76', hair: '#3a3a3a', body: '#3a4a5a', legs: '#2a2a30', belt: '#a0ff9a', weapon: { shape: 'rod', c: '#5a4a2a' } },
    hunttamsin: { name: 'Huntmaster Tamsin',    town: 'Highcairn',  dx: -4, dy: 6, skin: '#f0d0b0', hair: '#c8c8c8', body: '#6a6a72', legs: '#3a3a40', belt: '#a8aab0', weapon: { shape: 'bow', c: '#6a4a2a' } },
    osric:   { name: 'Assayer Osric',        town: 'Coppergate', dx: -4, dy: 6, skin: '#a87050', hair: '#1a1a1a', body: '#c8a868', legs: '#5a3a20', belt: '#e8c14a' },
    elowen:  { name: 'Mason Elowen',         town: 'Thornfield', dx: 4,  dy: 6, skin: '#d0a07a', hair: '#2a1a10', body: '#8a8a80', legs: '#4a4a44', belt: '#c8783a', weapon: { shape: 'hammer', c: '#8d9196' } },
    fenn:    { name: 'Fenn the Bowyer',      town: 'Larkspur',   dx: -4, dy: 6, skin: '#e0c0a8', hair: '#a8683a', body: '#5a7a3a', legs: '#3a3a2a', belt: '#8a6a3a', weapon: { shape: 'bow', c: '#8a5a2e' } },
    bastian: { name: 'Chancellor Bastian',   town: 'Kingsreach', dx: 0,  dy: 6, skin: '#f0d0b8', hair: '#5a3a1a', body: '#3a2a5a', legs: '#1a1a2a', belt: '#e8c14a' },
  });

  // ------------------------------------------------------------ quest rewards
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));
  Q('harvest_ring', 'Harvest ring', 'ring', '#c8a040', { slot: 'ring', acc: 4, str: 4, def: 4, value: 30000, c2: '#8ac060' });
  Q('ferrymans_cloak', "Ferryman's cloak", 'cape', '#3a4a5a', { slot: 'cape', def: 8, macc: 8, req: { magic: 50 }, value: 40000 });
  Q('huntmasters_boots', "Huntmaster's boots", 'boots', '#6a6a72', { slot: 'feet', def: 12, racc: 6, str: 3, req: { defence: 50 }, value: 50000 });
  Q('assayers_amulet', "Assayer's amulet", 'amulet', '#e8c14a', { slot: 'neck', acc: 7, str: 7, def: 5, racc: 5, value: 60000, c2: '#c8482e' });
  Q('masons_gauntlets', "Mason's gauntlets", 'gloves', '#8a8a80', { slot: 'hands', def: 12, str: 8, req: { defence: 60 }, value: 70000 });
  Q('larkspur_longbow', 'Larkspur longbow', 'bow', '#8a5a2e', { slot: 'weapon', ranged: true, range: 9, speed: 6, racc: 80, rstr: 10, twoHanded: true, req: { ranged: 60 }, value: 90000, c2: 'long' });
  Q('kings_platter', "Chancellor's ring", 'ring', '#e8c14a', { slot: 'ring', acc: 3, str: 3, def: 3, racc: 3, macc: 3, value: 30000, c2: '#ffffff' });
  Q('champions_cape', 'Cape of the Five Hunts', 'cape', '#7a2a4a', { slot: 'cape', acc: 12, str: 12, def: 14, racc: 10, rstr: 2, macc: 10, mdmg: 2, req: { defence: 70 }, value: 500000, c2: '#e8c14a' });

  // ------------------------------------------------------------ quests
  G.QUESTS.push(
    { id: 'thornmother', name: 'Mother of Thorns', giver: 'goodpell', diff: 'Experienced', qp: 2, req: { skills: { attack: 50, defence: 45 }, quests: ['thornback'] },
      desc: "The boars came back, and bigger. Goodwife Pell has seen the sow that leads them — a great red beast the farmers call the Thornmother.",
      steps: [
        { type: 'kill', mon: 'thornboar', n: 15, text: 'Thin out the herd: 15 thornback boars.' },
        { type: 'give', items: { raw_meat: 10, hide: 10 }, text: 'Bring 10 raw meat and 10 hides so nothing goes to waste.' },
        { type: 'kill', mon: 'thornmother', n: 1, text: 'Slay the Thornmother.' },
      ],
      reward: { xp: { attack: 20000, strength: 20000, farming: 10000 }, coins: 15000, items: { harvest_ring: 1 } } },
    { id: 'drownedreeve', name: 'The Drowned Reeve', giver: 'corwin', diff: 'Master', qp: 3, req: { skills: { magic: 55, prayer: 40 }, quests: ['brinelights'] },
      desc: "Brinewick's first reeve drowned in the marsh a century ago. Corwin swears he still walks it, and that the bogwights answer to him.",
      steps: [
        { type: 'talk', npc: 'sedge', text: 'Ask Mother Sedge how to face a drowned man.' },
        { type: 'give', items: { storm_rune: 100 }, text: 'Bind 100 storm runes for the warding.' },
        { type: 'kill', mon: 'bogwight', n: 12, text: 'Break his guard: 12 bogwights.' },
        { type: 'kill', mon: 'drownedreeve', n: 1, text: 'Lay the Drowned Reeve to rest.' },
      ],
      reward: { xp: { magic: 30000, prayer: 25000 }, coins: 25000, items: { ferrymans_cloak: 1 } } },
    { id: 'greymaw', name: 'The Pack-Mother', giver: 'hunttamsin', diff: 'Master', qp: 3, req: { skills: { ranged: 55, hunter: 40, slayer: 35 }, quests: ['coldseam'] },
      desc: "Every highland wolf answers to one mother: Greymaw, white as the snow and twice the size of a pony. Tamsin has tracked her for years.",
      steps: [
        { type: 'kill', mon: 'highwolf', n: 15, text: 'Draw out the pack: 15 highland wolves.' },
        { type: 'give', items: { raw_salmon: 15 }, text: 'Bring 15 raw salmon to bait the den.' },
        { type: 'kill', mon: 'greymaw', n: 1, text: 'Bring down Greymaw.' },
      ],
      reward: { xp: { ranged: 30000, hunter: 20000, slayer: 15000 }, coins: 25000, items: { huntmasters_boots: 1 } } },
    { id: 'raiderking', name: 'The Raider King', giver: 'osric', diff: 'Master', qp: 3, req: { skills: { attack: 60, strength: 60, defence: 55 }, quests: ['copperraiders'] },
      desc: "The canyon raiders answer to a king who has never been seen. Osric thinks one of them carries a map to his hall.",
      steps: [
        { type: 'kill', mon: 'canyonraider', n: 10, loot: 'raider_map', text: "Search the raiders until one gives up the raider's map." },
        { type: 'give', items: { raider_map: 1 }, text: 'Bring the map to Assayer Osric.' },
        { type: 'kill', mon: 'raiderking', n: 1, text: 'Defeat the Raider King.' },
      ],
      reward: { xp: { attack: 35000, strength: 35000, defence: 25000 }, coins: 35000, items: { assayers_amulet: 1 } } },
    { id: 'cairncolossus', name: 'The Last Cairn', giver: 'elowen', diff: 'Grandmaster', qp: 4, req: { skills: { strength: 65, defence: 60, construction: 40 }, quests: ['stonewardens'] },
      desc: "The wardens were made to guard something. Elowen has found it: the last cairn, and the colossus sleeping inside.",
      steps: [
        { type: 'give', items: { cobalt_bar: 10 }, text: 'Bring 10 cobalt bars to brace the cairn.' },
        { type: 'give', items: { maple_plank: 20 }, text: 'Bring 20 maple planks to shore up the passage.' },
        { type: 'kill', mon: 'stonewarden', n: 12, text: 'Clear the way: 12 stone wardens.' },
        { type: 'kill', mon: 'cairncolossus', n: 1, text: 'Topple the Cairn Colossus.' },
      ],
      reward: { xp: { strength: 45000, defence: 40000, construction: 20000 }, coins: 45000, items: { masons_gauntlets: 1 } } },
    { id: 'larkspurbows', name: 'Bows for Larkspur', giver: 'fenn', diff: 'Experienced', qp: 2, req: { skills: { fletching: 50, woodcutting: 45 }, quests: ['undercanopy'] },
      desc: "Larkspur's rangers lost half their bows in the canopy. Fenn can carve new ones, but not alone.",
      steps: [
        { type: 'give', items: { maple_logs: 25 }, text: 'Cut and bring 25 maple logs.' },
        { type: 'give', items: { steel_arrows: 150 }, text: 'Fletch and bring 150 steel arrows.' },
      ],
      reward: { xp: { fletching: 25000, woodcutting: 15000 }, coins: 15000, items: { larkspur_longbow: 1 } } },
    { id: 'kingsfeast', name: "The Queen's Table", giver: 'bastian', diff: 'Experienced', qp: 2, req: { skills: { cooking: 55, fishing: 50 }, quests: ['farshore'] },
      desc: "Envoys from the old kingdoms are coming to Kingsreach, and Bastian has promised them a feast he can't cook.",
      steps: [
        { type: 'give', items: { lobster: 15 }, text: 'Bring 15 cooked lobsters.' },
        { type: 'give', items: { swordfish: 10, tuna: 10 }, text: 'Bring 10 swordfish and 10 tuna.' },
        { type: 'talk', npc: 'ottilie', text: 'Tell the Reeve-Queen the feast is ready.' },
      ],
      reward: { xp: { cooking: 25000, fishing: 20000 }, coins: 20000, items: { kings_platter: 1 } } },
    { id: 'fivehunts', name: 'The Five Hunts', giver: 'ottilie', diff: 'Grandmaster', qp: 5, req: { skills: { slayer: 55 }, quests: ['brasswyrm', 'thornmother', 'drownedreeve', 'greymaw', 'raiderking', 'cairncolossus'] },
      desc: "Six great beasts have fallen to you. The Reeve-Queen wants proof the realm is safe: one last ride through Eldrenn, and the Brass Wyrm slain again before her court.",
      steps: [
        { type: 'visit', town: 'Larkspur', text: 'Ride to Larkspur to gather the rangers.' },
        { type: 'visit', town: 'Thornfield', text: 'Ride to Thornfield to gather the keepers.' },
        { type: 'kill', mon: 'brasswyrm', n: 1, text: 'Slay the Brass Wyrm before the court.' },
        { type: 'talk', npc: 'bastian', text: 'Report to Chancellor Bastian in Kingsreach.' },
      ],
      reward: { xp: { attack: 50000, strength: 50000, defence: 50000, slayer: 40000 }, coins: 100000, items: { champions_cape: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();
