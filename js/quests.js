// Idlemoor — quests: quest givers in the towns, steps (bring items, defeat monsters, travel, carry messages),
// rewards (XP, coins, unique items, quest points) and a quest cape for finishing them all.
(function () {
  const G = window.G, item = G.item;

  // ------------------------------------------------------------ quest givers: [town, offset from the lodestone] and how they look
  G.QUEST_GIVERS = {
    marta:  { name: 'Marta the Cook',        town: 'Idlemoor',    dx: -4, dy: 3,  skin: '#e0b090', hair: '#8a5a3a', body: '#f0ece0', legs: '#5a4a3a', belt: '#c84a3a' },
    tobin:  { name: 'Tobin the Innkeeper',   town: 'Idlemoor',    dx: 4,  dy: 3,  skin: '#c99a76', hair: '#3a2a1a', body: '#6a3a2a', legs: '#3a3028', belt: '#d8b040' },
    oswin:  { name: 'Oswin the Smith',       town: 'Hollowmere',  dx: 4,  dy: 3,  skin: '#b07a56', hair: '#2a1a10', body: '#4a4a50', legs: '#2a2a30', belt: '#7a5530', weapon: { shape: 'hammer', c: '#8d9196' } },
    pell:   { name: 'Postmaster Pell',       town: 'Brackenford', dx: -4, dy: 3,  skin: '#e8c0a0', hair: '#c8c8c8', body: '#3a5a8a', legs: '#2a3048', belt: '#d8b040' },
    hale:   { name: 'Captain Hale',          town: 'Eastmarch',   dx: 4,  dy: 3,  skin: '#c99a76', hair: '#5a3a20', body: '#8a2a2a', legs: '#3a3a40', belt: '#2a2a2a', weapon: { shape: 'sword', c: '#cfd6dd' } },
    rook:   { name: 'Rook the Trapper',      town: 'Windholt',    dx: -4, dy: 3,  skin: '#d0a07a', hair: '#6a4a2a', body: '#6a5a3a', legs: '#4a3a2a', belt: '#3a2a1a' },
    ingrid: { name: 'Ingrid Frostforge',     town: 'Frosthaven',  dx: -4, dy: 3,  skin: '#f0d0b8', hair: '#f0e0a0', body: '#5a7a9a', legs: '#3a4a5a', belt: '#8d9196', weapon: { shape: 'hammer', c: '#3d6fd1' } },
    nan:    { name: 'Old Nan',               town: 'Mirefen',     dx: 4,  dy: 3,  skin: '#b8a080', hair: '#e8e8e8', body: '#3a5a3a', legs: '#2a3a2a', belt: '#8a6a3a' },
    bryn:   { name: 'Sentry Bryn',           town: 'Westwatch',   dx: 4,  dy: 3,  skin: '#a87050', hair: '#1a1a1a', body: '#4a6a3a', legs: '#3a3a2a', belt: '#6a4a2a', weapon: { shape: 'bow', c: '#a8783a' } },
    elda:   { name: 'Elda the Runebinder',   town: 'Dunmere',     dx: -4, dy: 3,  skin: '#e0b090', hair: '#6a3a8a', body: '#5a3a7a', legs: '#3a2a4a', belt: '#e07ad0', weapon: { shape: 'staff', c: '#7a5aa8' } },
    zaid:   { name: 'Zaid the Wayfarer',     town: 'Sunhaven',    dx: -4, dy: 3,  skin: '#8a5a3a', hair: '#1a1a1a', body: '#e8d8b0', legs: '#c8a870', belt: '#c84a3a' },
    kai:    { name: 'Kai the Fisher',        town: 'Palmreach',   dx: 4,  dy: 3,  skin: '#a8703a', hair: '#2a1a10', body: '#3a8a9a', legs: '#c8b080', belt: '#e8e0cc' },
    vessa:  { name: 'Vessa Ashborn',         town: 'Cinderport',  dx: 4,  dy: 3,  skin: '#c08060', hair: '#c83a1a', body: '#3a2a28', legs: '#2a1a18', belt: '#e0602a', weapon: { shape: 'staff', c: '#3a2c28' } },
    corvin: { name: 'Grandmaster Corvin',    town: 'Ravenscar',   dx: 4,  dy: 3,  skin: '#d0a888', hair: '#e8e8e8', body: '#1a1a24', legs: '#1a1a20', belt: '#c040ff', weapon: { shape: 'sword', c: '#c040ff' } },
  };

  // ------------------------------------------------------------ quest reward items
  const I = (id, o) => item(id, Object.assign({ value: 500, questItem: true }, o));
  I('sealed_letter', { name: 'Sealed letter', value: 0, noTrade: true, icon: { shape: 'scroll', c: '#e8dcb0' } });
  I('ledger_of_debts', { name: 'Ledger of debts', value: 0, noTrade: true, icon: { shape: 'scroll', c: '#8a5a3a' } });
  I('innkeepers_apron', { name: "Innkeeper's apron", slot: 'cape', def: 2, acc: 2, str: 2, value: 400, icon: { shape: 'cape', c: '#e8e0cc' } });
  I('smiths_gauntlets', { name: "Smith's gauntlets", slot: 'hands', def: 6, acc: 4, str: 6, req: { defence: 15 }, value: 1500, icon: { shape: 'gloves', c: '#6a6a70' } });
  I('couriers_boots', { name: "Courier's boots", slot: 'feet', def: 4, racc: 4, macc: 4, value: 1200, icon: { shape: 'boots', c: '#3a5a8a' } });
  I('hales_signet', { name: "Hale's signet", slot: 'ring', acc: 8, str: 6, def: 4, req: { attack: 20 }, value: 3000, icon: { shape: 'ring', c: '#cfd6dd', c2: '#c83a3a' } });
  I('trappers_cloak', { name: "Trapper's cloak", slot: 'cape', def: 6, racc: 10, rstr: 2, req: { ranged: 20 }, value: 3500, icon: { shape: 'cape', c: '#6a5a3a' } });
  I('frostforge_shield', { name: 'Frostforge shield', slot: 'shield', def: 34, acc: 4, req: { defence: 30 }, value: 9000, icon: { shape: 'shield', c: '#86c8e8' } });
  I('mirewitch_amulet', { name: 'Mirewitch amulet', slot: 'neck', macc: 12, mdmg: 4, def: 4, req: { magic: 25 }, value: 6000, icon: { shape: 'amulet', c: '#3a5a3a', c2: '#4ac04a' } });
  I('watchers_quiver', { name: "Watcher's quiver", slot: 'cape', racc: 14, rstr: 5, def: 6, req: { ranged: 30 }, value: 8000, icon: { shape: 'cape', c: '#4a6a3a' } });
  I('runebinders_focus', { name: "Runebinder's focus", slot: 'ring', macc: 10, mdmg: 4, req: { magic: 30 }, value: 8000, icon: { shape: 'ring', c: '#ecc63a', c2: '#e07ad0' } });
  I('sunstone_amulet', { name: 'Sunstone amulet', slot: 'neck', acc: 12, str: 10, racc: 10, macc: 10, def: 6, req: { defence: 40 }, value: 20000, icon: { shape: 'amulet', c: '#ecc63a', c2: '#f0b020' } });
  I('tidecaller_ring', { name: 'Tidecaller ring', slot: 'ring', def: 6, racc: 8, macc: 8, value: 12000, icon: { shape: 'ring', c: '#3a8a9a', c2: '#6ab0f0' } });
  I('ashborn_boots', { name: 'Ashborn boots', slot: 'feet', def: 16, acc: 6, str: 6, racc: 6, macc: 6, req: { defence: 50 }, value: 30000, icon: { shape: 'boots', c: '#3a2a28' } });
  I('ravenscar_cape', { name: 'Ravenscar cape', slot: 'cape', def: 14, acc: 12, str: 12, racc: 12, rstr: 4, macc: 12, mdmg: 4, req: { defence: 60 }, value: 60000, icon: { shape: 'cape', c: '#1a1a24' } });
  I('quest_cape', { name: 'Quest cape', slot: 'cape', def: 16, acc: 14, str: 14, racc: 14, rstr: 6, macc: 14, mdmg: 6, value: 99000, icon: { shape: 'cape', c: '#3a5ad8' } });

  // ------------------------------------------------------------ the quests
  // step types: give (hand items to an npc), kill (defeat monsters), visit (walk into a town), talk (speak to an npc)
  // steps with no `npc` happen at the quest giver. After the last step you return to the giver for the reward.
  G.QUESTS = [
    { id: 'feast', name: 'A Feast for Idlemoor', giver: 'marta', diff: 'Novice', qp: 1,
      desc: "Marta is cooking for the harvest feast and the larder is bare. She needs fresh food, and fast.",
      steps: [
        { type: 'give', items: { shrimp: 5 }, text: 'Bring Marta 5 cooked shrimp.' },
        { type: 'give', items: { cooked_chicken: 3, bread: 2 }, text: 'Bring Marta 3 cooked chicken and 2 loaves of bread.' },
      ],
      reward: { xp: { cooking: 800, fishing: 400 }, coins: 300, items: { lobster: 5 } } },
    { id: 'cellar', name: 'Rats in the Cellar', giver: 'tobin', diff: 'Novice', qp: 1,
      desc: "Something has been gnawing through Tobin's barrels. He suspects rats, and worse things in the woods beyond.",
      steps: [
        { type: 'kill', mon: 'rat', n: 6, text: 'Clear out 6 field rats.' },
        { type: 'kill', mon: 'boar', n: 4, text: 'Drive off 4 wild boars from the woods.' },
      ],
      reward: { xp: { attack: 600, strength: 600, defence: 600 }, coins: 500, items: { innkeepers_apron: 1 } } },
    { id: 'apprentice', name: "The Smith's Apprentice", giver: 'oswin', diff: 'Novice', qp: 1, req: { skills: { smithing: 10 } },
      desc: "Oswin is looking for an apprentice. Prove you can work a forge and he'll lend you his old gauntlets.",
      steps: [
        { type: 'give', items: { bronze_bar: 5 }, text: 'Smelt and bring 5 bronze bars.' },
        { type: 'give', items: { iron_bar: 5 }, text: 'Smelt and bring 5 iron bars.' },
        { type: 'give', items: { iron_helm: 1 }, text: 'Smith an iron helm and show it to Oswin.' },
      ],
      reward: { xp: { smithing: 2500, mining: 1000 }, coins: 800, items: { smiths_gauntlets: 1 } } },
    { id: 'letters', name: 'Lost Letters', giver: 'pell', diff: 'Novice', qp: 1,
      desc: "The courier has quit, and three urgent letters are going nowhere. Pell needs someone with sturdy boots.",
      start: { items: { sealed_letter: 1 } },
      steps: [
        { type: 'talk', npc: 'hale', take: { sealed_letter: 1 }, text: 'Deliver the sealed letter to Captain Hale in Eastmarch.' },
        { type: 'visit', town: 'Windholt', text: "Carry Hale's reply north to Windholt." },
        { type: 'talk', npc: 'rook', text: 'Give the reply to Rook the Trapper in Windholt.' },
      ],
      reward: { xp: { agility: 1500, sailing: 800 }, coins: 1200, items: { couriers_boots: 1 } } },
    { id: 'bandits', name: 'Bandit Trouble', giver: 'hale', diff: 'Intermediate', qp: 2, req: { skills: { attack: 15 } },
      desc: "Road bandits have been robbing every cart into Eastmarch. Hale wants them dealt with, and their ledger found.",
      steps: [
        { type: 'kill', mon: 'bandit', n: 10, text: 'Defeat 10 road bandits.' },
        { type: 'kill', mon: 'bandit', n: 5, loot: 'ledger_of_debts', text: "Keep hunting bandits until one drops their ledger (5 more)." },
        { type: 'give', items: { ledger_of_debts: 1 }, text: 'Bring the ledger of debts to Captain Hale.' },
      ],
      reward: { xp: { attack: 3000, strength: 3000, defence: 2000, hitpoints: 1500 }, coins: 2500, items: { hales_signet: 1 } } },
    { id: 'huntersmoon', name: "Hunter's Moon", giver: 'rook', diff: 'Intermediate', qp: 1, req: { skills: { hunter: 20 } },
      desc: "Rook is sewing a winter cloak and needs pelts. If you're handy with a trap, he'll share his secrets.",
      steps: [
        { type: 'give', items: { hare_pelt: 5, hare_wool: 5 }, text: 'Bring 5 hare pelts and 5 hare wool.' },
        { type: 'give', items: { fox_fur: 5 }, text: 'Bring 5 fox furs.' },
        { type: 'kill', mon: 'wolf', n: 5, text: 'Thin out the wolves that keep raiding his traps (5).' },
      ],
      reward: { xp: { hunter: 4000, crafting: 2000, ranged: 1500 }, coins: 1500, items: { trappers_cloak: 1 } } },
    { id: 'frozenforge', name: 'The Frozen Forge', giver: 'ingrid', diff: 'Experienced', qp: 2, req: { skills: { smithing: 30, mining: 30 }, quests: ['apprentice'] },
      desc: "Ingrid's ancestral forge has gone cold, and frost wolves prowl the pass. Relight it with coal and cobalt.",
      steps: [
        { type: 'give', items: { coal: 20 }, text: 'Bring 20 coal to relight the forge.' },
        { type: 'kill', mon: 'frostwolf', n: 6, text: 'Drive off 6 frost wolves from the mountain pass.' },
        { type: 'give', items: { cobalt_bar: 5 }, text: 'Bring 5 cobalt bars for the first heat.' },
      ],
      reward: { xp: { smithing: 10000, mining: 5000, defence: 3000 }, coins: 5000, items: { frostforge_shield: 1 } } },
    { id: 'mirewhispers', name: 'Whispers of the Mire', giver: 'nan', diff: 'Intermediate', qp: 2, req: { skills: { herblore: 12, farming: 15 } },
      desc: "Old Nan hears whispers from the marsh. She needs herbs, a draught, and a quieter swamp.",
      steps: [
        { type: 'give', items: { emberroot: 5 }, text: 'Bring Nan 5 emberroot.' },
        { type: 'kill', mon: 'mireboar', n: 6, text: 'Silence 6 mire boars rooting up her garden.' },
        { type: 'give', items: { might_draught: 2 }, text: 'Brew and bring 2 might draughts.' },
      ],
      reward: { xp: { herblore: 4000, farming: 3000, magic: 2000 }, coins: 2000, items: { mirewitch_amulet: 1 } } },
    { id: 'lookout', name: 'The Westwatch Lookout', giver: 'bryn', diff: 'Intermediate', qp: 2, req: { skills: { ranged: 25 } },
      desc: "Bryn's tower watches the western coast, but supplies are low and jackals stalk the dunes to the south.",
      steps: [
        { type: 'give', items: { iron_arrows: 100 }, text: 'Bring Bryn 100 iron arrows.' },
        { type: 'visit', town: 'Dunmere', text: 'Scout south to Dunmere.' },
        { type: 'kill', mon: 'jackal', n: 8, text: 'Defeat 8 dune jackals.' },
      ],
      reward: { xp: { ranged: 6000, fletching: 3000 }, coins: 3000, items: { watchers_quiver: 1 } } },
    { id: 'runebinder', name: "The Runebinder's Request", giver: 'elda', diff: 'Intermediate', qp: 1, req: { skills: { runecraft: 14 } },
      desc: "Elda is mapping the old altars. She needs shards to study and runes to prove the altars still work.",
      steps: [
        { type: 'give', items: { aether_shard: 25 }, text: 'Bring 25 aether shards.' },
        { type: 'give', items: { stone_rune: 30, ember_rune: 30 }, text: 'Bind and bring 30 stone runes and 30 ember runes.' },
      ],
      reward: { xp: { runecraft: 5000, magic: 3000 }, coins: 2000, items: { runebinders_focus: 1, focus_rune: 200 } } },
    { id: 'sunsands', name: 'Sands of Sunhaven', giver: 'zaid', diff: 'Experienced', qp: 2, req: { skills: { hunter: 30 }, qp: 3 },
      desc: "Zaid swears a sunstone lies buried where the sand golems walk. He just needs someone to clear the way.",
      steps: [
        { type: 'visit', town: 'Dustfall', text: 'Travel south to Dustfall.' },
        { type: 'kill', mon: 'sandgolem', n: 6, text: 'Defeat 6 sand golems.' },
        { type: 'give', items: { lizard_skin: 4, dune_silk: 4 }, text: 'Bring 4 lizard skins and 4 dune silk to wrap the stone.' },
      ],
      reward: { xp: { hunter: 6000, attack: 4000, strength: 4000, defence: 4000 }, coins: 8000, items: { sunstone_amulet: 1 } } },
    { id: 'tides', name: 'Tides of Palmreach', giver: 'kai', diff: 'Experienced', qp: 2, req: { skills: { fishing: 40, cooking: 40 } },
      desc: "The great tide feast is coming and Kai's nets are torn. Bring the catch, and sail the long way round.",
      steps: [
        { type: 'give', items: { lobster: 10 }, text: 'Bring 10 cooked lobsters.' },
        { type: 'visit', town: 'Cinderport', text: 'Sail to Cinderport to trade for netting.' },
        { type: 'give', items: { swordfish: 5 }, text: 'Bring 5 cooked swordfish.' },
      ],
      reward: { xp: { fishing: 8000, cooking: 6000, sailing: 4000 }, coins: 6000, items: { tidecaller_ring: 1 } } },
    { id: 'cinders', name: 'Cinders and Ash', giver: 'vessa', diff: 'Master', qp: 3, req: { skills: { smithing: 50, defence: 50 }, quests: ['frozenforge'] },
      desc: "Cinder golems have woken in the ash fields. Vessa can bind them, if you can stand the heat.",
      steps: [
        { type: 'kill', mon: 'cindergolem', n: 6, text: 'Defeat 6 cinder golems.' },
        { type: 'give', items: { emberite_bar: 5, newt_scale: 5 }, text: 'Bring 5 emberite bars and 5 newt scales for the binding.' },
      ],
      reward: { xp: { smithing: 20000, defence: 15000, hitpoints: 10000 }, coins: 20000, items: { ashborn_boots: 1 } } },
    { id: 'blightbelow', name: 'The Blight Below', giver: 'corvin', diff: 'Grandmaster', qp: 4, req: { skills: { attack: 60, defence: 60 }, qp: 12 },
      desc: "The blight is spreading from a warlord's camp. Corvin needs a proven hero to end it.",
      steps: [
        { type: 'kill', mon: 'marauder', n: 10, text: 'Defeat 10 blight marauders.' },
        { type: 'kill', mon: 'blightwolf', n: 8, text: 'Defeat 8 blight wolves.' },
        { type: 'kill', mon: 'warlord', n: 1, text: 'Defeat the blight warlord himself.' },
      ],
      reward: { xp: { attack: 40000, strength: 40000, defence: 40000, slayer: 20000 }, coins: 50000, items: { ravenscar_cape: 1 } } },
  ];
  G.QUEST_BY_ID = Object.fromEntries(G.QUESTS.map(q => [q.id, q]));
  G.QP_TOTAL = G.QUESTS.reduce((a, q) => a + q.qp, 0);

  // ------------------------------------------------------------ player state: p.quests[id] = { s: step index (steps.length = report back, -1 = done), n: kill count }
  const P = () => G.player;
  const qs = () => (P().quests = P().quests || {});
  G.questState = id => { const st = qs()[id]; return !st ? 'new' : st.s < 0 ? 'done' : 'active'; };
  G.questPoints = () => G.QUESTS.reduce((a, q) => a + (G.questState(q.id) === 'done' ? q.qp : 0), 0);
  G.questReqs = q => {
    const out = [], r = q.req || {};
    for (const s in r.skills || {}) out.push({ text: `${G.SKILL_INFO[s].name} ${r.skills[s]}`, ok: G.lvl(s) >= r.skills[s] });
    for (const id of r.quests || []) out.push({ text: `Complete ${G.QUEST_BY_ID[id].name}`, ok: G.questState(id) === 'done' });
    if (r.qp) out.push({ text: `${r.qp} quest points`, ok: G.questPoints() >= r.qp });
    return out;
  };
  G.canStartQuest = q => G.questState(q.id) === 'new' && G.questReqs(q).every(x => x.ok);
  G.questStep = q => { const st = qs()[q.id]; return st && st.s >= 0 && st.s < q.steps.length ? q.steps[st.s] : null; };
  const stepNpc = (q, step) => step.npc || q.giver;
  const hasItems = items => Object.entries(items).every(([id, n]) => G.invCount(id) >= n);

  const advance = q => {
    const st = qs()[q.id]; st.s++; st.n = 0;
    const next = G.questStep(q);
    G.msg(next ? `Quest updated — ${q.name}: ${next.text}` : `Quest updated — ${q.name}: return to ${G.QUEST_GIVERS[q.giver].name} in ${G.QUEST_GIVERS[q.giver].town}.`, 'lvl');
    if (next && next.type === 'visit') checkVisit();
    G.dirty.quests = true;
  };
  G.startQuest = id => {
    const q = G.QUEST_BY_ID[id]; if (!G.canStartQuest(q)) return false;
    if (q.start && q.start.items) {
      const need = Object.keys(q.start.items).length;
      if (G.invFree() < need) { G.msg('You need some free inventory space to start this quest.'); return false; }
      for (const [iid, n] of Object.entries(q.start.items)) G.invAdd(iid, n);
    }
    qs()[id] = { s: 0, n: 0 };
    G.msg(`Quest started: ${q.name}. ${q.steps[0].text}`, 'lvl');
    checkVisit(); G.dirty.quests = true;
    return true;
  };
  G.giveQuestItems = id => {
    const q = G.QUEST_BY_ID[id], step = G.questStep(q);
    if (!step || step.type !== 'give' || !hasItems(step.items)) return false;
    for (const [iid, n] of Object.entries(step.items)) G.invRemove(iid, n);
    advance(q); return true;
  };
  G.talkQuest = id => {
    const q = G.QUEST_BY_ID[id], step = G.questStep(q);
    if (!step || step.type !== 'talk') return false;
    if (step.take && !hasItems(step.take)) { G.msg(`You need to bring the ${Object.keys(step.take).map(i => G.ITEMS[i].name.toLowerCase()).join(', ')}.`); return false; }
    for (const [iid, n] of Object.entries(step.take || {})) G.invRemove(iid, n);
    advance(q); return true;
  };
  G.finishQuest = id => {
    const q = G.QUEST_BY_ID[id], st = qs()[id];
    if (!st || st.s !== q.steps.length) return false;
    const r = q.reward, items = Object.entries(r.items || {});
    st.s = -1;
    for (const s in r.xp || {}) G.addXp(s, r.xp[s]);
    if (r.coins) P().coins += r.coins;
    for (const [iid, n] of items) { if (G.canAdd(iid)) G.invAdd(iid, n); else P().bank[iid] = (P().bank[iid] || 0) + n; }
    G.clog.act('quest:' + q.diff);
    for (const [iid, n] of items) G.clog.find('quest:' + q.diff, iid, n);
    G.msg(`Quest complete: ${q.name}! You gain ${q.qp} quest point${q.qp > 1 ? 's' : ''}.`, 'lvl');
    if (G.QUESTS.every(x => G.questState(x.id) === 'done')) {
      if (G.canAdd('quest_cape')) G.invAdd('quest_cape', 1); else P().bank.quest_cape = (P().bank.quest_cape || 0) + 1;
      G.clog.find('quest:Grandmaster', 'quest_cape');
      G.msg('You have completed every quest in the land! You receive the Quest cape.', 'lvl');
    }
    G.dirty.quests = G.dirty.inv = G.dirty.skills = G.dirty.bank = true;
    if (G.ui && G.ui.questComplete) G.ui.questComplete(q);
    return true;
  };

  // kills: called from the engine whenever a monster dies
  G.questKill = type => {
    for (const q of G.QUESTS) {
      const step = G.questStep(q); if (!step || step.type !== 'kill' || step.mon !== type) continue;
      const st = qs()[q.id]; st.n++;
      if (st.n >= step.n) {
        if (step.loot) { if (G.canAdd(step.loot)) G.invAdd(step.loot, 1); else P().bank[step.loot] = 1; G.msg(`You find the ${G.ITEMS[step.loot].name.toLowerCase()}!`, 'lvl'); }
        advance(q);
      } else if (!G.fastMode && (st.n % Math.max(1, Math.ceil(step.n / 5)) === 0)) G.msg(`${q.name}: ${st.n}/${step.n} ${G.plural(G.MONSTERS[type].name)}`, 'xp');
      G.dirty.quests = true;
    }
  };
  // visits: checked every few ticks
  const checkVisit = () => {
    const p = P();
    for (const q of G.QUESTS) {
      const step = G.questStep(q); if (!step || step.type !== 'visit') continue;
      const tw = G.townAt(p.x, p.y, 2);
      if (tw && tw.name === step.town) advance(q);
    }
  };
  const oldStep = G.step;
  G.step = function () { oldStep.apply(this, arguments); if (G.tickCount % 5 === 0) checkVisit(); };

  // what an npc has for you: '?' (something to hand in / report), '!' (a quest you can start), or ''
  G.questMarker = gid => {
    let mark = '';
    for (const q of G.QUESTS) {
      const st = qs()[q.id];
      if (st && st.s === q.steps.length && q.giver === gid) return '?';
      const step = G.questStep(q);
      if (step && stepNpc(q, step) === gid && (step.type === 'talk' || (step.type === 'give' && hasItems(step.items)))) return '?';
      if (q.giver === gid && G.canStartQuest(q)) mark = '!';
    }
    return mark;
  };
  // everything an npc can talk to you about
  G.questsAt = gid => G.QUESTS.filter(q => {
    if (q.giver === gid) return true;
    const step = G.questStep(q); return step && stepNpc(q, step) === gid && step.type === 'talk';
  });

  // ------------------------------------------------------------ place the quest givers (no random numbers, so the world stays the same)
  G.addQuestGivers = () => {
    const W = G.W;
    for (const gid in G.QUEST_GIVERS) {
      const g = G.QUEST_GIVERS[gid], tw = G.TOWNS.find(t => t.name === g.town); if (!tw) continue;
      let spot = null;
      for (let r = 0; r <= 6 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = tw.cx + g.dx + dx, y = tw.cy + g.dy + dy;
        if (!G.walkable(x, y) || G.comp[y * W + x] < 0) continue;
        // keep at least 3 open neighbours so nothing gets walled in
        let open = 0; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (G.walkable(x + ax, y + ay)) open++;
        if (open >= 3) spot = { x, y };
      }
      if (!spot) continue;
      const { x, y } = spot;
      const o = { id: G.objects.length, kind: 'npc', type: 'quest', giver: gid, x, y, depleted: false, respawnAt: 0, block: true, seed: 0.5, comp: G.comp[y * W + x] };
      G.objects.push(o); G.objAt[y * W + x] = o;
      G.chunkObjs[((y / G.CH) | 0) * G.CWc + ((x / G.CH) | 0)].push(o);
      g.obj = o;
    }
  };
})();
