'use strict';
// ---------------------------------------------------------------------------
// The bot doing quests: it starts a quest, works out how to get each thing a
// step asks for (buy it, gather it, craft it from parts, or take it from
// monsters), runs the matching gather / craft / combat task until it has
// enough, then walks to the right person, hands it over and claims the reward.
// ---------------------------------------------------------------------------
(function () {
  const B = G.bot, H = B._h;
  const P = () => G.player;
  const name = id => G.ITEMS[id].name.toLowerCase();
  const owned = id => G.haveCount(id) + (P().bank[id] || 0);   // inventory + boxes + bank
  const TOO_STRONG = 15;
  const KILL_PATIENCE = 6000;   // ticks without a single kill before the bot gives up on a kill step   // in "every quest" mode, skip quests with monsters this many levels above you

  // ------------------------------------------------------------ where each item can come from
  let SRC = null;
  const sources = id => {
    if (!SRC) {
      SRC = {};
      const add = (it, s) => (SRC[it] = SRC[it] || []).push(s);
      for (const id of G.SHOP) add(id, { type: 'buy' });
      for (const r of G.RECIPES) if (r.out && !r.legacy) add(r.out, { type: 'recipe', r });
      for (const k in G.TREES) add(G.TREES[k].log, { type: 'gather', skill: 'woodcutting', target: k, lvl: G.TREES[k].lvl });
      for (const k in G.ROCKS) add(G.ROCKS[k].ore, { type: 'gather', skill: 'mining', target: k, lvl: G.ROCKS[k].lvl });
      for (const k in G.SPOTS) for (const f of G.SPOTS[k].fish) add('raw_' + f, { type: 'gather', skill: 'fishing', target: k, lvl: G.FISH[f].lvl });
      for (const k in G.CREATURES) for (const l of G.CREATURES[k].loot) add(l[0], { type: 'gather', skill: 'hunter', target: k, lvl: G.CREATURES[k].lvl });
      for (const k in G.STALLS) for (const l of G.STALLS[k].loot) add(l[0], { type: 'gather', skill: 'thieving', target: k, lvl: G.STALLS[k].lvl });
      for (const k in G.MONSTERS) for (const d of G.MONSTERS[k].drops || []) if ((d.chance || 0) >= 0.02) add(d.id, { type: 'kill', mon: k, chance: d.chance });
      for (const k in G.CROPS) add(k, { type: 'farm', seed: k });
      // motes and dig finds, for items nothing above gives (relics turn up often enough to dig for)
      const late = [];
      for (const k in G.GLIMMERS || {}) late.push([G.GLIMMERS[k].mote, 'channelling', k, G.GLIMMERS[k].lvl]);
      for (const k in G.DIGSITES || {}) for (const id of G.DIGSITES[k].relics.map(r => 'encrusted_' + r).concat(G.DIGSITES[k].finds.map(f => f[0]))) late.push([id, 'excavation', k, G.DIGSITES[k].lvl]);
      const known = new Set(Object.keys(SRC));
      for (const [id, skill, target, lvl] of late) if (!known.has(id)) add(id, { type: 'gather', skill, target, lvl });
      const rank = s => s.type === 'buy' ? 0 : s.type === 'recipe' ? 1 : s.type === 'gather' ? (s.skill === 'thieving' ? 3 : 2) + s.lvl / 1000 : s.type === 'kill' ? 4 + (1 - s.chance) : 5;
      for (const k in SRC) SRC[k].sort((a, b) => rank(a) - rank(b));
    }
    return SRC[id] || [];
  };
  const exists = (kind, type) => G.objects.some(o => o.kind === kind && (!type || o.type === type));

  // a tool kind we don't own: buy the cheapest usable one from the general store
  const toolStep = kind => {
    if (!kind || G.bestTool(kind) || G.bestBankTool(kind)) return null;
    const buy = G.SHOP.map(id => G.ITEMS[id]).filter(it => it.tool === kind && !G.canEquip(it)).sort((a, b) => a.value - b.value)[0];
    if (!buy) return { fail: `no ${G.TOOL_NAMES[kind]} to use` };
    return { buy: buy.id, n: 1, what: buy.name };
  };

  // the next thing to do so that we own n of item id: null = we already do, { fail } = no way, else a step
  const planItem = (id, n, depth = 0, seen = new Set()) => {
    if (owned(id) >= n) return null;
    if (depth > 7 || seen.has(id)) return { fail: `can't get ${name(id)}` };
    seen = new Set(seen).add(id);
    const miss = n - owned(id);
    let fail = null;
    for (const s of sources(id)) {
      const r = trySource(id, s, miss, n, depth, seen);
      if (r && !r.fail) return r;
      if (r) fail = fail || r;
    }
    return fail || { fail: `no way to get ${name(id)}` };
  };
  const trySource = (id, s, miss, n, depth, seen) => {
    const p = P();
    if (s.type === 'buy') {
      const cost = G.ITEMS[id].value * miss;
      if (p.coins + (p.bank.coins || 0) < cost) return { fail: `can't afford ${miss} ${name(id)}` };
      if (cost > 5000 && sources(id).length > 1) return { fail: 'too pricey' };
      return { buy: id, n: miss, what: G.ITEMS[id].name };
    }
    if (s.type === 'recipe') {
      const r = s.r;
      if (G.lvl(r.skill) < r.lvl) return { fail: `need ${G.SKILL_INFO[r.skill].name} ${r.lvl} to make ${name(id)}` };
      if (r.station && !exists(r.station, r.stationType)) return { fail: `no ${r.station} for ${name(id)}` };
      // food can burn: gather a few extra raw ones up front instead of going back again and again
      const keep = r.burn && G.burnChance ? Math.max(0.3, 1 - G.burnChance(r)) : 1;
      const runs = Math.ceil(miss / (r.outQty || 1) / keep);
      for (const [inp, q] of Object.entries(r.inputs)) {
        const sub = planItem(inp, q * runs, depth + 1, seen);
        if (sub) return sub;
      }
      const tool = toolStep(r.tool); if (tool) return tool;
      return { sub: { kind: 'process', recipe: r.id, max: runs }, what: `${r.verb} ${r.name.toLowerCase()}` };
    }
    if (s.type === 'gather') {
      if (G.lvl(s.skill) < s.lvl) return { fail: `need ${G.SKILL_INFO[s.skill].name} ${s.lvl} for ${name(id)}` };
      if (!exists(B.GATHER[s.skill], s.target)) return { fail: `nowhere to get ${name(id)}` };
      const t = { kind: 'gather', skill: s.skill, target: s.target, full: 'bank' };
      const tool = toolStep(B.toolFor(t)); if (tool) return tool;
      const bait = B.targetDef(t).bait;
      if (bait && !owned(bait)) return planItem(bait, 50, depth + 1, seen) || { fail: `no ${name(bait)}` };
      return { sub: t, what: `${G.SKILL_INFO[s.skill].name.toLowerCase()} for ${name(id)}` };
    }
    if (s.type === 'kill') {
      const md = G.MONSTERS[s.mon];
      if (md.boss || md.lvl > G.combatLevel() + TOO_STRONG || !G.monsters.some(m => m.type === s.mon)) return { fail: `no safe way to get ${name(id)}` };
      return { sub: { kind: 'combat', target: s.mon, food: B.questFood(), foodCount: 8, eatAt: 50, loot: true }, what: `${G.plural(md.name)} for ${name(id)}` };
    }
    if (s.type === 'farm') {
      const c = G.CROPS[s.seed];
      if (G.lvl('farming') < c.lvl) return { fail: `need Farming ${c.lvl} to grow ${c.name.toLowerCase()}` };
      if (!owned(s.seed + '_seed')) {   // get some seeds first (buy them, or lift them from a seed stall)
        const sub = G.ITEMS[s.seed + '_seed'] && planItem(s.seed + '_seed', Math.min(12, miss + 2), depth + 1, seen);
        if (!sub || sub.fail) return { fail: `no ${c.name.toLowerCase()} seeds` };
        return sub;
      }
      return { sub: { kind: 'farm', seed: s.seed }, what: `growing ${c.name.toLowerCase()}` };
    }
    return null;
  };
  B.planItem = planItem; B.itemSources = sources; B.toolStep = toolStep;

  // items any active quest still asks for: the bot won't eat these
  const questNeeds = () => {
    const need = new Set();
    for (const q of G.QUESTS) {
      const st = P().quests && P().quests[q.id]; if (!st || st.s < 0) continue;
      for (let i = st.s; i < q.steps.length; i++) for (const id in q.steps[i].items || {}) need.add(id);
    }
    return need;
  };
  B.questFood = () => { const n = questNeeds(); return G.FOOD_IDS.filter(id => !n.has(id)); };

  // ---- can you win this fight? A rough estimate from the same rolls combat uses:
  // how long the kill takes, how much damage you take meanwhile, and whether the food you own
  // (up to a full inventory) covers it with a wide safety margin. Big hitters need a higher eat line.
  const FIGHT_FOOD = 22;
  G.fightOdds = md => {
    const p = P(), b = G.bonuses(), hpMax = G.maxHp();
    const spell = b.type === 'magic' ? G.currentSpell && G.currentSpell() : null;
    const myMax = b.type === 'magic' ? (spell ? spell.max : 0) : G.maxHit();
    const myDps = G.hitChanceVs(md) * (myMax / 2) / Math.max(1, b.speed);
    const ward = p.prayers.includes('warding') ? 0.4 : 1;
    const theirDps = G.monHitChance(md) * (md.maxHit * ward / 2) / Math.max(1, md.speed);
    const ticks = myDps > 0 ? md.hp / myDps : Infinity;
    const taken = theirDps * ticks;
    const foods = B.questFood().filter(id => (p.bank[id] || 0) + G.invCount(id) > 0);
    let left = FIGHT_FOOD, heal = 0;
    for (const id of foods) { const n = Math.min(left, (p.bank[id] || 0) + G.invCount(id)); heal += n * G.ITEMS[id].food; left -= n; if (!left) break; }
    const bigHit = md.maxHit * ward / hpMax;                    // one hit as a share of your health
    const eatAt = Math.min(80, Math.max(50, Math.ceil(bigHit * 100) + 15));
    const usable = hpMax * (1 - eatAt / 100) + heal;            // what you can soak before running dry
    return { ticks, taken, heal, eatAt, foodCount: FIGHT_FOOD - left, win: isFinite(ticks) && bigHit < 0.65 && taken * 1.6 < usable && ticks < 1500 };
  };
  const tooStrong = md => (md.boss || md.lvl > G.combatLevel() + TOO_STRONG) && !G.fightOdds(md).win;

  // can the bot do this whole quest, as far as it can tell right now? null = yes, else the reason
  const questBlocker = q => {
    const fromQuest = new Set(q.steps.map(st => st.loot).filter(Boolean));
    for (const st of q.steps) {
      if (st.type === 'kill') {
        const md = G.MONSTERS[st.mon];
        if (!G.monsters.some(m => m.type === st.mon)) return `no ${G.plural(md.name)} anywhere`;
        if (tooStrong(md)) return `${md.name} (level ${md.lvl}) is too strong for your current gear and food`;
      }
      if (st.type === 'give') for (const [id, n] of Object.entries(st.items)) { if (fromQuest.has(id) || G.ITEMS[id].questItem) continue; const r = planItem(id, n); if (r && r.fail) return r.fail; }
    }
    return null;
  };

  B.questBlocker = questBlocker;

  // which quest to work on: the one asked for, or (every-quest mode) the current one, then other started ones, then new ones
  const pickQuest = t => {
    if (t.quest !== 'all') return G.QUEST_BY_ID[t.quest];
    const ok = q => !B.qBlocked[q.id] && G.questState(q.id) !== 'done';
    const cur = B.qCur && G.QUEST_BY_ID[B.qCur];
    if (cur && ok(cur) && G.questState(cur.id) === 'active') return cur;
    const active = G.QUESTS.find(q => ok(q) && G.questState(q.id) === 'active');
    if (active) return active;
    for (const q of G.QUESTS) {
      if (!ok(q) || !G.canStartQuest(q)) continue;
      const why = questBlocker(q);
      if (why) { B.qBlocked[q.id] = why; continue; }
      return q;
    }
    return null;
  };

  // a step the bot can't do: skip that quest in every-quest mode (true = handled), otherwise let the task stop
  B.questFail = reason => {
    const t = B.task, quest = t.kind === 'goal' ? B.gs && B.gs.a && B.gs.a.quest : t.quest;
    if (quest !== 'all' || !B.qCur || B.qBlocked[B.qCur]) return false;
    B.qBlocked[B.qCur] = reason;
    G.msg(`The bot skips ${G.QUEST_BY_ID[B.qCur].name} for now: ${reason}.`, 'bot');
    B.sub = null; B.subKey = ''; B.state = 'work'; B.qCur = null;
    G.player.action = null; G.player.path = [];
    return true;
  };

  // ------------------------------------------------------------ what to do next for a quest
  const npcObj = gid => G.QUEST_GIVERS[gid].obj;
  const decide = q => {
    const st = G.questState(q.id), giver = G.QUEST_GIVERS[q.giver];
    if (st === 'new') {
      const need = Object.keys((q.start && q.start.items) || {}).length;
      if (G.invFree() < need) return { bank: {} };
      return { npc: npcObj(q.giver), cb: () => G.startQuest(q.id), what: `Talking to ${giver.name} to start ${q.name}` };
    }
    const step = G.questStep(q);
    if (!step) {   // all steps done: back to the giver for the reward
      if (G.invFree() < Object.keys(q.reward.items || {}).length) return { bank: {} };
      return { npc: npcObj(q.giver), cb: () => { if (G.finishQuest(q.id)) B.stats.quests = (B.stats.quests || 0) + 1; }, what: `Returning to ${giver.name} for the reward` };
    }
    const who = step.npc || q.giver, wname = G.QUEST_GIVERS[who].name;
    if (step.type === 'talk') {
      for (const [id, n] of Object.entries(step.take || {})) {
        if (G.invCount(id) >= n) continue;
        if ((P().bank[id] || 0) + G.invCount(id) >= n) return { bank: step.take };
        return { fail: `the ${name(id)} is lost` };
      }
      return { npc: npcObj(who), cb: () => G.talkQuest(q.id), what: `Taking a message to ${wname}` };
    }
    if (step.type === 'visit') return { visit: step.town };
    if (step.type === 'kill') {
      const md = G.MONSTERS[step.mon], key = `${q.id}:${P().quests[q.id].s}:${P().quests[q.id].n}`;
      if (!G.monsters.some(m => m.type === step.mon)) return { fail: `no ${G.plural(md.name)} anywhere` };
      // no kill for a long time (losing every fight, running out of food): give up on it for now
      if (B.killWatch && B.killWatch.key === key) { if (G.tickCount - B.killWatch.since > KILL_PATIENCE) { B.killWatch = null; return { fail: `can't beat ${G.plural(md.name)} with your current gear and food` }; } }
      else B.killWatch = { key, since: G.tickCount };
      // a big fight (a boss, or anything well above you) gets a full load of food and an earlier eat line
      const big = md.boss || md.lvl > G.combatLevel() + TOO_STRONG, odds = big ? G.fightOdds(md) : null;
      return { sub: { kind: 'combat', target: step.mon, food: B.questFood(), foodCount: big ? Math.max(8, odds.foodCount) : 8, eatAt: big ? odds.eatAt : 50, loot: big }, what: `${md.boss ? 'Fighting' : 'Defeating'} ${md.boss ? md.name : G.plural(md.name)} (${(P().quests[q.id].n || 0)}/${step.n})` };
    }
    // give: get everything, carry it, hand it over
    for (const [id, n] of Object.entries(step.items)) {
      const r = planItem(id, n);
      if (r) return r.fail ? r : Object.assign(r, { what: `Getting ${n} ${name(id)}: ${r.what}` });
    }
    if (Object.entries(step.items).some(([id, n]) => G.invCount(id) < n)) return { bank: step.items };
    return { npc: npcObj(who), cb: () => G.giveQuestItems(q.id), what: `Bringing the items to ${wname}` };
  };

  // walk (or teleport / sail) to an object, then run cb next to it
  const goTo = (o, opts, what) => {
    const p = P();
    if (B.lodeHop([o])) return;
    if (o.comp >= 0 && o.comp !== H.compOf(p.x, p.y)) { if (!H.voyage([o], what)) B.stop(`can't reach ${what}`); return; }
    if (!G.interact(o, Object.assign({ silent: true }, opts))) B.stop(`can't reach ${what}`);
  };

  B.questTick = t => {
    const p = P();
    if (H.busy('bank') || H.busy('shop') || H.busy('npc') || H.busy('dock')) return;
    const q = pickQuest(t);
    if (!q) {
      const skipped = Object.entries(B.qBlocked).map(([id, why]) => `${G.QUEST_BY_ID[id].name} (${why})`);
      if (skipped.length) G.msg(`Quests the bot couldn't do yet: ${skipped.join('; ')}.`, 'bot');
      B.qCur = null;
      if (t.quest === 'all' && G.QUESTS.every(x => G.questState(x.id) === 'done')) return B.stop('every quest is complete');
      return B.stop(t.quest === 'all' ? 'no more quests the bot can do right now' : 'quest unavailable');
    }
    if (B.qCur !== q.id) { B.qCur = q.id; B.sub = null; B.subKey = ''; G.msg(`The bot is working on the quest: ${q.name}.`, 'bot'); }
    const a = decide(q);
    if (a.fail) return B.stop(a.fail);
    B.perform(q.name, a);
  };
  // carry out one planned step ({ sub }, { bank }, { buy }, { npc } or { visit }); label starts the status line
  B.perform = (label, a) => {
    const p = P();
    if (a.sub) {
      const key = JSON.stringify(Object.assign({}, a.sub, { food: 0 }));
      if (key !== B.subKey) { B.sub = a.sub; B.subKey = key; B.state = 'work'; }
      B._run(B.sub);
      if (B.active && a.what && !/^(Stopped|Resting|Teleporting|Heading)/.test(B.status)) B.status = `${label}: ${a.what}…`;
      return;
    }
    // everything else is done by the quest logic itself
    if (B.sub) { B.sub = null; B.subKey = ''; B.state = 'work'; }
    if (p.hp <= G.maxHp() * 0.4) { const s = H.foodSlot(B.questFood()); if (s >= 0) G.eat(s); }
    if (a.bank) {
      H.goBank(() => {
        G.depositAll(id => id in a.bank);   // tools too: the quest items need the room
        for (const [id, n] of Object.entries(a.bank)) { const k = n - G.invCount(id); if (k > 0) G.withdraw(id, k); }
        B.stats.trips++;
        if (Object.entries(a.bank).some(([id, n]) => G.invCount(id) < n)) B.stop('not enough inventory space for the quest items');
      });
      if (!/^Teleport|^Heading/.test(B.status)) B.status = `${label}: fetching items from the bank…`;
      return;
    }
    if (a.buy) {
      const price = G.ITEMS[a.buy].value, cost = price * a.n;
      if (p.coins < cost) {
        if ((p.bank.coins || 0) + p.coins < cost) return B.stop(`can't afford ${a.what.toLowerCase()}`);
        H.goBank(() => G.withdraw('coins', Math.min(p.bank.coins || 0, cost - p.coins + 100)));
        B.status = `${label}: fetching coins…`; return;
      }
      if (!G.canAdd(a.buy) || (!G.ITEMS[a.buy].stack && G.invFree() < Math.min(a.n, 20))) {
        H.goBank(() => G.depositAll(H.isTool)); B.status = `${label}: making room to shop…`; return;
      }
      const shop = H.nearestObj(o => o.kind === 'shop');
      const buy = () => {
        let k = 0;
        while (k < a.n && p.coins >= price && G.canAdd(a.buy)) { p.coins -= price; G.invAdd(a.buy, 1); k++; }
        G.dirty.inv = true;
        if (k) G.msg(`The bot buys ${k} ${name(a.buy)} for ${k * price} coins.`, 'bot');
      };
      if (shop) goTo(shop, { cb: buy }, 'a shop'); else goTo(G.objects.find(o => o.kind === 'shop'), { cb: buy }, 'a shop');
      B.status = `${label}: buying ${a.n} ${name(a.buy)}…`;
      return;
    }
    if (a.npc) { goTo(a.npc, { cb: a.cb }, a.npc.giver ? G.QUEST_GIVERS[a.npc.giver].name : 'them'); if (B.active) B.status = `${label}: ${a.what}…`; return; }
    if (a.visit) {
      const tw = G.TOWNS.find(x => x.name === a.visit), pt = { x: tw.spawn.x, y: tw.spawn.y, comp: H.compOf(tw.spawn.x, tw.spawn.y) };
      B.status = `${label}: travelling to ${a.visit}…`;
      if (B.lodeHop([pt])) return;
      if (pt.comp !== H.compOf(p.x, p.y)) { if (!H.voyage([pt], a.visit)) B.stop(`can't reach ${a.visit}`); return; }
      if (!p.path.length && !G.walkTo(pt.x, pt.y, { silent: true }) && !G.walkTo(tw.cx, tw.cy, { silent: true })) B.stop(`can't reach ${a.visit}`);
    }
  };
})();
