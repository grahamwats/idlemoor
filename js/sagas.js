'use strict';
// ---------------------------------------------------------------------------
// Sagas: quests that cross the sea and span more than one region (the old
// kingdoms, Thalvaren, Eldrenn and the Sunderlands). Most of them are the
// highest-level quests in the game; the first is a gentler courier run.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const Q = (id, name, icon, c, o) => item(id, Object.assign({ name, value: 500, questItem: true, icon: { shape: icon, c, c2: o.c2 } }, o));

  // ------------------------------------------------------------ rewards
  Q('couriers_satchel', "Courier's satchel", 'cape', '#8a6a3a', { slot: 'cape', def: 8, acc: 6, str: 6, racc: 6, macc: 6, value: 40000 });
  Q('cartographers_cloak', "Cartographer's cloak", 'cape', '#c8a868', { slot: 'cape', def: 18, acc: 16, str: 16, racc: 16, rstr: 4, macc: 16, mdmg: 4, req: { defence: 75 }, value: 300000, c2: '#2a3a5a' });
  Q('worldforge_gauntlets', 'Worldforge gauntlets', 'gloves', '#e8c14a', { slot: 'hands', def: 32, acc: 22, str: 22, racc: 6, req: { defence: 95, smithing: 90 }, value: 1500000 });
  Q('feastmasters_amulet', "Feastmaster's amulet", 'amulet', '#d8402a', { slot: 'neck', acc: 16, str: 16, def: 10, racc: 16, macc: 16, value: 900000, c2: '#e8c14a' });
  Q('worldward_staff', 'Worldward staff', 'staff', '#7ad0ff', { slot: 'weapon', magic: true, macc: 104, mdmg: 50, acc: 16, str: 16, speed: 9, req: { magic: 95 }, value: 2500000, c2: '#e8c14a' });
  Q('shorebreaker', 'Shorebreaker', 'greatsword', '#e8c14a', { slot: 'weapon', acc: 158, str: 200, speed: 8, twoHanded: true, req: { attack: 96, strength: 96 }, value: 3000000 });
  Q('four_shores_cape', 'Cape of the Four Shores', 'cape', '#2a3a5a', { slot: 'cape', def: 30, acc: 30, str: 30, racc: 30, rstr: 8, macc: 30, mdmg: 8, req: { defence: 95 }, value: 5000000, c2: '#e8c14a' });

  // ------------------------------------------------------------ the saga's own giver
  G.QUEST_GIVERS.maren = { name: 'Cartographer Maren', town: 'Idlemoor', dx: -6, dy: 0, skin: '#d8b08a', hair: '#3a2a1a', body: '#c8a868', legs: '#3a3a4a', belt: '#2a3a5a', weapon: { shape: 'staff', c: '#8a6a3a' } };

  G.QUESTS.push(
    // a gentler start: one ship, three shores
    { id: 'seapost', name: 'Letters Across the Sea', giver: 'pell', diff: 'Experienced', qp: 2, req: { skills: { sailing: 45, agility: 40 }, quests: ['landfall', 'farshore'] },
      desc: "Postmaster Pell's sacks now hold letters for places he'd never heard of. Somebody who has a boat should take them.",
      steps: [
        { type: 'talk', npc: 'brannoc', text: 'Carry the Thalvaren sack to Harbourmaster Brannoc in Thalgard.' },
        { type: 'talk', npc: 'ondine', text: 'Carry the Eldrenn sack to Harbourmistress Ondine in Kingsreach.' },
        { type: 'talk', npc: 'pell', text: 'Report back to Postmaster Pell in Brackenford.' },
      ],
      reward: { xp: { sailing: 15000, agility: 10000 }, coins: 15000, items: { couriers_satchel: 1 } } },

    // the saga proper
    { id: 'fourshores', name: 'The Four Shores', giver: 'maren', diff: 'Master', qp: 4, req: { skills: { sailing: 80, agility: 75 }, qp: 80, quests: ['landfall', 'farshore', 'southward'] },
      desc: "Maren is drawing the first map with all four shores on it. She needs someone who has walked every one of them to check her work.",
      steps: [
        { type: 'visit', town: 'Shardfall', text: 'Chart the far end of Thalvaren at Shardfall.' },
        { type: 'talk', npc: 'brannoc', text: 'Compare charts with Harbourmaster Brannoc in Thalgard.' },
        { type: 'visit', town: 'Larkspur', text: 'Chart the western woods of Eldrenn at Larkspur.' },
        { type: 'talk', npc: 'ondine', text: 'Compare charts with Harbourmistress Ondine in Kingsreach.' },
        { type: 'visit', town: 'Duskcrown', text: 'Chart the end of the Sunderlands at Duskcrown.' },
        { type: 'talk', npc: 'maren', text: 'Bring the corrected charts back to Maren in Idlemoor.' },
      ],
      reward: { xp: { sailing: 100000, agility: 80000 }, coins: 100000, items: { cartographers_cloak: 1 } } },

    { id: 'worldforge', name: 'Metal of Every Shore', giver: 'maren', diff: 'Grandmaster', qp: 4, req: { skills: { smithing: 92, mining: 90 }, quests: ['fourshores', 'cinders', 'glimmerlight', 'cindertyrant'] },
      desc: "Every shore has its forge, and every forge has one smith who thinks theirs is the best. Maren wants a set of map-weights cast from all of them, and none of the smiths will work with each other.",
      steps: [
        { type: 'give', npc: 'vessa', items: { emberite_bar: 10 }, text: 'Bring Vessa Ashborn in Cinderport 10 emberite bars.' },
        { type: 'give', npc: 'orla', items: { umbrite_bar: 10 }, text: 'Bring Orla Glimmerhand in Glimmerhold 10 umbrite bars.' },
        { type: 'give', npc: 'osric', items: { solarite_bar: 10 }, text: 'Bring Assayer Osric in Coppergate 10 solarite bars.' },
        { type: 'give', npc: 'brann', items: { starmetal_bar: 10 }, text: 'Bring Forgemaster Brann in Cinderhollow 10 starmetal bars.' },
        { type: 'talk', npc: 'maren', text: 'Return to Maren with the four map-weights.' },
      ],
      reward: { xp: { smithing: 200000, mining: 150000 }, coins: 200000, items: { worldforge_gauntlets: 1 } } },

    { id: 'fourfeasts', name: 'A Feast of Four Shores', giver: 'maren', diff: 'Grandmaster', qp: 3, req: { skills: { cooking: 92, fishing: 90, farming: 80 }, quests: ['fourshores', 'kingsfeast', 'veiltrade'] },
      desc: "To celebrate the finished map, Maren has promised a feast in every harbour. She has not told any of the cooks yet.",
      steps: [
        { type: 'give', npc: 'marta', items: { shark: 20 }, text: 'Bring Marta the Cook in Idlemoor 20 sharks.' },
        { type: 'give', npc: 'brannoc', items: { anglerfish: 20 }, text: 'Bring Harbourmaster Brannoc in Thalgard 20 anglerfish.' },
        { type: 'give', npc: 'ondine', items: { pumpkin: 20 }, text: 'Bring Harbourmistress Ondine in Kingsreach 20 pumpkins.' },
        { type: 'give', npc: 'harrow', items: { manta_ray: 20 }, text: 'Bring Portwarden Harrow in Southmoor 20 manta rays.' },
        { type: 'talk', npc: 'maren', text: 'Tell Maren the feasts are ready.' },
      ],
      reward: { xp: { cooking: 180000, fishing: 150000, farming: 80000 }, coins: 150000, items: { feastmasters_amulet: 1 } } },

    { id: 'worldwards', name: 'The Rift Wards', giver: 'maren', diff: 'Grandmaster', qp: 5, req: { skills: { magic: 94, runecraft: 90, prayer: 85 }, quests: ['fourshores', 'gloamfen', 'hollowcrown'] },
      desc: "Maren's map shows something no one else noticed: the rifts under the Sunderlands line up with old ruins on every other shore. Someone has to ward all of them.",
      steps: [
        { type: 'give', npc: 'corvin', items: { void_rune: 400 }, text: 'Bring Grandmaster Corvin in Ravenscar 400 void runes.' },
        { type: 'give', npc: 'ysolde', items: { storm_rune: 400 }, text: 'Bring Ysolde the Unbowed in Voidspire 400 storm runes.' },
        { type: 'give', npc: 'sedge', items: { way_rune: 400 }, text: 'Bring Mother Sedge in Brinewick 400 way runes.' },
        { type: 'kill', mon: 'riftsentinel', n: 15, text: 'Shatter 15 rift sentinels where the rifts are thinnest.' },
        { type: 'give', npc: 'fenorla', items: { rift_shard: 20 }, text: 'Bring Fen-witch Orla in Gloamwick 20 rift shards to close the last ward.' },
      ],
      reward: { xp: { magic: 250000, runecraft: 180000, prayer: 100000 }, coins: 250000, items: { worldward_staff: 1 } } },

    { id: 'everycrown', name: 'Crowns of Every Shore', giver: 'maren', diff: 'Grandmaster', qp: 6, req: { skills: { attack: 96, strength: 96, defence: 95, slayer: 92 }, quests: ['fourshores', 'blightbelow', 'hollowcrown', 'fivehunts', 'sunderedking'] },
      desc: "The beasts at the top of each shore have all come back stronger. Maren marks where they sleep on her map. You do the rest.",
      steps: [
        { type: 'kill', mon: 'ashwyrm', n: 1, text: 'Slay the Elder Ashwyrm in the old kingdoms.' },
        { type: 'kill', mon: 'hollowking', n: 1, text: 'Defeat the Hollow King on Thalvaren.' },
        { type: 'kill', mon: 'brasswyrm', n: 1, text: 'Slay the Brass Wyrm in Eldrenn.' },
        { type: 'kill', mon: 'sunderedking', n: 1, text: 'Defeat the Sundered King in the Sunderlands.' },
        { type: 'talk', npc: 'maren', text: 'Tell Maren every crown has fallen.' },
      ],
      reward: { xp: { attack: 250000, strength: 250000, defence: 200000, slayer: 200000 }, coins: 400000, items: { shorebreaker: 1 } } },

    { id: 'fourshoreslegend', name: 'Legend of the Four Shores', giver: 'maren', diff: 'Grandmaster', qp: 8, req: { skills: { ranged: 95, magic: 95, agility: 90, hunter: 90 }, quests: ['worldforge', 'fourfeasts', 'worldwards', 'everycrown', 'kingsecho'] },
      desc: "The map is finished. Maren wants the four rulers to sign it, and she wants you to be the one who carries it.",
      steps: [
        { type: 'talk', npc: 'wenna', text: 'Show the map to Farmer Wenna in Idlemoor, where it all started.' },
        { type: 'talk', npc: 'ysolde', text: 'Have Ysolde the Unbowed sign for Thalvaren in Voidspire.' },
        { type: 'talk', npc: 'ottilie', text: 'Have Reeve-Queen Ottilie sign for Eldrenn in Kingsreach.' },
        { type: 'talk', npc: 'vashra', text: 'Have Last Herald Vashra sign for the Sunderlands in Duskcrown.' },
        { type: 'talk', npc: 'maren', text: 'Bring the signed map home to Maren.' },
      ],
      reward: { xp: { ranged: 300000, magic: 300000, agility: 200000, hunter: 200000 }, coins: 1000000, items: { four_shores_cape: 1 } } },
  );
  for (const q of G.QUESTS) G.QUEST_BY_ID[q.id] = q;
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);
})();
