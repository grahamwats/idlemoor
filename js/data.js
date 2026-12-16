'use strict';
// ---------------------------------------------------------------------------
// Idlemoor — static game data: skills, items, resources, recipes, monsters.
// ---------------------------------------------------------------------------
window.G = {};
G.TICK_MS = 300;          // one game tick
G.W = 3880; G.H = 1532; G.TILE = 32;
G.SPAWN = { x: 470, y: 384 };   // set by world generation (Idlemoor)
G.SAVE_KEY = 'idlemoor_save_v1';
G.WORLD_VERSION = 2;

G.SKILLS = ['attack', 'strength', 'defence', 'hitpoints', 'woodcutting', 'mining', 'fishing', 'cooking', 'smithing'];
G.SKILL_INFO = {
  attack: { name: 'Attack', icon: '⚔️' },
  strength: { name: 'Strength', icon: '💪' },
  defence: { name: 'Defence', icon: '🛡️' },
  hitpoints: { name: 'Hitpoints', icon: '❤️' },
  woodcutting: { name: 'Woodcutting', icon: '🪓' },
  mining: { name: 'Mining', icon: '⛏️' },
  fishing: { name: 'Fishing', icon: '🎣' },
  cooking: { name: 'Cooking', icon: '🍳' },
  smithing: { name: 'Smithing', icon: '🔨' },
};

// Classic XP curve: XP for level L = floor( sum_{l=1}^{L-1} floor(l + 300 * 2^(l/7)) / 4 )
// (level 2 = 83 XP, level 50 = 101,333, level 92 = 6,517,253, level 99 = 13,034,431)
G.XP_TABLE = [0, 0];
for (let L = 2, pts = 0; L <= 99; L++) { pts += Math.floor(L - 1 + 300 * Math.pow(2, (L - 1) / 7)); G.XP_TABLE[L] = Math.floor(pts / 4); }
G.levelForXp = xp => { let L = 1; while (L < 99 && xp >= G.XP_TABLE[L + 1]) L++; return L; };

const cap = s => s[0].toUpperCase() + s.slice(1);
G.cap = cap;

// ---------------------------------------------------------------- items
G.ITEMS = {};
const item = (id, o) => (G.ITEMS[id] = Object.assign({ id, value: 1, stack: false }, o));
G.item = item;

item('coins', { name: 'Coins', stack: true, value: 1, icon: { shape: 'coins', c: '#e8c14a' } });
item('feather', { name: 'Feathers', stack: true, value: 2, icon: { shape: 'feather', c: '#f2f2f2' } });
item('bread', { name: 'Bread', food: 5, value: 12, icon: { shape: 'bread', c: '#c8913f' } });
item('hammer', { name: 'Hammer', tool: 'hammer', value: 8, icon: { shape: 'hammer', c: '#8a8a8a' } });
item('fishing_net', { name: 'Fishing net', tool: 'net', value: 10, icon: { shape: 'net', c: '#c9b37a' } });
item('fishing_rod', { name: 'Fishing rod', tool: 'rod', value: 25, icon: { shape: 'rod', c: '#8a5a2e' } });
item('harpoon', { name: 'Harpoon', tool: 'harpoon', value: 60, icon: { shape: 'harpoon', c: '#9aa4ad' } });
item('big_net', { name: 'Big fishing net', tool: 'bignet', value: 40, icon: { shape: 'net', c: '#8fb0a0' } });
item('lobster_pot', { name: 'Lobster pot', tool: 'cage', value: 45, icon: { shape: 'cage', c: '#a07a4a' } });
item('fishing_bait', { name: 'Fishing bait', stack: true, value: 3, icon: { shape: 'bait', c: '#b06a5a' } });
item('burnt_food', { name: 'Burnt food', value: 1, icon: { shape: 'fish', c: '#2a2220' } });
item('raw_chicken', { name: 'Raw chicken', value: 3, icon: { shape: 'meat', c: '#f0b9a8' } });
item('cooked_chicken', { name: 'Cooked chicken', food: 3, value: 5, icon: { shape: 'meat', c: '#b9733a' } });
item('raw_meat', { name: 'Raw meat', value: 3, icon: { shape: 'meat', c: '#c9473f' } });
item('cooked_meat', { name: 'Cooked meat', food: 4, value: 6, icon: { shape: 'meat', c: '#7a4426' } });

G.TOOL_NAMES = { axe: 'axe', pickaxe: 'pickaxe', net: 'fishing net', rod: 'fishing rod', harpoon: 'harpoon', bignet: 'big fishing net', cage: 'lobster pot', hammer: 'hammer' };

// ---------------------------------------------------------------- trees
G.TREES = {
  pine:   { name: 'Pine tree',   lvl: 1,  xp: 25,  rate: .45, deplete: .35, respawn: 15, value: 4,   canopy: '#2f6b3a', size: 1.0 },
  oak:    { name: 'Oak tree',    lvl: 15, xp: 37,  rate: .32, deplete: .18, respawn: 25, value: 12,  canopy: '#4c8a2e', size: 1.1 },
  willow: { name: 'Willow tree', lvl: 30, xp: 67,  rate: .28, deplete: .12, respawn: 30, value: 20,  canopy: '#86b54e', size: 1.15 },
  maple:  { name: 'Maple tree',  lvl: 45, xp: 100, rate: .22, deplete: .10, respawn: 40, value: 40,  canopy: '#cc5a2a', size: 1.2 },
  yew:    { name: 'Yew tree',    lvl: 60, xp: 175, rate: .13, deplete: .08, respawn: 60, value: 120, canopy: '#1f4a2a', size: 1.3 },
  elder:  { name: 'Elder tree',  lvl: 75, xp: 250, rate: .09, deplete: .06, respawn: 90, value: 300, canopy: '#6a4c9c', size: 1.35 },
};
for (const k in G.TREES) {
  const t = G.TREES[k];
  t.log = k + '_logs';
  item(t.log, { name: cap(k) + ' logs', value: t.value, icon: { shape: 'log', c: '#6b4a2b', c2: k === 'elder' ? '#c9a8e8' : k === 'yew' ? '#d8a070' : '#e0c08a' } });
}

// ---------------------------------------------------------------- rocks
G.ROCKS = {
  copper:   { name: 'Copper rock',   lvl: 1,  xp: 17,  rate: .45, respawn: 8,   value: 5,   c: '#d07a3c' },
  tin:      { name: 'Tin rock',      lvl: 1,  xp: 17,  rate: .45, respawn: 8,   value: 5,   c: '#c9c9bf' },
  // a new metal every 10 levels: the ore, its bar and its gear all need that level
  iron:      { name: 'Iron rock',      lvl: 10, xp: 35,  rate: .35, respawn: 15,  value: 18,   c: '#8a4f35' },
  coal:      { name: 'Coal rock',      lvl: 20, xp: 45,  rate: .28, respawn: 35,  value: 30,   c: '#151515' },
  cobalt:    { name: 'Cobalt rock',    lvl: 30, xp: 60,  rate: .22, respawn: 60,  value: 120,  c: '#3d6fd1' },
  gold:      { name: 'Gold rock',      lvl: 35, xp: 65,  rate: .20, respawn: 80,  value: 90,   c: '#ecc63a' },
  titanite:  { name: 'Titanite rock',  lvl: 40, xp: 75,  rate: .18, respawn: 90,  value: 260,  c: '#3fd0a8' },
  emberite:  { name: 'Emberite rock',  lvl: 50, xp: 90,  rate: .15, respawn: 110, value: 450,  c: '#e0602a' },
  glacite:   { name: 'Glacite rock',   lvl: 60, xp: 105, rate: .13, respawn: 130, value: 700,  c: '#8ad4f0' },
  umbrite:   { name: 'Umbrite rock',   lvl: 70, xp: 125, rate: .11, respawn: 160, value: 1000, c: '#6a3a9a' },
  solarite:  { name: 'Solarite rock',  lvl: 80, xp: 150, rate: .09, respawn: 200, value: 1500, c: '#f0b020' },
  starmetal: { name: 'Starmetal rock', lvl: 90, xp: 180, rate: .07, respawn: 250, value: 2200, c: '#dfe4ff' },
};
for (const k in G.ROCKS) {
  const r = G.ROCKS[k];
  r.ore = k === 'coal' ? 'coal' : k + '_ore';
  item(r.ore, { name: k === 'coal' ? 'Coal' : cap(k) + ' ore', value: r.value, icon: { shape: 'ore', c: r.c } });
}

// ---------------------------------------------------------------- fish
G.FISH = {
  shrimp:    { name: 'Shrimp',      lvl: 1,  xp: 10,  rate: .45, c: '#e88f7a', heal: 3,  cookLvl: 1,  cookXp: 30,  stop: 34, value: 3 },
  sardine:   { name: 'Sardine',     lvl: 5,  xp: 20,  rate: .42, c: '#9fb0bd', heal: 4,  cookLvl: 1,  cookXp: 40,  stop: 38, value: 4 },
  herring:   { name: 'Herring',     lvl: 10, xp: 30,  rate: .40, c: '#b4bcc8', heal: 5,  cookLvl: 5,  cookXp: 50,  stop: 41, value: 5 },
  anchovy:   { name: 'Anchovies',   lvl: 15, xp: 40,  rate: .35, c: '#8aa0b8', heal: 4,  cookLvl: 1,  cookXp: 30,  stop: 34, value: 6 },
  mackerel:  { name: 'Mackerel',    lvl: 16, xp: 20,  rate: .38, c: '#5f8f8a', heal: 6,  cookLvl: 10, cookXp: 60,  stop: 45, value: 8 },
  trout:     { name: 'Trout',       lvl: 20, xp: 50,  rate: .35, c: '#9fae7a', heal: 7,  cookLvl: 15, cookXp: 70,  stop: 50, value: 15 },
  cod:       { name: 'Cod',         lvl: 23, xp: 45,  rate: .33, c: '#a89a78', heal: 7,  cookLvl: 18, cookXp: 75,  stop: 52, value: 18 },
  pike:      { name: 'Pike',        lvl: 25, xp: 60,  rate: .30, c: '#7c8f5a', heal: 8,  cookLvl: 20, cookXp: 80,  stop: 54, value: 20 },
  salmon:    { name: 'Salmon',      lvl: 30, xp: 70,  rate: .28, c: '#e08a6a', heal: 9,  cookLvl: 25, cookXp: 90,  stop: 58, value: 25 },
  tuna:      { name: 'Tuna',        lvl: 35, xp: 80,  rate: .22, c: '#5a6f9a', heal: 10, cookLvl: 30, cookXp: 100, stop: 64, value: 40 },
  lobster:   { name: 'Lobster',     lvl: 40, xp: 90,  rate: .20, c: '#c8482e', heal: 12, cookLvl: 40, cookXp: 120, stop: 74, value: 70 },
  bass:      { name: 'Bass',        lvl: 46, xp: 100, rate: .18, c: '#6a7d52', heal: 13, cookLvl: 43, cookXp: 130, stop: 80, value: 80 },
  swordfish: { name: 'Swordfish',   lvl: 50, xp: 100, rate: .12, c: '#7d93c8', heal: 14, cookLvl: 45, cookXp: 140, stop: 86, value: 120 },
  monkfish:  { name: 'Monkfish',    lvl: 62, xp: 120, rate: .15, c: '#8a7560', heal: 16, cookLvl: 62, cookXp: 150, stop: 92, value: 160 },
  shark:     { name: 'Shark',       lvl: 76, xp: 110, rate: .10, c: '#7f8c96', heal: 20, cookLvl: 80, cookXp: 210, stop: 99, value: 300 },
  sea_turtle:{ name: 'Sea turtle',  lvl: 79, xp: 130, rate: .09, c: '#5e8a4a', heal: 21, cookLvl: 82, cookXp: 211, stop: 99, value: 320 },
  manta_ray: { name: 'Manta ray',   lvl: 81, xp: 146, rate: .08, c: '#3e5a7a', heal: 22, cookLvl: 91, cookXp: 216, stop: 99, value: 420 },
  anglerfish:{ name: 'Anglerfish',  lvl: 82, xp: 120, rate: .10, c: '#8a4a6a', heal: 22, cookLvl: 84, cookXp: 230, stop: 99, value: 400 },
  gloomfin:  { name: 'Gloomfin',    lvl: 90, xp: 165, rate: .07, c: '#4a3a7a', heal: 24, cookLvl: 92, cookXp: 250, stop: 99, value: 550 },
};
for (const k in G.FISH) {
  const f = G.FISH[k];
  item('raw_' + k, { name: 'Raw ' + f.name.toLowerCase(), value: f.value, icon: { shape: k === 'lobster' ? 'lobster' : 'fish', c: f.c } });
  item(k, { name: f.name, food: f.heal, value: Math.round(f.value * 1.5), icon: { shape: k === 'lobster' ? 'lobster' : 'fish', c: f.c, cooked: true } });
}
// fishing spots, lowest level first. `bait` is consumed once per catch.
G.SPOTS = {
  net:     { name: 'Net fishing spot',       tool: 'net',     fish: ['shrimp', 'anchovy'],           verb: 'Net' },
  bait:    { name: 'Bait fishing spot',      tool: 'rod',     fish: ['sardine', 'herring', 'pike'], verb: 'Bait', bait: 'fishing_bait' },
  bignet:  { name: 'Big net fishing spot',   tool: 'bignet',  fish: ['mackerel', 'cod', 'bass'],     verb: 'Big net' },
  rod:     { name: 'Lure fishing spot',      tool: 'rod',     fish: ['trout', 'salmon'],             verb: 'Lure' },
  harpoon: { name: 'Harpoon fishing spot',   tool: 'harpoon', fish: ['tuna', 'swordfish'],          verb: 'Harpoon' },
  cage:    { name: 'Cage fishing spot',      tool: 'cage',    fish: ['lobster'],                     verb: 'Cage' },
  deep:    { name: 'Deep net fishing spot',  tool: 'net',     fish: ['monkfish'],                    verb: 'Net' },
  shark:   { name: 'Shark fishing spot',     tool: 'harpoon', fish: ['shark'],                       verb: 'Harpoon' },
  deepsea: { name: 'Deep sea fishing spot',  tool: 'bignet',  fish: ['sea_turtle', 'manta_ray'],     verb: 'Big net' },
  angler:  { name: 'Angler fishing spot',    tool: 'rod',     fish: ['anglerfish'],                  verb: 'Bait', bait: 'fishing_bait' },
  gloom:   { name: 'Gloomwater spot',        tool: 'harpoon', fish: ['gloomfin'],                    verb: 'Harpoon' },
};
for (const k in G.SPOTS) G.SPOTS[k].lvl = Math.min(...G.SPOTS[k].fish.map(f => G.FISH[f].lvl));

// ---------------------------------------------------------------- metal tiers & gear
G.TIERS = [
  { key: 'bronze',    name: 'Bronze',    c: '#c07a3e', lvl: 1,  smith: 1,  barXp: 12,  barVal: 15 },
  { key: 'iron',      name: 'Iron',      c: '#8d9196', lvl: 10, smith: 10, barXp: 25,  barVal: 40 },
  { key: 'steel',     name: 'Steel',     c: '#cfd6dd', lvl: 20, smith: 20, barXp: 37,  barVal: 90 },
  { key: 'cobalt',    name: 'Cobalt',    c: '#3d6fd1', lvl: 30, smith: 30, barXp: 50,  barVal: 300 },
  { key: 'titanite',  name: 'Titanite',  c: '#36c9a0', lvl: 40, smith: 40, barXp: 62,  barVal: 600 },
  { key: 'emberite',  name: 'Emberite',  c: '#d8582a', lvl: 50, smith: 50, barXp: 75,  barVal: 1000 },
  { key: 'glacite',   name: 'Glacite',   c: '#86c8e8', lvl: 60, smith: 60, barXp: 87,  barVal: 1600 },
  { key: 'umbrite',   name: 'Umbrite',   c: '#6e40a0', lvl: 70, smith: 70, barXp: 100, barVal: 2400 },
  { key: 'solarite',  name: 'Solarite',  c: '#e8a820', lvl: 80, smith: 80, barXp: 115, barVal: 3600 },
  { key: 'starmetal', name: 'Starmetal', c: '#d8dcf8', lvl: 90, smith: 90, barXp: 130, barVal: 5200 },
];
const GEAR = [
  // smithing level = the metal's level + add, so every piece of a tier is makeable within its 10 levels
  { key: 'sword',   name: 'sword',     slot: 'weapon', bars: 1, add: 0, acc: [6, 12, 20, 32, 46, 56, 66, 78, 92, 108], str: [5, 10, 17, 28, 40, 50, 60, 70, 84, 98], speed: 8 },
  { key: 'axe',     name: 'axe',       slot: 'weapon', bars: 1, add: 1, tool: 'axe',     acc: [3, 6, 10, 16, 23, 28, 33, 39, 46, 54], str: [3, 6, 10, 17, 25, 30, 36, 42, 50, 58], speed: 10 },
  { key: 'pickaxe', name: 'pickaxe',   slot: 'weapon', bars: 1, add: 2, tool: 'pickaxe', acc: [3, 6, 10, 16, 23, 28, 33, 39, 46, 54], str: [3, 6, 10, 17, 25, 30, 36, 42, 50, 58], speed: 10 },
  { key: 'helm',    name: 'helm',      slot: 'head',   bars: 1, add: 3, def: [3, 6, 10, 16, 24, 30, 37, 45, 54, 64] },
  { key: 'shield',  name: 'shield',    slot: 'shield', bars: 2, add: 5, def: [5, 9, 15, 24, 35, 42, 50, 60, 71, 84] },
  { key: 'legs',    name: 'platelegs', slot: 'legs',   bars: 3, add: 7, def: [5, 10, 17, 27, 40, 48, 57, 68, 80, 94] },
  { key: 'body',    name: 'platebody', slot: 'body',   bars: 4, add: 9, def: [8, 15, 25, 40, 58, 70, 83, 98, 115, 135] },
  { key: 'gauntlets', name: 'gauntlets', slot: 'hands', bars: 1, add: 2, def: [1, 2, 4, 6, 9, 11, 13, 16, 19, 23], acc: [1, 2, 3, 5, 7, 8, 10, 12, 14, 16], str: [1, 2, 3, 4, 6, 7, 8, 10, 12, 14] },
  { key: 'boots',   name: 'boots',     slot: 'feet',   bars: 1, add: 4, def: [1, 3, 5, 8, 12, 14, 17, 20, 24, 28] },
];

G.RECIPES = [];
G.RECIPE_BY_ID = {};
const recipe = r => { G.RECIPES.push(r); G.RECIPE_BY_ID[r.id] = r; };
G.recipe = recipe;

G.TIERS.forEach((t, i) => {
  const bar = t.key + '_bar';
  item(bar, { name: t.name + ' bar', value: t.barVal, icon: { shape: 'bar', c: t.c } });
  for (const g of GEAR) {
    const id = t.key + '_' + g.key;
    const it = item(id, {
      name: t.name + ' ' + g.name, slot: g.slot, tierIdx: i,
      value: Math.floor(t.barVal * g.bars * 1.3) + 5,
      icon: { shape: g.key === 'gauntlets' ? 'gloves' : g.key, c: t.c },
      req: g.slot === 'weapon' ? { attack: t.lvl } : { defence: t.lvl },
    });
    if (g.acc) { it.acc = g.acc[i]; it.str = g.str[i]; if (g.speed) it.speed = g.speed; }
    if (g.def) it.def = g.def[i];
    if (g.tool) { it.tool = g.tool; it.toolTier = i + 1; it.toolReq = t.lvl; }
    recipe({
      id: 'smith_' + id, name: it.name, station: 'anvil', skill: 'smithing', verb: 'Smithing',
      lvl: Math.min(99, t.smith + g.add), xp: t.barXp * g.bars, inputs: { [bar]: g.bars }, out: id, tool: 'hammer', ticks: 8,
    });
  }
});
item('gold_bar', { name: 'Gold bar', value: 200, icon: { shape: 'bar', c: '#ecc63a' } });

// smelting
[
  ['bronze_bar', { copper_ore: 1, tin_ore: 1 }, 1, 6],
  ['iron_bar', { iron_ore: 1 }, 10, 12],
  ['steel_bar', { iron_ore: 1, coal: 2 }, 20, 18],
  ['cobalt_bar', { cobalt_ore: 1, coal: 2 }, 30, 26],
  ['gold_bar', { gold_ore: 1 }, 35, 22],
  ['titanite_bar', { titanite_ore: 1, coal: 2 }, 40, 34],
  ['emberite_bar', { emberite_ore: 1, coal: 2 }, 50, 44],
  ['glacite_bar', { glacite_ore: 1, coal: 3 }, 60, 56],
  ['umbrite_bar', { umbrite_ore: 1, coal: 3 }, 70, 70],
  ['solarite_bar', { solarite_ore: 1, coal: 4 }, 80, 86],
  ['starmetal_bar', { starmetal_ore: 1, coal: 4 }, 90, 104],
].forEach(([out, inputs, lvl, xp]) => recipe({
  id: 'smelt_' + out, name: G.ITEMS[out].name, station: 'furnace', skill: 'smithing', verb: 'Smelting', lvl, xp, inputs, out, ticks: 8,
}));

// cooking
const cookList = [['raw_chicken', 'cooked_chicken', 1, 30, 34], ['raw_meat', 'cooked_meat', 1, 30, 34]];
for (const k in G.FISH) { const f = G.FISH[k]; cookList.push(['raw_' + k, k, f.cookLvl, f.cookXp, f.stop]); }
cookList.forEach(([raw, out, lvl, xp, stop]) => recipe({
  id: 'cook_' + raw, name: G.ITEMS[out].name, station: 'range', skill: 'cooking', verb: 'Cooking',
  lvl, xp, inputs: { [raw]: 1 }, out, burn: { stop }, ticks: 8,
}));
G.burnChance = r => {
  const L = G.lvl('cooking');
  if (!r.burn || L >= r.burn.stop) return 0;
  return 0.05 + 0.55 * (r.burn.stop - L) / (r.burn.stop - r.lvl + 1);
};

G.FOOD_IDS = Object.keys(G.ITEMS).filter(id => G.ITEMS[id].food).sort((a, b) => G.ITEMS[b].food - G.ITEMS[a].food);

// ---------------------------------------------------------------- monsters
G.MONSTERS = {
  hen:    { name: 'Meadow hen', lvl: 1,  hp: 3,   att: 1,  def: 1,  maxHit: 1,  speed: 10, shape: 'hen',   size: 0.8, respawn: 25,
            drops: [{ id: 'feather', min: 4, max: 12, chance: 0.8 }, { id: 'raw_chicken', chance: 1 }] },
  rat:    { name: 'Field rat',  lvl: 3,  hp: 5,   att: 3,  def: 2,  maxHit: 1,  speed: 8,  shape: 'rat',   size: 0.8, respawn: 25,
            drops: [{ id: 'coins', min: 1, max: 8, chance: 0.7 }] },
  boar:   { name: 'Wild boar',  lvl: 8,  hp: 12,  att: 7,  def: 6,  maxHit: 2,  speed: 9,  shape: 'boar',  size: 1.2, respawn: 30,
            drops: [{ id: 'raw_meat', chance: 1 }, { id: 'coins', min: 3, max: 15, chance: 0.5 }] },
  bandit: { name: 'Road bandit', lvl: 18, hp: 22, att: 16, attBonus: 10, def: 14, defBonus: 10, maxHit: 4, speed: 8, aggressive: true, shape: 'human', c: '#6b3a2a', size: 1, respawn: 40,
            drops: [{ id: 'coins', min: 8, max: 40, chance: 1 }, { id: 'bread', chance: 0.15 }, { id: 'iron_ore', chance: 0.1 }, { id: 'bronze_sword', chance: 0.04 }, { id: 'iron_helm', chance: 0.03 }] },
  wolf:   { name: 'Grey wolf',  lvl: 28, hp: 34,  att: 26, attBonus: 15, def: 22, defBonus: 15, maxHit: 6, speed: 7, aggressive: true, shape: 'wolf', size: 1.1, respawn: 40,
            drops: [{ id: 'raw_meat', chance: 1 }, { id: 'coins', min: 10, max: 50, chance: 0.4 }] },
  golem:  { name: 'Moss golem', lvl: 45, hp: 60,  att: 40, attBonus: 25, def: 50, defBonus: 40, maxHit: 8, speed: 10, shape: 'golem', size: 1.3, respawn: 50,
            drops: [{ id: 'coal', min: 1, max: 3, chance: 0.6 }, { id: 'iron_ore', chance: 0.4 }, { id: 'gold_ore', chance: 0.2 }, { id: 'cobalt_ore', chance: 0.08 }, { id: 'coins', min: 30, max: 120, chance: 0.5 }, { id: 'steel_pickaxe', chance: 0.02 }] },
  drake:  { name: 'Ash drake',  lvl: 70, hp: 110, att: 70, attBonus: 50, def: 65, defBonus: 60, maxHit: 14, speed: 8, aggressive: true, shape: 'drake', size: 1.5, respawn: 80,
            drops: [{ id: 'coins', min: 100, max: 400, chance: 1 }, { id: 'titanite_ore', min: 1, max: 2, chance: 0.3 }, { id: 'cobalt_bar', chance: 0.1 }, { id: 'swordfish', chance: 0.2 }, { id: 'cobalt_sword', chance: 0.03 }, { id: 'titanite_helm', chance: 0.01 }] },
  mireboar: { name: 'Mire boar', lvl: 20, hp: 26, att: 18, attBonus: 8, def: 16, defBonus: 8, maxHit: 4, speed: 9, shape: 'boar', size: 1.25, respawn: 30,
            pal: { '#6b4a2f': '#4f5a32', '#5e4129': '#465029', '#3a2818': '#2a3018' },
            drops: [{ id: 'raw_meat', chance: 1 }, { id: 'coins', min: 5, max: 25, chance: 0.6 }, { id: 'coal', chance: 0.06 }] },
  jackal: { name: 'Dune jackal', lvl: 24, hp: 28, att: 22, attBonus: 12, def: 18, defBonus: 10, maxHit: 5, speed: 6, shape: 'wolf', size: 0.95, respawn: 30,
            pal: { '#8d8d92': '#c8a066', '#7d7d82': '#b08850', '#6d6d72': '#9a7440', '#5d5d62': '#8a6a3a', '#b8b8bc': '#e8d0a0', '#9d9da2': '#d0aa70' },
            drops: [{ id: 'raw_meat', chance: 1 }, { id: 'coins', min: 10, max: 40, chance: 0.5 }, { id: 'gold_ore', chance: 0.05 }] },
  frostwolf: { name: 'Frost wolf', lvl: 38, hp: 42, att: 36, attBonus: 20, def: 30, defBonus: 20, maxHit: 7, speed: 7, aggressive: true, shape: 'wolf', size: 1.15, respawn: 40,
            pal: { '#8d8d92': '#e6edf2', '#7d7d82': '#d0dae2', '#6d6d72': '#b8c4ce', '#5d5d62': '#a8b4be', '#b8b8bc': '#ffffff', '#9d9da2': '#f0f4f8', '#f0d040': '#60c8ff' },
            drops: [{ id: 'raw_meat', chance: 1 }, { id: 'coins', min: 20, max: 70, chance: 0.5 }, { id: 'raw_salmon', chance: 0.15 }] },
  stalker: { name: 'Jungle stalker', lvl: 48, hp: 52, att: 46, attBonus: 28, def: 38, defBonus: 25, maxHit: 9, speed: 6, aggressive: true, shape: 'wolf', size: 1.2, respawn: 45,
            pal: { '#8d8d92': '#3a4a2a', '#7d7d82': '#2e3c22', '#6d6d72': '#24301a', '#5d5d62': '#1e2816', '#b8b8bc': '#6a7a40', '#9d9da2': '#4a5a32', '#f0d040': '#ff6a30' },
            drops: [{ id: 'coins', min: 30, max: 100, chance: 0.8 }, { id: 'tuna', chance: 0.2 }, { id: 'raw_meat', chance: 0.6 }] },
  sandgolem: { name: 'Sand golem', lvl: 42, hp: 55, att: 36, attBonus: 20, def: 45, defBonus: 35, maxHit: 7, speed: 10, shape: 'golem', size: 1.25, respawn: 50,
            pal: { '#6e7560': '#c8a868', '#5a6050': '#a88a50', '#5f6652': '#b8985a', '#4f7a3a': '#e0c890', '#b4ff6a': '#ff9a30' },
            drops: [{ id: 'gold_ore', chance: 0.3 }, { id: 'iron_ore', chance: 0.3 }, { id: 'coins', min: 20, max: 90, chance: 0.6 }] },
  marauder: { name: 'Blight marauder', lvl: 55, hp: 62, att: 52, attBonus: 35, def: 45, defBonus: 35, maxHit: 9, speed: 7, aggressive: true, shape: 'human', c: '#3a2a3a', size: 1, respawn: 45,
            drops: [{ id: 'coins', min: 40, max: 150, chance: 1 }, { id: 'steel_bar', chance: 0.12 }, { id: 'cobalt_ore', chance: 0.1 }, { id: 'steel_sword', chance: 0.03 }, { id: 'salmon', chance: 0.2 }] },
  rimegolem: { name: 'Rime golem', lvl: 62, hp: 80, att: 55, attBonus: 35, def: 62, defBonus: 50, maxHit: 10, speed: 10, shape: 'golem', size: 1.35, respawn: 55,
            pal: { '#6e7560': '#a8c8dc', '#5a6050': '#86a8bc', '#5f6652': '#94b4c8', '#4f7a3a': '#e8f4ff', '#b4ff6a': '#60e0ff' },
            drops: [{ id: 'coal', min: 2, max: 4, chance: 0.6 }, { id: 'cobalt_ore', chance: 0.2 }, { id: 'coins', min: 50, max: 160, chance: 0.6 }, { id: 'titanite_ore', chance: 0.04 }] },
  blightwolf: { name: 'Blight wolf', lvl: 72, hp: 95, att: 68, attBonus: 45, def: 58, defBonus: 45, maxHit: 12, speed: 6, aggressive: true, shape: 'wolf', size: 1.3, respawn: 50,
            pal: { '#8d8d92': '#4a3450', '#7d7d82': '#3c2a42', '#6d6d72': '#2e2034', '#5d5d62': '#24182a', '#b8b8bc': '#7a5a86', '#9d9da2': '#5e4468', '#f0d040': '#c040ff' },
            drops: [{ id: 'coins', min: 80, max: 260, chance: 1 }, { id: 'cobalt_bar', chance: 0.06 }, { id: 'swordfish', chance: 0.15 }, { id: 'cobalt_helm', chance: 0.02 }] },
  cindergolem: { name: 'Cinder golem', lvl: 80, hp: 110, att: 75, attBonus: 50, def: 75, defBonus: 60, maxHit: 13, speed: 10, shape: 'golem', size: 1.45, respawn: 60,
            pal: { '#6e7560': '#4a3a36', '#5a6050': '#3a2c28', '#5f6652': '#40322e', '#4f7a3a': '#e0602a', '#b4ff6a': '#ffd040' },
            drops: [{ id: 'titanite_ore', min: 1, max: 2, chance: 0.3 }, { id: 'coal', min: 2, max: 5, chance: 0.7 }, { id: 'coins', min: 100, max: 300, chance: 0.7 }, { id: 'titanite_bar', chance: 0.05 }] },
};

G.SPAWNS = [];   // monster areas are generated with the world (world.js)

G.SHOP = ['bronze_axe', 'bronze_pickaxe', 'bronze_sword', 'iron_axe', 'iron_pickaxe', 'hammer', 'fishing_net', 'fishing_rod', 'fishing_bait', 'big_net', 'lobster_pot', 'harpoon', 'bread'];
