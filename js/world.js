'use strict';
// ---------------------------------------------------------------------------
// World generation. A large original world built from a fixed seed, so it is
// identical every load: continents, seas, biomes, mountains, rivers, towns
// joined by roads and bridges, mines, groves, fishing spots and monster areas.
// Danger and resource tiers rise with distance from Idlemoor (the start town).
// ---------------------------------------------------------------------------
(function () {
  const T = G.T = { GRASS: 0, WATER: 1, PATH: 2, SAND: 3, FLOOR: 4, WALL: 5, DIRT: 6, FOREST: 7, ASH: 8, BRIDGE: 9,
    SNOW: 10, SWAMP: 11, MOUNTAIN: 12, DESERT: 13, JUNGLE: 14, BLIGHT: 15 };
  G.BLOCK_TILE = [false, true, false, false, false, true, false, false, false, false, false, false, true, false, false, false];
  G.CH = 32;   // chunk size in tiles (rendering + object lookup)

  G.mulberry = function (a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };

  // ------------------------------------------------------------ noise
  function hash2(x, y, s) {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = G.fbm = function (x, y, s, oct) {
    let t = 0, amp = 1, f = 1, n = 0;
    for (let i = 0; i < oct; i++) { t += vnoise(x * f, y * f, s + i * 17) * amp; n += amp; amp *= 0.5; f *= 2; }
    return t / n;
  };

  // ------------------------------------------------------------ geography (hand-placed, all original)
  G.KINGDOMS = [
    { id: 'heart',   name: 'Kingdom of Idlemoor', x: 470, y: 330, rx: 195, ry: 150, biome: 'temperate', lx: 455, ly: 300 },
    { id: 'frost',   name: 'Frostmark',           x: 420, y: 92,  rx: 175, ry: 68,  biome: 'snow',      lx: 330, ly: 75 },
    { id: 'blight',  name: 'The Blightlands',     x: 690, y: 118, rx: 110, ry: 78,  biome: 'blight',    lx: 700, ly: 95 },
    { id: 'mire',    name: 'Mirefen Marshes',     x: 805, y: 262, rx: 92,  ry: 86,  biome: 'swamp',     lx: 815, ly: 300 },
    { id: 'west',    name: 'Westreach',           x: 150, y: 300, rx: 98,  ry: 195, biome: 'temperate', lx: 135, ly: 330 },
    { id: 'sun',     name: 'Sunscar Desert',      x: 772, y: 505, rx: 122, ry: 118, biome: 'desert',    lx: 725, ly: 520 },
    { id: 'ember',   name: 'Emberfall Isles',     x: 232, y: 572, rx: 92,  ry: 58,  biome: 'ash',       lx: 225, ly: 548 },
    { id: 'verdant', name: 'Verdant Isles',       x: 520, y: 592, rx: 125, ry: 50,  biome: 'jungle',    lx: 520, ly: 560, rough: 1 },
    // small islands
    { id: 'gull',    name: 'Gull Rock',      x: 300, y: 205, rx: 14, ry: 11, biome: 'temperate', small: 1 },
    { id: 'lantern', name: 'Lantern Isle',   x: 640, y: 405, rx: 18, ry: 13, biome: 'temperate', small: 1 },
    { id: 'kelp',    name: 'Kelpmoor',       x: 380, y: 515, rx: 20, ry: 14, biome: 'jungle', small: 1 },
    { id: 'thorn',   name: 'Thornholm',      x: 905, y: 140, rx: 20, ry: 30, biome: 'snow', small: 1 },
    { id: 'drift',   name: 'Driftwick',      x: 60,  y: 560, rx: 22, ry: 18, biome: 'ash', small: 1 },
    { id: 'spire',   name: 'Saltspire',      x: 920, y: 430, rx: 16, ry: 40, biome: 'desert', small: 1 },
    { id: 'tern',    name: 'Tern Skerries',  x: 690, y: 630, rx: 30, ry: 12, biome: 'jungle', small: 1, rough: 1 },
    // Thalvaren: one great island far to the east, made of overlapping regions (added later; see the end of buildWorld)
    { id: 'tvale',   name: 'Thalvaren Vale',       x: 1330, y: 345, rx: 215, ry: 185, biome: 'temperate', lx: 1300, ly: 380, isle: 1 },
    { id: 'tpeaks',  name: 'The Glimmerpeaks',     x: 1330, y: 140, rx: 215, ry: 80,  biome: 'snow',      lx: 1290, ly: 110, isle: 1 },
    { id: 'tsable',  name: 'Sablewood Fen',        x: 1120, y: 330, rx: 100, ry: 155, biome: 'swamp',     lx: 1095, ly: 300, isle: 1 },
    { id: 'tashen',  name: 'The Ashen Reach',      x: 1555, y: 310, rx: 100, ry: 160, biome: 'ash',       lx: 1555, ly: 350, isle: 1 },
    { id: 'tdusk',   name: 'Duskroot Jungle',      x: 1300, y: 530, rx: 225, ry: 85,  biome: 'jungle',    lx: 1250, ly: 575, isle: 1 },
    { id: 'tshard',  name: 'The Shardwaste',       x: 1555, y: 525, rx: 100, ry: 90,  biome: 'desert',    lx: 1560, ly: 575, isle: 1 },
    { id: 'tvoid',   name: 'The Voidspire Wastes', x: 1565, y: 115, rx: 95,  ry: 72,  biome: 'blight',    lx: 1580, ly: 75,  isle: 1 },
    // Eldrenn: the far eastern realm beyond Thalvaren, for the middle levels (added after the island; see the end of buildWorld)
    { id: 'rheart',  name: 'Eldrenn Heartlands',      x: 2020, y: 360, rx: 200, ry: 160, biome: 'temperate', lx: 2000, ly: 300, realm: 1 },
    { id: 'rhigh',   name: 'The Greycairn Highlands', x: 2030, y: 118, rx: 215, ry: 74,  biome: 'snow',      lx: 2010, ly: 85,  realm: 1 },
    { id: 'rbrine',  name: 'Brineholt Marsh',         x: 1842, y: 320, rx: 92,  ry: 160, biome: 'swamp',     lx: 1835, ly: 330, realm: 1 },
    { id: 'rcopper', name: 'The Copperwold',          x: 2236, y: 380, rx: 104, ry: 175, biome: 'desert',    lx: 2245, ly: 420, realm: 1 },
    { id: 'rcanopy', name: 'The Emberleaf Canopy',    x: 2020, y: 562, rx: 232, ry: 74,  biome: 'jungle',    lx: 2060, ly: 600, realm: 1 },
    // the Sunderlands: the endgame continent south of everything (added last; see the end of buildWorld)
    { id: 'sbasin', name: 'Starfall Basin',     x: 830,  y: 885,  rx: 230, ry: 120, biome: 'temperate', lx: 830,  ly: 860,  deep: 1 },
    { id: 'sveil',  name: 'The Thornveil',      x: 1010, y: 775,  rx: 210, ry: 58,  biome: 'jungle',    lx: 1030, ly: 760,  deep: 1 },
    { id: 'sfen',   name: 'Gloamfen',           x: 420,  y: 870,  rx: 170, ry: 130, biome: 'swamp',     lx: 400,  ly: 900,  deep: 1 },
    { id: 'sglass', name: 'The Glass Expanse',  x: 1270, y: 880,  rx: 185, ry: 140, biome: 'desert',    lx: 1290, ly: 900,  deep: 1 },
    { id: 'scind',  name: 'The Cinderdeep',     x: 580,  y: 1020, rx: 220, ry: 62,  biome: 'ash',       lx: 560,  ly: 1045, deep: 1 },
    { id: 'steeth', name: 'The Pale Teeth',     x: 1060, y: 1025, rx: 210, ry: 60,  biome: 'snow',      lx: 1060, ly: 1050, deep: 1 },
    { id: 'scrown', name: 'The Kingsfall',      x: 1460, y: 1010, rx: 120, ry: 72,  biome: 'blight',    lx: 1470, ly: 1050, deep: 1 },
    // the Rimewild: the northern continent. Stored in the rows after the Sunderlands (y >= 1112) but shown on the
    // world map above the old kingdoms (see G.dY); ships reach it by sailing off the top of the map.
    { id: 'nshelf',  name: 'The Hoarfrost Shelf',    x: 640,  y: 1210, rx: 270, ry: 95,  biome: 'snow',      lx: 640,  ly: 1185, north: 1 },
    { id: 'nfjord',  name: 'The Shiverfjords',       x: 300,  y: 1302, rx: 190, ry: 120, biome: 'snow',      lx: 290,  ly: 1290, north: 1 },
    { id: 'npine',   name: 'Rimewood',               x: 235,  y: 1445, rx: 160, ry: 75,  biome: 'temperate', lx: 230,  ly: 1470, north: 1 },
    { id: 'nvale',   name: 'Aurora Vale',            x: 700,  y: 1412, rx: 240, ry: 110, biome: 'temperate', lx: 760,  ly: 1400, north: 1 },
    { id: 'ncald',   name: 'The Kilnspire Caldera',  x: 1010, y: 1295, rx: 250, ry: 150, biome: 'ash',       lx: 1010, ly: 1250, north: 1 },
    { id: 'nbog',    name: 'Mossmere Bog',           x: 1110, y: 1440, rx: 185, ry: 80,  biome: 'swamp',     lx: 1120, ly: 1475, north: 1 },
    { id: 'nwither', name: 'The Witherwold',         x: 1370, y: 1310, rx: 165, ry: 130, biome: 'blight',    lx: 1390, ly: 1260, north: 1 },
    // the Solmarch: the sunrise lands east of Eldrenn, for the upper-middle levels (added last; the map was widened for it)
    { id: 'egold',   name: 'The Goldsteppe',         x: 2610, y: 390,  rx: 175, ry: 165, biome: 'temperate', lx: 2600, ly: 420, east: 1 },
    { id: 'edune',   name: 'The Saffron Dunes',      x: 2870, y: 540,  rx: 190, ry: 170, biome: 'desert',    lx: 2890, ly: 580, east: 1 },
    { id: 'ejungle', name: 'Tidewood',               x: 2640, y: 790,  rx: 200, ry: 130, biome: 'jungle',    lx: 2620, ly: 830, east: 1 },
    { id: 'emarsh',  name: 'The Reedmire',           x: 2910, y: 880,  rx: 160, ry: 115, biome: 'swamp',     lx: 2930, ly: 920, east: 1 },
    { id: 'epeak',   name: 'The Sunspire Peaks',     x: 2840, y: 180,  rx: 210, ry: 115, biome: 'snow',      lx: 2830, ly: 140, east: 1 },
    { id: 'eash',    name: 'The Cinderhorn',         x: 3000, y: 350,  rx: 95,  ry: 140, biome: 'ash',       lx: 3005, ly: 330, east: 1 },
    // the Farrowmark: the lands across the western sea, for the low-to-middle levels. Stored in the columns after the Solmarch
    // (x >= W3) but shown west of the old kingdoms on the world map (see G.dX)
    { id: 'whigh',  name: 'The Greyhallow Highlands', x: 3480, y: 175,  rx: 230, ry: 125, biome: 'snow',      lx: 3470, ly: 130, west: 1 },
    { id: 'wvale',  name: 'The Farrowmark',           x: 3640, y: 420,  rx: 190, ry: 170, biome: 'temperate', lx: 3620, ly: 470, west: 1 },
    { id: 'wwood',  name: 'The Tanglewood',           x: 3330, y: 470,  rx: 140, ry: 190, biome: 'jungle',    lx: 3320, ly: 520, west: 1 },
    { id: 'wfen',   name: 'The Sallowfens',           x: 3580, y: 720,  rx: 190, ry: 140, biome: 'swamp',     lx: 3590, ly: 760, west: 1 },
    { id: 'wbrine', name: 'The Brineflats',           x: 3330, y: 840,  rx: 140, ry: 150, biome: 'desert',    lx: 3320, ly: 880, west: 1 },
    { id: 'wash',   name: 'The Smoulder',             x: 3600, y: 985,  rx: 170, ry: 85,  biome: 'ash',       lx: 3600, ly: 1000, west: 1 },
  ];
  const W1 = 1696;   // the world's width before Eldrenn: Thalvaren is generated exactly as it was
  const W0 = G.OLD_W = 960;
  const W2 = 2368;   // the world's width before the Solmarch: everything west of it is generated exactly as it was
  const W3 = G.SOL_W = 3160;     // the world's width before the Farrowmark (stored in the columns after it, shown west of the old kingdoms)
  G.SEAS = [
    { name: 'Northern Expanse', x: 150, y: 55 }, { name: 'Frozen Reach', x: 875, y: 48 },
    { name: 'Sundering Strait', x: 268, y: 300, vertical: 1 }, { name: 'Western Ocean', x: 30, y: 300, vertical: 1 },
    { name: 'Mirefen Sound', x: 688, y: 385 }, { name: 'Eastern Deep', x: 938, y: 300, vertical: 1 },
    { name: 'Sapphire Sea', x: 375, y: 455 }, { name: 'Ember Sea', x: 95, y: 640 },
    { name: 'Southern Ocean', x: 640, y: 655 }, { name: 'Gullwater Bay', x: 300, y: 165 },
    { name: 'The Long Crossing', x: 985, y: 330, vertical: 1 }, { name: 'The Eldrenn Narrows', x: 1712, y: 330, vertical: 1 },
    { name: 'Amber Sea', x: 2060, y: 655 }, { name: 'Greycairn Deep', x: 2350, y: 220, vertical: 1 },
    { name: 'The Sundering Gulf', x: 900, y: 700 }, { name: 'The Last Sea', x: 1900, y: 950 }, { name: 'Mournwater', x: 140, y: 950, vertical: 1 },
    { name: 'The Westering Sea', x: 3840, y: 560, vertical: 1 }, { name: 'The Sundown Deep', x: 3190, y: 560, vertical: 1 },
    { name: 'The Dawnward Sea', x: 2400, y: 620, vertical: 1 }, { name: 'The Sunrise Ocean', x: 3085, y: 640, vertical: 1 }, { name: 'The Amber Shallows', x: 2780, y: 1030 },
    { name: 'The Rimewater', x: 1650, y: 1380, vertical: 1 }, { name: 'The Auroral Sea', x: 1950, y: 1300 }, { name: 'The Top of the World', x: 700, y: 1135 },
  ];
  const ISLE_SITES = [
    ['Thalgard', 1080, 420], ['Heartwood', 1330, 345], ['Sablemere', 1090, 245], ['Glimmerhold', 1320, 140],
    ['Voidspire', 1575, 112], ['Ashenvale', 1560, 300], ['Shardfall', 1555, 525], ['Duskroot', 1285, 540],
  ];
  const REALM_SITES = [
    ['Kingsreach', 1800, 500], ['Millbrook', 2010, 350], ['Highcairn', 2030, 122], ['Brinewick', 1835, 250],
    ['Coppergate', 2240, 330], ['Thornfield', 2150, 470], ['Larkspur', 2000, 585],
  ];
  const DEEP_SITES = [
    ['Southmoor', 640, 770], ['Starfall', 840, 880], ['Gloamwick', 400, 850], ['Glasshold', 1270, 860],
    ['Cinderhollow', 560, 1010], ['Palefrost', 1080, 1015], ['Veilmarket', 1040, 775], ['Duskcrown', 1450, 1000],
  ];
  const WEST_SITES = [
    ['Farrowport', 3770, 430], ['Haymere', 3610, 350], ['Greyhallow', 3480, 170], ['Tangleholt', 3330, 460],
    ['Oldbarrow', 3470, 590], ['Sallowmere', 3590, 730], ['Saltcairn', 3320, 860], ['Emberwick', 3620, 985],
  ];
  const EAST_SITES = [
    ['Dawnport', 2515, 470], ['Goldmere', 2650, 330], ['Saffra', 2880, 520], ['Amberfall', 2770, 670],
    ['Tidewatch', 2610, 800], ['Reedholm', 2930, 880], ['Sunspire', 2840, 165], ['Ashkettle', 3010, 340],
  ];
  const NORTH_SITES = [
    ['Northwatch', 720, 1470], ['Lumenfall', 640, 1372], ['Rimehold', 330, 1290], ['Pinecrest', 230, 1440],
    ['Hoarspire', 640, 1200], ['Kilnmouth', 1010, 1272], ['Mossmere', 1110, 1450], ['Witherstead', 1395, 1300],
  ];
  const TOWN_SITES = [
    ['Idlemoor', 470, 382, 1], ['Hollowmere', 352, 300], ['Brackenford', 500, 222], ['Eastmarch', 612, 322],
    ['Windholt', 400, 92], ['Frosthaven', 540, 104], ['Ravenscar', 688, 132], ['Mirefen', 800, 250],
    ['Westwatch', 150, 192], ['Dunmere', 168, 422], ['Sunhaven', 742, 440], ['Dustfall', 800, 572],
    ['Cinderport', 232, 572], ['Palmreach', 522, 596],
  ];
  // every town's size (w × h tiles, even numbers) and how much it has: bank booths, furnaces, anvils, ranges,
  // thieving stalls and plain houses. Smithing towns get forges, fishing towns get kitchens, hamlets get the basics.
  const TOWN_PLAN = {
    Idlemoor:    { w: 44, h: 32, banks: 8, furnaces: 3, anvils: 5, ranges: 4, stalls: 4, houses: 9 },
    Hollowmere:  { w: 36, h: 26, banks: 6, furnaces: 4, anvils: 7, ranges: 2, stalls: 2, houses: 5 },
    Brackenford: { w: 32, h: 24, banks: 5, furnaces: 1, anvils: 2, ranges: 3, stalls: 3, houses: 4 },
    Eastmarch:   { w: 38, h: 28, banks: 7, furnaces: 2, anvils: 3, ranges: 4, stalls: 3, houses: 6 },
    Windholt:    { w: 24, h: 20, banks: 3, furnaces: 1, anvils: 1, ranges: 1, stalls: 2, houses: 2 },
    Frosthaven:  { w: 30, h: 24, banks: 4, furnaces: 3, anvils: 5, ranges: 2, stalls: 2, houses: 3 },
    Ravenscar:   { w: 26, h: 22, banks: 4, furnaces: 2, anvils: 3, ranges: 1, stalls: 2, houses: 2 },
    Mirefen:     { w: 28, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 3, stalls: 3, houses: 3 },
    Westwatch:   { w: 30, h: 24, banks: 5, furnaces: 2, anvils: 3, ranges: 2, stalls: 2, houses: 4 },
    Dunmere:     { w: 32, h: 24, banks: 5, furnaces: 1, anvils: 2, ranges: 2, stalls: 3, houses: 4 },
    Sunhaven:    { w: 38, h: 28, banks: 6, furnaces: 2, anvils: 3, ranges: 5, stalls: 4, houses: 6 },
    Dustfall:    { w: 24, h: 20, banks: 3, furnaces: 2, anvils: 2, ranges: 1, stalls: 2, houses: 2 },
    Cinderport:  { w: 34, h: 26, banks: 5, furnaces: 4, anvils: 6, ranges: 2, stalls: 3, houses: 4 },
    Palmreach:   { w: 30, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 5, stalls: 3, houses: 3 },
    Thalgard:    { w: 40, h: 30, banks: 7, furnaces: 2, anvils: 3, ranges: 5, stalls: 4, houses: 7 },
    Heartwood:   { w: 36, h: 28, banks: 6, furnaces: 2, anvils: 3, ranges: 3, stalls: 3, houses: 5 },
    Sablemere:   { w: 28, h: 22, banks: 4, furnaces: 1, anvils: 2, ranges: 3, stalls: 2, houses: 3 },
    Glimmerhold: { w: 32, h: 24, banks: 5, furnaces: 4, anvils: 6, ranges: 1, stalls: 2, houses: 3 },
    Voidspire:   { w: 24, h: 20, banks: 3, furnaces: 1, anvils: 1, ranges: 1, stalls: 2, houses: 2 },
    Ashenvale:   { w: 32, h: 26, banks: 5, furnaces: 4, anvils: 7, ranges: 2, stalls: 2, houses: 3 },
    Shardfall:   { w: 26, h: 22, banks: 4, furnaces: 2, anvils: 2, ranges: 2, stalls: 2, houses: 2 },
    Duskroot:    { w: 24, h: 20, banks: 3, furnaces: 1, anvils: 1, ranges: 2, stalls: 2, houses: 2 },
    Kingsreach:  { w: 42, h: 30, banks: 8, furnaces: 2, anvils: 3, ranges: 5, stalls: 4, houses: 9 },
    Millbrook:   { w: 34, h: 26, banks: 5, furnaces: 1, anvils: 2, ranges: 4, stalls: 3, houses: 6 },
    Highcairn:   { w: 32, h: 24, banks: 5, furnaces: 4, anvils: 7, ranges: 1, stalls: 2, houses: 3 },
    Brinewick:   { w: 28, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 3, stalls: 3, houses: 3 },
    Coppergate:  { w: 34, h: 26, banks: 5, furnaces: 3, anvils: 5, ranges: 2, stalls: 3, houses: 4 },
    Thornfield:  { w: 28, h: 22, banks: 4, furnaces: 1, anvils: 2, ranges: 2, stalls: 2, houses: 3 },
    Larkspur:    { w: 30, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 4, stalls: 3, houses: 3 },
    Southmoor:   { w: 42, h: 30, banks: 8, furnaces: 2, anvils: 3, ranges: 5, stalls: 4, houses: 9 },
    Starfall:    { w: 36, h: 28, banks: 6, furnaces: 2, anvils: 3, ranges: 3, stalls: 3, houses: 6 },
    Gloamwick:   { w: 28, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 3, stalls: 3, houses: 3 },
    Glasshold:   { w: 32, h: 24, banks: 5, furnaces: 4, anvils: 6, ranges: 1, stalls: 2, houses: 3 },
    Cinderhollow:{ w: 32, h: 26, banks: 5, furnaces: 4, anvils: 7, ranges: 2, stalls: 2, houses: 3 },
    Palefrost:   { w: 28, h: 22, banks: 4, furnaces: 1, anvils: 2, ranges: 2, stalls: 2, houses: 3 },
    Veilmarket:  { w: 34, h: 24, banks: 5, furnaces: 1, anvils: 1, ranges: 5, stalls: 4, houses: 4 },
    Duskcrown:   { w: 26, h: 22, banks: 4, furnaces: 1, anvils: 2, ranges: 1, stalls: 2, houses: 2 },
    Northwatch:  { w: 40, h: 30, banks: 7, furnaces: 2, anvils: 3, ranges: 5, stalls: 4, houses: 8 },
    Lumenfall:   { w: 34, h: 26, banks: 5, furnaces: 1, anvils: 2, ranges: 3, stalls: 3, houses: 5 },
    Rimehold:    { w: 30, h: 24, banks: 4, furnaces: 3, anvils: 5, ranges: 2, stalls: 2, houses: 3 },
    Pinecrest:   { w: 26, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 3, stalls: 2, houses: 3 },
    Hoarspire:   { w: 26, h: 22, banks: 4, furnaces: 1, anvils: 2, ranges: 1, stalls: 2, houses: 2 },
    Kilnmouth:   { w: 32, h: 26, banks: 5, furnaces: 4, anvils: 7, ranges: 1, stalls: 2, houses: 3 },
    Mossmere:    { w: 28, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 4, stalls: 3, houses: 3 },
    Witherstead: { w: 26, h: 22, banks: 4, furnaces: 1, anvils: 2, ranges: 1, stalls: 2, houses: 2 },
    Dawnport:    { w: 40, h: 30, banks: 7, furnaces: 2, anvils: 3, ranges: 5, stalls: 4, houses: 8 },
    Goldmere:    { w: 34, h: 26, banks: 5, furnaces: 1, anvils: 2, ranges: 4, stalls: 3, houses: 5 },
    Saffra:      { w: 36, h: 26, banks: 6, furnaces: 2, anvils: 3, ranges: 3, stalls: 4, houses: 5 },
    Amberfall:   { w: 32, h: 24, banks: 5, furnaces: 4, anvils: 6, ranges: 1, stalls: 2, houses: 3 },
    Tidewatch:   { w: 30, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 4, stalls: 3, houses: 3 },
    Reedholm:    { w: 28, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 3, stalls: 3, houses: 3 },
    Sunspire:    { w: 26, h: 22, banks: 4, furnaces: 1, anvils: 2, ranges: 1, stalls: 2, houses: 2 },
    Ashkettle:   { w: 30, h: 24, banks: 4, furnaces: 4, anvils: 6, ranges: 1, stalls: 2, houses: 3 },
    Farrowport:  { w: 40, h: 30, banks: 7, furnaces: 2, anvils: 3, ranges: 5, stalls: 4, houses: 8 },
    Haymere:     { w: 34, h: 26, banks: 5, furnaces: 1, anvils: 2, ranges: 4, stalls: 3, houses: 6 },
    Greyhallow:  { w: 28, h: 22, banks: 4, furnaces: 2, anvils: 3, ranges: 1, stalls: 2, houses: 3 },
    Tangleholt:  { w: 28, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 3, stalls: 3, houses: 3 },
    Oldbarrow:   { w: 30, h: 24, banks: 4, furnaces: 2, anvils: 3, ranges: 2, stalls: 2, houses: 4 },
    Sallowmere:  { w: 28, h: 22, banks: 4, furnaces: 1, anvils: 1, ranges: 3, stalls: 3, houses: 3 },
    Saltcairn:   { w: 30, h: 22, banks: 4, furnaces: 1, anvils: 2, ranges: 3, stalls: 3, houses: 3 },
    Emberwick:   { w: 28, h: 22, banks: 4, furnaces: 4, anvils: 5, ranges: 1, stalls: 2, houses: 3 },
  };
  const DEFAULT_PLAN = { w: 26, h: 22, banks: 4, furnaces: 1, anvils: 2, ranges: 2, stalls: 2, houses: 2 };
  G.TOWN_PLAN = TOWN_PLAN;
  const townBox = (name, cx, cy) => { const p = TOWN_PLAN[name] || DEFAULT_PLAN; return [cx - p.w / 2, cy - p.h / 2, cx + p.w / 2, cy + p.h / 2]; };
  const BIOME_BONUS = { temperate: 0, snow: 0.06, blight: 0.26, swamp: 0.05, desert: 0.02, ash: 0.2, jungle: 0.1 };

  G.buildWorld = function () {
    // HT: the full height. HF: the height before the Rimewild (the Sunderlands end there). H: the height before the Sunderlands.
    const W = G.W, HT = G.H, HF = G.SOUTH_H = Math.min(G.H, 1112), H = 672, N = W * HT;   // H: the height before the Sunderlands (everything above it is generated exactly as before)
    let R = G.mulberry(20261212);
    const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
    const tiles = G.tiles = new Uint8Array(N);
    const owner = G.owner = new Uint8Array(N);       // kingdom index + 1, 0 = sea
    const elev = G.elev = new Float32Array(N);
    const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < HT;
    const set = (x, y, t) => { if (inb(x, y)) tiles[y * W + x] = t; };
    const get = (x, y) => inb(x, y) ? tiles[y * W + x] : T.WATER;
    const K = G.KINGDOMS, OLDK = K.findIndex(k => k.isle), NEWK = K.findIndex(k => k.realm) < 0 ? K.length : K.findIndex(k => k.realm);
    const WESTK = K.findIndex(k => k.west) < 0 ? K.length : K.findIndex(k => k.west);
    const EASTK = K.findIndex(k => k.east) < 0 ? WESTK : K.findIndex(k => k.east);
    const WE = Math.min(W, W3);   // the east edge of the Solmarch's columns
    const NORTHK = K.findIndex(k => k.north) < 0 ? EASTK : K.findIndex(k => k.north);
    const DEEPK = K.findIndex(k => k.deep) < 0 ? NORTHK : K.findIndex(k => k.deep);

    // --- land mass, owner and elevation
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let best = -9, bi = -1;
      for (let k = x < W0 ? 0 : x < W1 ? OLDK : NEWK, kEnd = x < W0 ? OLDK : x < W1 ? NEWK : DEEPK; k < kEnd; k++) {
        const b = K[k], dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry;
        if (Math.abs(dx) > 1.6 || Math.abs(dy) > 1.6) continue;
        const v = 1 - Math.sqrt(dx * dx + dy * dy);
        if (v > best) { best = v; bi = k; }
      }
      const i = y * W + x;
      if (bi < 0) { tiles[i] = T.WATER; continue; }
      const b = K[bi];
      const n1 = fbm(x / 85, y / 85, 1, 4) - 0.5, n2 = fbm(x / 22, y / 22, 2, 3) - 0.5;
      const v = b.isle || b.realm ? best + n1 * 0.4 + n2 * 0.25 : best + n1 * (b.small ? 0.6 : 0.85) + n2 * (b.rough ? 0.7 : 0.28);
      const edge = x < W1 ? Math.min(x, y, Math.min(W, W1) - 1 - x, H - 1 - y) : Math.min(x - W1, y, Math.min(W, W2) - 1 - x, H - 1 - y);
      if (v > 0.08 && edge > 6) { owner[i] = bi + 1; elev[i] = v; tiles[i] = T.GRASS; }
      else { tiles[i] = T.WATER; elev[i] = v; }
    }

    tiles.fill(T.WATER, W * H);   // the Sunderlands' rows: sea until their land is raised at the end

    // --- biomes, mountains, lakes, forests, beaches
    const biomeAt = G.biomeAt = (x, y) => {
      const o = owner[y * W + x]; if (!o) return 'sea';
      const b = K[o - 1].biome;
      if ((b === 'temperate') && y < 150 + (fbm(x / 40, y / 40, 3, 2) - 0.5) * 60) return 'snow';
      return b;
    };
    const MT = { temperate: 0.955, snow: 0.93, blight: 0.94, swamp: 2, desert: 0.965, ash: 0.935, jungle: 0.97 };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!owner[i]) continue;
      const bio = biomeAt(x, y), v = elev[i];
      const ridge = 1 - Math.abs(2 * fbm(x / 62, y / 62, 5, 4) - 1);
      if (ridge > MT[bio] && v > 0.3) { tiles[i] = T.MOUNTAIN; continue; }
      const lake = fbm(x / 38, y / 38, 7, 3);
      if (v > 0.22 && ((bio === 'temperate' && lake < 0.25) || (bio === 'swamp' && lake < 0.36) || (bio === 'jungle' && lake < 0.24))) { tiles[i] = T.WATER; continue; }
      const f = fbm(x / 34, y / 34, 9, 4);
      let t;
      switch (bio) {
        case 'snow': t = T.SNOW; break;
        case 'blight': t = f > 0.62 ? T.ASH : T.BLIGHT; break;
        case 'swamp': t = f > 0.55 ? T.FOREST : T.SWAMP; break;
        case 'desert': t = f > 0.7 ? T.DIRT : T.DESERT; break;
        case 'ash': t = f > 0.6 ? T.DIRT : T.ASH; break;
        case 'jungle': t = f > 0.36 ? T.JUNGLE : T.GRASS; break;
        default: t = f > (K[owner[i] - 1].id === 'west' ? 0.53 : 0.57) ? T.FOREST : T.GRASS;
      }
      if (v < 0.15 && (bio === 'temperate' || bio === 'jungle')) t = T.SAND;
      tiles[i] = t;
    }

    // --- rivers (noise-wobbled polylines)
    const river = (pts, w) => {
      for (let s = 0; s < pts.length - 1; s++) {
        const [x0, y0] = pts[s], [x1, y1] = pts[s + 1], len = Math.hypot(x1 - x0, y1 - y0);
        for (let k = 0; k <= len; k++) {
          const t = k / len, bx = x0 + (x1 - x0) * t, by = y0 + (y1 - y0) * t;
          const wob = (fbm(bx / 30, by / 30, 21, 3) - 0.5) * 26;
          const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
          const cx = Math.round(bx + nx * wob), cy = Math.round(by + ny * wob);
          for (let dy = -w; dy <= w; dy++) for (let dx = -w; dx <= w; dx++) if (dx * dx + dy * dy <= w * w + 1) set(cx + dx, cy + dy, T.WATER);
        }
      }
    };
    river([[520, 180], [545, 262], [528, 342], [566, 420], [612, 488]], 1);       // Wend
    river([[118, 140], [165, 255], [120, 372], [152, 482], [130, 520]], 1);       // Westflow
    river([[812, 395], [784, 468], [810, 540], [772, 640]], 2);                    // Dustvein
    river([[392, 118], [362, 170], [395, 210]], 1);                                // Icebrook

    // --- towns: choose a site (snap onto solid land)
    const towns = G.TOWNS = [];
    for (const [name, tx, ty, start] of TOWN_SITES) {
      let bx = tx, by = ty, bestScore = -1;
      for (let r = 0; r <= 30 && bestScore < 1; r += 3) for (let a = 0; a < 16; a++) {
        const cx = Math.round(tx + Math.cos(a / 16 * Math.PI * 2) * r), cy = Math.round(ty + Math.sin(a / 16 * Math.PI * 2) * r);
        let land = 0, tot = 0;
        for (let y = cy - 12; y <= cy + 12; y += 2) for (let x = cx - 14; x <= cx + 14; x += 2) { tot++; if (inb(x, y) && owner[y * W + x] && tiles[y * W + x] !== T.WATER) land++; }
        const sc = land / tot;
        if (sc > bestScore) { bestScore = sc; bx = cx; by = cy; }
        if (r === 0) break;
      }
      towns.push({ name, cx: bx, cy: by, start: !!start, box: townBox(name, bx, by) });
    }
    const home = towns[0];
    const ISLE_PORT = { x: 1080, y: 420 }, REALM_PORT = { x: 1800, y: 500 }, DEEP_PORT = { x: 640, y: 770 }, NORTH_PORT = { x: 720, y: 1470 }, EAST_PORT = { x: 2515, y: 470 }, WEST_PORT = { x: 3770, y: 430 };
    G.diffAt = (x, y) => {
      const bio = biomeAt(x, y), o = owner[y * W + x];
      if (o && K[o - 1].west) return Math.max(0.2, Math.min(0.62, 0.2 + Math.hypot(x - WEST_PORT.x, (y - WEST_PORT.y) * 1.1) / 1500 + (BIOME_BONUS[bio] || 0) * 0.3));
      if (o && K[o - 1].east) return Math.max(0.45, Math.min(0.84, 0.45 + Math.hypot(x - EAST_PORT.x, (y - EAST_PORT.y) * 1.1) / 1500 + (BIOME_BONUS[bio] || 0) * 0.3));
      if (o && K[o - 1].north) return Math.max(0.6, Math.min(0.97, 0.6 + Math.hypot(x - NORTH_PORT.x, (y - NORTH_PORT.y) * 1.1) / 2600 + (BIOME_BONUS[bio] || 0) * 0.3));
      if (o && K[o - 1].deep) return Math.max(0.8, Math.min(1, 0.8 + Math.hypot(x - DEEP_PORT.x, (y - DEEP_PORT.y) * 1.1) / 4000 + (BIOME_BONUS[bio] || 0) * 0.3));
      if (o && K[o - 1].realm) return Math.max(0.28, Math.min(0.8, 0.3 + Math.hypot(x - REALM_PORT.x, (y - REALM_PORT.y) * 1.1) / 1000 + (BIOME_BONUS[bio] || 0) * 0.4));
      if (o && K[o - 1].isle) return Math.max(0.45, Math.min(1, 0.5 + Math.hypot(x - ISLE_PORT.x, (y - ISLE_PORT.y) * 1.1) / 1150 + (BIOME_BONUS[bio] || 0) * 0.4));
      return Math.max(0, Math.min(1, Math.hypot(x - home.cx, (y - home.cy) * 1.1) / 600 + (BIOME_BONUS[bio] || 0)));
    };

    // --- roads: coarse A* between towns, rasterised with bridges over water
    const S = 4, CW = Math.ceil(Math.min(W, W2) / S), CHH = Math.ceil(H / S);
    const ccost = new Float32Array(CW * CHH);
    for (let cy = 0; cy < CHH; cy++) for (let cx = 0; cx < CW; cx++) {
      let water = 0, mtn = 0;
      for (let y = cy * S; y < cy * S + S; y++) for (let x = cx * S; x < cx * S + S; x++) { const t = get(x, y); if (t === T.WATER) water++; else if (t === T.MOUNTAIN) mtn++; }
      ccost[cy * CW + cx] = 1 + water * 0.9 + mtn * 2.2 + (Math.min(cx, cy, CW - 1 - cx, CHH - 1 - cy) < 3 ? 99 : 0);
    }
    const roadCells = new Uint8Array(CW * CHH);
    function coarsePath(a, b) {
      const g = new Float32Array(CW * CHH).fill(Infinity), from = new Int32Array(CW * CHH).fill(-1), done = new Uint8Array(CW * CHH);
      const s = a.y * CW + a.x, goal = b.y * CW + b.x, heap = [];
      const push = (f, v) => { heap.push([f, v]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
      g[s] = 0; push(0, s);
      while (heap.length) {
        const cur = pop()[1]; if (done[cur]) continue; done[cur] = 1;
        if (cur === goal) break;
        const cx = cur % CW, cy = (cur / CW) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= CW || ny >= CHH) continue;
          const ni = ny * CW + nx; if (done[ni]) continue;
          const c = (ccost[ni] * (roadCells[ni] ? 0.35 : 1)) * (dx && dy ? 1.41 : 1);
          if (g[cur] + c < g[ni]) { g[ni] = g[cur] + c; from[ni] = cur; push(g[ni] + Math.hypot(nx - b.x, ny - b.y) * 0.6, ni); }
        }
      }
      const out = []; for (let n = goal; n !== -1; n = from[n]) out.push(n);
      return out.reverse();
    }
    const brush = (x, y) => {
      for (let dy = 0; dy <= 1; dy++) for (let dx = 0; dx <= 1; dx++) {
        const t = get(x + dx, y + dy);
        if (!inb(x + dx, y + dy)) continue;
        set(x + dx, y + dy, t === T.WATER || t === T.BRIDGE ? T.BRIDGE : T.PATH);
      }
    };
    // which towns get joined: minimum spanning tree + each town's nearest neighbour
    const edges = [];
    for (let i = 0; i < towns.length; i++) for (let j = i + 1; j < towns.length; j++) edges.push([Math.hypot(towns[i].cx - towns[j].cx, towns[i].cy - towns[j].cy), i, j]);
    edges.sort((a, b) => a[0] - b[0]);
    const par = towns.map((_, i) => i), find = i => par[i] === i ? i : (par[i] = find(par[i]));
    const chosen = new Set();
    for (const [, i, j] of edges) if (find(i) !== find(j)) { par[find(i)] = find(j); chosen.add(i + ',' + j); }
    for (let i = 0; i < towns.length; i++) {
      const e = edges.filter(e => e[1] === i || e[2] === i).slice(0, 2);
      for (const [d, a, b] of e) if (d < 230) chosen.add(a + ',' + b);
    }
    G.ROADS = [];
    for (const key of chosen) {
      const [i, j] = key.split(',').map(Number), a = towns[i], b = towns[j];
      const cells = coarsePath({ x: (a.cx / S) | 0, y: (a.cy / S) | 0 }, { x: (b.cx / S) | 0, y: (b.cy / S) | 0 });
      for (const c of cells) roadCells[c] = 1;
      const pts = cells.map(c => [(c % CW) * S + 1, ((c / CW) | 0) * S + 1]);
      // smooth corners a little
      for (let k = 1; k < pts.length - 1; k++) pts[k] = [(pts[k - 1][0] + pts[k][0] * 2 + pts[k + 1][0]) / 4, (pts[k - 1][1] + pts[k][1] * 2 + pts[k + 1][1]) / 4];
      for (let k = 0; k < pts.length - 1; k++) {
        const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
        for (let s2 = 0; s2 <= n; s2++) brush(Math.round(x0 + (x1 - x0) * s2 / n), Math.round(y0 + (y1 - y0) * s2 / n));
      }
      G.ROADS.push([i, j]);
    }

    // --- town layout: every town is laid out from its plan (size and counts), so towns differ in size and feel.
    // Bank top-left, store top-right, forge bottom-left, kitchen bottom-right, an open square in the middle,
    // stalls either side of it and houses filling the gaps. Spots for the furniture are kept in tw.slots.
    const rect = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t); };
    const layoutTown = (tw, ownerDefault) => {
      const [x0, y0, x1, y1] = tw.box, cx = tw.cx, cy = tw.cy, pl = TOWN_PLAN[tw.name] || DEFAULT_PLAN;
      for (let y = y0 - 3; y <= y1 + 3; y++) for (let x = x0 - 3; x <= x1 + 3; x++) {
        const t = get(x, y);
        if (t === T.MOUNTAIN || t === T.WATER) set(x, y, ({ desert: T.DESERT, snow: T.SNOW, blight: T.BLIGHT, ash: T.ASH, swamp: T.SWAMP })[biomeAt(x, y)] ?? T.GRASS);
        if (inb(x, y) && !owner[y * W + x]) owner[y * W + x] = owner[cy * W + cx] || ownerDefault;
      }
      rect(x0, y0, x1, y1, T.PATH);
      const reserved = new Set(), keep = (ax, ay, bx, by) => { for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) reserved.add(y * W + x); };
      const building = (bx0, by0, bx1, by1, dx, dy) => { rect(bx0, by0, bx1, by1, T.WALL); rect(bx0 + 1, by0 + 1, bx1 - 1, by1 - 1, T.FLOOR); set(dx, dy, T.FLOOR); keep(bx0 - 1, by0 - 1, bx1 + 1, by1 + 1); keep(dx - 1, dy, dx + 1, dy + 2); };
      const S = tw.slots = { booths: [], stores: [], furnaces: [], anvils: [], ranges: [], stalls: [] };
      // bank: wide enough for its booths
      const bw = pl.banks + 3;
      building(x0 + 2, y0 + 1, x0 + 2 + bw, y0 + 6, x0 + 2 + ((pl.banks + 1) >> 1), y0 + 6);
      for (let k = 1; k <= pl.banks; k++) S.booths.push([x0 + 2 + k, y0 + 2]);
      building(x1 - 7, y0 + 1, x1 - 2, y0 + 6, x1 - 5, y0 + 6);
      S.stores.push([x1 - 5, y0 + 2], [x1 - 4, y0 + 2]);
      // forge (furnaces behind, anvils in front) and kitchen
      for (let k = 0; k < pl.furnaces; k++) S.furnaces.push([x0 + 3 + k * 2, y1 - 4]);
      for (let k = 0; k < pl.anvils; k++) S.anvils.push([x0 + 3 + k * 2, y1 - 2]);
      keep(x0 + 1, y1 - 6, x0 + 4 + Math.max(pl.furnaces, pl.anvils) * 2, y1 - 1);
      for (let k = 0; k < pl.ranges; k++) S.ranges.push([x1 - 3 - k * 2, y1 - 3]);
      keep(x1 - 4 - pl.ranges * 2, y1 - 5, x1 - 1, y1 - 1);
      // the square, and what stands in it
      keep(cx - 5, cy - 5, cx + 5, cy + 9);
      const stallAt = [[x0 + 3, cy], [x1 - 3, cy], [x0 + 3, cy + 3], [x1 - 3, cy - 3], [x0 + 3, cy - 3], [x1 - 3, cy + 3]];
      for (let k = 0; k < pl.stalls; k++) { S.stalls.push(stallAt[k]); keep(stallAt[k][0] - 2, stallAt[k][1] - 2, stallAt[k][0] + 2, stallAt[k][1] + 2); }
      S.workbench = [cx, cy - 5]; S.shrine = [cx, cy + 8]; S.slayer = [cx + 3, cy - 1];
      // greens in the corners of a big square
      if (pl.w >= 34) for (const [gx, gy] of [[cx - 6, cy - 5], [cx + 4, cy - 5], [cx - 6, cy + 6], [cx + 4, cy + 6]]) rect(gx, gy, gx + 2, gy + 1, T.GRASS);
      // houses fill the free space, edge-most first; each door faces the square
      let built = 0;
      for (const hs of [5, 4]) {   // houses first, then cottages where a house won't fit
        const e = hs - 1, mid = e >> 1, cand = [];
        for (let hy = y0 + 1; hy + e <= y1 - 1; hy++) for (let hx = x0 + 1; hx + e <= x1 - 1; hx++) cand.push([hx, hy, Math.min(hx - x0, x1 - hx - e, hy - y0, y1 - hy - e) * 100 + Math.abs(hx + mid - cx) + Math.abs(hy + mid - cy)]);
        cand.sort((a, b) => a[2] - b[2]);
        for (const [hx, hy] of cand) {
          if (built >= pl.houses) break;
          let okH = true;
          for (let y = hy - 1; y <= hy + hs && okH; y++) for (let x = hx - 1; x <= hx + hs && okH; x++) if (reserved.has(y * W + x) || get(x, y) !== T.PATH || x < x0 || x > x1 || y < y0 || y > y1) okH = false;
          if (!okH) continue;
          const dx = cx - (hx + mid), dy = cy - (hy + mid);
          const [ddx, ddy] = Math.abs(dx) > Math.abs(dy) ? [hx + (dx > 0 ? e : 0), hy + mid] : [hx + mid, hy + (dy > 0 ? e : 0)];
          building(hx, hy, hx + e, hy + e, ddx, ddy);
          (tw.homes = tw.homes || []).push({ x0: hx + 1, y0: hy + 1, x1: hx + e - 1, y1: hy + e - 1, door: [ddx, ddy] });
          built++;
        }
      }
      tw.houses = built;
      tw.spawn = { x: cx, y: cy + 2 };
      tw.diff = G.diffAt(cx, cy);
    };
    for (const tw of towns) layoutTown(tw, 1);
    G.SPAWN = home.spawn;

    // --- walkable components (land masses joined by roads/bridges)
    const comp = G.comp = new Int32Array(N);
    const computeComps = () => {
      comp.fill(-1); const q = new Int32Array(N); let id = 0;
      for (let st = 0; st < N; st++) {
        if (comp[st] >= 0 || G.BLOCK_TILE[tiles[st]]) continue;
        let h = 0, tl = 0; q[tl++] = st; comp[st] = id;
        while (h < tl) {
          const c = q[h++], cx = c % W, cy = (c / W) | 0;
          if (cx > 0 && comp[c - 1] < 0 && !G.BLOCK_TILE[tiles[c - 1]]) { comp[c - 1] = id; q[tl++] = c - 1; }
          if (cx < W - 1 && comp[c + 1] < 0 && !G.BLOCK_TILE[tiles[c + 1]]) { comp[c + 1] = id; q[tl++] = c + 1; }
          if (cy > 0 && comp[c - W] < 0 && !G.BLOCK_TILE[tiles[c - W]]) { comp[c - W] = id; q[tl++] = c - W; }
          if (cy < HT - 1 && comp[c + W] < 0 && !G.BLOCK_TILE[tiles[c + W]]) { comp[c + W] = id; q[tl++] = c + W; }
        }
        id++;
      }
    };
    computeComps();
    const mainComp = comp[G.SPAWN.y * W + G.SPAWN.x];

    // --- docks: a pier on the nearest sea coast of each town, and one on each island
    G.DOCKS = [];
    const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const isSea = (x, y) => inb(x, y) && (tiles[y * W + x] === T.WATER) && !owner[y * W + x];
    const tryPier = (lx, ly, dx, dy) => {
      for (let k = 1; k <= 6; k++) if (!isSea(lx + dx * k, ly + dy * k)) return false;
      for (const s2 of [-1, 1]) for (let k = 4; k <= 6; k++) if (!isSea(lx + dx * k + dy * s2, ly + dy * k + dx * s2)) return false;
      return true;
    };
    const buildDock = (name, lx, ly, dx, dy, extra) => {
      for (let k = 1; k <= 3; k++) set(lx + dx * k, ly + dy * k, T.BRIDGE);
      const d = Object.assign({ id: G.DOCKS.length, name, x: lx + dx * 3, y: ly + dy * 3, land: { x: lx + dx * 2, y: ly + dy * 2 }, sea: { x: lx + dx * 5, y: ly + dy * 5 }, dir: [dx, dy] }, extra);
      G.DOCKS.push(d); return d;
    };
    const findCoast = (cx, cy, rmax, landOk) => {
      let best = null, bd = Infinity;
      for (let y = Math.max(1, cy - rmax); y <= Math.min(HT - 2, cy + rmax); y++) for (let x = Math.max(1, cx - rmax); x <= Math.min(W - 2, cx + rmax); x++) {
        const i = y * W + x; if (!landOk(x, y, i)) continue;
        for (const [dx, dy] of D4) {
          if (!isSea(x + dx, y + dy) || !tryPier(x, y, dx, dy)) continue;
          const d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; best = { x, y, dx, dy }; }
        }
      }
      return best;
    };
    for (const tw of towns) {
      const c = findCoast(tw.cx, tw.cy, 75, (x, y, i) => comp[i] === mainComp && tiles[i] !== T.BRIDGE && !G.BLOCK_TILE[tiles[i]]);
      if (c) tw.dock = buildDock(`${tw.name} docks`, c.x, c.y, c.dx, c.dy, { town: tw.name });
    }
    K.forEach((b, k) => {
      if (!b.small) return;
      const c = findCoast(Math.round(b.x), Math.round(b.y), Math.round(Math.max(b.rx, b.ry) * 1.6), (x, y, i) => owner[i] === k + 1 && comp[i] >= 0 && comp[i] !== mainComp && tiles[i] !== T.BRIDGE);
      if (c) buildDock(`${b.name} landing`, c.x, c.y, c.dx, c.dy, { island: b.name });
    });
    computeComps();
    // routes: each dock links to its nearest docks; islands link to the two nearest town docks
    G.ROUTES = [];
    const linked = new Set();
    const link = (a, b) => {
      const key = Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id); if (a === b || linked.has(key)) return; linked.add(key);
      const dist = Math.round(Math.hypot(a.x - b.x, a.y - b.y));
      const danger = Math.max(G.diffAt(a.land.x, a.land.y), G.diffAt(b.land.x, b.land.y));
      G.ROUTES.push({ a: a.id, b: b.id, dist, req: Math.max(1, Math.min(90, Math.round(danger * 85 - 22))), fare: Math.max(5, Math.round(dist / 12 + danger * 40)), xp: Math.round(dist * 1.6) });
    };
    for (const d of G.DOCKS) {
      const others = G.DOCKS.filter(o => o !== d && (d.island ? !o.island : true)).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y));
      others.slice(0, d.island ? 2 : 3).forEach(o => link(d, o));
    }
    // reachability: the start's land mass plus every island with a landing
    const reachComps = new Set([comp[G.SPAWN.y * W + G.SPAWN.x]]);
    for (const d of G.DOCKS) reachComps.add(comp[d.land.y * W + d.land.x]);
    const reach = G.reach = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (comp[i] >= 0 && reachComps.has(comp[i])) reach[i] = 1;
    const inTown = (x, y, pad) => towns.some(t => x >= t.box[0] - pad && x <= t.box[2] + pad && y >= t.box[1] - pad && y <= t.box[3] + pad);
    const ok = (x, y) => inb(x, y) && reach[y * W + x];

    // --- objects
    G.objects = [];
    G.objAt = new Array(N).fill(null);
    const CWc = Math.ceil(W / G.CH), CHc = Math.ceil(HT / G.CH);
    G.chunkObjs = Array.from({ length: CWc * CHc }, () => []);
    G.CWc = CWc; G.CHc = CHc;
    // the land mass an object belongs to: its own tile, or the ground beside it when that tile is blocked
    const compFor = (x, y) => {
      if (comp[y * W + x] >= 0) return comp[y * W + x];
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const c = comp[(y + dy) * W + x + dx]; if (c >= 0) return c; }
      return -1;
    };
    // computeComps numbers the land masses afresh, so every object needs its number looked up again afterwards
    const setObjectComps = () => { for (const o of G.objects) o.comp = compFor(o.x, o.y); };
    const addObj = (kind, type, x, y) => {
      const o = { id: G.objects.length, kind, type, x, y, depleted: false, respawnAt: 0, block: kind !== 'fish', seed: R() };
      o.comp = compFor(x, y);
      G.objects.push(o); G.objAt[y * W + x] = o;
      G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(o);
      return o;
    };
    const free3 = (x, y) => {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inb(x + dx, y + dy) && G.objAt[(y + dy) * W + x + dx]) return false;
      return true;
    };
    const furnishTown = (tw, stallTypes) => {
      const S = tw.slots;
      for (const [x, y] of S.booths) addObj('bank', 'booth', x, y);
      for (const [x, y] of S.stores) addObj('shop', 'store', x, y);
      for (const [x, y] of S.furnaces) addObj('furnace', 'furnace', x, y);
      for (const [x, y] of S.anvils) addObj('anvil', 'anvil', x, y);
      for (const [x, y] of S.ranges) addObj('range', 'range', x, y);
      addObj('workbench', 'workbench', S.workbench[0], S.workbench[1]);
      addObj('shrine', 'shrine', S.shrine[0], S.shrine[1]);
      S.stalls.forEach(([x, y], k) => addObj('stall', stallTypes[k % 2], x, y));
    };
    for (const tw of towns) {
      const STALL_TIERS = ['bakery', 'seed', 'fur', 'herb', 'jewel', 'rune'];
      const si = tw.start ? 1 : Math.min(5, Math.max(1, Math.floor(tw.diff * 7)));
      furnishTown(tw, [STALL_TIERS[si - 1], STALL_TIERS[si]]);
      if (tw.start || tw.name === 'Sunhaven' || tw.name === 'Frosthaven') addObj('npc', 'slayer', tw.slots.slayer[0], tw.slots.slayer[1]);
    }
    for (const d of G.DOCKS) addObj('dock', 'dock', d.x, d.y).dock = d;
    // lodestones: one in every town square. Built by hand (no R()) so the random world after this is unchanged.
    G.LODESTONES = [];
    towns.forEach((tw, i) => {
      const x = tw.cx, y = tw.cy;
      const o = { id: G.objects.length, kind: 'lodestone', type: 'lodestone', x, y, depleted: false, respawnAt: 0, block: true, seed: (i * 0.618) % 1, comp: comp[y * W + x], town: tw.name };
      G.objects.push(o); G.objAt[y * W + x] = o;
      G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(o);
      tw.lode = o; G.LODESTONES.push(o);
      // trading post booth next to the square
      for (const [tx, ty] of [[tw.cx - 3, tw.cy + 2], [tw.cx + 3, tw.cy + 2], [tw.cx - 3, tw.cy + 3], [tw.cx + 3, tw.cy + 3]]) {
        if (G.objAt[ty * W + tx] || tiles[ty * W + tx] !== T.PATH) continue;
        const t2 = { id: G.objects.length, kind: 'tradepost', type: 'tradepost', x: tx, y: ty, depleted: false, respawnAt: 0, block: true, seed: (i * 0.371) % 1, comp: comp[ty * W + tx], town: tw.name };
        G.objects.push(t2); G.objAt[ty * W + tx] = t2;
        G.chunkObjs[((ty / G.CH) | 0) * CWc + ((tx / G.CH) | 0)].push(t2);
        tw.tradepost = t2;
        break;
      }
    });

    // mines: one near every town (tier from the town) + wild mines along mountains (tier from the land)
    const ORES = [['copper', 0], ['tin', 0], ['iron', 0.14], ['coal', 0.27], ['gold', 0.37], ['cobalt', 0.53], ['titanite', 0.72]];
    G.MINES = [];
    const makeMine = (mx, my, diff, extra) => {
      const avail = ORES.filter(o => o[1] <= diff + 0.02);
      let types;
      if (diff < 0.1) types = ['copper', 'tin'];
      else {
        // main ore: usually one of the best tiers allowed here, sometimes a lower one
        const k = Math.min(avail.length - 1, Math.floor(avail.length * (0.35 + 0.75 * R())));
        types = [avail[k][0], avail[Math.max(0, k - 1 - ri(0, 1))][0]];
        if (types.includes('copper') || types.includes('tin')) types = ['copper', 'tin'];
        if (extra && k >= 3 && R() < 0.5) types.push('coal');
      }
      const uniq = [...new Set(types)];
      const rx = 5 + ri(0, 2), ry = 4 + ri(0, 2);
      for (let y = my - ry; y <= my + ry; y++) for (let x = mx - rx; x <= mx + rx; x++) {
        if (!ok(x, y)) continue;
        const d = ((x - mx) / rx) ** 2 + ((y - my) / ry) ** 2 + (fbm(x / 4, y / 4, 31, 2) - 0.5);
        const t = get(x, y);
        if (d < 1 && t !== T.PATH && t !== T.BRIDGE && t !== T.WATER && t !== T.MOUNTAIN) set(x, y, T.DIRT);
      }
      let placed = 0; const want = 8 + ri(0, 5), counts = {};
      for (let tries = 0; tries < 300 && placed < want; tries++) {
        const x = mx + ri(-rx, rx), y = my + ri(-ry, ry);
        if (!ok(x, y) || get(x, y) !== T.DIRT || !free3(x, y)) continue;
        const type = uniq[placed % uniq.length];
        addObj('rock', type, x, y); placed++; counts[type] = (counts[type] || 0) + 1;
      }
      if (placed) G.MINES.push({ x: mx, y: my, ores: Object.keys(counts) });
    };
    const findSpot = (cx, cy, rmin, rmax, test) => {
      for (let k = 0; k < 200; k++) {
        const a = R() * Math.PI * 2, r = rmin + R() * (rmax - rmin);
        const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
        if (ok(x, y) && test(x, y)) return { x, y };
      }
      return null;
    };
    const farFromMines = (x, y, d) => G.MINES.every(m => Math.hypot(m.x - x, m.y - y) > d);
    for (const tw of towns) {
      const base = tw.start ? 0 : tw.diff;
      const s1 = findSpot(tw.cx, tw.cy, 22, 34, (x, y) => !inTown(x, y, 6) && get(x, y) !== T.PATH);
      if (s1) makeMine(s1.x, s1.y, base, false);
      if (tw.start) {   // the home town also gets an iron/coal mine a short walk away
        const s2 = findSpot(tw.cx, tw.cy, 36, 55, (x, y) => !inTown(x, y, 8) && farFromMines(x, y, 20));
        if (s2) makeMine(s2.x, s2.y, 0.3, true);
        for (let k = 0; k < 3; k++) {
          const s3 = findSpot(tw.cx, tw.cy, 30, 90, (x, y) => !inTown(x, y, 8) && farFromMines(x, y, 25));
          if (s3) makeMine(s3.x, s3.y, k === 0 ? 0 : 0.18, false);
        }
      }
    }
    for (let k = 0, made = 0; k < 6000 && made < 40; k++) {
      const x = ri(8, W0 - 9), y = ri(8, H - 9);
      if (!ok(x, y) || inTown(x, y, 14) || !farFromMines(x, y, 34)) continue;
      let mtn = false;
      for (let dy = -4; dy <= 4 && !mtn; dy++) for (let dx = -4; dx <= 4; dx++) if (get(x + dx, y + dy) === T.MOUNTAIN) { mtn = true; break; }
      if (!mtn) continue;
      makeMine(x, y, G.diffAt(x, y) + 0.08, true); made++;
    }

    // the high metals (emberite and up) were added later: seed them into the hardest mines without using the
    // world's random numbers, so everything else stays exactly where it was. Harder mine = better ore.
    {
      const NEW = ['cobalt', 'titanite', 'emberite', 'glacite', 'umbrite', 'solarite', 'starmetal'];
      const hard = G.MINES.map(m => ({ m, d: G.diffAt(m.x, m.y) })).filter(e => e.d >= 0.44).sort((a, b) => a.d - b.d);
      hard.forEach((e, i) => {
        const ore = NEW[Math.min(NEW.length - 1, Math.floor(i * NEW.length / hard.length))];
        const rocks = G.objects.filter(o => o.kind === 'rock' && o.type !== 'aether' && Math.abs(o.x - e.m.x) <= 8 && Math.abs(o.y - e.m.y) <= 7);
        rocks.forEach((o, k) => { if (k % 2 === 0) o.type = ore; });
        e.m.ores = [...new Set(rocks.map(o => o.type))];
      });
    }

    // --- skill sites: rune altars (+ aether rocks), agility courses, farm patches, hunting grounds
    const townByName = n => towns.find(t => t.name === n);
    const freeR = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!ok(x + dx, y + dy) || G.objAt[(y + dy) * W + x + dx] || G.BLOCK_TILE[get(x + dx, y + dy)]) return false; return true; };
    const ALTAR_AT = { spark: 'Idlemoor', focus: 'Hollowmere', tide: 'Brackenford', stone: 'Eastmarch', ember: 'Cinderport', storm: 'Mirefen', growth: 'Palmreach', way: 'Windholt', void: 'Ravenscar' };
    G.ALTARS = [];
    for (const rune in ALTAR_AT) {
      const tw = townByName(ALTAR_AT[rune]);
      const s1 = findSpot(tw.cx, tw.cy, 24, 46, (x, y) => !inTown(x, y, 6) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (!s1) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (get(s1.x + dx, s1.y + dy) !== T.BRIDGE) set(s1.x + dx, s1.y + dy, T.FLOOR);
      addObj('altar', rune, s1.x, s1.y); G.ALTARS.push({ rune, x: s1.x, y: s1.y });
      let n = 0;
      for (let k = 0; k < 200 && n < 4; k++) {
        const x = s1.x + ri(-8, 8), y = s1.y + ri(-8, 8);
        if (Math.max(Math.abs(x - s1.x), Math.abs(y - s1.y)) < 4 || !ok(x, y) || !free3(x, y) || G.BLOCK_TILE[get(x, y)] || get(x, y) === T.PATH || get(x, y) === T.BRIDGE) continue;
        addObj('rock', 'aether', x, y); n++;
      }
    }
    const COURSE_AT = { meadow: 'Idlemoor', river: 'Hollowmere', frost: 'Frosthaven', dune: 'Dustfall', ember: 'Cinderport', blight: 'Ravenscar' };
    G.COURSE_SITES = [];
    for (const c in COURSE_AT) {
      const tw = townByName(COURSE_AT[c]);
      const s1 = findSpot(tw.cx, tw.cy, 18, 40, (x, y) => !inTown(x, y, 5) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (s1) { addObj('course', c, s1.x, s1.y); G.COURSE_SITES.push({ type: c, x: s1.x, y: s1.y }); }
    }
    G.PATCHES = [];
    for (const tw of towns) {
      const s1 = findSpot(tw.cx, tw.cy, 14, 30, (x, y) => !inTown(x, y, 3) && [0, 1, 2, 3].every(k => freeR(x + k * 2, y, 1) && get(x + k * 2, y) !== T.PATH && get(x + k * 2, y) !== T.BRIDGE));
      if (!s1) continue;
      for (let k = 0; k < 4; k++) { const o = addObj('patch', 'patch', s1.x + k * 2, s1.y); o.block = true; G.PATCHES.push(o); }
    }
    G.HUNT_GROUNDS = [];
    for (const type in G.CREATURES) {
      const cr = G.CREATURES[type]; if (cr.post) continue;
      const want = (cr.place || cr.lvl) / 110, bios = cr.biomes.split(' ');
      let made = 0;
      for (let k = 0; k < 30000 && made < (type === 'quail' ? 6 : 5); k++) {
        let x, y;
        if (type === 'quail' && made < 2) { const s1 = findSpot(home.cx, home.cy, 25, 60, () => true); if (!s1) continue; x = s1.x; y = s1.y; }
        else { x = ri(10, W0 - 11); y = ri(10, H - 11); }
        if (!ok(x, y) || inTown(x, y, 12) || !bios.includes(biomeAt(x, y)) || Math.abs(G.diffAt(x, y) - want) > 0.3 || !farFromMines(x, y, 12)) continue;
        if (G.HUNT_GROUNDS.some(g => Math.hypot(g.x - x, g.y - y) < 25)) continue;
        let n = 0;
        for (let t2 = 0; t2 < 80 && n < 5; t2++) {
          const hx = x + ri(-5, 5), hy = y + ri(-5, 5);
          if (!ok(hx, hy) || !free3(hx, hy) || G.BLOCK_TILE[get(hx, hy)] || get(hx, hy) === T.PATH || get(hx, hy) === T.BRIDGE) continue;
          addObj('hunt', type, hx, hy); n++;
        }
        if (n) { G.HUNT_GROUNDS.push({ type, x, y }); made++; }
      }
    }

    // trees: density by ground type, tier by danger + a smooth grove field
    const TREE_P = { [T.FOREST]: 0.085, [T.GRASS]: 0.007, [T.SNOW]: 0.028, [T.JUNGLE]: 0.1, [T.SWAMP]: 0.03, [T.BLIGHT]: 0.012, [T.DESERT]: 0.0015, [T.ASH]: 0.004, [T.SAND]: 0.002 };
    const nearWater = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (get(x + dx, y + dy) === T.WATER) return true; return false; };
    const treeAt = (x, y) => {
      const t = tiles[y * W + x], p = TREE_P[t];
      if (!p || R() > p || !reach[y * W + x] || !free3(x, y) || inTown(x, y, 3)) return;
      const td = G.diffAt(x, y) + (fbm(x / 28, y / 28, 11, 2) - 0.5) * 0.4;
      let type = td < 0.09 ? 'pine' : td < 0.22 ? 'oak' : td < 0.38 ? 'maple' : td < 0.58 ? 'yew' : 'elder';
      if (type !== 'pine' && type !== 'elder' && td < 0.58 && nearWater(x, y) && R() < 0.7) type = 'willow';
      if (t === T.SNOW && (type === 'oak' || type === 'maple' || type === 'willow')) type = 'pine';
      addObj('tree', type, x, y);
    };
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W0 - 2; x++) treeAt(x, y);

    // fishing spots: around every town, plus wild coastal spots
    const shoreAt = (x, y) => get(x, y) === T.WATER && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ok(x + dx, y + dy) && !G.BLOCK_TILE[get(x + dx, y + dy)] && get(x + dx, y + dy) !== T.BRIDGE);
    const spotOk = (x, y) => !G.objects.some(o => o.kind === 'fish' && Math.abs(o.x - x) <= 3 && Math.abs(o.y - y) <= 3);
    // the further out (higher danger), the higher-level the spots: pick among the 4 best spot types the area allows
    const SPOT_ORDER = Object.keys(G.SPOTS).sort((a, b) => G.SPOTS[a].lvl - G.SPOTS[b].lvl);
    const spotType = (d, k) => {
      const cap = d * 90 + 6, el = SPOT_ORDER.filter(t => G.SPOTS[t].lvl <= cap), top = el.slice(-4);
      return top[k % top.length];
    };
    for (const tw of towns) {
      const cands = [];
      for (let y = tw.cy - 45; y <= tw.cy + 45; y++) for (let x = tw.cx - 45; x <= tw.cx + 45; x++) if (shoreAt(x, y)) cands.push({ x, y, d: Math.hypot(x - tw.cx, y - tw.cy) });
      cands.sort((a, b) => a.d - b.d);
      let n = 0;
      for (const c of cands) {
        if (n >= 6) break;
        if (!spotOk(c.x, c.y)) continue;
        addObj('fish', spotType(tw.start ? 0 : tw.diff, n), c.x, c.y); n++;
      }
    }
    for (let k = 0, made = 0; k < 40000 && made < 70; k++) {
      const x = ri(4, W0 - 5), y = ri(4, H - 5);
      if (!shoreAt(x, y) || !spotOk(x, y) || G.objects.some(o => o.kind === 'fish' && Math.hypot(o.x - x, o.y - y) < 18)) continue;
      addObj('fish', spotType(G.diffAt(Math.max(0, x - 1), y), made), x, y); made++;
    }

    // islands are where the best fishing is: a handful of high-level spots around each landing
    for (const dk of G.DOCKS) {
      if (!dk.island) continue;
      const ic = comp[dk.land.y * W + dk.land.x], d = G.diffAt(dk.land.x, dk.land.y), cap = d * 120 + 6;
      const top = SPOT_ORDER.filter(t => G.SPOTS[t].lvl <= cap).slice(-4), cands = [];
      for (let y = dk.y - 40; y <= dk.y + 40; y++) for (let x = dk.x - 40; x <= dk.x + 40; x++) {
        if (!inb(x, y) || !shoreAt(x, y)) continue;
        if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => comp[(y + dy) * W + x + dx] === ic)) continue;
        cands.push({ x, y, d: Math.hypot(x - dk.x, y - dk.y) });
      }
      cands.sort((a, b) => a.d - b.d);
      let n = 0;
      for (const c of cands) {
        if (n >= 5) break;
        if (c.d < 4 || !spotOk(c.x, c.y)) continue;
        addObj('fish', top[n % top.length], c.x, c.y); n++;
      }
    }

    // monster areas: a few around every town + wild ones; type from danger + biome
    const MON_TIERS = [
      ['hen', 0, 'temperate'], ['rat', 0.04, 'temperate swamp desert'], ['boar', 0.13, 'temperate jungle'],
      ['bandit', 0.27, 'temperate desert'], ['mireboar', 0.22, 'swamp'], ['jackal', 0.28, 'desert'],
      ['wolf', 0.38, 'temperate snow'], ['frostwolf', 0.46, 'snow'], ['stalker', 0.5, 'jungle'],
      ['sandgolem', 0.5, 'desert'], ['golem', 0.56, 'temperate swamp jungle'], ['marauder', 0.6, 'blight'],
      ['rimegolem', 0.66, 'snow'], ['blightwolf', 0.76, 'blight'], ['drake', 0.8, 'ash blight'], ['cindergolem', 0.88, 'ash'],
    ];
    const pickMonster = (x, y, d) => {
      const bio = biomeAt(x, y);
      let c = MON_TIERS.filter(m => m[2].split(' ').includes(bio));
      if (!c.length) c = MON_TIERS;
      const want = d - R() * 0.22;
      c = c.slice().sort((a, b) => Math.abs(a[1] - want) - Math.abs(b[1] - want));
      return (c.length > 1 && R() < 0.35 ? c[1] : c[0])[0];
    };
    G.SPAWNS = [];
    const boxFree = b => G.SPAWNS.every(s => b[0] > s.box[2] + 4 || b[2] < s.box[0] - 4 || b[1] > s.box[3] + 4 || b[3] < s.box[1] - 4);
    const tryZone = (x, y, d) => {
      const w = 6 + ri(0, 3), h = 5 + ri(0, 2), box = [x - w, y - h, x + w, y + h];
      if (!boxFree(box) || inTown(x, y, w + 6) || !farFromMines(x, y, 10)) return false;
      let walk = 0;
      for (let yy = box[1]; yy <= box[3]; yy++) for (let xx = box[0]; xx <= box[2]; xx++) if (ok(xx, yy) && !G.BLOCK_TILE[get(xx, yy)]) walk++;
      if (walk < (box[2] - box[0] + 1) * (box[3] - box[1] + 1) * 0.55) return false;
      const type = pickMonster(x, y, d);
      G.SPAWNS.push({ type, box, n: 5 + ri(0, 3) });
      return true;
    };
    for (const tw of towns) {
      const near = tw.start ? [0, 0, 0.04, 0.04, 0.14, 0.14, 0.3] : [tw.diff - 0.06, tw.diff, tw.diff + 0.06];
      for (const d of near) {
        for (let k = 0; k < 80; k++) {
          const s = findSpot(tw.cx, tw.cy, 22 + k * 0.4, 55 + k * 0.6, () => true);
          if (s && tryZone(s.x, s.y, Math.max(0, d))) break;
        }
      }
    }
    for (let k = 0, made = 0; k < 8000 && made < 45; k++) {
      const x = ri(10, W0 - 11), y = ri(10, H - 11);
      if (!ok(x, y) || inTown(x, y, 30)) continue;
      if (tryZone(x, y, G.diffAt(x, y))) made++;
    }

    // =====================================================================================
    // Thalvaren, the great eastern island. Built last, with its own random numbers, so
    // everything above (the old world) comes out exactly as it always has.
    // =====================================================================================
    if (W > W0) {   // (skipped in a world without room for the island)
    R = G.mulberry(77031);
    const isleTowns = [];
    for (const [name, tx, ty] of ISLE_SITES) {
      let bx = tx, by = ty, bestScore = -1;
      for (let r = 0; r <= 30 && bestScore < 1; r += 3) for (let a = 0; a < 16; a++) {
        const cx = Math.round(tx + Math.cos(a / 16 * Math.PI * 2) * r), cy = Math.round(ty + Math.sin(a / 16 * Math.PI * 2) * r);
        let land = 0, tot = 0;
        for (let y = cy - 12; y <= cy + 12; y += 2) for (let x = cx - 14; x <= cx + 14; x += 2) { tot++; if (inb(x, y) && owner[y * W + x] && tiles[y * W + x] !== T.WATER) land++; }
        const sc = land / tot;
        if (sc > bestScore) { bestScore = sc; bx = cx; by = cy; }
        if (r === 0) break;
      }
      const tw = { name, cx: bx, cy: by, start: false, isle: true, box: townBox(name, bx, by) };
      towns.push(tw); isleTowns.push(tw);
    }
    // roads: join the island's towns (minimum spanning tree + nearest neighbours)
    {
      const ids = isleTowns.map(t => towns.indexOf(t)), ie = [];
      for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) ie.push([Math.hypot(towns[ids[a]].cx - towns[ids[b]].cx, towns[ids[a]].cy - towns[ids[b]].cy), ids[a], ids[b]]);
      ie.sort((a, b) => a[0] - b[0]);
      const pr = {}; ids.forEach(i => { pr[i] = i; });
      const fd = i => pr[i] === i ? i : (pr[i] = fd(pr[i]));
      const pick = new Set();
      for (const [, i, j] of ie) if (fd(i) !== fd(j)) { pr[fd(i)] = fd(j); pick.add(i + ',' + j); }
      for (const i of ids) for (const [d, a, b] of ie.filter(e => e[1] === i || e[2] === i).slice(0, 2)) if (d < 300) pick.add(a + ',' + b);
      for (const key of pick) {
        const [i, j] = key.split(',').map(Number), a = towns[i], b = towns[j];
        const cells = coarsePath({ x: (a.cx / S) | 0, y: (a.cy / S) | 0 }, { x: (b.cx / S) | 0, y: (b.cy / S) | 0 });
        for (const c of cells) roadCells[c] = 1;
        const pts = cells.map(c => [(c % CW) * S + 1, ((c / CW) | 0) * S + 1]);
        for (let k = 1; k < pts.length - 1; k++) pts[k] = [(pts[k - 1][0] + pts[k][0] * 2 + pts[k + 1][0]) / 4, (pts[k - 1][1] + pts[k][1] * 2 + pts[k + 1][1]) / 4];
        for (let k = 0; k < pts.length - 1; k++) {
          const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
          for (let s2 = 0; s2 <= n; s2++) brush(Math.round(x0 + (x1 - x0) * s2 / n), Math.round(y0 + (y1 - y0) * s2 / n));
        }
        G.ROADS.push([i, j]);
      }
    }
    for (const tw of isleTowns) layoutTown(tw, OLDK + 1);
    computeComps();
    let isleComp = comp[isleTowns[0].spawn.y * W + isleTowns[0].spawn.x];
    for (const tw of isleTowns) {
      const c = findCoast(tw.cx, tw.cy, 75, (x, y, i) => comp[i] === isleComp && tiles[i] !== T.BRIDGE && !G.BLOCK_TILE[tiles[i]]);
      if (c) tw.dock = buildDock(`${tw.name} docks`, c.x, c.y, c.dx, c.dy, { town: tw.name, isle: true });
    }
    computeComps();
    isleComp = comp[isleTowns[0].spawn.y * W + isleTowns[0].spawn.x];
    G.ISLE_COMP = isleComp;
    // sea routes: island docks link to each other, and the westernmost ones make the long crossing to the old world
    const isleDocks = G.DOCKS.filter(d => d.isle), oldDocks = G.DOCKS.filter(d => !d.isle && !d.island);
    for (const d of isleDocks) isleDocks.filter(o => o !== d).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y)).slice(0, 2).forEach(o => link(d, o));
    for (const d of isleDocks.slice().sort((a, b) => a.x - b.x).slice(0, 3))
      oldDocks.slice().sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y)).slice(0, 2).forEach(o => link(d, o));
    // the crossing itself is long but not dangerous: cap its sailing level
    for (const r of G.ROUTES) if (G.DOCKS[r.a].isle !== G.DOCKS[r.b].isle) { r.req = Math.min(r.req, 40); r.crossing = true; }
    // reachability and every object's land mass (ids can shift when the island's land is added)
    reachComps.clear(); reachComps.add(comp[G.SPAWN.y * W + G.SPAWN.x]);
    for (const d of G.DOCKS) reachComps.add(comp[d.land.y * W + d.land.x]);
    for (let i = 0; i < N; i++) reach[i] = comp[i] >= 0 && reachComps.has(comp[i]) ? 1 : 0;
    setObjectComps();
    const onIsle = (x, y) => ok(x, y) && comp[y * W + x] === isleComp;

    // town furniture, lodestones, trading posts, and the island's slayer master in Heartwood
    for (const tw of isleTowns) {
      const ST = ['herb', 'jewel', 'rune'], si = Math.min(2, Math.max(0, Math.floor((tw.diff - 0.5) * 6)));
      const first = G.objects.length;
      furnishTown(tw, [ST[Math.max(0, si - 1)], ST[si]]);
      if (tw.name === 'Heartwood') addObj('npc', 'slayer', tw.slots.slayer[0], tw.slots.slayer[1]).isle = true;
      for (const o of G.objects.slice(first)) o.comp = comp[o.y * W + o.x] >= 0 ? comp[o.y * W + o.x] : o.comp;
      const x = tw.cx, y = tw.cy, i = towns.indexOf(tw);
      const lo = { id: G.objects.length, kind: 'lodestone', type: 'lodestone', x, y, depleted: false, respawnAt: 0, block: true, seed: (i * 0.618) % 1, comp: comp[y * W + x], town: tw.name };
      G.objects.push(lo); G.objAt[y * W + x] = lo; G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(lo);
      tw.lode = lo; G.LODESTONES.push(lo);
      for (const [tx, ty] of [[tw.cx - 3, tw.cy + 2], [tw.cx + 3, tw.cy + 2], [tw.cx - 3, tw.cy + 3], [tw.cx + 3, tw.cy + 3]]) {
        if (G.objAt[ty * W + tx] || tiles[ty * W + tx] !== T.PATH) continue;
        const t2 = { id: G.objects.length, kind: 'tradepost', type: 'tradepost', x: tx, y: ty, depleted: false, respawnAt: 0, block: true, seed: (i * 0.371) % 1, comp: comp[ty * W + tx], town: tw.name };
        G.objects.push(t2); G.objAt[ty * W + tx] = t2; G.chunkObjs[((ty / G.CH) | 0) * CWc + ((tx / G.CH) | 0)].push(t2);
        tw.tradepost = t2; break;
      }
    }
    for (const d of isleDocks) { const o = addObj('dock', 'dock', d.x, d.y); o.dock = d; }

    // mines: the island's rock holds the high metals; the further from the port, the better the ore
    const HIGH = ['cobalt', 'titanite', 'emberite', 'glacite', 'umbrite', 'solarite', 'starmetal'];
    const isleMine = (mx, my) => {
      const from = G.objects.length, d = G.diffAt(mx, my);
      makeMine(mx, my, 0.8, true);
      const ore = HIGH[Math.max(0, Math.min(HIGH.length - 1, Math.round((d - 0.5) * 2 * (HIGH.length - 1) + (R() - 0.5) * 2)))];
      const rocks = G.objects.slice(from).filter(o => o.kind === 'rock');
      rocks.forEach((o, k) => { if (k % 2 === 0) o.type = ore; else if (k % 4 === 1) o.type = 'coal'; });
      if (G.MINES.length && G.MINES[G.MINES.length - 1].x === mx) G.MINES[G.MINES.length - 1].ores = [...new Set(rocks.map(o => o.type))];
    };
    for (const tw of isleTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 22, 40, (x, y) => onIsle(x, y) && !inTown(x, y, 6) && get(x, y) !== T.PATH && farFromMines(x, y, 20));
      if (s1) isleMine(s1.x, s1.y);
    }
    for (let k = 0, made = 0; k < 8000 && made < 26; k++) {
      const x = ri(W0 + 10, W1 - 11), y = ri(10, H - 11);
      if (!onIsle(x, y) || inTown(x, y, 14) || !farFromMines(x, y, 34)) continue;
      isleMine(x, y); made++;
    }
    // farm patches (appended, so saved patches keep their places), hunting grounds
    for (const tw of isleTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 14, 30, (x, y) => onIsle(x, y) && !inTown(x, y, 3) && [0, 1, 2, 3].every(k => freeR(x + k * 2, y, 1) && get(x + k * 2, y) !== T.PATH && get(x + k * 2, y) !== T.BRIDGE));
      if (!s1) continue;
      for (let k = 0; k < 4; k++) { const o = addObj('patch', 'patch', s1.x + k * 2, s1.y); o.block = true; G.PATCHES.push(o); }
    }
    for (const type of ['sandlizard', 'frostowl', 'embernewt', 'salamander', 'voidmoth', 'stormhawk', 'starstag']) {
      const cr = G.CREATURES[type]; if (!cr) continue;
      const bios = (cr.biomes || '').split(' ');
      let made = 0;
      for (let k = 0; k < 20000 && made < 3; k++) {
        const x = ri(W0 + 10, W1 - 11), y = ri(10, H - 11);
        if (!onIsle(x, y) || inTown(x, y, 12) || !bios.includes(biomeAt(x, y)) || !farFromMines(x, y, 12)) continue;
        if (G.HUNT_GROUNDS.some(g => Math.hypot(g.x - x, g.y - y) < 30)) continue;
        let n = 0;
        for (let t2 = 0; t2 < 80 && n < 5; t2++) {
          const hx = x + ri(-5, 5), hy = y + ri(-5, 5);
          if (!onIsle(hx, hy) || !free3(hx, hy) || G.BLOCK_TILE[get(hx, hy)] || get(hx, hy) === T.PATH || get(hx, hy) === T.BRIDGE) continue;
          addObj('hunt', type, hx, hy); n++;
        }
        if (n) { G.HUNT_GROUNDS.push({ type, x, y }); made++; }
      }
    }
    // trees, fishing
    for (let y = 2; y < H - 2; y++) for (let x = W0; x < W1 - 2; x++) treeAt(x, y);
    for (const tw of isleTowns) {
      const cands = [];
      for (let y = tw.cy - 45; y <= tw.cy + 45; y++) for (let x = tw.cx - 45; x <= tw.cx + 45; x++) if (inb(x, y) && shoreAt(x, y)) cands.push({ x, y, d: Math.hypot(x - tw.cx, y - tw.cy) });
      cands.sort((a, b) => a.d - b.d);
      let n = 0;
      for (const c of cands) { if (n >= 6) break; if (!spotOk(c.x, c.y)) continue; addObj('fish', spotType(tw.diff, n), c.x, c.y); n++; }
    }
    for (let k = 0, made = 0; k < 40000 && made < 45; k++) {
      const x = ri(W0, W1 - 5), y = ri(4, H - 5);
      if (!shoreAt(x, y) || !spotOk(x, y) || G.objects.some(o => o.kind === 'fish' && Math.hypot(o.x - x, o.y - y) < 18)) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => comp[(y + dy) * W + x + dx] === isleComp)) continue;
      addObj('fish', spotType(G.diffAt(Math.max(0, x - 1), y), made), x, y); made++;
    }
    // the island's own monsters
    const ISLE_MON = G.ISLE_MON || [];
    const pickIsle = (x, y, d) => {
      const bio = biomeAt(x, y);
      let c = ISLE_MON.filter(m => m[2].split(' ').includes(bio)); if (!c.length) c = ISLE_MON;
      const want = d - R() * 0.15;
      c = c.slice().sort((a, b) => Math.abs(a[1] - want) - Math.abs(b[1] - want));
      return (c.length > 1 && R() < 0.3 ? c[1] : c[0])[0];
    };
    const isleZone = (x, y, d) => {
      const w = 6 + ri(0, 3), h = 5 + ri(0, 2), box = [x - w, y - h, x + w, y + h];
      if (!boxFree(box) || inTown(x, y, w + 6) || !farFromMines(x, y, 10)) return false;
      let walk = 0;
      for (let yy = box[1]; yy <= box[3]; yy++) for (let xx = box[0]; xx <= box[2]; xx++) if (onIsle(xx, yy) && !G.BLOCK_TILE[get(xx, yy)]) walk++;
      if (walk < (box[2] - box[0] + 1) * (box[3] - box[1] + 1) * 0.55) return false;
      G.SPAWNS.push({ type: pickIsle(x, y, d), box, n: 5 + ri(0, 3), isle: true });
      return true;
    };
    if (ISLE_MON.length) {
      for (const tw of isleTowns) for (const d of [tw.diff - 0.05, tw.diff, tw.diff + 0.05]) {
        for (let k = 0; k < 80; k++) {
          const sp = findSpot(tw.cx, tw.cy, 22 + k * 0.4, 55 + k * 0.6, (x, y) => onIsle(x, y));
          if (sp && isleZone(sp.x, sp.y, d)) break;
        }
      }
      for (let k = 0, made = 0; k < 12000 && made < 48; k++) {
        const x = ri(W0 + 10, W1 - 11), y = ri(10, H - 11);
        if (!onIsle(x, y) || inTown(x, y, 30)) continue;
        if (isleZone(x, y, G.diffAt(x, y))) made++;
      }
    }
    }   // end of the island

    // =====================================================================================
    // Skilling guilds: walled compounds near the old towns, each packed with what one skill
    // needs (resources, stations) plus a bank. The gate opens at the guild's level.
    // Built last with their own random numbers; they only clear trees where they stand.
    // =====================================================================================
    R = G.mulberry(55117);
    G.GUILDS = [];
    G.guildOpen = g => !!g && G.lvl(g.skill) >= g.lvl;
    const GUILD_DEFS = [
      { id: 'forest', name: "Foresters' Lodge", skill: 'woodcutting', lvl: 30, near: ['Brackenford', 'Hollowmere', 'Idlemoor', 'Eastmarch'], w: 30, h: 22, floor: T.GRASS,
        put: [['tree', 'pine', 3], ['tree', 'oak', 6], ['tree', 'willow', 6], ['tree', 'maple', 6], ['tree', 'yew', 5], ['tree', 'elder', 3], ['workbench', 'workbench', 1]] },
      { id: 'mine', name: "Miners' Hall", skill: 'mining', lvl: 30, near: ['Hollowmere', 'Windholt', 'Brackenford', 'Westwatch'], w: 30, h: 22, floor: T.DIRT,
        put: [['rock', 'copper', 3], ['rock', 'tin', 3], ['rock', 'iron', 6], ['rock', 'coal', 8], ['rock', 'gold', 4], ['rock', 'cobalt', 4], ['rock', 'titanite', 3], ['rock', 'emberite', 2], ['furnace', 'furnace', 2]] },
      { id: 'forge', name: "Smiths' Forge", skill: 'smithing', lvl: 30, near: ['Eastmarch', 'Frosthaven', 'Brackenford', 'Hollowmere'], w: 26, h: 18, floor: T.FLOOR,
        put: [['furnace', 'furnace', 4], ['anvil', 'anvil', 8], ['rock', 'coal', 6], ['rock', 'iron', 4], ['rock', 'cobalt', 2], ['workbench', 'workbench', 1]] },
      { id: 'wharf', name: "Fishers' Wharf", skill: 'fishing', lvl: 30, near: ['Idlemoor', 'Eastmarch', 'Palmreach', 'Dunmere', 'Sunhaven'], w: 30, h: 14, floor: T.FLOOR, coast: true,
        put: [['range', 'range', 4]], spots: ['net', 'bait', 'rod', 'bignet', 'cage', 'harpoon', 'deep', 'net', 'rod', 'harpoon'] },
      { id: 'hunt', name: "Hunters' Lodge", skill: 'hunter', lvl: 25, near: ['Windholt', 'Westwatch', 'Hollowmere', 'Brackenford'], w: 30, h: 22, floor: T.GRASS,
        put: [['hunt', 'quail', 3], ['hunt', 'hare', 3], ['hunt', 'fox', 3], ['hunt', 'sandlizard', 3], ['hunt', 'frostowl', 3], ['hunt', 'embernewt', 2], ['range', 'range', 1]] },
      { id: 'cook', name: "Cooks' Hall", skill: 'cooking', lvl: 30, near: ['Palmreach', 'Sunhaven', 'Eastmarch', 'Idlemoor', 'Brackenford'], w: 30, h: 22, floor: T.FLOOR,
        pond: { w: 10, h: 4, spots: ['net', 'bait', 'rod', 'bignet', 'net', 'rod'] },
        put: [['range', 'range', 8], ['patch', 'patch', 4], ['hunt', 'quail', 3]] },
      { id: 'craft', name: "Crafters' Guild", skill: 'crafting', lvl: 30, near: ['Dunmere', 'Westwatch', 'Hollowmere', 'Cinderport'], w: 30, h: 22, floor: T.FLOOR,
        put: [['workbench', 'workbench', 3], ['furnace', 'furnace', 3], ['rock', 'gold', 5], ['rock', 'iron', 2], ['hunt', 'hare', 3], ['hunt', 'fox', 3], ['hunt', 'sandlizard', 2], ['tree', 'oak', 2], ['tree', 'maple', 2], ['tree', 'yew', 1]] },
      { id: 'rune', name: "Runebinders' Sanctum", skill: 'runecraft', lvl: 20, near: ['Dunmere', 'Mirefen', 'Brackenford', 'Windholt', 'Westwatch'], w: 30, h: 22, floor: T.FLOOR,
        put: [['altar', 'spark', 1], ['altar', 'focus', 1], ['altar', 'tide', 1], ['altar', 'stone', 1], ['altar', 'ember', 1], ['altar', 'storm', 1], ['altar', 'growth', 1], ['altar', 'way', 1], ['altar', 'void', 1], ['rock', 'aether', 10]] },
      // ---- Thalvaren's guilds: the same idea for high levels, with the island's best resources
      { id: 'i_forest', isle: true, name: 'Elderwood Lodge', skill: 'woodcutting', lvl: 65, near: ['Heartwood', 'Duskroot', 'Thalgard'], w: 30, h: 22, floor: T.GRASS,
        put: [['tree', 'maple', 4], ['tree', 'yew', 10], ['tree', 'elder', 10], ['workbench', 'workbench', 1]] },
      { id: 'i_mine', isle: true, name: 'Deepvein Hall', skill: 'mining', lvl: 70, near: ['Glimmerhold', 'Ashenvale', 'Heartwood', 'Shardfall'], w: 30, h: 22, floor: T.DIRT,
        put: [['rock', 'coal', 8], ['rock', 'emberite', 4], ['rock', 'glacite', 4], ['rock', 'umbrite', 5], ['rock', 'solarite', 4], ['rock', 'starmetal', 3], ['furnace', 'furnace', 2]] },
      { id: 'i_forge', isle: true, name: 'The Starforge', skill: 'smithing', lvl: 70, near: ['Ashenvale', 'Glimmerhold', 'Heartwood', 'Voidspire'], w: 26, h: 18, floor: T.FLOOR,
        put: [['furnace', 'furnace', 4], ['anvil', 'anvil', 8], ['rock', 'coal', 8], ['rock', 'umbrite', 2], ['rock', 'solarite', 2], ['workbench', 'workbench', 1]] },
      { id: 'i_wharf', isle: true, name: 'Tidewatch Pier', skill: 'fishing', lvl: 70, near: ['Thalgard', 'Sablemere', 'Duskroot', 'Shardfall'], w: 30, h: 14, floor: T.FLOOR, coast: true,
        put: [['range', 'range', 4]], spots: ['harpoon', 'cage', 'deep', 'shark', 'deepsea', 'angler', 'gloom', 'shark', 'deepsea', 'angler'] },
      { id: 'i_hunt', isle: true, name: 'Wildwarden Lodge', skill: 'hunter', lvl: 60, near: ['Duskroot', 'Heartwood', 'Sablemere'], w: 30, h: 22, floor: T.GRASS,
        put: [['hunt', 'salamander', 4], ['hunt', 'voidmoth', 4], ['hunt', 'stormhawk', 4], ['hunt', 'starstag', 4], ['range', 'range', 1]] },
      { id: 'i_cook', isle: true, name: 'Sunfire Kitchens', skill: 'cooking', lvl: 70, near: ['Thalgard', 'Heartwood', 'Duskroot'], w: 30, h: 22, floor: T.FLOOR,
        pond: { w: 10, h: 4, spots: ['harpoon', 'cage', 'shark', 'deep', 'angler', 'harpoon'] },
        put: [['range', 'range', 8], ['patch', 'patch', 4]] },
      { id: 'i_craft', isle: true, name: "Artisans' Atelier", skill: 'crafting', lvl: 70, near: ['Shardfall', 'Heartwood', 'Ashenvale', 'Thalgard'], w: 30, h: 22, floor: T.FLOOR,
        put: [['workbench', 'workbench', 3], ['furnace', 'furnace', 3], ['rock', 'gold', 4], ['hunt', 'salamander', 3], ['hunt', 'voidmoth', 3], ['hunt', 'stormhawk', 2], ['tree', 'yew', 2], ['tree', 'elder', 2]] },
      { id: 'i_rune', isle: true, name: 'Voidbinders\' Spire', skill: 'runecraft', lvl: 60, near: ['Voidspire', 'Sablemere', 'Glimmerhold', 'Heartwood'], w: 26, h: 20, floor: T.FLOOR,
        put: [['altar', 'storm', 1], ['altar', 'growth', 1], ['altar', 'way', 1], ['altar', 'void', 1], ['rock', 'aether', 12]] },
    ];
    const SIDES = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };
    let ISLE = false;   // which side of the map the guild being placed belongs to
    const inRegion = x => ISLE ? x >= W0 : x < W0;
    const landOk = (x, y) => inb(x, y) && inRegion(x) && reach[y * W + x] && owner[y * W + x] && ![T.WATER, T.MOUNTAIN, T.WALL, T.BRIDGE].includes(tiles[y * W + x]);
    const objOk = (x, y) => { const o = G.objAt[y * W + x]; return !o || o.kind === 'tree'; };
    // a box [x0,y0,x1,y1] (walls included) with a 3-tile margin of open land all round; for the wharf,
    // one side instead faces open water, which the fishing spots sit on
    const pierAt = (b, sea) => {   // the middle of the seaward wall, and the direction along the wall
      const [x0, y0, x1, y1] = b, [sx, sy] = SIDES[sea];
      return { mx: sx ? (sx > 0 ? x1 : x0) : (x0 + x1) >> 1, my: sy ? (sy > 0 ? y1 : y0) : (y0 + y1) >> 1, tx: sy ? 1 : 0, ty: sx ? 1 : 0 };
    };
    const siteOk = (b, sea) => siteOk0(b, sea) === 'ok';   // siteOk0 names the check that failed (handy when tuning)
    const siteOk0 = (b, sea) => {
      const [x0, y0, x1, y1] = b, m = 3;
      if (inTown((x0 + x1) >> 1, (y0 + y1) >> 1, Math.max(x1 - x0, y1 - y0) / 2 + 5)) return 'r1';
      if (!G.SPAWNS.every(s => x0 - m > s.box[2] + 3 || x1 + m < s.box[0] - 3 || y0 - m > s.box[3] + 3 || y1 + m < s.box[1] - 3)) return 'r2';
      if (G.GUILDS.some(g => !(x0 - 8 > g.box[2] || x1 + 8 < g.box[0] || y0 - 8 > g.box[3] || y1 + 8 < g.box[1]))) return 'r3';
      if (G.DOCKS.some(d => d.x >= x0 - 6 && d.x <= x1 + 6 && d.y >= y0 - 6 && d.y <= y1 + 6)) return 'r4';
      const [sx, sy] = sea ? SIDES[sea] : [0, 0];
      for (let y = y0 - m; y <= y1 + m; y++) for (let x = x0 - m; x <= x1 + m; x++) {
        const inside = x >= x0 && x <= x1 && y >= y0 && y <= y1;
        if (sea && !inside && ((sx && (x - (sx > 0 ? x1 : x0)) * sx > 0) || (sy && (y - (sy > 0 ? y1 : y0)) * sy > 0))) continue;   // seaward margin: checked below
        // the wharf may be built out over the water on its seaward half (a deck); everything else must be land
        const seaHalf = sea && ((sx && (x - (x0 + x1) / 2) * sx > 0) || (sy && (y - (y0 + y1) / 2) * sy > 0));
        if (seaHalf && inb(x, y) && inRegion(x) && tiles[y * W + x] === T.WATER && !G.objAt[y * W + x]) continue;
        if (!landOk(x, y) || !objOk(x, y)) return 'r5';
        if (!inside && tiles[y * W + x] === T.PATH && (x === x0 - 1 || x === x1 + 1 || y === y0 - 1 || y === y1 + 1)) continue;
        if (inside && (x === x0 || x === x1 || y === y0 || y === y1) && tiles[y * W + x] === T.PATH) return 'r6';   // never wall across a road
      }
      if (sea) {   // open water off the middle of the seaward wall, for a pier with fishing spots on both sides
        const { mx, my, tx: ux, ty: uy } = pierAt(b, sea);
        for (let k = 1; k <= 10; k++) for (let j = -3; j <= 3; j++) {
          const x = mx + sx * k + ux * j, y = my + sy * k + uy * j;
          if (!inb(x, y) || tiles[y * W + x] !== T.WATER || G.objAt[y * W + x]) return 'r7';
        }
      }
      return 'ok';
    };
    const removeObjs = test => {
      const keep = G.objects.filter(o => !test(o));
      if (keep.length === G.objects.length) return;
      for (const o of G.objects) if (test(o)) G.objAt[o.y * W + o.x] = null;
      G.objects.length = 0; keep.forEach((o, i) => { o.id = i; G.objects.push(o); });
      for (const ch of G.chunkObjs) { const k2 = ch.filter(o => !test(o)); ch.length = 0; ch.push(...k2); }
    };
    for (const gd of GUILD_DEFS) {
      if (gd.isle && W <= W0) continue;
      ISLE = !!gd.isle;
      let site = null;
      for (const tn of gd.near) {
        const tw = towns.find(t => t.name === tn); if (!tw || site) continue;
        for (let r = 18; r <= 110 && !site; r += 2) for (let a = 0; a < 32 && !site; a++) {
          const cx = Math.round(tw.cx + Math.cos(a / 32 * Math.PI * 2 + r) * r), cy = Math.round(tw.cy + Math.sin(a / 32 * Math.PI * 2 + r) * r);
          const b = [cx - (gd.w >> 1), cy - (gd.h >> 1), cx - (gd.w >> 1) + gd.w - 1, cy - (gd.h >> 1) + gd.h - 1];
          if (gd.coast) { for (const sd of Object.keys(SIDES)) if (!site && siteOk(b, sd)) site = { b, sea: sd, tw }; }
          else if (siteOk(b, null)) site = { b, sea: null, tw };
        }
      }
      if (!site) continue;
      const [x0, y0, x1, y1] = site.b, tw = site.tw;
      const g = { id: gd.id, name: gd.name, skill: gd.skill, lvl: gd.lvl, box: site.b, x: (x0 + x1) >> 1, y: (y0 + y1) >> 1, town: tw.name };
      G.GUILDS.push(g);
      removeObjs(o => o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1);
      // walls (none on the seaward side), floor, and a gate on the side nearest the town
      const seaSide = site.sea;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const edge = { W: x === x0, E: x === x1, N: y === y0, S: y === y1 };
        const corner = (edge.W || edge.E) && (edge.N || edge.S);
        const wall = edge.W || edge.E || edge.N || edge.S;
        set(x, y, wall ? T.WALL : gd.floor);
      }
      const dx = tw.cx - g.x, dy = tw.cy - g.y;
      let side = Math.abs(dx) * (y1 - y0) > Math.abs(dy) * (x1 - x0) ? (dx > 0 ? 'E' : 'W') : (dy > 0 ? 'S' : 'N');
      if (side === seaSide) side = { N: 'S', S: 'N', E: 'W', W: 'E' }[side];
      const [nx, ny] = SIDES[side];
      const gx = nx ? (nx > 0 ? x1 : x0) : g.x, gy = ny ? (ny > 0 ? y1 : y0) : g.y;
      set(gx, gy, T.PATH);
      for (let k = 1; k <= 3; k++) { const ox = gx + nx * k, oy = gy + ny * k; if (landOk(ox, oy)) set(ox, oy, T.PATH); }   // a short path out of the gate
      const gate = addObj('gate', gd.id, gx, gy);
      Object.defineProperty(gate, 'block', { get: () => !G.guildOpen(g), enumerable: true });
      gate.guild = g; g.gate = gate;
      const put = (kind, type, x, y) => { const o = addObj(kind, type, x, y); o.guild = g; return o; };
      // bank: a row of four booths just inside the gate
      const ix = -nx, iy = -ny, bx = gx + ix * 3, by = gy + iy * 3, tx = iy !== 0 ? 1 : 0, ty = ix !== 0 ? 1 : 0;
      for (let k = -2; k <= 1; k++) put('bank', 'booth', bx + tx * k, by + ty * k);
      // everything else on a 3-tile grid, so each thing has room to stand next to
      // a fishing pond in the middle (the Cooks' Hall), spots along its banks
      let pond = null;
      if (gd.pond) {
        const pw = gd.pond.w, ph = gd.pond.h, px0 = g.x - (pw >> 1) + (nx ? -nx * 3 : 0), py0 = g.y - (ph >> 1) + (ny ? -ny * 3 : 0);
        pond = [px0, py0, px0 + pw - 1, py0 + ph - 1];
        for (let y = py0; y <= pond[3]; y++) for (let x = px0; x <= pond[2]; x++) set(x, y, T.WATER);
        const banks = [];
        for (let x = px0 + 1; x <= pond[2] - 1; x += 3) banks.push([x, py0], [x, pond[3]]);
        gd.pond.spots.forEach((type, k) => { if (banks[k]) put('fish', type, banks[k][0], banks[k][1]); });
      }
      const slots = [];
      for (let y = y0 + 3; y <= y1 - 2; y += 3) for (let x = x0 + 3; x <= x1 - 2; x += 3) {
        if (Math.max(Math.abs(x - bx), Math.abs(y - by)) <= 3 || Math.max(Math.abs(x - gx), Math.abs(y - gy)) <= 3) continue;
        if (pond && x >= pond[0] - 2 && x <= pond[2] + 2 && y >= pond[1] - 2 && y <= pond[3] + 2) continue;
        slots.push([x, y]);
      }
      for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
      const ores = {};
      let si = 0;
      for (const [kind, type, n] of gd.put) for (let k = 0; k < n && si < slots.length; k++) {
        const [x, y] = slots[si++];
        const o = put(kind, type, x, y);
        if (kind === 'rock') ores[type] = 1;
        if (kind === 'patch') { o.block = true; G.PATCHES.push(o); }   // appended: older saves keep their patches
        if (kind === 'altar') G.ALTARS.push({ rune: type, x, y, guild: g.id });
      }
      if (Object.keys(ores).length) G.MINES.push({ x: g.x, y: g.y, ores: Object.keys(ores), guild: g.id });
      for (const [kind, type] of gd.put) if (kind === 'hunt') G.HUNT_GROUNDS.push({ type, x: g.x, y: g.y, guild: g.id });
      if (gd.spots) {   // a three-wide pier through the seaward wall, fishing spots along both sides and at the end
        const [sx, sy] = SIDES[seaSide], { mx, my, tx: ux, ty: uy } = pierAt(site.b, seaSide);
        set(mx, my, gd.floor);
        for (let k = 1; k <= 8; k++) for (let j = -1; j <= 1; j++) set(mx + sx * k + ux * j, my + sy * k + uy * j, T.FLOOR);
        const spots = [];
        for (let k = 2; k <= 8; k += 2) for (const j of [-2, 2]) spots.push([mx + sx * k + ux * j, my + sy * k + uy * j]);
        spots.push([mx + sx * 9, my + sy * 9], [mx + sx * 9 + ux, my + sy * 9 + uy]);
        gd.spots.forEach((type, k) => { if (spots[k]) put('fish', type, spots[k][0], spots[k][1]); });
      }
    }
    computeComps();
    reachComps.clear(); reachComps.add(comp[G.SPAWN.y * W + G.SPAWN.x]);
    for (const d of G.DOCKS) reachComps.add(comp[d.land.y * W + d.land.x]);
    for (let i = 0; i < N; i++) reach[i] = comp[i] >= 0 && reachComps.has(comp[i]) ? 1 : 0;
    setObjectComps();
    if (W > W0) G.ISLE_COMP = comp[towns.find(t => t.isle).spawn.y * W + towns.find(t => t.isle).spawn.x];

    // =====================================================================================
    // Eldrenn, the far eastern realm: seven towns for the middle levels, past Thalvaren.
    // Built after everything else with its own random numbers, so nothing older moves.
    // =====================================================================================
    if (W > W1) {
    R = G.mulberry(42424);
    river([[2050, 200], [2015, 300], [2060, 400], [2030, 520]], 1);    // the Amberrun
    river([[1890, 170], [1872, 260], [1905, 345]], 1);                 // Brinecut
    const realmTowns = [];
    for (const [name, tx, ty] of REALM_SITES) {
      let bx = tx, by = ty, bestScore = -1;
      for (let r = 0; r <= 30 && bestScore < 1; r += 3) for (let a = 0; a < 16; a++) {
        const cx = Math.round(tx + Math.cos(a / 16 * Math.PI * 2) * r), cy = Math.round(ty + Math.sin(a / 16 * Math.PI * 2) * r);
        let land = 0, tot = 0;
        for (let y = cy - 12; y <= cy + 12; y += 2) for (let x = cx - 14; x <= cx + 14; x += 2) { tot++; if (inb(x, y) && owner[y * W + x] && tiles[y * W + x] !== T.WATER) land++; }
        const sc = land / tot;
        if (sc > bestScore) { bestScore = sc; bx = cx; by = cy; }
        if (r === 0) break;
      }
      const tw = { name, cx: bx, cy: by, start: false, realm: true, box: townBox(name, bx, by) };
      towns.push(tw); realmTowns.push(tw);
    }
    {   // roads between the realm's towns
      const ids = realmTowns.map(t => towns.indexOf(t)), ie = [];
      for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) ie.push([Math.hypot(towns[ids[a]].cx - towns[ids[b]].cx, towns[ids[a]].cy - towns[ids[b]].cy), ids[a], ids[b]]);
      ie.sort((a, b) => a[0] - b[0]);
      const pr = {}; ids.forEach(i => { pr[i] = i; });
      const fd = i => pr[i] === i ? i : (pr[i] = fd(pr[i]));
      const pick = new Set();
      for (const [, i, j] of ie) if (fd(i) !== fd(j)) { pr[fd(i)] = fd(j); pick.add(i + ',' + j); }
      for (const i of ids) for (const [d, a, b] of ie.filter(e => e[1] === i || e[2] === i).slice(0, 2)) if (d < 280) pick.add(a + ',' + b);
      for (const key of pick) {
        const [i, j] = key.split(',').map(Number), a = towns[i], b = towns[j];
        const cells = coarsePath({ x: (a.cx / S) | 0, y: (a.cy / S) | 0 }, { x: (b.cx / S) | 0, y: (b.cy / S) | 0 });
        for (const c of cells) roadCells[c] = 1;
        const pts = cells.map(c => [(c % CW) * S + 1, ((c / CW) | 0) * S + 1]);
        for (let k = 1; k < pts.length - 1; k++) pts[k] = [(pts[k - 1][0] + pts[k][0] * 2 + pts[k + 1][0]) / 4, (pts[k - 1][1] + pts[k][1] * 2 + pts[k + 1][1]) / 4];
        for (let k = 0; k < pts.length - 1; k++) {
          const [x0, y0, x1, y1] = [pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
          for (let s2 = 0; s2 <= n; s2++) brush(Math.round(x0 + (x1 - x0) * s2 / n), Math.round(y0 + (y1 - y0) * s2 / n));
        }
        G.ROADS.push([i, j]);
      }
    }
    for (const tw of realmTowns) layoutTown(tw, NEWK + 1);
    computeComps();
    let realmComp = comp[realmTowns[0].spawn.y * W + realmTowns[0].spawn.x];
    // the open ocean (sea joined to the map's edge): a pier must face it, not an enclosed bay
    const ocean = new Uint8Array(N);
    { const q = [Math.min(W, W2) - 3 + 3 * W]; ocean[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % W;
        for (const n of [c - 1, c + 1, c - W, c + W]) { if (n < 0 || n >= N || ocean[n] || Math.abs((n % W) - cx) > 1) continue; if (tiles[n] === T.WATER && !owner[n]) { ocean[n] = 1; q.push(n); } } } }
    const facesOcean = (x, y) => D4.some(([dx, dy]) => inb(x + dx * 6, y + dy * 6) && ocean[(y + dy * 6) * W + x + dx * 6] && tryPier(x, y, dx, dy));
    for (const tw of realmTowns) {
      const c = findCoast(tw.cx, tw.cy, 75, (x, y, i) => comp[i] === realmComp && tiles[i] !== T.BRIDGE && !G.BLOCK_TILE[tiles[i]] && facesOcean(x, y));
      if (c) tw.dock = buildDock(`${tw.name} docks`, c.x, c.y, c.dx, c.dy, { town: tw.name, realm: true });
    }
    computeComps();
    realmComp = comp[realmTowns[0].spawn.y * W + realmTowns[0].spawn.x];
    // sea routes: along the realm's coast, west across the Narrows to Thalvaren, and one long voyage home to the old kingdoms
    const realmDocks = G.DOCKS.filter(d => d.realm), isleDocks2 = G.DOCKS.filter(d => d.isle), oldDocks2 = G.DOCKS.filter(d => !d.isle && !d.island && !d.realm);
    const near = (d, list, n) => list.filter(o => o !== d).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y)).slice(0, n);
    const firstRoute = G.ROUTES.length;
    for (const d of realmDocks) near(d, realmDocks, 2).forEach(o => link(d, o));
    for (const d of realmDocks.slice().sort((a, b) => a.x - b.x).slice(0, 2)) near(d, isleDocks2, 2).forEach(o => link(d, o));
    const portDock = (realmTowns[0].dock) || realmDocks[0];
    if (portDock) for (const o of ['Sunhaven docks', 'Palmreach docks', 'Eastmarch docks'].map(n => oldDocks2.find(d => d.name === n)).filter(Boolean)) link(portDock, o);
    if (G.seaPath) for (let k = G.ROUTES.length - 1; k >= firstRoute; k--) {
      const r = G.ROUTES[k]; r.path = G.seaPath(G.DOCKS[r.a].sea, G.DOCKS[r.b].sea);
      if (!r.path) G.ROUTES.splice(k, 1);
    }
    for (const r of G.ROUTES.slice(firstRoute)) {
      const a = G.DOCKS[r.a], b = G.DOCKS[r.b];
      if (a.realm && b.realm) r.req = Math.min(r.req, 30);
      else { r.req = Math.min(r.req, 30); r.crossing = true; r.fare = Math.min(r.fare, 400); }
    }
    reachComps.clear(); reachComps.add(comp[G.SPAWN.y * W + G.SPAWN.x]);
    for (const d of G.DOCKS) reachComps.add(comp[d.land.y * W + d.land.x]);
    for (let i = 0; i < N; i++) reach[i] = comp[i] >= 0 && reachComps.has(comp[i]) ? 1 : 0;
    setObjectComps();
    const onRealm = (x, y) => ok(x, y) && comp[y * W + x] === realmComp;
    // town furniture, lodestones, trading posts, and a slayer master in Kingsreach
    for (const tw of realmTowns) {
      const ST = ['bakery', 'seed', 'fur', 'herb', 'jewel'], si = Math.min(4, Math.max(1, Math.round((tw.diff - 0.25) * 8)));
      const first = G.objects.length;
      furnishTown(tw, [ST[si - 1], ST[si]]);
      if (tw.name === 'Kingsreach') addObj('npc', 'slayer', tw.slots.slayer[0], tw.slots.slayer[1]).realm = true;
      for (const o of G.objects.slice(first)) o.comp = comp[o.y * W + o.x] >= 0 ? comp[o.y * W + o.x] : o.comp;
      const x = tw.cx, y = tw.cy, i = towns.indexOf(tw);
      const lo = { id: G.objects.length, kind: 'lodestone', type: 'lodestone', x, y, depleted: false, respawnAt: 0, block: true, seed: (i * 0.618) % 1, comp: comp[y * W + x], town: tw.name };
      G.objects.push(lo); G.objAt[y * W + x] = lo; G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(lo);
      tw.lode = lo; G.LODESTONES.push(lo);
      for (const [tx, ty] of [[tw.cx - 3, tw.cy + 2], [tw.cx + 3, tw.cy + 2], [tw.cx - 3, tw.cy + 3], [tw.cx + 3, tw.cy + 3]]) {
        if (G.objAt[ty * W + tx] || tiles[ty * W + tx] !== T.PATH) continue;
        const t2 = { id: G.objects.length, kind: 'tradepost', type: 'tradepost', x: tx, y: ty, depleted: false, respawnAt: 0, block: true, seed: (i * 0.371) % 1, comp: comp[ty * W + tx], town: tw.name };
        G.objects.push(t2); G.objAt[ty * W + tx] = t2; G.chunkObjs[((ty / G.CH) | 0) * CWc + ((tx / G.CH) | 0)].push(t2);
        tw.tradepost = t2; break;
      }
    }
    for (const d of realmDocks) { const o = addObj('dock', 'dock', d.x, d.y); o.dock = d; }
    // mines (middle metals), rune altars for the middling runes, an agility course, farm patches, hunting grounds
    for (const tw of realmTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 22, 40, (x, y) => onRealm(x, y) && !inTown(x, y, 6) && get(x, y) !== T.PATH && farFromMines(x, y, 20));
      if (s1) makeMine(s1.x, s1.y, tw.diff, true);
    }
    for (let k = 0, made = 0; k < 8000 && made < 18; k++) {
      const x = ri(W1 + 10, Math.min(W, W2) - 11), y = ri(10, H - 11);
      if (!onRealm(x, y) || inTown(x, y, 14) || !farFromMines(x, y, 34)) continue;
      let mtn = false;
      for (let dy = -4; dy <= 4 && !mtn; dy++) for (let dx = -4; dx <= 4; dx++) if (get(x + dx, y + dy) === T.MOUNTAIN) { mtn = true; break; }
      if (!mtn && R() < 0.7) continue;
      makeMine(x, y, G.diffAt(x, y) + 0.05, true); made++;
    }
    for (const [rune, tn] of [['stone', 'Highcairn'], ['tide', 'Larkspur'], ['ember', 'Coppergate'], ['storm', 'Brinewick'], ['growth', 'Millbrook']]) {
      const tw = realmTowns.find(t => t.name === tn); if (!tw) continue;
      const s1 = findSpot(tw.cx, tw.cy, 24, 46, (x, y) => onRealm(x, y) && !inTown(x, y, 6) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (!s1) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (get(s1.x + dx, s1.y + dy) !== T.BRIDGE) set(s1.x + dx, s1.y + dy, T.FLOOR);
      addObj('altar', rune, s1.x, s1.y); G.ALTARS.push({ rune, x: s1.x, y: s1.y });
      let n = 0;
      for (let k = 0; k < 200 && n < 4; k++) {
        const x = s1.x + ri(-8, 8), y = s1.y + ri(-8, 8);
        if (Math.max(Math.abs(x - s1.x), Math.abs(y - s1.y)) < 4 || !onRealm(x, y) || !free3(x, y) || G.BLOCK_TILE[get(x, y)] || get(x, y) === T.PATH || get(x, y) === T.BRIDGE) continue;
        addObj('rock', 'aether', x, y); n++;
      }
    }
    for (const [c, tn] of [['river', 'Millbrook'], ['frost', 'Highcairn'], ['dune', 'Coppergate']]) {
      const tw = realmTowns.find(t => t.name === tn); if (!tw) continue;
      const s1 = findSpot(tw.cx, tw.cy, 18, 40, (x, y) => onRealm(x, y) && !inTown(x, y, 5) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (s1) { addObj('course', c, s1.x, s1.y); G.COURSE_SITES.push({ type: c, x: s1.x, y: s1.y }); }
    }
    for (const tw of realmTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 14, 30, (x, y) => onRealm(x, y) && !inTown(x, y, 3) && [0, 1, 2, 3].every(k => freeR(x + k * 2, y, 1) && get(x + k * 2, y) !== T.PATH && get(x + k * 2, y) !== T.BRIDGE));
      if (!s1) continue;
      for (let k = 0; k < 4; k++) { const o = addObj('patch', 'patch', s1.x + k * 2, s1.y); o.block = true; G.PATCHES.push(o); }
    }
    for (const type of ['hare', 'fox', 'sandlizard', 'frostowl', 'salamander']) {
      const cr = G.CREATURES[type]; if (!cr) continue;
      const bios = (cr.biomes || '').split(' ');
      let made = 0;
      for (let k = 0; k < 20000 && made < 2; k++) {
        const x = ri(W1 + 10, Math.min(W, W2) - 11), y = ri(10, H - 11);
        if (!onRealm(x, y) || inTown(x, y, 12) || !bios.includes(biomeAt(x, y)) || !farFromMines(x, y, 12)) continue;
        if (G.HUNT_GROUNDS.some(g => Math.hypot(g.x - x, g.y - y) < 30)) continue;
        let n = 0;
        for (let t2 = 0; t2 < 80 && n < 5; t2++) {
          const hx = x + ri(-5, 5), hy = y + ri(-5, 5);
          if (!onRealm(hx, hy) || !free3(hx, hy) || G.BLOCK_TILE[get(hx, hy)] || get(hx, hy) === T.PATH || get(hx, hy) === T.BRIDGE) continue;
          addObj('hunt', type, hx, hy); n++;
        }
        if (n) { G.HUNT_GROUNDS.push({ type, x, y }); made++; }
      }
    }
    // trees and fishing
    for (let y = 2; y < H - 2; y++) for (let x = W1; x < Math.min(W, W2) - 2; x++) treeAt(x, y);
    for (const tw of realmTowns) {
      const cands = [];
      for (let y = tw.cy - 45; y <= tw.cy + 45; y++) for (let x = tw.cx - 45; x <= tw.cx + 45; x++) if (inb(x, y) && shoreAt(x, y)) cands.push({ x, y, d: Math.hypot(x - tw.cx, y - tw.cy) });
      cands.sort((a, b) => a.d - b.d);
      let n = 0;
      for (const c of cands) { if (n >= 6) break; if (!spotOk(c.x, c.y)) continue; addObj('fish', spotType(tw.diff, n), c.x, c.y); n++; }
    }
    for (let k = 0, made = 0; k < 40000 && made < 35; k++) {
      const x = ri(W1, Math.min(W, W2) - 5), y = ri(4, H - 5);
      if (!shoreAt(x, y) || !spotOk(x, y) || G.objects.some(o => o.kind === 'fish' && Math.hypot(o.x - x, o.y - y) < 18)) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => comp[(y + dy) * W + x + dx] === realmComp)) continue;
      addObj('fish', spotType(G.diffAt(Math.max(0, x - 1), y), made), x, y); made++;
    }
    // the realm's own monsters
    const REALM_MON = G.REALM_MON || [];
    const pickRealm = (x, y, d) => {
      const bio = biomeAt(x, y);
      let c = REALM_MON.filter(m => m[2].split(' ').includes(bio)); if (!c.length) c = REALM_MON;
      const want = d - R() * 0.15;
      c = c.slice().sort((a, b) => Math.abs(a[1] - want) - Math.abs(b[1] - want));
      return (c.length > 1 && R() < 0.3 ? c[1] : c[0])[0];
    };
    const realmZone = (x, y, d) => {
      const w = 6 + ri(0, 3), h = 5 + ri(0, 2), box = [x - w, y - h, x + w, y + h];
      if (!boxFree(box) || inTown(x, y, w + 6) || !farFromMines(x, y, 10)) return false;
      let walk = 0;
      for (let yy = box[1]; yy <= box[3]; yy++) for (let xx = box[0]; xx <= box[2]; xx++) if (onRealm(xx, yy) && !G.BLOCK_TILE[get(xx, yy)]) walk++;
      if (walk < (box[2] - box[0] + 1) * (box[3] - box[1] + 1) * 0.55) return false;
      G.SPAWNS.push({ type: pickRealm(x, y, d), box, n: 5 + ri(0, 3), realm: true });
      return true;
    };
    if (REALM_MON.length) {
      for (const tw of realmTowns) for (const d of [tw.diff - 0.05, tw.diff, tw.diff + 0.05]) {
        for (let k = 0; k < 80; k++) {
          const sp = findSpot(tw.cx, tw.cy, 22 + k * 0.4, 55 + k * 0.6, (x, y) => onRealm(x, y));
          if (sp && realmZone(sp.x, sp.y, d)) break;
        }
      }
      for (let k = 0, made = 0; k < 12000 && made < 36; k++) {
        const x = ri(W1 + 10, Math.min(W, W2) - 11), y = ri(10, H - 11);
        if (!onRealm(x, y) || inTown(x, y, 30)) continue;
        if (realmZone(x, y, G.diffAt(x, y))) made++;
      }
      // make sure every realm monster has somewhere to live (quests and slayer tasks need them)
      for (const [type] of REALM_MON) {
        if (G.SPAWNS.some(s => s.type === type)) continue;
        for (let k = 0; k < 4000; k++) {
          const x = ri(W1 + 10, Math.min(W, W2) - 11), y = ri(10, H - 11);
          if (!onRealm(x, y) || inTown(x, y, 30)) continue;
          const before = G.SPAWNS.length;
          if (realmZone(x, y, 0)) { G.SPAWNS[before].type = type; break; }
        }
      }
    }
    }   // end of the realm

    // =====================================================================================
    // The Sunderlands: the endgame continent, in the rows below the old map. Raised last with
    // its own random numbers, and nothing above row H is touched, so the rest of the world stays put.
    // =====================================================================================
    if (HF > H && DEEPK < NORTHK) {
    R = G.mulberry(90210);
    const DX0 = 40, DX1 = 1700, DY0 = H + 34;
    for (let y = H; y < HF; y++) for (let x = DX0; x < DX1; x++) {
      let best = -9, bi = -1;
      for (let k = DEEPK; k < NORTHK; k++) {
        const b = K[k], dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry;
        if (Math.abs(dx) > 1.6 || Math.abs(dy) > 1.6) continue;
        const v = 1 - Math.sqrt(dx * dx + dy * dy);
        if (v > best) { best = v; bi = k; }
      }
      if (bi < 0) continue;
      const i = y * W + x, n1 = fbm(x / 85, y / 85, 1, 4) - 0.5, n2 = fbm(x / 22, y / 22, 2, 3) - 0.5;
      const v = best + n1 * 0.4 + n2 * 0.25, edge = Math.min(y - DY0, HF - 1 - y, x - DX0, DX1 - 1 - x);
      elev[i] = v;
      if (v > 0.08 && edge > 6) { owner[i] = bi + 1; tiles[i] = T.GRASS; }
    }
    for (let y = H; y < HF; y++) for (let x = DX0; x < DX1; x++) {
      const i = y * W + x; if (!owner[i]) continue;
      const bio = biomeAt(x, y), v = elev[i];
      const ridge = 1 - Math.abs(2 * fbm(x / 62, y / 62, 5, 4) - 1);
      if (ridge > MT[bio] && v > 0.3) { tiles[i] = T.MOUNTAIN; continue; }
      const lake = fbm(x / 38, y / 38, 7, 3);
      if (v > 0.22 && ((bio === 'temperate' && lake < 0.25) || (bio === 'swamp' && lake < 0.36) || (bio === 'jungle' && lake < 0.24))) { tiles[i] = T.WATER; continue; }
      const f = fbm(x / 34, y / 34, 9, 4);
      let t;
      switch (bio) {
        case 'snow': t = T.SNOW; break;
        case 'blight': t = f > 0.62 ? T.ASH : T.BLIGHT; break;
        case 'swamp': t = f > 0.55 ? T.FOREST : T.SWAMP; break;
        case 'desert': t = f > 0.7 ? T.DIRT : T.DESERT; break;
        case 'ash': t = f > 0.6 ? T.DIRT : T.ASH; break;
        case 'jungle': t = f > 0.36 ? T.JUNGLE : T.GRASS; break;
        default: t = f > 0.57 ? T.FOREST : T.GRASS;
      }
      if (v < 0.15 && (bio === 'temperate' || bio === 'jungle')) t = T.SAND;
      tiles[i] = t;
    }
    river([[860, 800], [830, 890], [880, 975]], 1);     // the Starrun
    river([[430, 790], [455, 880], [410, 960]], 1);     // the Gloamwater
    // towns
    const deepTowns = [];
    for (const [name, tx, ty] of DEEP_SITES) {
      let bx = tx, by = ty, bestScore = -1;
      for (let r = 0; r <= 30 && bestScore < 1; r += 3) for (let a = 0; a < 16; a++) {
        const cx = Math.round(tx + Math.cos(a / 16 * Math.PI * 2) * r), cy = Math.round(ty + Math.sin(a / 16 * Math.PI * 2) * r);
        let land = 0, tot = 0;
        for (let y = cy - 12; y <= cy + 12; y += 2) for (let x = cx - 14; x <= cx + 14; x += 2) { tot++; if (inb(x, y) && owner[y * W + x] && tiles[y * W + x] !== T.WATER) land++; }
        const sc = land / tot;
        if (sc > bestScore) { bestScore = sc; bx = cx; by = cy; }
        if (r === 0) break;
      }
      const tw = { name, cx: bx, cy: by, start: false, deep: true, box: townBox(name, bx, by) };
      towns.push(tw); deepTowns.push(tw);
    }
    // roads: a coarse A* of its own over the new rows
    {
      const Y0 = H, CH2 = Math.ceil((HF - H) / S), cost = new Float32Array(CW * CH2), used = new Uint8Array(CW * CH2);
      for (let cy = 0; cy < CH2; cy++) for (let cx = 0; cx < CW; cx++) {
        let water = 0, mtn = 0;
        for (let y = Y0 + cy * S; y < Y0 + cy * S + S; y++) for (let x = cx * S; x < cx * S + S; x++) { const t = get(x, y); if (t === T.WATER) water++; else if (t === T.MOUNTAIN) mtn++; }
        cost[cy * CW + cx] = 1 + water * 0.9 + mtn * 2.2 + (Math.min(cx, cy, CW - 1 - cx, CH2 - 1 - cy) < 3 ? 99 : 0);
      }
      const path = (a, b) => {
        const n = CW * CH2, g = new Float32Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n);
        const s0 = a.y * CW + a.x, goal = b.y * CW + b.x, heap = [];
        const push = (f, v) => { heap.push([f, v]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
        g[s0] = 0; push(0, s0);
        while (heap.length) {
          const cur = pop()[1]; if (done[cur]) continue; done[cur] = 1;
          if (cur === goal) break;
          const cx = cur % CW, cy = (cur / CW) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= CW || ny >= CH2) continue;
            const ni = ny * CW + nx; if (done[ni]) continue;
            const c = (cost[ni] * (used[ni] ? 0.35 : 1)) * (dx && dy ? 1.41 : 1);
            if (g[cur] + c < g[ni]) { g[ni] = g[cur] + c; from[ni] = cur; push(g[ni] + Math.hypot(nx - b.x, ny - b.y) * 0.6, ni); }
          }
        }
        const out = []; for (let k = goal; k !== -1; k = from[k]) out.push(k);
        return out.reverse();
      };
      const ids = deepTowns.map(t => towns.indexOf(t)), ie = [];
      for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) ie.push([Math.hypot(towns[ids[a]].cx - towns[ids[b]].cx, towns[ids[a]].cy - towns[ids[b]].cy), ids[a], ids[b]]);
      ie.sort((a, b) => a[0] - b[0]);
      const pr = {}; ids.forEach(i => { pr[i] = i; });
      const fd = i => pr[i] === i ? i : (pr[i] = fd(pr[i]));
      const pick = new Set();
      for (const [, i, j] of ie) if (fd(i) !== fd(j)) { pr[fd(i)] = fd(j); pick.add(i + ',' + j); }
      for (const i of ids) for (const [d, a, b] of ie.filter(e => e[1] === i || e[2] === i).slice(0, 2)) if (d < 300) pick.add(a + ',' + b);
      for (const key of pick) {
        const [i, j] = key.split(',').map(Number), a = towns[i], b = towns[j];
        const cells = path({ x: (a.cx / S) | 0, y: ((a.cy - Y0) / S) | 0 }, { x: (b.cx / S) | 0, y: ((b.cy - Y0) / S) | 0 });
        for (const c of cells) used[c] = 1;
        const pts = cells.map(c => [(c % CW) * S + 1, Y0 + ((c / CW) | 0) * S + 1]);
        for (let k = 1; k < pts.length - 1; k++) pts[k] = [(pts[k - 1][0] + pts[k][0] * 2 + pts[k + 1][0]) / 4, (pts[k - 1][1] + pts[k][1] * 2 + pts[k + 1][1]) / 4];
        for (let k = 0; k < pts.length - 1; k++) {
          const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
          for (let s2 = 0; s2 <= n; s2++) brush(Math.round(x0 + (x1 - x0) * s2 / n), Math.round(y0 + (y1 - y0) * s2 / n));
        }
        G.ROADS.push([i, j]);
      }
    }
    for (const tw of deepTowns) layoutTown(tw, DEEPK + 1);
    computeComps();
    let deepComp = comp[deepTowns[0].spawn.y * W + deepTowns[0].spawn.x];
    // docks face the open ocean (sea joined to the map's bottom-left corner), not an enclosed bay
    const ocean2 = new Uint8Array(N);
    { const q = [(HF - 3) * W + 3]; ocean2[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % W;
        for (const n of [c - 1, c + 1, c - W, c + W]) { if (n < 0 || n >= N || ocean2[n] || Math.abs((n % W) - cx) > 1) continue; if (tiles[n] === T.WATER && !owner[n]) { ocean2[n] = 1; q.push(n); } } } }
    const facesOcean2 = (x, y) => D4.some(([dx, dy]) => inb(x + dx * 6, y + dy * 6) && ocean2[(y + dy * 6) * W + x + dx * 6] && tryPier(x, y, dx, dy));
    for (const tw of deepTowns) {
      const c = findCoast(tw.cx, tw.cy, 75, (x, y, i) => comp[i] === deepComp && tiles[i] !== T.BRIDGE && !G.BLOCK_TILE[tiles[i]] && facesOcean2(x, y));
      if (c) tw.dock = buildDock(`${tw.name} docks`, c.x, c.y, c.dx, c.dy, { town: tw.name, deep: true });
    }
    computeComps();
    deepComp = comp[deepTowns[0].spawn.y * W + deepTowns[0].spawn.x];
    // sea routes: along the coast, north across the Sundering Gulf to the old kingdoms, and east to Thalvaren
    const deepDocks = G.DOCKS.filter(d => d.deep), oldDocks3 = G.DOCKS.filter(d => !d.isle && !d.island && !d.realm && !d.deep), isleDocks3 = G.DOCKS.filter(d => d.isle);
    const near3 = (d, list, n) => list.filter(o => o !== d).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y)).slice(0, n);
    const firstRoute3 = G.ROUTES.length;
    for (const d of deepDocks) near3(d, deepDocks, 2).forEach(o => link(d, o));
    for (const d of deepDocks.slice().sort((a, b) => a.y - b.y).slice(0, 3)) near3(d, oldDocks3, 2).forEach(o => link(d, o));
    for (const d of deepDocks.slice().sort((a, b) => b.x - a.x).slice(0, 1)) near3(d, isleDocks3, 2).forEach(o => link(d, o));
    if (G.seaPath) for (let k = G.ROUTES.length - 1; k >= firstRoute3; k--) {
      const r = G.ROUTES[k]; r.path = G.seaPath(G.DOCKS[r.a].sea, G.DOCKS[r.b].sea);
      if (!r.path) G.ROUTES.splice(k, 1);
    }
    for (const r of G.ROUTES.slice(firstRoute3)) {
      const a = G.DOCKS[r.a], b = G.DOCKS[r.b];
      if (a.deep && b.deep) r.req = Math.min(r.req, 65);
      else { r.req = 60; r.crossing = true; r.fare = Math.min(Math.max(r.fare, 500), 900); }
    }
    reachComps.clear(); reachComps.add(comp[G.SPAWN.y * W + G.SPAWN.x]);
    for (const d of G.DOCKS) reachComps.add(comp[d.land.y * W + d.land.x]);
    for (let i = 0; i < N; i++) reach[i] = comp[i] >= 0 && reachComps.has(comp[i]) ? 1 : 0;
    const onDeep = (x, y) => ok(x, y) && comp[y * W + x] === deepComp;
    // town furniture, lodestones, trading posts, and the slayer master in Southmoor
    for (const tw of deepTowns) {
      const first = G.objects.length;
      furnishTown(tw, ['jewel', 'rune']);
      if (tw.name === 'Southmoor') addObj('npc', 'slayer', tw.slots.slayer[0], tw.slots.slayer[1]).deep = true;
      for (const o of G.objects.slice(first)) o.comp = comp[o.y * W + o.x] >= 0 ? comp[o.y * W + o.x] : o.comp;
      const x = tw.cx, y = tw.cy, i = towns.indexOf(tw);
      const lo = { id: G.objects.length, kind: 'lodestone', type: 'lodestone', x, y, depleted: false, respawnAt: 0, block: true, seed: (i * 0.618) % 1, comp: comp[y * W + x], town: tw.name };
      G.objects.push(lo); G.objAt[y * W + x] = lo; G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(lo);
      tw.lode = lo; G.LODESTONES.push(lo);
      for (const [tx, ty] of [[tw.cx - 3, tw.cy + 2], [tw.cx + 3, tw.cy + 2], [tw.cx - 3, tw.cy + 3], [tw.cx + 3, tw.cy + 3]]) {
        if (G.objAt[ty * W + tx] || tiles[ty * W + tx] !== T.PATH) continue;
        const t2 = { id: G.objects.length, kind: 'tradepost', type: 'tradepost', x: tx, y: ty, depleted: false, respawnAt: 0, block: true, seed: (i * 0.371) % 1, comp: comp[ty * W + tx], town: tw.name };
        G.objects.push(t2); G.objAt[ty * W + tx] = t2; G.chunkObjs[((ty / G.CH) | 0) * CWc + ((tx / G.CH) | 0)].push(t2);
        tw.tradepost = t2; break;
      }
    }
    for (const d of deepDocks) { const o = addObj('dock', 'dock', d.x, d.y); o.dock = d; }
    // mines: only the top metals here, better the further from Southmoor
    const TOP = ['glacite', 'umbrite', 'solarite', 'starmetal'];
    const deepMine = (mx, my) => {
      const from = G.objects.length, d = G.diffAt(mx, my);
      makeMine(mx, my, 0.8, true);
      const ore = TOP[Math.max(0, Math.min(TOP.length - 1, Math.round((d - 0.8) / 0.2 * (TOP.length - 1) + (R() - 0.5) * 1.6)))];
      const rocks = G.objects.slice(from).filter(o => o.kind === 'rock');
      rocks.forEach((o, k) => { if (k % 2 === 0) o.type = ore; else if (k % 4 === 1) o.type = 'coal'; });
      if (G.MINES.length && G.MINES[G.MINES.length - 1].x === mx) G.MINES[G.MINES.length - 1].ores = [...new Set(rocks.map(o => o.type))];
    };
    for (const tw of deepTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 22, 40, (x, y) => onDeep(x, y) && !inTown(x, y, 6) && get(x, y) !== T.PATH && farFromMines(x, y, 20));
      if (s1) deepMine(s1.x, s1.y);
    }
    for (let k = 0, made = 0; k < 8000 && made < 22; k++) {
      const x = ri(DX0 + 10, DX1 - 11), y = ri(DY0, HF - 11);
      if (!onDeep(x, y) || inTown(x, y, 14) || !farFromMines(x, y, 34)) continue;
      deepMine(x, y); made++;
    }
    for (const [rune, tn] of [['void', 'Duskcrown'], ['way', 'Palefrost'], ['storm', 'Glasshold'], ['growth', 'Gloamwick'], ['ember', 'Cinderhollow']]) {
      const tw = deepTowns.find(t => t.name === tn); if (!tw) continue;
      const s1 = findSpot(tw.cx, tw.cy, 24, 46, (x, y) => onDeep(x, y) && !inTown(x, y, 6) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (!s1) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (get(s1.x + dx, s1.y + dy) !== T.BRIDGE) set(s1.x + dx, s1.y + dy, T.FLOOR);
      addObj('altar', rune, s1.x, s1.y); G.ALTARS.push({ rune, x: s1.x, y: s1.y });
      let n = 0;
      for (let k = 0; k < 200 && n < 4; k++) {
        const x = s1.x + ri(-8, 8), y = s1.y + ri(-8, 8);
        if (Math.max(Math.abs(x - s1.x), Math.abs(y - s1.y)) < 4 || !onDeep(x, y) || !free3(x, y) || G.BLOCK_TILE[get(x, y)] || get(x, y) === T.PATH || get(x, y) === T.BRIDGE) continue;
        addObj('rock', 'aether', x, y); n++;
      }
    }
    for (const [c, tn] of [['ember', 'Cinderhollow'], ['blight', 'Duskcrown'], ['frost', 'Palefrost'], ['dune', 'Glasshold']]) {
      const tw = deepTowns.find(t => t.name === tn); if (!tw) continue;
      const s1 = findSpot(tw.cx, tw.cy, 18, 40, (x, y) => onDeep(x, y) && !inTown(x, y, 5) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (s1) { addObj('course', c, s1.x, s1.y); G.COURSE_SITES.push({ type: c, x: s1.x, y: s1.y }); }
    }
    for (const tw of deepTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 14, 30, (x, y) => onDeep(x, y) && !inTown(x, y, 3) && [0, 1, 2, 3].every(k => freeR(x + k * 2, y, 1) && get(x + k * 2, y) !== T.PATH && get(x + k * 2, y) !== T.BRIDGE));
      if (!s1) continue;
      for (let k = 0; k < 4; k++) { const o = addObj('patch', 'patch', s1.x + k * 2, s1.y); o.block = true; G.PATCHES.push(o); }
    }
    for (const type of ['salamander', 'voidmoth', 'stormhawk', 'starstag']) {
      const cr = G.CREATURES[type]; if (!cr) continue;
      const bios = (cr.biomes || '').split(' ');
      let made = 0;
      for (let k = 0; k < 20000 && made < 2; k++) {
        const x = ri(DX0 + 10, DX1 - 11), y = ri(DY0, HF - 11);
        if (!onDeep(x, y) || inTown(x, y, 12) || !bios.includes(biomeAt(x, y)) || !farFromMines(x, y, 12)) continue;
        if (G.HUNT_GROUNDS.some(g => Math.hypot(g.x - x, g.y - y) < 30)) continue;
        let n = 0;
        for (let t2 = 0; t2 < 80 && n < 5; t2++) {
          const hx = x + ri(-5, 5), hy = y + ri(-5, 5);
          if (!onDeep(hx, hy) || !free3(hx, hy) || G.BLOCK_TILE[get(hx, hy)] || get(hx, hy) === T.PATH || get(hx, hy) === T.BRIDGE) continue;
          addObj('hunt', type, hx, hy); n++;
        }
        if (n) { G.HUNT_GROUNDS.push({ type, x, y }); made++; }
      }
    }
    // trees and fishing
    { const firstTree = G.objects.length;
      for (let y = H; y < HF - 2; y++) for (let x = DX0; x < DX1; x++) treeAt(x, y);
      // everything here is elder-grade; groves of yew break it up
      for (const o of G.objects.slice(firstTree)) if (o.kind === 'tree' && fbm(o.x / 40, o.y / 40, 13, 2) < 0.46) o.type = 'yew'; }
    for (const tw of deepTowns) {
      const cands = [];
      for (let y = tw.cy - 45; y <= tw.cy + 45; y++) for (let x = tw.cx - 45; x <= tw.cx + 45; x++) if (inb(x, y) && shoreAt(x, y)) cands.push({ x, y, d: Math.hypot(x - tw.cx, y - tw.cy) });
      cands.sort((a, b) => a.d - b.d);
      let n = 0;
      for (const c of cands) { if (n >= 6) break; if (!spotOk(c.x, c.y)) continue; addObj('fish', spotType(tw.diff, n), c.x, c.y); n++; }
    }
    for (let k = 0, made = 0; k < 40000 && made < 40; k++) {
      const x = ri(DX0, DX1 - 5), y = ri(H + 4, HF - 5);
      if (!shoreAt(x, y) || !spotOk(x, y) || G.objects.some(o => o.kind === 'fish' && Math.hypot(o.x - x, o.y - y) < 18)) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => comp[(y + dy) * W + x + dx] === deepComp)) continue;
      addObj('fish', spotType(G.diffAt(Math.max(0, x - 1), y), made), x, y); made++;
    }
    // the Sunderlands' monsters
    const DEEP_MON = G.DEEP_MON || [];
    const pickDeep = (x, y, d) => {
      const bio = biomeAt(x, y);
      let c = DEEP_MON.filter(m => m[2].split(' ').includes(bio)); if (!c.length) c = DEEP_MON;
      const want = d - R() * 0.1;
      c = c.slice().sort((a, b) => Math.abs(a[1] - want) - Math.abs(b[1] - want));
      return (c.length > 1 && R() < 0.3 ? c[1] : c[0])[0];
    };
    const deepZone = (x, y, d) => {
      const w = 6 + ri(0, 3), h = 5 + ri(0, 2), box = [x - w, y - h, x + w, y + h];
      if (!boxFree(box) || inTown(x, y, w + 6) || !farFromMines(x, y, 10)) return false;
      let walk = 0;
      for (let yy = box[1]; yy <= box[3]; yy++) for (let xx = box[0]; xx <= box[2]; xx++) if (onDeep(xx, yy) && !G.BLOCK_TILE[get(xx, yy)]) walk++;
      if (walk < (box[2] - box[0] + 1) * (box[3] - box[1] + 1) * 0.55) return false;
      G.SPAWNS.push({ type: pickDeep(x, y, d), box, n: 5 + ri(0, 3), deep: true });
      return true;
    };
    if (DEEP_MON.length) {
      for (const tw of deepTowns) for (const d of [tw.diff - 0.04, tw.diff, tw.diff + 0.04]) {
        for (let k = 0; k < 80; k++) {
          const sp = findSpot(tw.cx, tw.cy, 22 + k * 0.4, 55 + k * 0.6, (x, y) => onDeep(x, y));
          if (sp && deepZone(sp.x, sp.y, d)) break;
        }
      }
      for (let k = 0, made = 0; k < 12000 && made < 40; k++) {
        const x = ri(DX0 + 10, DX1 - 11), y = ri(DY0, HF - 11);
        if (!onDeep(x, y) || inTown(x, y, 30)) continue;
        if (deepZone(x, y, G.diffAt(x, y))) made++;
      }
      for (const [type] of DEEP_MON) {   // every monster gets somewhere to live (quests and slayer tasks need them)
        if (G.SPAWNS.some(s => s.type === type)) continue;
        for (let k = 0; k < 4000; k++) {
          const x = ri(DX0 + 10, DX1 - 11), y = ri(DY0, HF - 11);
          if (!onDeep(x, y) || inTown(x, y, 30)) continue;
          const before = G.SPAWNS.length;
          if (deepZone(x, y, 0)) { G.SPAWNS[before].type = type; break; }
        }
      }
    }
    }   // end of the Sunderlands

    // =====================================================================================
    // The Rimewild: the northern continent. It lives in the rows after the Sunderlands
    // (y >= HF) and is drawn above the old kingdoms on the world map. Raised last with its
    // own random numbers, so nothing else in the world moves.
    // =====================================================================================
    if (HT > HF && NORTHK < EASTK) {
    R = G.mulberry(4401);
    const NX0 = 50, NX1 = 1580, NY0 = HF + 40;
    for (let y = HF; y < HT; y++) for (let x = NX0; x < NX1; x++) {
      let best = -9, bi = -1;
      for (let k = NORTHK; k < EASTK; k++) {
        const b = K[k], dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry;
        if (Math.abs(dx) > 1.6 || Math.abs(dy) > 1.6) continue;
        const v = 1 - Math.sqrt(dx * dx + dy * dy);
        if (v > best) { best = v; bi = k; }
      }
      if (bi < 0) continue;
      const i = y * W + x, n1 = fbm(x / 85, y / 85, 31, 4) - 0.5, n2 = fbm(x / 22, y / 22, 32, 3) - 0.5;
      const v = best + n1 * 0.42 + n2 * 0.26, edge = Math.min(y - NY0, HT - 1 - y, x - NX0, NX1 - 1 - x);
      elev[i] = v;
      if (v > 0.08 && edge > 6) { owner[i] = bi + 1; tiles[i] = T.GRASS; }
    }
    for (let y = HF; y < HT; y++) for (let x = NX0; x < NX1; x++) {
      const i = y * W + x; if (!owner[i]) continue;
      const bio = biomeAt(x, y), v = elev[i];
      const ridge = 1 - Math.abs(2 * fbm(x / 62, y / 62, 35, 4) - 1);
      if (ridge > MT[bio] && v > 0.3) { tiles[i] = T.MOUNTAIN; continue; }
      const lake = fbm(x / 38, y / 38, 37, 3);
      if (v > 0.22 && ((bio === 'temperate' && lake < 0.25) || (bio === 'swamp' && lake < 0.36) || (bio === 'snow' && lake < 0.2))) { tiles[i] = T.WATER; continue; }
      const f = fbm(x / 34, y / 34, 39, 4);
      let t;
      switch (bio) {
        case 'snow': t = f > 0.64 ? T.FOREST : T.SNOW; break;
        case 'blight': t = f > 0.62 ? T.ASH : T.BLIGHT; break;
        case 'swamp': t = f > 0.55 ? T.FOREST : T.SWAMP; break;
        case 'ash': t = f > 0.6 ? T.DIRT : T.ASH; break;
        default: t = f > (K[owner[i] - 1].id === 'npine' ? 0.48 : 0.56) ? T.FOREST : T.GRASS;
      }
      if (v < 0.15 && bio === 'temperate') t = T.SAND;
      tiles[i] = t;
    }
    river([[700, 1300], [690, 1390], [740, 1450]], 1);     // the Lumen
    river([[1080, 1370], [1120, 1430], [1180, 1490]], 1);  // the Mossrun
    // towns
    const northTowns = [];
    for (const [name, tx, ty] of NORTH_SITES) {
      let bx = tx, by = ty, bestScore = -1;
      for (let r = 0; r <= 30 && bestScore < 1; r += 3) for (let a = 0; a < 16; a++) {
        const cx = Math.round(tx + Math.cos(a / 16 * Math.PI * 2) * r), cy = Math.round(ty + Math.sin(a / 16 * Math.PI * 2) * r);
        let land = 0, tot = 0;
        for (let y = cy - 12; y <= cy + 12; y += 2) for (let x = cx - 14; x <= cx + 14; x += 2) { tot++; if (inb(x, y) && owner[y * W + x] && tiles[y * W + x] !== T.WATER) land++; }
        const sc = land / tot;
        if (sc > bestScore) { bestScore = sc; bx = cx; by = cy; }
        if (r === 0) break;
      }
      const tw = { name, cx: bx, cy: by, start: false, north: true, box: townBox(name, bx, by) };
      towns.push(tw); northTowns.push(tw);
    }
    // roads: a coarse A* of its own over the northern rows
    {
      const Y0 = HF, CH2 = Math.ceil((HT - HF) / S), cost = new Float32Array(CW * CH2), used = new Uint8Array(CW * CH2);
      for (let cy = 0; cy < CH2; cy++) for (let cx = 0; cx < CW; cx++) {
        let water = 0, mtn = 0;
        for (let y = Y0 + cy * S; y < Y0 + cy * S + S; y++) for (let x = cx * S; x < cx * S + S; x++) { const t = get(x, y); if (t === T.WATER) water++; else if (t === T.MOUNTAIN) mtn++; }
        cost[cy * CW + cx] = 1 + water * 0.9 + mtn * 2.2 + (Math.min(cx, cy, CW - 1 - cx, CH2 - 1 - cy) < 3 ? 99 : 0);
      }
      const path = (a, b) => {
        const n = CW * CH2, g = new Float32Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n);
        const s0 = a.y * CW + a.x, goal = b.y * CW + b.x, heap = [];
        const push = (f, v) => { heap.push([f, v]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
        g[s0] = 0; push(0, s0);
        while (heap.length) {
          const cur = pop()[1]; if (done[cur]) continue; done[cur] = 1;
          if (cur === goal) break;
          const cx = cur % CW, cy = (cur / CW) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= CW || ny >= CH2) continue;
            const ni = ny * CW + nx; if (done[ni]) continue;
            const c = (cost[ni] * (used[ni] ? 0.35 : 1)) * (dx && dy ? 1.41 : 1);
            if (g[cur] + c < g[ni]) { g[ni] = g[cur] + c; from[ni] = cur; push(g[ni] + Math.hypot(nx - b.x, ny - b.y) * 0.6, ni); }
          }
        }
        const out = []; for (let k = goal; k !== -1; k = from[k]) out.push(k);
        return out.reverse();
      };
      const ids = northTowns.map(t => towns.indexOf(t)), ie = [];
      for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) ie.push([Math.hypot(towns[ids[a]].cx - towns[ids[b]].cx, towns[ids[a]].cy - towns[ids[b]].cy), ids[a], ids[b]]);
      ie.sort((a, b) => a[0] - b[0]);
      const pr = {}; ids.forEach(i => { pr[i] = i; });
      const fd = i => pr[i] === i ? i : (pr[i] = fd(pr[i]));
      const pick = new Set();
      for (const [, i, j] of ie) if (fd(i) !== fd(j)) { pr[fd(i)] = fd(j); pick.add(i + ',' + j); }
      for (const i of ids) for (const [d, a, b] of ie.filter(e => e[1] === i || e[2] === i).slice(0, 2)) if (d < 300) pick.add(a + ',' + b);
      for (const key of pick) {
        const [i, j] = key.split(',').map(Number), a = towns[i], b = towns[j];
        const cells = path({ x: (a.cx / S) | 0, y: ((a.cy - Y0) / S) | 0 }, { x: (b.cx / S) | 0, y: ((b.cy - Y0) / S) | 0 });
        for (const c of cells) used[c] = 1;
        const pts = cells.map(c => [(c % CW) * S + 1, Y0 + ((c / CW) | 0) * S + 1]);
        for (let k = 1; k < pts.length - 1; k++) pts[k] = [(pts[k - 1][0] + pts[k][0] * 2 + pts[k + 1][0]) / 4, (pts[k - 1][1] + pts[k][1] * 2 + pts[k + 1][1]) / 4];
        for (let k = 0; k < pts.length - 1; k++) {
          const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
          for (let s2 = 0; s2 <= n; s2++) brush(Math.round(x0 + (x1 - x0) * s2 / n), Math.round(y0 + (y1 - y0) * s2 / n));
        }
        G.ROADS.push([i, j]);
      }
    }
    for (const tw of northTowns) layoutTown(tw, NORTHK + 1);
    computeComps();
    let northComp = comp[northTowns[0].spawn.y * W + northTowns[0].spawn.x];
    // docks face the open sea (joined to the bottom-left corner of the northern rows)
    const ocean3 = new Uint8Array(N);
    { const q = [(HT - 3) * W + 3]; ocean3[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % W;
        for (const n of [c - 1, c + 1, c - W, c + W]) { if (n < HF * W || n >= N || ocean3[n] || Math.abs((n % W) - cx) > 1) continue; if (tiles[n] === T.WATER && !owner[n]) { ocean3[n] = 1; q.push(n); } } } }
    const facesOcean3 = (x, y) => D4.some(([dx, dy]) => inb(x + dx * 6, y + dy * 6) && ocean3[(y + dy * 6) * W + x + dx * 6] && tryPier(x, y, dx, dy));
    for (const tw of northTowns) {
      const c = findCoast(tw.cx, tw.cy, 75, (x, y, i) => comp[i] === northComp && tiles[i] !== T.BRIDGE && !G.BLOCK_TILE[tiles[i]] && facesOcean3(x, y));
      if (c) tw.dock = buildDock(`${tw.name} docks`, c.x, c.y, c.dx, c.dy, { town: tw.name, north: true });
    }
    computeComps();
    northComp = comp[northTowns[0].spawn.y * W + northTowns[0].spawn.x];
    // sea routes: along the coast, and south off the edge of the map to the old kingdoms, Thalvaren and Eldrenn
    // (a ship sails to the top of the map and comes out at the bottom of the northern rows, which the map shows just above)
    const northDocks = G.DOCKS.filter(d => d.north);
    const southDocks = G.DOCKS.filter(d => !d.north && !d.deep && !d.island);
    const dispY = y => y >= HF ? y - HF : y + (HT - HF);
    const firstRoute4 = G.ROUTES.length;
    for (const d of northDocks) northDocks.filter(o => o !== d).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y)).slice(0, 2).forEach(o => link(d, o));
    if (G.seaPath) for (let k = G.ROUTES.length - 1; k >= firstRoute4; k--) {
      const r = G.ROUTES[k]; r.path = G.seaPath(G.DOCKS[r.a].sea, G.DOCKS[r.b].sea);
      if (!r.path) G.ROUTES.splice(k, 1); else r.req = Math.min(r.req, 55);
    }
    const seamWater = x => { for (let dx = 0; dx < 60; dx++) for (const s2 of [1, -1]) { const xx = x + dx * s2; if (xx > 2 && xx < W - 3 && tiles[2 * W + xx] === T.WATER && tiles[(HT - 3) * W + xx] === T.WATER) return xx; } return -1; };
    if (G.seaPath) for (const d of northDocks.slice().sort((a, b) => b.y - a.y).slice(0, 4)) {
      const near = southDocks.slice().sort((a, b) => Math.hypot(a.x - d.x, dispY(a.y) - dispY(d.y)) - Math.hypot(b.x - d.x, dispY(b.y) - dispY(d.y))).slice(0, 2);
      for (const o of near) {
        const sx = seamWater(Math.round((o.x + d.x) / 2)); if (sx < 0) continue;
        const p1 = G.seaPath(o.sea, { x: sx, y: 2 }), p2 = p1 && G.seaPath({ x: sx, y: HT - 3 }, d.sea);
        if (!p1 || !p2) continue;
        const dist = p1.length + p2.length;
        G.ROUTES.push({ a: o.id, b: d.id, dist, req: 50, fare: Math.min(600, Math.max(300, Math.round(dist * 1.5))), xp: Math.round(dist * 1.6), crossing: true, north: true, path: p1.concat(p2) });
      }
    }
    reachComps.clear(); reachComps.add(comp[G.SPAWN.y * W + G.SPAWN.x]);
    for (const d of G.DOCKS) reachComps.add(comp[d.land.y * W + d.land.x]);
    for (let i = 0; i < N; i++) reach[i] = comp[i] >= 0 && reachComps.has(comp[i]) ? 1 : 0;
    const onNorth = (x, y) => ok(x, y) && comp[y * W + x] === northComp;
    // town furniture, lodestones, trading posts, and the slayer master in Northwatch
    for (const tw of northTowns) {
      const first = G.objects.length;
      furnishTown(tw, ['herb', 'jewel']);
      if (tw.name === 'Northwatch') addObj('npc', 'slayer', tw.slots.slayer[0], tw.slots.slayer[1]).north = true;
      for (const o of G.objects.slice(first)) o.comp = comp[o.y * W + o.x] >= 0 ? comp[o.y * W + o.x] : o.comp;
      const x = tw.cx, y = tw.cy, i = towns.indexOf(tw);
      const lo = { id: G.objects.length, kind: 'lodestone', type: 'lodestone', x, y, depleted: false, respawnAt: 0, block: true, seed: (i * 0.618) % 1, comp: comp[y * W + x], town: tw.name };
      G.objects.push(lo); G.objAt[y * W + x] = lo; G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(lo);
      tw.lode = lo; G.LODESTONES.push(lo);
      for (const [tx, ty] of [[tw.cx - 3, tw.cy + 2], [tw.cx + 3, tw.cy + 2], [tw.cx - 3, tw.cy + 3], [tw.cx + 3, tw.cy + 3]]) {
        if (G.objAt[ty * W + tx] || tiles[ty * W + tx] !== T.PATH) continue;
        const t2 = { id: G.objects.length, kind: 'tradepost', type: 'tradepost', x: tx, y: ty, depleted: false, respawnAt: 0, block: true, seed: (i * 0.371) % 1, comp: comp[ty * W + tx], town: tw.name };
        G.objects.push(t2); G.objAt[ty * W + tx] = t2; G.chunkObjs[((ty / G.CH) | 0) * CWc + ((tx / G.CH) | 0)].push(t2);
        tw.tradepost = t2; break;
      }
    }
    for (const d of northDocks) { const o = addObj('dock', 'dock', d.x, d.y); o.dock = d; }
    // mines: high metals, better the further from Northwatch
    const TOPN = ['titanite', 'emberite', 'glacite', 'umbrite', 'solarite'].filter(t => G.ROCKS[t]);
    const northMine = (mx, my) => {
      const from = G.objects.length, d = G.diffAt(mx, my);
      makeMine(mx, my, 0.75, true);
      const ore = TOPN[Math.max(0, Math.min(TOPN.length - 1, Math.round((d - 0.6) / 0.37 * (TOPN.length - 1) + (R() - 0.5) * 1.6)))];
      const rocks = G.objects.slice(from).filter(o => o.kind === 'rock');
      const low = TOPN[Math.max(0, TOPN.indexOf(ore) - 1)];
      rocks.forEach((o, k) => { if (k % 2 === 0) o.type = ore; else if (k % 4 === 1) o.type = 'coal'; else o.type = low; });
      if (G.MINES.length && G.MINES[G.MINES.length - 1].x === mx) G.MINES[G.MINES.length - 1].ores = [...new Set(rocks.map(o => o.type))];
    };
    for (const tw of northTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 22, 40, (x, y) => onNorth(x, y) && !inTown(x, y, 6) && get(x, y) !== T.PATH && farFromMines(x, y, 20));
      if (s1) northMine(s1.x, s1.y);
    }
    for (let k = 0, made = 0; k < 8000 && made < 20; k++) {
      const x = ri(NX0 + 10, NX1 - 11), y = ri(NY0, HT - 11);
      if (!onNorth(x, y) || inTown(x, y, 14) || !farFromMines(x, y, 34)) continue;
      northMine(x, y); made++;
    }
    for (const [rune, tn] of [['storm', 'Hoarspire'], ['way', 'Rimehold'], ['ember', 'Kilnmouth'], ['growth', 'Mossmere'], ['void', 'Witherstead']]) {
      const tw = northTowns.find(t => t.name === tn); if (!tw) continue;
      const s1 = findSpot(tw.cx, tw.cy, 24, 46, (x, y) => onNorth(x, y) && !inTown(x, y, 6) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (!s1) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (get(s1.x + dx, s1.y + dy) !== T.BRIDGE) set(s1.x + dx, s1.y + dy, T.FLOOR);
      addObj('altar', rune, s1.x, s1.y); G.ALTARS.push({ rune, x: s1.x, y: s1.y });
      let n = 0;
      for (let k = 0; k < 200 && n < 4; k++) {
        const x = s1.x + ri(-8, 8), y = s1.y + ri(-8, 8);
        if (Math.max(Math.abs(x - s1.x), Math.abs(y - s1.y)) < 4 || !onNorth(x, y) || !free3(x, y) || G.BLOCK_TILE[get(x, y)] || get(x, y) === T.PATH || get(x, y) === T.BRIDGE) continue;
        addObj('rock', 'aether', x, y); n++;
      }
    }
    for (const [c, tn] of [['frost', 'Hoarspire'], ['ember', 'Kilnmouth'], ['blight', 'Witherstead'], ['river', 'Pinecrest'], ['meadow', 'Lumenfall']]) {
      const tw = northTowns.find(t => t.name === tn); if (!tw || !G.COURSES[c]) continue;
      const s1 = findSpot(tw.cx, tw.cy, 18, 40, (x, y) => onNorth(x, y) && !inTown(x, y, 5) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (s1) { addObj('course', c, s1.x, s1.y); G.COURSE_SITES.push({ type: c, x: s1.x, y: s1.y }); }
    }
    for (const tw of northTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 14, 30, (x, y) => onNorth(x, y) && !inTown(x, y, 3) && [0, 1, 2, 3].every(k => freeR(x + k * 2, y, 1) && get(x + k * 2, y) !== T.PATH && get(x + k * 2, y) !== T.BRIDGE));
      if (!s1) continue;
      for (let k = 0; k < 4; k++) { const o = addObj('patch', 'patch', s1.x + k * 2, s1.y); o.block = true; G.PATCHES.push(o); }
    }
    for (const type of ['frostowl', 'embernewt', 'voidmoth', 'stormhawk', 'starstag']) {
      const cr = G.CREATURES[type]; if (!cr) continue;
      const bios = (cr.biomes || '').split(' ');
      let made = 0;
      for (let k = 0; k < 20000 && made < 2; k++) {
        const x = ri(NX0 + 10, NX1 - 11), y = ri(NY0, HT - 11);
        if (!onNorth(x, y) || inTown(x, y, 12) || !bios.includes(biomeAt(x, y)) || !farFromMines(x, y, 12)) continue;
        if (G.HUNT_GROUNDS.some(g => Math.hypot(g.x - x, g.y - y) < 30)) continue;
        let n = 0;
        for (let t2 = 0; t2 < 80 && n < 5; t2++) {
          const hx = x + ri(-5, 5), hy = y + ri(-5, 5);
          if (!onNorth(hx, hy) || !free3(hx, hy) || G.BLOCK_TILE[get(hx, hy)] || get(hx, hy) === T.PATH || get(hx, hy) === T.BRIDGE) continue;
          addObj('hunt', type, hx, hy); n++;
        }
        if (n) { G.HUNT_GROUNDS.push({ type, x, y }); made++; }
      }
    }
    // trees: maple near Northwatch, yew further out, elder in the far wilds; pines on the snow
    { const firstTree = G.objects.length;
      for (let y = HF; y < HT - 2; y++) for (let x = NX0; x < NX1; x++) treeAt(x, y);
      for (const o of G.objects.slice(firstTree)) if (o.kind === 'tree') {
        const td = G.diffAt(o.x, o.y) + (fbm(o.x / 40, o.y / 40, 43, 2) - 0.5) * 0.3;
        o.type = td < 0.68 ? 'maple' : td < 0.84 ? 'yew' : 'elder';
        if (tiles[o.y * W + o.x] === T.SNOW && fbm(o.x / 30, o.y / 30, 44, 2) < 0.45) o.type = 'pine';
      } }
    for (const tw of northTowns) {
      const cands = [];
      for (let y = tw.cy - 45; y <= tw.cy + 45; y++) for (let x = tw.cx - 45; x <= tw.cx + 45; x++) if (inb(x, y) && shoreAt(x, y)) cands.push({ x, y, d: Math.hypot(x - tw.cx, y - tw.cy) });
      cands.sort((a, b) => a.d - b.d);
      let n = 0;
      for (const c of cands) { if (n >= 6) break; if (!spotOk(c.x, c.y)) continue; addObj('fish', spotType(tw.diff, n), c.x, c.y); n++; }
    }
    for (let k = 0, made = 0; k < 40000 && made < 36; k++) {
      const x = ri(NX0, NX1 - 5), y = ri(HF + 4, HT - 5);
      if (!shoreAt(x, y) || !spotOk(x, y) || G.objects.some(o => o.kind === 'fish' && Math.hypot(o.x - x, o.y - y) < 18)) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => comp[(y + dy) * W + x + dx] === northComp)) continue;
      addObj('fish', spotType(G.diffAt(Math.max(0, x - 1), y), made), x, y); made++;
    }
    // the Rimewild's monsters
    const NORTH_MON = G.NORTH_MON || [];
    const pickNorth = (x, y, d) => {
      const bio = biomeAt(x, y);
      let c = NORTH_MON.filter(m => m[2].split(' ').includes(bio)); if (!c.length) c = NORTH_MON;
      const want = d - R() * 0.1;
      c = c.slice().sort((a, b) => Math.abs(a[1] - want) - Math.abs(b[1] - want));
      return (c.length > 1 && R() < 0.3 ? c[1] : c[0])[0];
    };
    const northZone = (x, y, d) => {
      const w = 6 + ri(0, 3), h = 5 + ri(0, 2), box = [x - w, y - h, x + w, y + h];
      if (!boxFree(box) || inTown(x, y, w + 6) || !farFromMines(x, y, 10)) return false;
      let walk = 0;
      for (let yy = box[1]; yy <= box[3]; yy++) for (let xx = box[0]; xx <= box[2]; xx++) if (onNorth(xx, yy) && !G.BLOCK_TILE[get(xx, yy)]) walk++;
      if (walk < (box[2] - box[0] + 1) * (box[3] - box[1] + 1) * 0.55) return false;
      G.SPAWNS.push({ type: pickNorth(x, y, d), box, n: 5 + ri(0, 3), north: true });
      return true;
    };
    if (NORTH_MON.length) {
      for (const tw of northTowns) for (const d of [tw.diff - 0.04, tw.diff, tw.diff + 0.04]) {
        for (let k = 0; k < 80; k++) {
          const sp = findSpot(tw.cx, tw.cy, 22 + k * 0.4, 55 + k * 0.6, (x, y) => onNorth(x, y));
          if (sp && northZone(sp.x, sp.y, d)) break;
        }
      }
      for (let k = 0, made = 0; k < 12000 && made < 36; k++) {
        const x = ri(NX0 + 10, NX1 - 11), y = ri(NY0, HT - 11);
        if (!onNorth(x, y) || inTown(x, y, 30)) continue;
        if (northZone(x, y, G.diffAt(x, y))) made++;
      }
      for (const [type] of NORTH_MON) {   // every monster gets a few places to live (at least 4)
        for (let k = 0; k < 6000 && G.SPAWNS.filter(s => s.type === type).length < 4; k++) {
          const x = ri(NX0 + 10, NX1 - 11), y = ri(NY0, HT - 11);
          if (!onNorth(x, y) || inTown(x, y, 30)) continue;
          const before = G.SPAWNS.length;
          const want = (G.NORTH_MON.find(m => m[0] === type)[2] || '').split(' ');
          if (k < 5000 && !want.includes(biomeAt(x, y))) continue;   // in its own kind of land if at all possible
          if (northZone(x, y, 0)) G.SPAWNS[before].type = type;
        }
      }
    }
    }   // end of the Rimewild

    // =====================================================================================
    // The Solmarch: the sunrise lands east of Eldrenn, in the columns the map was widened by.
    // Raised last with its own random numbers, so nothing west of W2 moves.
    // =====================================================================================
    if (W > W2 && EASTK < WESTK) {
    R = G.mulberry(7717);
    const EX0 = W2 + 50, EX1 = WE - 12, EY0 = 30, EY1 = HF - 30;
    for (let y = EY0; y < EY1; y++) for (let x = EX0; x < EX1; x++) {
      let best = -9, bi = -1;
      for (let k = EASTK; k < WESTK; k++) {
        const b = K[k], dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry;
        if (Math.abs(dx) > 1.6 || Math.abs(dy) > 1.6) continue;
        const v = 1 - Math.sqrt(dx * dx + dy * dy);
        if (v > best) { best = v; bi = k; }
      }
      if (bi < 0) continue;
      const i = y * W + x, n1 = fbm(x / 85, y / 85, 51, 4) - 0.5, n2 = fbm(x / 22, y / 22, 52, 3) - 0.5;
      const v = best + n1 * 0.42 + n2 * 0.26, edge = Math.min(y - EY0, EY1 - 1 - y, x - EX0, EX1 - 1 - x);
      elev[i] = v;
      if (v > 0.08 && edge > 6) { owner[i] = bi + 1; tiles[i] = T.GRASS; }
    }
    for (let y = EY0; y < EY1; y++) for (let x = EX0; x < EX1; x++) {
      const i = y * W + x; if (!owner[i]) continue;
      const bio = biomeAt(x, y), v = elev[i];
      const ridge = 1 - Math.abs(2 * fbm(x / 62, y / 62, 55, 4) - 1);
      if (ridge > MT[bio] && v > 0.3) { tiles[i] = T.MOUNTAIN; continue; }
      const lake = fbm(x / 38, y / 38, 57, 3);
      if (v > 0.22 && ((bio === 'temperate' && lake < 0.24) || (bio === 'swamp' && lake < 0.36) || (bio === 'jungle' && lake < 0.24))) { tiles[i] = T.WATER; continue; }
      const f = fbm(x / 34, y / 34, 59, 4);
      let t;
      switch (bio) {
        case 'snow': t = f > 0.64 ? T.FOREST : T.SNOW; break;
        case 'swamp': t = f > 0.55 ? T.FOREST : T.SWAMP; break;
        case 'desert': t = f > 0.7 ? T.DIRT : T.DESERT; break;
        case 'ash': t = f > 0.6 ? T.DIRT : T.ASH; break;
        case 'jungle': t = f > 0.36 ? T.JUNGLE : T.GRASS; break;
        default: t = f > 0.6 ? T.FOREST : T.GRASS;
      }
      if (v < 0.15 && (bio === 'temperate' || bio === 'jungle')) t = T.SAND;
      tiles[i] = t;
    }
    river([[2700, 250], [2685, 330], [2660, 400]], 1);   // the Goldrun (ends in the grass, so the steppe stays one piece)
    river([[2780, 760], [2840, 830], [2880, 960]], 1);                 // the Reedwater
    // towns
    const eastTowns = [];
    for (const [name, tx, ty] of EAST_SITES) {
      let bx = tx, by = ty, bestScore = -1;
      for (let r = 0; r <= 30 && bestScore < 1; r += 3) for (let a = 0; a < 16; a++) {
        const cx = Math.round(tx + Math.cos(a / 16 * Math.PI * 2) * r), cy = Math.round(ty + Math.sin(a / 16 * Math.PI * 2) * r);
        let land = 0, tot = 0;
        for (let y = cy - 12; y <= cy + 12; y += 2) for (let x = cx - 14; x <= cx + 14; x += 2) { tot++; if (inb(x, y) && owner[y * W + x] && tiles[y * W + x] !== T.WATER) land++; }
        const sc = land / tot;
        if (sc > bestScore) { bestScore = sc; bx = cx; by = cy; }
        if (r === 0) break;
      }
      const tw = { name, cx: bx, cy: by, start: false, east: true, box: townBox(name, bx, by) };
      towns.push(tw); eastTowns.push(tw);
    }
    // roads: a coarse A* of its own over the new columns
    {
      const X0 = W2, CWE = Math.ceil((WE - W2) / S), CHE = Math.ceil(HF / S), cost = new Float32Array(CWE * CHE), used = new Uint8Array(CWE * CHE);
      for (let cy = 0; cy < CHE; cy++) for (let cx = 0; cx < CWE; cx++) {
        let water = 0, mtn = 0;
        for (let y = cy * S; y < cy * S + S; y++) for (let x = X0 + cx * S; x < X0 + cx * S + S; x++) { const t = get(x, y); if (t === T.WATER) water++; else if (t === T.MOUNTAIN) mtn++; }
        cost[cy * CWE + cx] = 1 + water * 0.9 + mtn * 2.2 + (Math.min(cx, cy, CWE - 1 - cx, CHE - 1 - cy) < 3 ? 99 : 0);
      }
      const path = (a, b) => {
        const n = CWE * CHE, g = new Float32Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n);
        const s0 = a.y * CWE + a.x, goal = b.y * CWE + b.x, heap = [];
        const push = (f, v) => { heap.push([f, v]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
        g[s0] = 0; push(0, s0);
        while (heap.length) {
          const cur = pop()[1]; if (done[cur]) continue; done[cur] = 1;
          if (cur === goal) break;
          const cx = cur % CWE, cy = (cur / CWE) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= CWE || ny >= CHE) continue;
            const ni = ny * CWE + nx; if (done[ni]) continue;
            const c = (cost[ni] * (used[ni] ? 0.35 : 1)) * (dx && dy ? 1.41 : 1);
            if (g[cur] + c < g[ni]) { g[ni] = g[cur] + c; from[ni] = cur; push(g[ni] + Math.hypot(nx - b.x, ny - b.y) * 0.6, ni); }
          }
        }
        const out = []; for (let k = goal; k !== -1; k = from[k]) out.push(k);
        return out.reverse();
      };
      const ids = eastTowns.map(t => towns.indexOf(t)), ie = [];
      for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) ie.push([Math.hypot(towns[ids[a]].cx - towns[ids[b]].cx, towns[ids[a]].cy - towns[ids[b]].cy), ids[a], ids[b]]);
      ie.sort((a, b) => a[0] - b[0]);
      const pr = {}; ids.forEach(i => { pr[i] = i; });
      const fd = i => pr[i] === i ? i : (pr[i] = fd(pr[i]));
      const pick = new Set();
      for (const [, i, j] of ie) if (fd(i) !== fd(j)) { pr[fd(i)] = fd(j); pick.add(i + ',' + j); }
      for (const i of ids) for (const [d, a, b] of ie.filter(e => e[1] === i || e[2] === i).slice(0, 2)) if (d < 420) pick.add(a + ',' + b);
      for (const key of pick) {
        const [i, j] = key.split(',').map(Number), a = towns[i], b = towns[j];
        const cells = path({ x: ((a.cx - X0) / S) | 0, y: (a.cy / S) | 0 }, { x: ((b.cx - X0) / S) | 0, y: (b.cy / S) | 0 });
        for (const c of cells) used[c] = 1;
        const pts = cells.map(c => [X0 + (c % CWE) * S + 1, ((c / CWE) | 0) * S + 1]);
        for (let k = 1; k < pts.length - 1; k++) pts[k] = [(pts[k - 1][0] + pts[k][0] * 2 + pts[k + 1][0]) / 4, (pts[k - 1][1] + pts[k][1] * 2 + pts[k + 1][1]) / 4];
        for (let k = 0; k < pts.length - 1; k++) {
          const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
          for (let s2 = 0; s2 <= n; s2++) brush(Math.round(x0 + (x1 - x0) * s2 / n), Math.round(y0 + (y1 - y0) * s2 / n));
        }
        G.ROADS.push([i, j]);
      }
    }
    for (const tw of eastTowns) layoutTown(tw, EASTK + 1);
    computeComps();
    let eastComp = comp[eastTowns[0].spawn.y * W + eastTowns[0].spawn.x];
    // docks face the open sea (joined to the map's top-right corner)
    const ocean4 = new Uint8Array(N);
    { const q = [3 * W + WE - 3]; ocean4[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % W;
        for (const n of [c - 1, c + 1, c - W, c + W]) { if (n < 0 || n >= HF * W || ocean4[n] || Math.abs((n % W) - cx) > 1 || (n % W) < W2 - 120 || (n % W) >= WE) continue; if (tiles[n] === T.WATER && !owner[n]) { ocean4[n] = 1; q.push(n); } } } }
    const facesOcean4 = (x, y) => D4.some(([dx, dy]) => inb(x + dx * 6, y + dy * 6) && ocean4[(y + dy * 6) * W + x + dx * 6] && tryPier(x, y, dx, dy));
    for (const tw of eastTowns) {
      const c = findCoast(tw.cx, tw.cy, 75, (x, y, i) => comp[i] === eastComp && tiles[i] !== T.BRIDGE && !G.BLOCK_TILE[tiles[i]] && facesOcean4(x, y));
      if (c) tw.dock = buildDock(`${tw.name} docks`, c.x, c.y, c.dx, c.dy, { town: tw.name, east: true });
    }
    computeComps();
    eastComp = comp[eastTowns[0].spawn.y * W + eastTowns[0].spawn.x];
    // sea routes: along the coast, and west across the Dawnward Sea to Eldrenn
    const eastDocks = G.DOCKS.filter(d => d.east), realmDocks = G.DOCKS.filter(d => d.realm || (d.town && towns.find(t => t.name === d.town && t.realm)));
    const nearE = (d, list, n) => list.filter(o => o !== d).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y)).slice(0, n);
    const firstRoute5 = G.ROUTES.length;
    for (const d of eastDocks) nearE(d, eastDocks, 2).forEach(o => link(d, o));
    for (const d of eastDocks.slice().sort((a, b) => a.x - b.x).slice(0, 3)) nearE(d, realmDocks, 2).forEach(o => link(d, o));
    if (G.seaPath) for (let k = G.ROUTES.length - 1; k >= firstRoute5; k--) {
      const r = G.ROUTES[k]; r.path = G.seaPath(G.DOCKS[r.a].sea, G.DOCKS[r.b].sea);
      if (!r.path) { G.ROUTES.splice(k, 1); continue; }
      const a = G.DOCKS[r.a], b = G.DOCKS[r.b];
      if (a.east && b.east) r.req = Math.min(r.req, 45);
      else { r.req = 40; r.crossing = true; r.fare = Math.min(Math.max(r.fare, 150), 400); }
    }
    reachComps.clear(); reachComps.add(comp[G.SPAWN.y * W + G.SPAWN.x]);
    for (const d of G.DOCKS) reachComps.add(comp[d.land.y * W + d.land.x]);
    for (let i = 0; i < N; i++) reach[i] = comp[i] >= 0 && reachComps.has(comp[i]) ? 1 : 0;
    const onEast = (x, y) => ok(x, y) && comp[y * W + x] === eastComp;
    // town furniture, lodestones, trading posts, and the slayer master in Dawnport
    for (const tw of eastTowns) {
      const first = G.objects.length;
      furnishTown(tw, ['fur', 'herb']);
      if (tw.name === 'Dawnport') addObj('npc', 'slayer', tw.slots.slayer[0], tw.slots.slayer[1]).east = true;
      for (const o of G.objects.slice(first)) o.comp = comp[o.y * W + o.x] >= 0 ? comp[o.y * W + o.x] : o.comp;
      const x = tw.cx, y = tw.cy, i = towns.indexOf(tw);
      const lo = { id: G.objects.length, kind: 'lodestone', type: 'lodestone', x, y, depleted: false, respawnAt: 0, block: true, seed: (i * 0.618) % 1, comp: comp[y * W + x], town: tw.name };
      G.objects.push(lo); G.objAt[y * W + x] = lo; G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(lo);
      tw.lode = lo; G.LODESTONES.push(lo);
      for (const [tx, ty] of [[tw.cx - 3, tw.cy + 2], [tw.cx + 3, tw.cy + 2], [tw.cx - 3, tw.cy + 3], [tw.cx + 3, tw.cy + 3]]) {
        if (G.objAt[ty * W + tx] || tiles[ty * W + tx] !== T.PATH) continue;
        const t2 = { id: G.objects.length, kind: 'tradepost', type: 'tradepost', x: tx, y: ty, depleted: false, respawnAt: 0, block: true, seed: (i * 0.371) % 1, comp: comp[ty * W + tx], town: tw.name };
        G.objects.push(t2); G.objAt[ty * W + tx] = t2; G.chunkObjs[((ty / G.CH) | 0) * CWc + ((tx / G.CH) | 0)].push(t2);
        tw.tradepost = t2; break;
      }
    }
    for (const d of eastDocks) { const o = addObj('dock', 'dock', d.x, d.y); o.dock = d; }
    // mines: cobalt near Dawnport, up to glacite in the far peaks
    const TOPE = ['cobalt', 'titanite', 'emberite', 'glacite'].filter(t => G.ROCKS[t]);
    const eastMine = (mx, my) => {
      const from = G.objects.length, d = G.diffAt(mx, my);
      makeMine(mx, my, 0.6, true);
      const ore = TOPE[Math.max(0, Math.min(TOPE.length - 1, Math.round((d - 0.45) / 0.39 * (TOPE.length - 1) + (R() - 0.5) * 1.6)))];
      const low = TOPE[Math.max(0, TOPE.indexOf(ore) - 1)];
      const rocks = G.objects.slice(from).filter(o => o.kind === 'rock');
      rocks.forEach((o, k) => { if (k % 2 === 0) o.type = ore; else if (k % 4 === 1) o.type = 'coal'; else if (ore !== 'cobalt') o.type = low; });
      if (G.MINES.length && G.MINES[G.MINES.length - 1].x === mx) G.MINES[G.MINES.length - 1].ores = [...new Set(rocks.map(o => o.type))];
    };
    for (const tw of eastTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 22, 40, (x, y) => onEast(x, y) && !inTown(x, y, 6) && get(x, y) !== T.PATH && farFromMines(x, y, 20));
      if (s1) eastMine(s1.x, s1.y);
    }
    for (let k = 0, made = 0; k < 8000 && made < 18; k++) {
      const x = ri(EX0 + 10, EX1 - 11), y = ri(EY0 + 10, EY1 - 11);
      if (!onEast(x, y) || inTown(x, y, 14) || !farFromMines(x, y, 34)) continue;
      eastMine(x, y); made++;
    }
    for (const [rune, tn] of [['tide', 'Tidewatch'], ['stone', 'Amberfall'], ['ember', 'Ashkettle'], ['storm', 'Sunspire'], ['growth', 'Reedholm']]) {
      const tw = eastTowns.find(t => t.name === tn); if (!tw) continue;
      const s1 = findSpot(tw.cx, tw.cy, 24, 46, (x, y) => onEast(x, y) && !inTown(x, y, 6) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (!s1) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (get(s1.x + dx, s1.y + dy) !== T.BRIDGE) set(s1.x + dx, s1.y + dy, T.FLOOR);
      addObj('altar', rune, s1.x, s1.y); G.ALTARS.push({ rune, x: s1.x, y: s1.y });
      let n = 0;
      for (let k = 0; k < 200 && n < 4; k++) {
        const x = s1.x + ri(-8, 8), y = s1.y + ri(-8, 8);
        if (Math.max(Math.abs(x - s1.x), Math.abs(y - s1.y)) < 4 || !onEast(x, y) || !free3(x, y) || G.BLOCK_TILE[get(x, y)] || get(x, y) === T.PATH || get(x, y) === T.BRIDGE) continue;
        addObj('rock', 'aether', x, y); n++;
      }
    }
    for (const [c, tn] of [['dune', 'Saffra'], ['meadow', 'Goldmere'], ['river', 'Tidewatch'], ['ember', 'Ashkettle'], ['frost', 'Sunspire']]) {
      const tw = eastTowns.find(t => t.name === tn); if (!tw || !G.COURSES[c]) continue;
      const s1 = findSpot(tw.cx, tw.cy, 18, 40, (x, y) => onEast(x, y) && !inTown(x, y, 5) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (s1) { addObj('course', c, s1.x, s1.y); G.COURSE_SITES.push({ type: c, x: s1.x, y: s1.y }); }
    }
    for (const tw of eastTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 14, 30, (x, y) => onEast(x, y) && !inTown(x, y, 3) && [0, 1, 2, 3].every(k => freeR(x + k * 2, y, 1) && get(x + k * 2, y) !== T.PATH && get(x + k * 2, y) !== T.BRIDGE));
      if (!s1) continue;
      for (let k = 0; k < 4; k++) { const o = addObj('patch', 'patch', s1.x + k * 2, s1.y); o.block = true; G.PATCHES.push(o); }
    }
    for (const type of ['fox', 'sandlizard', 'salamander', 'embernewt', 'frostowl', 'stormhawk']) {
      const cr = G.CREATURES[type]; if (!cr) continue;
      const bios = (cr.biomes || '').split(' ');
      let made = 0;
      for (let k = 0; k < 20000 && made < 2; k++) {
        const x = ri(EX0 + 10, EX1 - 11), y = ri(EY0 + 10, EY1 - 11);
        if (!onEast(x, y) || inTown(x, y, 12) || !bios.includes(biomeAt(x, y)) || !farFromMines(x, y, 12)) continue;
        if (G.HUNT_GROUNDS.some(g => Math.hypot(g.x - x, g.y - y) < 30)) continue;
        let n = 0;
        for (let t2 = 0; t2 < 80 && n < 5; t2++) {
          const hx = x + ri(-5, 5), hy = y + ri(-5, 5);
          if (!onEast(hx, hy) || !free3(hx, hy) || G.BLOCK_TILE[get(hx, hy)] || get(hx, hy) === T.PATH || get(hx, hy) === T.BRIDGE) continue;
          addObj('hunt', type, hx, hy); n++;
        }
        if (n) { G.HUNT_GROUNDS.push({ type, x, y }); made++; }
      }
    }
    // trees: maple and willow near Dawnport, yew further in, elder on the far side; pines on the peaks
    { const firstTree = G.objects.length;
      for (let y = EY0; y < EY1; y++) for (let x = EX0; x < EX1; x++) treeAt(x, y);
      for (const o of G.objects.slice(firstTree)) if (o.kind === 'tree') {
        const td = G.diffAt(o.x, o.y) + (fbm(o.x / 40, o.y / 40, 63, 2) - 0.5) * 0.3;
        o.type = td < 0.55 ? (nearWater(o.x, o.y) ? 'willow' : 'maple') : td < 0.7 ? 'yew' : 'elder';
        if (tiles[o.y * W + o.x] === T.SNOW && fbm(o.x / 30, o.y / 30, 64, 2) < 0.5) o.type = 'pine';
      } }
    for (const tw of eastTowns) {
      const cands = [];
      for (let y = tw.cy - 45; y <= tw.cy + 45; y++) for (let x = tw.cx - 45; x <= tw.cx + 45; x++) if (inb(x, y) && shoreAt(x, y)) cands.push({ x, y, d: Math.hypot(x - tw.cx, y - tw.cy) });
      cands.sort((a, b) => a.d - b.d);
      let n = 0;
      for (const c of cands) { if (n >= 6) break; if (!spotOk(c.x, c.y)) continue; addObj('fish', spotType(tw.diff, n), c.x, c.y); n++; }
    }
    for (let k = 0, made = 0; k < 40000 && made < 36; k++) {
      const x = ri(EX0, EX1 - 5), y = ri(EY0 + 4, EY1 - 5);
      if (!shoreAt(x, y) || !spotOk(x, y) || G.objects.some(o => o.kind === 'fish' && Math.hypot(o.x - x, o.y - y) < 18)) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => comp[(y + dy) * W + x + dx] === eastComp)) continue;
      addObj('fish', spotType(G.diffAt(Math.max(0, x - 1), y), made), x, y); made++;
    }
    // the Solmarch's monsters
    const EAST_MON = G.EAST_MON || [];
    const pickEast = (x, y, d) => {
      const bio = biomeAt(x, y);
      let c = EAST_MON.filter(m => m[2].split(' ').includes(bio)); if (!c.length) c = EAST_MON;
      const want = d - R() * 0.1;
      c = c.slice().sort((a, b) => Math.abs(a[1] - want) - Math.abs(b[1] - want));
      return (c.length > 1 && R() < 0.3 ? c[1] : c[0])[0];
    };
    const eastZone = (x, y, d) => {
      const w = 6 + ri(0, 3), h = 5 + ri(0, 2), box = [x - w, y - h, x + w, y + h];
      if (!boxFree(box) || inTown(x, y, w + 6) || !farFromMines(x, y, 10)) return false;
      let walk = 0;
      for (let yy = box[1]; yy <= box[3]; yy++) for (let xx = box[0]; xx <= box[2]; xx++) if (onEast(xx, yy) && !G.BLOCK_TILE[get(xx, yy)]) walk++;
      if (walk < (box[2] - box[0] + 1) * (box[3] - box[1] + 1) * 0.55) return false;
      G.SPAWNS.push({ type: pickEast(x, y, d), box, n: 5 + ri(0, 3), east: true });
      return true;
    };
    if (EAST_MON.length) {
      for (const tw of eastTowns) for (const d of [tw.diff - 0.04, tw.diff, tw.diff + 0.04]) {
        for (let k = 0; k < 80; k++) {
          const sp = findSpot(tw.cx, tw.cy, 22 + k * 0.4, 55 + k * 0.6, (x, y) => onEast(x, y));
          if (sp && eastZone(sp.x, sp.y, d)) break;
        }
      }
      for (let k = 0, made = 0; k < 12000 && made < 36; k++) {
        const x = ri(EX0 + 10, EX1 - 11), y = ri(EY0 + 10, EY1 - 11);
        if (!onEast(x, y) || inTown(x, y, 30)) continue;
        if (eastZone(x, y, G.diffAt(x, y))) made++;
      }
      for (const [type, , bios] of EAST_MON) {   // every monster gets a few places to live (at least 4), in its own kind of land if possible
        const want = bios.split(' ');
        for (let k = 0; k < 6000 && G.SPAWNS.filter(s => s.type === type).length < 4; k++) {
          const x = ri(EX0 + 10, EX1 - 11), y = ri(EY0 + 10, EY1 - 11);
          if (!onEast(x, y) || inTown(x, y, 30)) continue;
          if (k < 5000 && !want.includes(biomeAt(x, y))) continue;
          const before = G.SPAWNS.length;
          if (eastZone(x, y, 0)) G.SPAWNS[before].type = type;
        }
      }
    }
    }   // end of the Solmarch

    // =====================================================================================
    // The Farrowmark: the low-to-middle lands across the western sea. Stored in the columns
    // after the Solmarch (x >= W3) but shown west of the old kingdoms on the world map (see
    // G.dX); ships reach it by sailing off the left edge of the map. Raised last with its own
    // random numbers, so nothing else in the world moves.
    // =====================================================================================
    if (W > W3 && WESTK < K.length) {
    R = G.mulberry(9901);
    const WX0 = W3 + 40, WX1 = W - 40, WY0 = 30, WY1 = HF - 30;
    for (let y = WY0; y < WY1; y++) for (let x = WX0; x < WX1; x++) {
      let best = -9, bi = -1;
      for (let k = WESTK; k < K.length; k++) {
        const b = K[k], dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry;
        if (Math.abs(dx) > 1.6 || Math.abs(dy) > 1.6) continue;
        const v = 1 - Math.sqrt(dx * dx + dy * dy);
        if (v > best) { best = v; bi = k; }
      }
      if (bi < 0) continue;
      const i = y * W + x, n1 = fbm(x / 85, y / 85, 71, 4) - 0.5, n2 = fbm(x / 22, y / 22, 72, 3) - 0.5;
      const v = best + n1 * 0.42 + n2 * 0.26, edge = Math.min(y - WY0, WY1 - 1 - y, x - WX0, WX1 - 1 - x);
      elev[i] = v;
      if (v > 0.08 && edge > 6) { owner[i] = bi + 1; tiles[i] = T.GRASS; }
    }
    for (let y = WY0; y < WY1; y++) for (let x = WX0; x < WX1; x++) {
      const i = y * W + x; if (!owner[i]) continue;
      const bio = biomeAt(x, y), v = elev[i];
      const ridge = 1 - Math.abs(2 * fbm(x / 62, y / 62, 75, 4) - 1);
      if (ridge > MT[bio] && v > 0.3) { tiles[i] = T.MOUNTAIN; continue; }
      const lake = fbm(x / 38, y / 38, 77, 3);
      if (v > 0.22 && ((bio === 'temperate' && lake < 0.24) || (bio === 'swamp' && lake < 0.36))) { tiles[i] = T.WATER; continue; }
      const f = fbm(x / 34, y / 34, 79, 4);
      let t;
      switch (bio) {
        case 'snow': t = f > 0.64 ? T.FOREST : T.SNOW; break;
        case 'swamp': t = f > 0.55 ? T.FOREST : T.SWAMP; break;
        case 'desert': t = f > 0.7 ? T.DIRT : T.DESERT; break;
        case 'ash': t = f > 0.6 ? T.DIRT : T.ASH; break;
        case 'jungle': t = f > 0.36 ? T.JUNGLE : T.GRASS; break;
        default: t = f > 0.58 ? T.FOREST : T.GRASS;
      }
      if (v < 0.15 && (bio === 'temperate' || bio === 'jungle')) t = T.SAND;
      tiles[i] = t;
    }
    river([[3520, 250], [3560, 330], [3600, 390]], 1);   // the Hallowrun (ends in the fields)
    // towns
    const westTowns = [];
    for (const [name, tx, ty] of WEST_SITES) {
      let bx = tx, by = ty, bestScore = -1;
      for (let r = 0; r <= 30 && bestScore < 1; r += 3) for (let a = 0; a < 16; a++) {
        const cx = Math.round(tx + Math.cos(a / 16 * Math.PI * 2) * r), cy = Math.round(ty + Math.sin(a / 16 * Math.PI * 2) * r);
        let land = 0, tot = 0;
        for (let y = cy - 12; y <= cy + 12; y += 2) for (let x = cx - 14; x <= cx + 14; x += 2) { tot++; if (inb(x, y) && owner[y * W + x] && tiles[y * W + x] !== T.WATER) land++; }
        const sc = land / tot;
        if (sc > bestScore) { bestScore = sc; bx = cx; by = cy; }
        if (r === 0) break;
      }
      const tw = { name, cx: bx, cy: by, start: false, west: true, box: townBox(name, bx, by) };
      towns.push(tw); westTowns.push(tw);
    }
    // roads: a coarse A* of its own over the new columns
    {
      const X0 = W3, CWW = Math.ceil((W - W3) / S), CHW = Math.ceil(HF / S), cost = new Float32Array(CWW * CHW), used = new Uint8Array(CWW * CHW);
      for (let cy = 0; cy < CHW; cy++) for (let cx = 0; cx < CWW; cx++) {
        let water = 0, mtn = 0;
        for (let y = cy * S; y < cy * S + S; y++) for (let x = X0 + cx * S; x < X0 + cx * S + S; x++) { const t = get(x, y); if (t === T.WATER) water++; else if (t === T.MOUNTAIN) mtn++; }
        cost[cy * CWW + cx] = 1 + water * 0.9 + mtn * 2.2 + (Math.min(cx, cy, CWW - 1 - cx, CHW - 1 - cy) < 3 ? 99 : 0);
      }
      const path = (a, b) => {
        const n = CWW * CHW, g = new Float32Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n);
        const s0 = a.y * CWW + a.x, goal = b.y * CWW + b.x, heap = [];
        const push = (f, v) => { heap.push([f, v]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
        g[s0] = 0; push(0, s0);
        while (heap.length) {
          const cur = pop()[1]; if (done[cur]) continue; done[cur] = 1;
          if (cur === goal) break;
          const cx = cur % CWW, cy = (cur / CWW) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= CWW || ny >= CHW) continue;
            const ni = ny * CWW + nx; if (done[ni]) continue;
            const c = (cost[ni] * (used[ni] ? 0.35 : 1)) * (dx && dy ? 1.41 : 1);
            if (g[cur] + c < g[ni]) { g[ni] = g[cur] + c; from[ni] = cur; push(g[ni] + Math.hypot(nx - b.x, ny - b.y) * 0.6, ni); }
          }
        }
        const out = []; for (let k = goal; k !== -1; k = from[k]) out.push(k);
        return out.reverse();
      };
      const ids = westTowns.map(t => towns.indexOf(t)), ie = [];
      for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) ie.push([Math.hypot(towns[ids[a]].cx - towns[ids[b]].cx, towns[ids[a]].cy - towns[ids[b]].cy), ids[a], ids[b]]);
      ie.sort((a, b) => a[0] - b[0]);
      const pr = {}; ids.forEach(i => { pr[i] = i; });
      const fd = i => pr[i] === i ? i : (pr[i] = fd(pr[i]));
      const pick = new Set();
      for (const [, i, j] of ie) if (fd(i) !== fd(j)) { pr[fd(i)] = fd(j); pick.add(i + ',' + j); }
      for (const i of ids) for (const [d, a, b] of ie.filter(e => e[1] === i || e[2] === i).slice(0, 2)) if (d < 420) pick.add(a + ',' + b);
      for (const key of pick) {
        const [i, j] = key.split(',').map(Number), a = towns[i], b = towns[j];
        const cells = path({ x: ((a.cx - X0) / S) | 0, y: (a.cy / S) | 0 }, { x: ((b.cx - X0) / S) | 0, y: (b.cy / S) | 0 });
        for (const c of cells) used[c] = 1;
        const pts = cells.map(c => [X0 + (c % CWW) * S + 1, ((c / CWW) | 0) * S + 1]);
        for (let k = 1; k < pts.length - 1; k++) pts[k] = [(pts[k - 1][0] + pts[k][0] * 2 + pts[k + 1][0]) / 4, (pts[k - 1][1] + pts[k][1] * 2 + pts[k + 1][1]) / 4];
        for (let k = 0; k < pts.length - 1; k++) {
          const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
          for (let s2 = 0; s2 <= n; s2++) brush(Math.round(x0 + (x1 - x0) * s2 / n), Math.round(y0 + (y1 - y0) * s2 / n));
        }
        G.ROADS.push([i, j]);
      }
    }
    for (const tw of westTowns) layoutTown(tw, WESTK + 1);
    computeComps();
    let westComp = comp[westTowns[0].spawn.y * W + westTowns[0].spawn.x];
    // docks face the open sea (joined to the map's right edge, which the map shows just west of the old kingdoms)
    const ocean5 = new Uint8Array(N);
    { const q = [3 * W + W - 3]; ocean5[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % W;
        for (const n of [c - 1, c + 1, c - W, c + W]) { if (n < 0 || n >= HF * W || ocean5[n] || Math.abs((n % W) - cx) > 1 || (n % W) < W3) continue; if (tiles[n] === T.WATER && !owner[n]) { ocean5[n] = 1; q.push(n); } } } }
    const facesOcean5 = (x, y) => D4.some(([dx, dy]) => inb(x + dx * 6, y + dy * 6) && ocean5[(y + dy * 6) * W + x + dx * 6] && tryPier(x, y, dx, dy));
    for (const tw of westTowns) {
      const c = findCoast(tw.cx, tw.cy, 75, (x, y, i) => comp[i] === westComp && tiles[i] !== T.BRIDGE && !G.BLOCK_TILE[tiles[i]] && facesOcean5(x, y));
      if (c) tw.dock = buildDock(`${tw.name} docks`, c.x, c.y, c.dx, c.dy, { town: tw.name, west: true });
    }
    computeComps();
    westComp = comp[westTowns[0].spawn.y * W + westTowns[0].spawn.x];
    // sea routes: along the coast, and east off the edge of the map to the old kingdoms and the Sunderlands
    // (a ship sails to the left edge of the map and comes out at the right edge of these columns, which the map shows just beside it)
    const westDocks = G.DOCKS.filter(d => d.west);
    const homeDocks = G.DOCKS.filter(d => !d.west && !d.north && !d.east && !d.isle && !d.island && d.x < 900 && d.y < HF);
    const dispX = x => x >= W3 ? x - W3 : x + (W - W3);
    const firstRoute6 = G.ROUTES.length;
    for (const d of westDocks) westDocks.filter(o => o !== d).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y)).slice(0, 2).forEach(o => link(d, o));
    if (G.seaPath) for (let k = G.ROUTES.length - 1; k >= firstRoute6; k--) {
      const r = G.ROUTES[k]; r.path = G.seaPath(G.DOCKS[r.a].sea, G.DOCKS[r.b].sea);
      if (!r.path) G.ROUTES.splice(k, 1); else r.req = Math.min(r.req, 30);
    }
    const seamRow = y => { for (let dy = 0; dy < 80; dy++) for (const s2 of [1, -1]) { const yy = y + dy * s2; if (yy > 2 && yy < HF - 3 && tiles[yy * W + 2] === T.WATER && tiles[yy * W + W - 3] === T.WATER) return yy; } return -1; };
    if (G.seaPath) for (const d of westDocks.slice().sort((a, b) => b.x - a.x).slice(0, 4)) {
      const near = homeDocks.slice().sort((a, b) => Math.hypot(dispX(a.x) - dispX(d.x), a.y - d.y) - Math.hypot(dispX(b.x) - dispX(d.x), b.y - d.y)).slice(0, 3);
      for (const o of near) {
        const sy = seamRow(Math.round((o.y + d.y) / 2)); if (sy < 0) continue;
        const p1 = G.seaPath(o.sea, { x: 2, y: sy }), p2 = p1 && G.seaPath({ x: W - 3, y: sy }, d.sea);
        if (!p1 || !p2) continue;
        const dist = p1.length + p2.length;
        G.ROUTES.push({ a: o.id, b: d.id, dist, req: 20, fare: Math.min(160, Math.max(60, Math.round(dist * 0.4))), xp: Math.round(dist * 1.2), crossing: true, west: true, path: p1.concat(p2) });
      }
    }
    reachComps.clear(); reachComps.add(comp[G.SPAWN.y * W + G.SPAWN.x]);
    for (const d of G.DOCKS) reachComps.add(comp[d.land.y * W + d.land.x]);
    for (let i = 0; i < N; i++) reach[i] = comp[i] >= 0 && reachComps.has(comp[i]) ? 1 : 0;
    const onWest = (x, y) => ok(x, y) && comp[y * W + x] === westComp;
    // town furniture, lodestones, trading posts, and the slayer master in Farrowport
    for (const tw of westTowns) {
      const first = G.objects.length;
      furnishTown(tw, ['fur', 'herb']);
      if (tw.name === 'Farrowport') addObj('npc', 'slayer', tw.slots.slayer[0], tw.slots.slayer[1]).west = true;
      for (const o of G.objects.slice(first)) o.comp = comp[o.y * W + o.x] >= 0 ? comp[o.y * W + o.x] : o.comp;
      const x = tw.cx, y = tw.cy, i = towns.indexOf(tw);
      const lo = { id: G.objects.length, kind: 'lodestone', type: 'lodestone', x, y, depleted: false, respawnAt: 0, block: true, seed: (i * 0.618) % 1, comp: comp[y * W + x], town: tw.name };
      G.objects.push(lo); G.objAt[y * W + x] = lo; G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(lo);
      tw.lode = lo; G.LODESTONES.push(lo);
      for (const [tx, ty] of [[tw.cx - 3, tw.cy + 2], [tw.cx + 3, tw.cy + 2], [tw.cx - 3, tw.cy + 3], [tw.cx + 3, tw.cy + 3]]) {
        if (G.objAt[ty * W + tx] || tiles[ty * W + tx] !== T.PATH) continue;
        const t2 = { id: G.objects.length, kind: 'tradepost', type: 'tradepost', x: tx, y: ty, depleted: false, respawnAt: 0, block: true, seed: (i * 0.371) % 1, comp: comp[ty * W + tx], town: tw.name };
        G.objects.push(t2); G.objAt[ty * W + tx] = t2; G.chunkObjs[((ty / G.CH) | 0) * CWc + ((tx / G.CH) | 0)].push(t2);
        tw.tradepost = t2; break;
      }
    }
    for (const d of westDocks) { const o = addObj('dock', 'dock', d.x, d.y); o.dock = d; }
    // mines: iron and coal near Farrowport, up to emberite in the far west
    const TOPW = ['iron', 'coal', 'cobalt', 'gold', 'titanite', 'emberite'].filter(t => G.ROCKS[t]);
    const westMine = (mx, my) => {
      const from = G.objects.length, d = G.diffAt(mx, my);
      makeMine(mx, my, 0.45, true);
      const ore = TOPW[Math.max(0, Math.min(TOPW.length - 1, Math.round((d - 0.2) / 0.42 * (TOPW.length - 1) + (R() - 0.5) * 1.6)))];
      const low = TOPW[Math.max(0, TOPW.indexOf(ore) - 1)];
      const rocks = G.objects.slice(from).filter(o => o.kind === 'rock');
      rocks.forEach((o, k) => { if (k % 2 === 0) o.type = ore; else if (k % 4 === 1) o.type = 'coal'; else o.type = low; });
      if (G.MINES.length && G.MINES[G.MINES.length - 1].x === mx) G.MINES[G.MINES.length - 1].ores = [...new Set(rocks.map(o => o.type))];
    };
    for (const tw of westTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 22, 40, (x, y) => onWest(x, y) && !inTown(x, y, 6) && get(x, y) !== T.PATH && farFromMines(x, y, 20));
      if (s1) westMine(s1.x, s1.y);
    }
    for (let k = 0, made = 0; k < 8000 && made < 16; k++) {
      const x = ri(WX0 + 10, WX1 - 11), y = ri(WY0 + 10, WY1 - 11);
      if (!onWest(x, y) || inTown(x, y, 14) || !farFromMines(x, y, 34)) continue;
      westMine(x, y); made++;
    }
    for (const [rune, tn] of [['spark', 'Haymere'], ['focus', 'Greyhallow'], ['tide', 'Saltcairn'], ['stone', 'Oldbarrow'], ['ember', 'Emberwick'], ['growth', 'Sallowmere']]) {
      const tw = westTowns.find(t => t.name === tn); if (!tw) continue;
      const s1 = findSpot(tw.cx, tw.cy, 24, 46, (x, y) => onWest(x, y) && !inTown(x, y, 6) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (!s1) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (get(s1.x + dx, s1.y + dy) !== T.BRIDGE) set(s1.x + dx, s1.y + dy, T.FLOOR);
      addObj('altar', rune, s1.x, s1.y); G.ALTARS.push({ rune, x: s1.x, y: s1.y });
      let n = 0;
      for (let k = 0; k < 200 && n < 4; k++) {
        const x = s1.x + ri(-8, 8), y = s1.y + ri(-8, 8);
        if (Math.max(Math.abs(x - s1.x), Math.abs(y - s1.y)) < 4 || !onWest(x, y) || !free3(x, y) || G.BLOCK_TILE[get(x, y)] || get(x, y) === T.PATH || get(x, y) === T.BRIDGE) continue;
        addObj('rock', 'aether', x, y); n++;
      }
    }
    for (const [c, tn] of [['meadow', 'Haymere'], ['river', 'Farrowport'], ['frost', 'Greyhallow'], ['dune', 'Saltcairn'], ['ember', 'Emberwick']]) {
      const tw = westTowns.find(t => t.name === tn); if (!tw || !G.COURSES[c]) continue;
      const s1 = findSpot(tw.cx, tw.cy, 18, 40, (x, y) => onWest(x, y) && !inTown(x, y, 5) && freeR(x, y, 2) && farFromMines(x, y, 8));
      if (s1) { addObj('course', c, s1.x, s1.y); G.COURSE_SITES.push({ type: c, x: s1.x, y: s1.y }); }
    }
    for (const tw of westTowns) {
      const s1 = findSpot(tw.cx, tw.cy, 14, 30, (x, y) => onWest(x, y) && !inTown(x, y, 3) && [0, 1, 2, 3].every(k => freeR(x + k * 2, y, 1) && get(x + k * 2, y) !== T.PATH && get(x + k * 2, y) !== T.BRIDGE));
      if (!s1) continue;
      for (let k = 0; k < 4; k++) { const o = addObj('patch', 'patch', s1.x + k * 2, s1.y); o.block = true; G.PATCHES.push(o); }
    }
    for (const type of ['quail', 'hare', 'fox', 'sandlizard', 'frostowl', 'salamander', 'embernewt']) {
      const cr = G.CREATURES[type]; if (!cr) continue;
      const bios = (cr.biomes || '').split(' ');
      let made = 0;
      for (let k = 0; k < 20000 && made < 2; k++) {
        const x = ri(WX0 + 10, WX1 - 11), y = ri(WY0 + 10, WY1 - 11);
        if (!onWest(x, y) || inTown(x, y, 12) || !bios.includes(biomeAt(x, y)) || !farFromMines(x, y, 12)) continue;
        if (G.HUNT_GROUNDS.some(g => Math.hypot(g.x - x, g.y - y) < 30)) continue;
        let n = 0;
        for (let t2 = 0; t2 < 80 && n < 5; t2++) {
          const hx = x + ri(-5, 5), hy = y + ri(-5, 5);
          if (!onWest(hx, hy) || !free3(hx, hy) || G.BLOCK_TILE[get(hx, hy)] || get(hx, hy) === T.PATH || get(hx, hy) === T.BRIDGE) continue;
          addObj('hunt', type, hx, hy); n++;
        }
        if (n) { G.HUNT_GROUNDS.push({ type, x, y }); made++; }
      }
    }
    // trees: oak and willow near Farrowport, maple further in, yew in the far west; pines in the highlands
    { const firstTree = G.objects.length;
      for (let y = WY0; y < WY1; y++) for (let x = WX0; x < WX1; x++) treeAt(x, y);
      for (const o of G.objects.slice(firstTree)) if (o.kind === 'tree') {
        const td = G.diffAt(o.x, o.y) + (fbm(o.x / 40, o.y / 40, 83, 2) - 0.5) * 0.3;
        o.type = td < 0.3 ? 'oak' : td < 0.42 ? (nearWater(o.x, o.y) ? 'willow' : 'oak') : td < 0.54 ? 'maple' : 'yew';
        if (tiles[o.y * W + o.x] === T.SNOW && fbm(o.x / 30, o.y / 30, 84, 2) < 0.5) o.type = 'pine';
      } }
    for (const tw of westTowns) {
      const cands = [];
      for (let y = tw.cy - 45; y <= tw.cy + 45; y++) for (let x = tw.cx - 45; x <= tw.cx + 45; x++) if (inb(x, y) && shoreAt(x, y)) cands.push({ x, y, d: Math.hypot(x - tw.cx, y - tw.cy) });
      cands.sort((a, b) => a.d - b.d);
      let n = 0;
      for (const c of cands) { if (n >= 6) break; if (!spotOk(c.x, c.y)) continue; addObj('fish', spotType(tw.diff, n), c.x, c.y); n++; }
    }
    for (let k = 0, made = 0; k < 40000 && made < 36; k++) {
      const x = ri(WX0, WX1 - 5), y = ri(WY0 + 4, WY1 - 5);
      if (!shoreAt(x, y) || !spotOk(x, y) || G.objects.some(o => o.kind === 'fish' && Math.hypot(o.x - x, o.y - y) < 18)) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => comp[(y + dy) * W + x + dx] === westComp)) continue;
      addObj('fish', spotType(G.diffAt(Math.max(0, x - 1), y), made), x, y); made++;
    }
    // the Farrowmark's monsters
    const WEST_MON = G.WEST_MON || [];
    const pickWest = (x, y, d) => {
      const bio = biomeAt(x, y);
      let c = WEST_MON.filter(m => m[2].split(' ').includes(bio)); if (!c.length) c = WEST_MON;
      const want = d - R() * 0.1;
      c = c.slice().sort((a, b) => Math.abs(a[1] - want) - Math.abs(b[1] - want));
      return (c.length > 1 && R() < 0.3 ? c[1] : c[0])[0];
    };
    const westZone = (x, y, d) => {
      const w = 6 + ri(0, 3), h = 5 + ri(0, 2), box = [x - w, y - h, x + w, y + h];
      if (!boxFree(box) || inTown(x, y, w + 6) || !farFromMines(x, y, 10)) return false;
      let walk = 0;
      for (let yy = box[1]; yy <= box[3]; yy++) for (let xx = box[0]; xx <= box[2]; xx++) if (onWest(xx, yy) && !G.BLOCK_TILE[get(xx, yy)]) walk++;
      if (walk < (box[2] - box[0] + 1) * (box[3] - box[1] + 1) * 0.55) return false;
      G.SPAWNS.push({ type: pickWest(x, y, d), box, n: 5 + ri(0, 3), west: true });
      return true;
    };
    if (WEST_MON.length) {
      for (const tw of westTowns) for (const d of [tw.diff - 0.04, tw.diff, tw.diff + 0.04]) {
        for (let k = 0; k < 80; k++) {
          const sp = findSpot(tw.cx, tw.cy, 22 + k * 0.4, 55 + k * 0.6, (x, y) => onWest(x, y));
          if (sp && westZone(sp.x, sp.y, d)) break;
        }
      }
      for (let k = 0, made = 0; k < 12000 && made < 40; k++) {
        const x = ri(WX0 + 10, WX1 - 11), y = ri(WY0 + 10, WY1 - 11);
        if (!onWest(x, y) || inTown(x, y, 30)) continue;
        if (westZone(x, y, G.diffAt(x, y))) made++;
      }
      for (const [type, , bios] of WEST_MON) {   // every monster gets a few places to live (at least 4), in its own kind of land if possible
        const want = bios.split(' ');
        for (let k = 0; k < 6000 && G.SPAWNS.filter(s => s.type === type).length < 4; k++) {
          const x = ri(WX0 + 10, WX1 - 11), y = ri(WY0 + 10, WY1 - 11);
          if (!onWest(x, y) || inTown(x, y, 30)) continue;
          if (k < 5000 && !want.includes(biomeAt(x, y))) continue;
          const before = G.SPAWNS.length;
          if (westZone(x, y, 0)) G.SPAWNS[before].type = type;
        }
      }
    }
    }   // end of the Farrowmark
    // each continent above renumbered the land masses when it was added, so the objects placed before it hold old numbers
    setObjectComps();
    if (W > W0) G.ISLE_COMP = comp[towns.find(t => t.isle).spawn.y * W + towns.find(t => t.isle).spawn.x];

    // Furniture for every house, built by hand (no R()) so nothing else in the world moves.
    // Each room gets a theme; the tile just inside the door stays clear, a rug goes in the middle of bigger rooms.
    const THEMES = [
      ['bed', 'chest', 'plant', 'wardrobe', 'stool'],           // bedroom
      ['hearth', 'table', 'stool', 'barrel', 'shelf'],          // kitchen
      ['bookshelf', 'desk', 'stool', 'plant', 'chest'],         // study
      ['bed', 'hearth', 'table', 'stool', 'barrel'],            // one-room home
      ['barrel', 'crate', 'crate', 'barrel', 'chest'],          // storeroom
    ];
    const COTTAGE = [['bed', 'chest', 'hearth'], ['bed', 'table', 'barrel'], ['hearth', 'stool', 'crate'], ['bed', 'plant', 'stool']];
    let hn = 0;
    for (const tw of towns) for (const h of tw.homes || []) {
      const inside = [h.door[0] + Math.sign(Math.round((h.x0 + h.x1) / 2) - h.door[0]), h.door[1] + Math.sign(Math.round((h.y0 + h.y1) / 2) - h.door[1])];
      const tilesIn = [];
      for (let y = h.y0; y <= h.y1; y++) for (let x = h.x0; x <= h.x1; x++) if (x !== inside[0] || y !== inside[1]) tilesIn.push([x, y]);
      const big = h.x1 - h.x0 >= 2, mx = (h.x0 + h.x1) >> 1, my = (h.y0 + h.y1) >> 1;
      // corners first (furthest from the door), then the edges; the centre of a big room gets the rug
      tilesIn.sort((a, b) => (Math.abs(b[0] - inside[0]) + Math.abs(b[1] - inside[1])) - (Math.abs(a[0] - inside[0]) + Math.abs(a[1] - inside[1])));
      const list = big ? THEMES[hn % THEMES.length] : COTTAGE[hn % COTTAGE.length];
      let k = 0;
      const place = (type, x, y, block) => {
        const o = { id: G.objects.length, kind: 'decor', type, x, y, depleted: false, respawnAt: 0, block, seed: ((hn * 0.618 + k * 0.377) % 1), comp: comp[y * W + x], town: tw.name };
        G.objects.push(o); G.objAt[y * W + x] = o; G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(o);
      };
      for (const [x, y] of tilesIn) {
        if (big && x === mx && y === my) { place('rug', x, y, false); continue; }
        if (k >= list.length) break;
        place(list[k], x, y, true); k++;
      }
      hn++;
    }

    // More thieving, added later and placed by hand (no R()), so nothing else moves: every town gets one of the
    // newer stalls and two people worth pickpocketing, picked by how far out (how dangerous) the town is.
    // Each goes on an open street tile with clear ground all round, so no path is ever blocked.
    const NEW_STALLS = ['fish', 'arrow', 'silk', 'potion', 'exotic', 'curio'];
    const MARKS = ['p_farmer', 'p_citizen', 'p_guard', 'p_merchant', 'p_knight', 'p_noble', 'p_mage'];
    const plan = towns.map(tw => {
      const d = tw.start ? 0 : tw.diff;
      if (tw.deep) return { tw, items: [['stall', 'curio'], ['stall', 'p_mage'], ['stall', 'p_noble']] };
      if (tw.west) return { tw, items: [['stall', NEW_STALLS[Math.min(3, Math.floor(d * 5))]], ['stall', d > 0.4 ? 'p_guard' : 'p_farmer'], ['stall', d > 0.4 ? 'p_merchant' : 'p_citizen']] };
      if (tw.east) return { tw, items: [['stall', d > 0.65 ? 'exotic' : 'silk'], ['stall', 'p_merchant'], ['stall', d > 0.65 ? 'p_knight' : 'p_guard']] };
      if (tw.north) return { tw, items: [['stall', d > 0.8 ? 'curio' : 'exotic'], ['stall', 'p_knight'], ['stall', d > 0.8 ? 'p_mage' : 'p_noble']] };
      const st = tw.isle ? (d > 0.75 ? 'curio' : 'exotic') : NEW_STALLS[Math.min(3, Math.floor(d * 5))];
      const mk = tw.start ? 0 : tw.isle ? 5 : Math.min(5, 1 + Math.floor(d * 6));
      return { tw, items: [['stall', st], ['stall', MARKS[mk]], ['stall', MARKS[tw.isle && d > 0.8 ? 6 : mk === 0 ? 1 : mk - 1]]] };
    });
    // make sure every kind turns up somewhere (the bot and quests look for them)
    for (const t of [...NEW_STALLS, ...MARKS]) if (!plan.some(pl => !pl.tw.deep && !pl.tw.north && !pl.tw.east && !pl.tw.west && pl.items.some(i => i[1] === t))) {
      const big = plan.filter(pl => !pl.tw.deep && !pl.tw.north && !pl.tw.east && !pl.tw.west && (G.STALLS[t].lvl >= 70) === !!pl.tw.isle).sort((a, b) => (TOWN_PLAN[b.tw.name] || DEFAULT_PLAN).w - (TOWN_PLAN[a.tw.name] || DEFAULT_PLAN).w);
      (big[0] || plan[0]).items.push(['stall', t]);
    }
    const openAround = (x, y) => {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = (y + dy) * W + x + dx; if (tiles[i] !== T.PATH || G.objAt[i]) return false; }
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const o = G.objAt[(y + dy) * W + x + dx]; if (o && o.kind !== 'decor') return false; }
      return true;
    };
    plan.forEach(({ tw, items }, ti) => {
      const [bx0, by0, bx1, by1] = tw.box, cands = [];
      for (let y = by0 + 2; y <= by1 - 2; y++) for (let x = bx0 + 2; x <= bx1 - 2; x++) {
        if (Math.abs(x - tw.cx) <= 8 && y >= tw.cy + 1 && y <= tw.cy + 8) continue;   // where the quest givers stand
        cands.push([x, y, Math.abs(x - tw.cx) + Math.abs(y - tw.cy - 1)]);
      }
      cands.sort((a, b) => a[2] - b[2]);
      let k = 0;
      for (const [kind, type] of items) {
        while (k < cands.length && !openAround(cands[k][0], cands[k][1])) k++;
        if (k >= cands.length) break;
        const [x, y] = cands[k++];
        const o = { id: G.objects.length, kind, type, x, y, depleted: false, respawnAt: 0, block: true, seed: ((ti * 0.618 + k * 0.29) % 1), comp: comp[y * W + x], town: tw.name };
        G.objects.push(o); G.objAt[y * W + x] = o; G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(o);
      }
    });

    // the player's home plot west of Idlemoor: open grass with a signpost. home.js builds the house on it
    {
      const P = G.HOME_PLOT, x = P.x + P.sign[0], y = P.y + P.sign[1];
      const o = { id: G.objects.length, kind: 'home', type: 'sign', x, y, depleted: false, respawnAt: 0, block: true, seed: 0.5, comp: comp[y * W + x] };
      G.objects.push(o); G.objAt[y * W + x] = o; G.chunkObjs[((y / G.CH) | 0) * CWc + ((x / G.CH) | 0)].push(o);
    }
  };
  G.HOME_PLOT = { x: 417, y: 369, w: 19, h: 15, sign: [11, 14] };
  G.DECOR = {
    bed: { name: 'Bed', ex: 'A cosy bed with a patchwork quilt. Not your bed, though.' },
    chest: { name: 'Chest', ex: 'A sturdy iron-banded chest. Locked tight.' },
    plant: { name: 'Potted plant', ex: 'Someone keeps this well watered.' },
    wardrobe: { name: 'Wardrobe', ex: 'Full of somebody else\'s clothes.' },
    stool: { name: 'Stool', ex: 'A three-legged stool.' },
    hearth: { name: 'Hearth', ex: 'A crackling fire in a stone hearth. Something smells good.' },
    table: { name: 'Table', ex: 'A wooden table set for supper.' },
    barrel: { name: 'Barrel', ex: 'A barrel of something. Probably ale.' },
    shelf: { name: 'Pantry shelf', ex: 'Jars, sacks and a wheel of cheese.' },
    bookshelf: { name: 'Bookshelf', ex: 'Dusty books on the history of the kingdom.' },
    desk: { name: 'Writing desk', ex: 'An open ledger, a quill and a pot of ink.' },
    crate: { name: 'Crate', ex: 'A wooden crate, nailed shut.' },
    rug: { name: 'Rug', ex: 'A hand-woven rug.' },
  };

  // ------------------------------------------------------------ place names
  // the world map shows the northern rows (y >= G.SOUTH_H) above the old kingdoms: storage y <-> display y
  // the Farrowmark is stored in the columns after the Solmarch but shown west of the old kingdoms: dX gives the column
  // the map shows a stored column on, sX the stored column of a column as the map shows it
  G.dX = x => { const s = G.SOL_W || G.W, n = G.W - s; return n > 0 ? (x >= s ? x - s : x + n) : x; };
  G.sX = d => { const s = G.SOL_W || G.W, n = G.W - s; return n > 0 ? (d < n ? d + s : d - n) : d; };
  G.dY = y => { const s = G.SOUTH_H || G.H, n = G.H - s; return n > 0 ? (y >= s ? y - s : y + n) : y; };
  G.sY = d => { const s = G.SOUTH_H || G.H, n = G.H - s; return n > 0 ? (d < n ? d + s : d - n) : d; };
  G.townAt = (x, y, pad = 0) => G.TOWNS.find(t => x >= t.box[0] - pad && x <= t.box[2] + pad && y >= t.box[1] - pad && y <= t.box[3] + pad);
  G.nearestTown = (x, y) => G.TOWNS.reduce((a, b) => Math.hypot(b.cx - x, b.cy - y) < Math.hypot(a.cx - x, a.cy - y) ? b : a);
  G.areaAt = function (x, y) {
    if (x < 0 || y < 0 || x >= G.W || y >= G.H) return 'The open sea';
    const tw = G.townAt(x, y, 2); if (tw) return tw.name;
    const o = G.owner[y * G.W + x];
    if (G.tiles[y * G.W + x] === G.T.WATER || !o) {
      if (o && G.tiles[y * G.W + x] === G.T.WATER) return K()[o - 1].name;
      let best = G.SEAS[0], bd = Infinity;
      for (const s of G.SEAS) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = s; } }
      return best.name;
    }
    const z = G.SPAWNS.find(s => x >= s.box[0] && x <= s.box[2] && y >= s.box[1] && y <= s.box[3]);
    const k = K()[o - 1].name;
    return z ? `${k} · ${G.MONSTERS[z.type].name} grounds` : k;
  };
  const K = () => G.KINGDOMS;
})();
