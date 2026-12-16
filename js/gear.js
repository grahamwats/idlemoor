// Idlemoor — extra equipment: capes, amulets, rings, gloves and boots, monster-dropped weapons and armour, and bosses.
(function () {
  const G = window.G, item = G.item, recipe = G.recipe;
  const I = (id, o) => item(id, Object.assign({ value: 100 }, o));
  const set = (id, o) => G.ITEMS[id] && Object.assign(G.ITEMS[id], o);

  // ------------------------------------------------------------ crafted jewellery now has a slot and bonuses
  set('gold_ring', { slot: 'ring', def: 1, acc: 1 });
  set('sapphire_ring', { slot: 'ring', macc: 6, acc: 2 });
  set('emerald_ring', { slot: 'ring', racc: 6, def: 2 });
  set('ruby_ring', { slot: 'ring', str: 5, rstr: 2 });
  set('diamond_ring', { slot: 'ring', acc: 5, str: 5, def: 4, racc: 5, rstr: 3, macc: 5 });
  set('gold_amulet', { slot: 'neck', acc: 2, str: 2, def: 2, racc: 2, macc: 2 });
  set('sapphire_amulet', { slot: 'neck', acc: 6, racc: 6, macc: 8 });
  set('emerald_amulet', { slot: 'neck', def: 8, racc: 4 });
  set('ruby_amulet', { slot: 'neck', str: 7, rstr: 4, mdmg: 3 });
  set('diamond_amulet', { slot: 'neck', acc: 10, str: 10, def: 6, racc: 10, rstr: 5, macc: 10, mdmg: 5 });

  // ------------------------------------------------------------ crafted leather gloves, boots and a cape
  const craft = (id, name, slot, inputs, lvl, xp, o) => {
    I(id, Object.assign({ name, slot, icon: { shape: slot === 'hands' ? 'gloves' : slot === 'feet' ? 'boots' : 'cape', c: o.c || '#a8703a' } }, o));
    delete G.ITEMS[id].c;
    recipe({ id: 'craft_' + id, name, station: null, skill: 'crafting', verb: 'Crafting', lvl, xp, inputs, out: id, tool: 'needle', ticks: 6 });
  };
  craft('leather_vambraces', 'Leather vambraces', 'hands', { leather: 1 }, 11, 22, { racc: 3, def: 1, value: 30 });
  craft('leather_boots', 'Leather boots', 'feet', { leather: 1 }, 7, 16, { racc: 1, def: 2, value: 25 });
  craft('hide_cape', 'Hide cape', 'cape', { leather: 2 }, 16, 40, { acc: 1, str: 1, def: 2, racc: 1, macc: 1, value: 60, c: '#7a4a2a' });
  craft('drakehide_vambraces', 'Drakehide vambraces', 'hands', { drake_scale: 1 }, 63, 186, { racc: 12, def: 6, req: { ranged: 40, defence: 40 }, value: 900, c: '#9e2b1f' });
  craft('drakehide_boots', 'Drakehide boots', 'feet', { drake_scale: 1 }, 69, 186, { racc: 6, def: 9, req: { ranged: 40, defence: 40 }, value: 900, c: '#9e2b1f' });

  // ------------------------------------------------------------ monster drops
  // [id, name, icon shape, colour, stats, drop list: [monster, chance]]
  const W = (id, name, shape, c, o) => I(id, Object.assign({ name, icon: { shape, c, c2: o.c2 } }, o));
  // melee weapons
  W('fang_dagger', 'Fang dagger', 'dagger', '#e8e0cc', { slot: 'weapon', acc: 16, str: 12, speed: 5, req: { attack: 20 }, value: 900 });
  W('frostfang_dagger', 'Frostfang dagger', 'dagger', '#a8e0ff', { slot: 'weapon', acc: 30, str: 22, speed: 5, req: { attack: 30 }, value: 3500 });
  W('stone_maul', 'Stone maul', 'maul', '#7a7570', { slot: 'weapon', acc: 18, str: 48, speed: 11, twoHanded: true, req: { attack: 35, strength: 35 }, value: 4500 });
  W('stalker_claws', "Stalker's claws", 'claws', '#6a7a40', { slot: 'weapon', acc: 44, str: 36, speed: 6, req: { attack: 40 }, value: 9000 });
  W('blighted_cleaver', 'Blighted cleaver', 'cleaver', '#7a3a9a', { slot: 'weapon', acc: 50, str: 52, speed: 8, req: { attack: 45 }, value: 14000 });
  W('rime_maul', 'Rime maul', 'maul', '#a8c8dc', { slot: 'weapon', acc: 34, str: 74, speed: 11, twoHanded: true, req: { attack: 50, strength: 50 }, value: 20000 });
  W('drakebone_sword', 'Drakebone sword', 'sword', '#e8b890', { slot: 'weapon', acc: 66, str: 62, speed: 7, req: { attack: 55 }, value: 32000 });
  W('voidfang_blade', 'Voidfang blade', 'sword', '#c040ff', { slot: 'weapon', acc: 72, str: 66, speed: 7, req: { attack: 60 }, value: 45000 });
  W('ember_greatsword', 'Ember greatsword', 'greatsword', '#e0602a', { slot: 'weapon', acc: 70, str: 90, speed: 10, twoHanded: true, req: { attack: 60, strength: 60 }, value: 52000 });
  // ranged and magic weapons
  W('stalker_bow', "Stalker's bow", 'bow', '#4a5a32', { slot: 'weapon', ranged: true, range: 7, speed: 6, racc: 56, req: { ranged: 45 }, value: 11000 });
  W('drakeheart_bow', 'Drakeheart bow', 'bow', '#c2452e', { slot: 'weapon', ranged: true, range: 8, speed: 6, racc: 80, rstr: 8, req: { ranged: 60 }, value: 38000, c2: 'long' });
  W('blight_staff', 'Blight staff', 'staff', '#4a3450', { slot: 'weapon', magic: true, macc: 30, mdmg: 10, acc: 6, str: 6, speed: 10, req: { magic: 50 }, value: 15000, c2: '#c040ff' });
  W('cinder_staff', 'Cinder staff', 'staff', '#3a2c28', { slot: 'weapon', magic: true, macc: 38, mdmg: 15, acc: 8, str: 8, speed: 10, req: { magic: 65 }, value: 40000, c2: '#ffd040' });
  // armour and accessories
  W('bandit_gloves', "Bandit's gloves", 'gloves', '#4a3a2a', { slot: 'hands', acc: 3, str: 2, def: 1, value: 120 });
  W('jackal_boots', 'Jackal-hide boots', 'boots', '#c8a066', { slot: 'feet', def: 3, racc: 2, req: { defence: 10 }, value: 300 });
  W('wolfpelt_cape', 'Wolfpelt cape', 'cape', '#8d8d92', { slot: 'cape', acc: 2, str: 2, def: 3, racc: 2, macc: 2, req: { defence: 20 }, value: 900 });
  W('frost_gloves', 'Frostwolf gloves', 'gloves', '#d0dae2', { slot: 'hands', acc: 4, str: 4, def: 3, racc: 3, req: { defence: 30 }, value: 2000 });
  W('golem_gauntlets', 'Golem gauntlets', 'gloves', '#6e7560', { slot: 'hands', acc: 3, str: 6, def: 6, req: { defence: 40 }, value: 4000 });
  W('sandstone_ring', 'Sandstone ring', 'ring', '#c8a868', { slot: 'ring', str: 3, def: 4, value: 3000, c2: '#ff9a30' });
  W('stalker_boots', 'Stalker boots', 'boots', '#3a4a2a', { slot: 'feet', acc: 3, def: 5, racc: 5, req: { defence: 40 }, value: 5000 });
  W('marauder_cape', 'Marauder cape', 'cape', '#3a2a3a', { slot: 'cape', acc: 6, str: 6, def: 5, racc: 4, macc: 4, req: { defence: 50 }, value: 9000 });
  W('rime_boots', 'Rime boots', 'boots', '#a8c8dc', { slot: 'feet', str: 2, def: 12, req: { defence: 55 }, value: 12000 });
  W('blightfang_amulet', 'Blightfang amulet', 'amulet', '#4a3450', { slot: 'neck', acc: 12, str: 12, def: 4, racc: 8, macc: 8, value: 30000, c2: '#c040ff' });
  W('drakescale_gloves', 'Drakescale gloves', 'gloves', '#c2452e', { slot: 'hands', acc: 7, str: 7, def: 7, racc: 9, req: { defence: 60 }, value: 25000 });
  W('cinder_boots', 'Cinder boots', 'boots', '#4a3a36', { slot: 'feet', str: 4, def: 14, req: { defence: 60 }, value: 28000 });
  W('ember_ring', 'Ember ring', 'ring', '#3a2c28', { slot: 'ring', acc: 4, str: 8, rstr: 4, mdmg: 5, value: 35000, c2: '#ffd040' });

  const DROPS = {
    bandit: [['bandit_gloves', 1 / 30]],
    jackal: [['jackal_boots', 1 / 30]],
    wolf: [['fang_dagger', 1 / 50], ['wolfpelt_cape', 1 / 50]],
    frostwolf: [['frostfang_dagger', 1 / 70], ['frost_gloves', 1 / 50]],
    golem: [['stone_maul', 1 / 60], ['golem_gauntlets', 1 / 50]],
    sandgolem: [['stone_maul', 1 / 60], ['sandstone_ring', 1 / 70]],
    stalker: [['stalker_claws', 1 / 70], ['stalker_bow', 1 / 90], ['stalker_boots', 1 / 50]],
    marauder: [['blighted_cleaver', 1 / 70], ['blight_staff', 1 / 90], ['marauder_cape', 1 / 60]],
    rimegolem: [['rime_maul', 1 / 80], ['rime_boots', 1 / 60]],
    drake: [['drakebone_sword', 1 / 100], ['drakeheart_bow', 1 / 120], ['drakescale_gloves', 1 / 70]],
    blightwolf: [['voidfang_blade', 1 / 100], ['blightfang_amulet', 1 / 120]],
    cindergolem: [['ember_greatsword', 1 / 100], ['cinder_staff', 1 / 120], ['cinder_boots', 1 / 70], ['ember_ring', 1 / 150]],
  };
  for (const k in DROPS) for (const [id, chance] of DROPS[k]) G.MONSTERS[k].drops.push({ id, chance });

  // ------------------------------------------------------------ bosses: one lives among each kind of its kin, and drops unique gear
  W('tuskcleaver', 'Tuskcleaver', 'cleaver', '#e8d8b0', { slot: 'weapon', acc: 38, str: 36, speed: 7, req: { attack: 30 }, value: 12000, unique: true });
  W('boarhide_boots', 'Boarhide boots', 'boots', '#6b4a2f', { slot: 'feet', acc: 2, str: 2, def: 4, req: { defence: 20 }, value: 3000, unique: true });
  W('boarking_ring', "Boar King's ring", 'ring', '#ecc63a', { slot: 'ring', acc: 3, str: 5, def: 2, value: 8000, c2: '#9e2b1f', unique: true });
  W('glacier_fang', 'Glacier fang', 'dagger', '#60c8ff', { slot: 'weapon', acc: 56, str: 46, speed: 5, req: { attack: 45 }, value: 40000, unique: true });
  W('matriarch_cape', "Matriarch's cape", 'cape', '#e6edf2', { slot: 'cape', acc: 8, str: 8, def: 6, racc: 6, macc: 6, req: { defence: 45 }, value: 25000, unique: true });
  W('frost_amulet', 'Frostheart amulet', 'amulet', '#a8c8dc', { slot: 'neck', acc: 10, str: 10, def: 6, racc: 10, macc: 10, mdmg: 4, value: 30000, c2: '#60c8ff', unique: true });
  W('colossus_maul', 'Colossus maul', 'maul', '#e0c890', { slot: 'weapon', acc: 46, str: 105, speed: 10, twoHanded: true, req: { attack: 55, strength: 55 }, value: 70000, unique: true });
  W('sunstone_ring', 'Sunstone ring', 'ring', '#ecc63a', { slot: 'ring', acc: 6, str: 6, def: 6, racc: 6, rstr: 4, macc: 6, mdmg: 4, value: 60000, c2: '#ff9a30', unique: true });
  W('colossus_boots', 'Colossus boots', 'boots', '#c8a868', { slot: 'feet', str: 4, def: 16, req: { defence: 60 }, value: 45000, unique: true });
  W('warlord_edge', "Warlord's edge", 'sword', '#d83a6a', { slot: 'weapon', acc: 92, str: 86, speed: 7, req: { attack: 65 }, value: 140000, unique: true });
  W('hex_staff', 'Hex staff', 'staff', '#2a1a2a', { slot: 'weapon', magic: true, macc: 48, mdmg: 25, acc: 10, str: 10, speed: 10, req: { magic: 70 }, value: 120000, c2: '#ff40a0', unique: true });
  W('warlord_cape', "Warlord's cape", 'cape', '#5a1a3a', { slot: 'cape', acc: 12, str: 12, def: 10, racc: 10, macc: 10, req: { defence: 60 }, value: 90000, unique: true });
  W('warlord_gauntlets', "Warlord's gauntlets", 'gloves', '#5a1a3a', { slot: 'hands', acc: 10, str: 10, def: 8, racc: 8, req: { defence: 60 }, value: 80000, unique: true });
  W('wyrmfang', 'Wyrmfang', 'greatsword', '#ffd040', { slot: 'weapon', acc: 112, str: 104, speed: 7, req: { attack: 75 }, value: 300000, unique: true });
  W('wyrmheart_bow', 'Wyrmheart bow', 'bow', '#ffd040', { slot: 'weapon', ranged: true, range: 9, speed: 5, racc: 100, rstr: 14, req: { ranged: 70 }, value: 280000, c2: 'long', unique: true });
  W('wyrm_amulet', 'Wyrmheart amulet', 'amulet', '#ffd040', { slot: 'neck', acc: 16, str: 16, def: 8, racc: 16, rstr: 8, macc: 16, mdmg: 8, value: 250000, c2: '#d83a2a', unique: true });
  W('wyrmscale_boots', 'Wyrmscale boots', 'boots', '#7e2218', { slot: 'feet', acc: 4, str: 4, def: 20, racc: 6, req: { defence: 70 }, value: 160000, unique: true });

  const B = (id, lair, o) => { G.MONSTERS[id] = Object.assign({ boss: true, lair, respawn: 200, size: 2 }, o); };
  B('grimtusk', 'boar', { name: 'Grimtusk, the Boar King', lvl: 40, hp: 150, att: 35, attBonus: 20, def: 30, defBonus: 25, maxHit: 7, speed: 8, shape: 'boar', scale: 1.8,
    pal: { '#6b4a2f': '#4a2a1a', '#5e4129': '#3e2214', '#3a2818': '#24140c' },
    drops: [{ id: 'coins', min: 200, max: 600, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'raw_meat', min: 2, max: 4, chance: 1 },
      { id: 'tuskcleaver', chance: 1 / 12 }, { id: 'boarhide_boots', chance: 1 / 8 }, { id: 'boarking_ring', chance: 1 / 25 }] });
  B('matriarch', 'frostwolf', { name: 'The Frost Matriarch', lvl: 65, hp: 260, att: 60, attBonus: 40, def: 50, defBonus: 40, maxHit: 11, speed: 6, shape: 'wolf', scale: 1.8,
    pal: { '#8d8d92': '#f4f8fc', '#7d7d82': '#dce6ee', '#6d6d72': '#c4d2de', '#5d5d62': '#a8bccc', '#b8b8bc': '#ffffff', '#9d9da2': '#eef4f8', '#f0d040': '#30a0ff' },
    drops: [{ id: 'coins', min: 500, max: 1500, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'hide', min: 2, max: 4, chance: 1 },
      { id: 'glacier_fang', chance: 1 / 15 }, { id: 'matriarch_cape', chance: 1 / 10 }, { id: 'frost_amulet', chance: 1 / 25 }] });
  B('colossus', 'sandgolem', { name: 'The Sand Colossus', lvl: 80, hp: 380, att: 66, attBonus: 45, def: 80, defBonus: 70, maxHit: 15, speed: 11, shape: 'golem', scale: 1.9,
    pal: { '#6e7560': '#d8b878', '#5a6050': '#b89a60', '#5f6652': '#c8a86a', '#4f7a3a': '#f0d8a0', '#b4ff6a': '#ff5a20' },
    drops: [{ id: 'coins', min: 800, max: 2400, chance: 1 }, { id: 'gold_ore', min: 3, max: 6, chance: 1 }, { id: 'uncut_ruby', chance: 0.3 },
      { id: 'colossus_maul', chance: 1 / 15 }, { id: 'sunstone_ring', chance: 1 / 25 }, { id: 'colossus_boots', chance: 1 / 10 }] });
  B('warlord', 'marauder', { name: 'The Blight Warlord', lvl: 95, hp: 450, att: 85, attBonus: 70, def: 78, defBonus: 60, maxHit: 18, speed: 7, shape: 'human', c: '#5a1a3a', scale: 1.5,
    drops: [{ id: 'coins', min: 1500, max: 4000, chance: 1 }, { id: 'big_bones', chance: 1 }, { id: 'cobalt_bar', min: 2, max: 4, chance: 0.5 },
      { id: 'warlord_edge', chance: 1 / 18 }, { id: 'hex_staff', chance: 1 / 18 }, { id: 'warlord_cape', chance: 1 / 12 }, { id: 'warlord_gauntlets', chance: 1 / 12 }] });
  B('ashwyrm', 'drake', { name: 'The Elder Ashwyrm', lvl: 120, hp: 650, att: 100, attBonus: 90, def: 95, defBonus: 90, maxHit: 24, speed: 8, shape: 'drake', scale: 1.9,
    pal: { '#6e1c14': '#2a1410', '#7e2218': '#3a1a12', '#9e2b1f': '#4a2216', '#c2452e': '#e0a020', '#d05238': '#ffc040', '#d8a060': '#ffe080', '#e8d8b0': '#fff0c0' },
    drops: [{ id: 'coins', min: 3000, max: 8000, chance: 1 }, { id: 'drake_bones', min: 2, max: 3, chance: 1 }, { id: 'titanite_bar', min: 2, max: 4, chance: 0.6 }, { id: 'drake_scale', min: 2, max: 4, chance: 0.6 },
      { id: 'wyrmfang', chance: 1 / 20 }, { id: 'wyrmheart_bow', chance: 1 / 20 }, { id: 'wyrm_amulet', chance: 1 / 15 }, { id: 'wyrmscale_boots', chance: 1 / 12 }] });

  // place each boss in the first area of its kin (no random numbers used, so the world stays the same)
  G.addBossSpawns = () => {
    for (const id in G.MONSTERS) {
      const d = G.MONSTERS[id]; if (!d.boss || G.SPAWNS.some(s => s.type === id)) continue;
      const kin = G.SPAWNS.filter(s => s.type === d.lair), home = kin[Math.min(d.lairIndex || 0, kin.length - 1)];   // lairIndex: which of its kin's areas
      if (home) G.SPAWNS.push({ type: id, box: home.box.slice(), n: 1, boss: true });
    }
  };
})();

// ------------------------------------------------------------ wood boxes and ore boxes: carry extra logs/ores in one inventory slot
(function () {
  const G = window.G, item = G.item, recipe = G.recipe;
  const WOOD = ['pine', 'oak', 'willow', 'maple', 'yew', 'elder'];
  WOOD.forEach((w, i) => {
    const id = w + '_wood_box', t = G.TREES[w];
    item(id, { name: G.cap(w) + ' wood box', value: t.value * 12 + 20, box: 'wood', boxTier: i, cap: 60 + 20 * i,
      holds: WOOD.slice(0, i + 1).map(x => G.TREES[x].log), icon: { shape: 'box', c: G.TREES[w].canopy, c2: '#8a5a2a' } });
    recipe({ id: 'fletch_' + id, name: G.ITEMS[id].name, station: null, skill: 'fletching', verb: 'Fletching', lvl: Math.max(1, t.lvl), xp: t.xp * 4,
      inputs: { [t.log]: 8 }, out: id, tool: 'knife', ticks: 8 });
  });
  // ore boxes hold the ores up to their metal's tier
  const ORES = [['copper_ore', 'tin_ore'], ['iron_ore'], ['coal'], ['gold_ore', 'cobalt_ore'], ['titanite_ore'], ['emberite_ore'], ['glacite_ore'], ['umbrite_ore'], ['solarite_ore'], ['starmetal_ore']];
  G.TIERS.forEach((tr, i) => {
    const id = tr.key + '_ore_box';
    item(id, { name: tr.name + ' ore box', value: tr.barVal * 4 + 20, box: 'ore', boxTier: i, cap: 60 + 20 * i,
      holds: ORES.slice(0, i + 1).flat(), icon: { shape: 'box', c: tr.c, c2: '#5a5048' } });
    recipe({ id: 'smith_' + id, name: G.ITEMS[id].name, station: 'anvil', skill: 'smithing', verb: 'Smithing', lvl: Math.min(99, tr.smith + 6),
      xp: tr.barXp * 3, inputs: { [tr.key + '_bar']: 3 }, out: id, tool: 'hammer', ticks: 8 });
  });
})();
