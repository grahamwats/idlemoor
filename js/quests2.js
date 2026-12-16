'use strict';
// ---------------------------------------------------------------------------
// More early quests: short Novice jobs around the old kingdoms that teach the
// basics of each skill, from new quest givers in the towns.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  Object.assign(G.QUEST_GIVERS, {
    wenna:  { name: 'Farmer Wenna',          town: 'Idlemoor',    dx: 0,  dy: 6, skin: '#e0b090', hair: '#c8913f', body: '#7a9a4a', legs: '#5a4a2a', belt: '#8a6a3a' },
    mott:   { name: 'Hearthkeeper Mott',     town: 'Hollowmere',  dx: -4, dy: 3, skin: '#c99a76', hair: '#8a8a8a', body: '#8a3a2a', legs: '#3a3028', belt: '#e8823a' },
    garrick:{ name: 'Shepherd Garrick',      town: 'Hollowmere',  dx: 0,  dy: 6, skin: '#d0a07a', hair: '#5a3a20', body: '#c8c0a8', legs: '#5a4a3a', belt: '#6a4a2a', weapon: { shape: 'staff', c: '#8a5a2e' } },
    duggan: { name: 'Miner Duggan',          town: 'Brackenford', dx: 4,  dy: 3, skin: '#b07a56', hair: '#2a1a10', body: '#6a5a4a', legs: '#3a3028', belt: '#8a6a3a', weapon: { shape: 'pickaxe', c: '#8d9196' } },
    lark:   { name: 'Lark the Netmender',    town: 'Eastmarch',   dx: -4, dy: 3, skin: '#e8c0a0', hair: '#d8b040', body: '#3a6a8a', legs: '#c8b080', belt: '#e8e0cc' },
    hesk:   { name: 'Tanner Hesk',           town: 'Westwatch',   dx: -4, dy: 3, skin: '#a87050', hair: '#3a2a1a', body: '#8a5a2e', legs: '#4a3a2a', belt: '#2a1a10' },
    joss:   { name: 'Carpenter Joss',        town: 'Dunmere',     dx: 4,  dy: 3, skin: '#c99a76', hair: '#6a4a2a', body: '#c8a46a', legs: '#5a4a3a', belt: '#7a5230', weapon: { shape: 'hammer', c: '#8d9196' } },
    wren:   { name: 'Fletcher Wren',         town: 'Windholt',    dx: 4,  dy: 3, skin: '#f0d0b8', hair: '#8a3a1a', body: '#4a6a3a', legs: '#3a3a2a', belt: '#a8783a', weapon: { shape: 'bow', c: '#a8783a' } },
    mags:   { name: 'Mags the Fence',        town: 'Mirefen',     dx: -4, dy: 3, skin: '#b8a080', hair: '#1a1a1a', body: '#2a2a36', legs: '#1a1a24', belt: '#9a9ab0' },
    pim:    { name: 'Apprentice Pim',        town: 'Sunhaven',    dx: 4,  dy: 3, skin: '#8a5a3a', hair: '#1a1a1a', body: '#5a3a7a', legs: '#3a2a4a', belt: '#e07ad0', weapon: { shape: 'staff', c: '#7a5aa8' } },
    tilly:  { name: 'Herbwife Tilly',        town: 'Palmreach',   dx: -4, dy: 3, skin: '#a8703a', hair: '#e8e8e8', body: '#4a7a3a', legs: '#3a5a2a', belt: '#c8b080' },
  });
  item('shepherds_cloak', { name: "Shepherd's cloak", slot: 'cape', def: 4, acc: 3, str: 3, value: 1500, questItem: true, icon: { shape: 'cape', c: '#c8c0a8' } });
  item('netmenders_ring', { name: "Netmender's ring", slot: 'ring', def: 2, racc: 3, macc: 3, value: 1200, questItem: true, icon: { shape: 'ring', c: '#3a6a8a', c2: '#e8e0cc' } });

  const N = (o) => Object.assign({ diff: 'Novice', qp: 1 }, o);
  const NEW = [
    N({ id: 'henhouse', name: 'Henhouse Havoc', giver: 'wenna',
      desc: "A fox got into Wenna's henhouse and the hens scattered across the fields. Round some up, and bring her what she needs for market.",
      steps: [
        { type: 'kill', mon: 'hen', n: 5, text: 'Catch 5 meadow hens in the fields.' },
        { type: 'give', items: { feather: 15, raw_chicken: 3 }, text: 'Bring Wenna 15 feathers and 3 raw chicken.' },
      ],
      reward: { xp: { hunter: 500, cooking: 300, attack: 300 }, coins: 250, items: { trailwarden_hood: 1 } } }),
    N({ id: 'kindling', name: 'Kindling', giver: 'mott',
      desc: "Hollowmere's hearth has burned low and winter is coming. Mott needs logs, and someone who knows which end of an axe to hold.",
      steps: [
        { type: 'give', items: { pine_logs: 10 }, text: 'Chop and bring 10 pine logs.' },
        { type: 'give', items: { oak_logs: 5 }, text: 'Bring 5 oak logs, which burn longer.' },
      ],
      reward: { xp: { woodcutting: 900, firemaking: 700 }, coins: 300, items: { timberwright_cap: 1 } } }),
    N({ id: 'copperroad', name: 'The Copper Road', giver: 'duggan',
      desc: "Duggan's cart broke an axle on the road from the mine. Help him fill his order before the smith goes elsewhere.",
      steps: [
        { type: 'give', items: { copper_ore: 8, tin_ore: 8 }, text: 'Mine and bring 8 copper ore and 8 tin ore.' },
        { type: 'give', items: { bronze_bar: 4 }, text: 'Smelt and bring 4 bronze bars.' },
      ],
      reward: { xp: { mining: 1000, smithing: 600 }, coins: 400, items: { deepdelver_helm: 1 } } }),
    N({ id: 'netgains', name: 'Net Gains', giver: 'lark',
      desc: "Lark mends nets for the whole harbour, but has no time to fish. Bring a catch, and cook some of it too.",
      steps: [
        { type: 'give', items: { raw_shrimp: 10 }, text: 'Catch and bring 10 raw shrimp.' },
        { type: 'give', items: { sardine: 5 }, text: 'Bring 5 cooked sardines.' },
      ],
      reward: { xp: { fishing: 1000, cooking: 600 }, coins: 400, items: { tidewalker_hat: 1, netmenders_ring: 1 } } }),
    N({ id: 'tannersfavour', name: "The Tanner's Favour", giver: 'hesk',
      desc: "Hesk's tannery has run dry of hides. The boars of Idlemoor are fat this year, and Hesk will teach you the trade.",
      steps: [
        { type: 'give', items: { hide: 5 }, text: 'Bring 5 hides (wild boars carry them).' },
        { type: 'give', items: { leather: 3, leather_boots: 1 }, text: 'Tan 3 leather, and make a pair of leather boots.' },
      ],
      reward: { xp: { crafting: 1300, defence: 400 }, coins: 500, items: { leather_body: 1 } } }),
    N({ id: 'chapelseats', name: 'Seats for the Chapel', giver: 'joss', req: { skills: { construction: 8 } },
      desc: "The Dunmere chapel has no pews. Joss is short of hands and planks.",
      steps: [
        { type: 'give', items: { plank: 6 }, text: 'Saw and bring 6 planks.' },
        { type: 'give', items: { wooden_chair: 3, wooden_table: 1 }, text: 'Build 3 wooden chairs and a wooden table.' },
      ],
      reward: { xp: { construction: 1600, woodcutting: 400 }, coins: 600, items: { nails: 100 } } }),
    N({ id: 'firstorder', name: "The Fletcher's First Order", giver: 'wren',
      desc: "The Windholt watch has ordered arrows and Wren's apprentice has run off. Fletch them, and Wren will pay in kind.",
      steps: [
        { type: 'give', items: { arrow_shaft: 30 }, text: 'Carve and bring 30 arrow shafts.' },
        { type: 'give', items: { bronze_arrows: 30 }, text: 'Fletch and bring 30 bronze arrows.' },
      ],
      reward: { xp: { fletching: 1300, ranged: 600 }, coins: 500, items: { iron_arrows: 100 } } }),
    N({ id: 'stickyfingers', name: 'Sticky Fingers', giver: 'mags', req: { skills: { thieving: 10 } },
      desc: "Mags runs a 'shop' with no stock and no questions. Fetch a few things from the market stalls, quietly.",
      steps: [
        { type: 'give', items: { bread: 3 }, text: 'Lift 3 loaves of bread from a bakery stall.' },
        { type: 'give', items: { cabbage_seed: 3 }, text: 'Lift 3 cabbage seeds from a seed stall.' },
      ],
      reward: { xp: { thieving: 1100, agility: 300 }, coins: 700, items: { nightfinger_mask: 1 } } }),
    N({ id: 'wolvesatthedoor', name: 'Wolves at the Door', giver: 'garrick', diff: 'Intermediate', req: { skills: { attack: 25, defence: 20 } },
      desc: "Grey wolves are taking Garrick's sheep one by one. He needs someone handy with a blade.",
      steps: [
        { type: 'kill', mon: 'boar', n: 4, text: 'Chase off 4 wild boars trampling the pasture.' },
        { type: 'kill', mon: 'wolf', n: 5, text: 'Drive off 5 grey wolves.' },
      ],
      reward: { xp: { attack: 1500, strength: 1500, defence: 1500, hitpoints: 600 }, coins: 800, items: { shepherds_cloak: 1 } } }),
    N({ id: 'sparks', name: 'Sparks and Tides', giver: 'pim', req: { skills: { runecraft: 5 } },
      desc: "Pim is meant to be studying rune magic but has never bound a rune. Show how it's done, and Pim will share notes.",
      steps: [
        { type: 'give', items: { aether_shard: 10 }, text: 'Bring 10 aether shards.' },
        { type: 'give', items: { spark_rune: 25, tide_rune: 15 }, text: 'Bind and bring 25 spark runes and 15 tide runes.' },
      ],
      reward: { xp: { runecraft: 1500, magic: 900 }, coins: 500, items: { apprentice_staff: 1, spark_rune: 100 } } }),
    N({ id: 'simpleremedy', name: 'A Simple Remedy', giver: 'tilly',
      desc: "Tilly's grandson has a fever. A keen draught would help, if someone could brew one.",
      steps: [
        { type: 'give', items: { brightleaf: 3 }, text: 'Bring 3 brightleaf (field rats sometimes carry it).' },
        { type: 'give', items: { keen_draught: 2 }, text: 'Brew and bring 2 keen draughts.' },
      ],
      reward: { xp: { herblore: 1100, farming: 500 }, coins: 400, items: { brightleaf_seed: 5 } } }),
  ];
  // the new jobs sit after the first Novice quests, so the journal (and the bot) meet them early
  const at = G.QUESTS.findIndex(q => q.id === 'letters') + 1;
  G.QUESTS.splice(at, 0, ...NEW);
  for (const q of NEW) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();
