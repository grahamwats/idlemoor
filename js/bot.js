'use strict';
// ---------------------------------------------------------------------------
// Built-in automation. The bot drives the player through the same actions a
// human would (walk, interact, bank, eat) — it never teleports or cheats.
// Any manual click on the world pauses it until you press Resume.
// ---------------------------------------------------------------------------
(function () {
  const B = G.bot = { active: false, paused: false, task: null, state: 'work', status: 'Idle', stats: null,
    queue: [], qi: -1, loop: false, useLodes: true, autoGear: true, prep: 0 };   // prep: the loadout still to be loaded before the task begins (loadouts.js)

  B.newStats = () => ({ ticks: 0, trips: 0, kills: 0, done: 0, gained: {}, xpStart: Object.assign({}, G.player.skills) });
  G.onGain = (id, qty) => { if (B.active && !B.paused && qty > 0) B.stats.gained[id] = (B.stats.gained[id] || 0) + qty; };
  G.botDone = n => { if (B.active && !B.paused && B.stats) B.stats.done = (B.stats.done || 0) + n; };

  const GATHER = { woodcutting: 'tree', mining: 'rock', fishing: 'fish', thieving: 'stall', hunter: 'hunt', agility: 'course', channelling: 'glimmer', excavation: 'dig' };
  B.GATHER = GATHER;
  const TOOLS = { woodcutting: 'axe', mining: 'pickaxe', hunter: 'trap', thieving: null, agility: null, channelling: null, excavation: 'trowel' };
  B.toolFor = t => t.skill in TOOLS ? TOOLS[t.skill] : G.SPOTS[t.target].tool;
  B.targetDef = t => ({ woodcutting: G.TREES, mining: G.ROCKS, fishing: G.SPOTS, thieving: G.STALLS, hunter: G.CREATURES, agility: G.COURSES, channelling: G.GLIMMERS, excavation: G.DIGSITES })[t.skill][t.target];
  B.products = t => {
    const d = B.targetDef(t);
    switch (t.skill) {
      case 'woodcutting': return [d.log];
      case 'mining': return [d.ore];
      case 'fishing': return d.fish.map(f => 'raw_' + f);
      case 'thieving': case 'hunter': return d.loot.map(l => l[0]);
      case 'channelling': return [d.mote];
      case 'excavation': return d.relics.map(r => 'encrusted_' + r).concat(d.finds.map(f => f[0]));
      default: return [];
    }
  };

  B.describe = t => { try { const lo = t && t.loadout && G.loadouts.get(t.loadout); return describe(t) + (lo ? ` (with “${lo.name}”)` : ''); } catch (e) { return 'Unknown task'; } };
  const describe = t => {
    if (!t) return '';
    if (t.kind === 'gather') return `${G.SKILL_INFO[t.skill].name}: ${B.targetDef(t).name}${t.full === 'drop' ? ' (drop)' : ''}`;
    if (t.kind === 'combat') return t.target === 'slayer' ? 'Combat: Slayer tasks' : `Combat: ${G.MONSTERS[t.target].name}`;
    if (t.kind === 'firemake') return `Firemaking: ${G.ITEMS[t.log].name}`;
    if (t.kind === 'farm') return `Farming: ${G.CROPS[t.seed].name}`;
    if (t.kind === 'quest') return t.quest === 'all' ? 'Quests: every quest it can do' : `Quest: ${G.QUEST_BY_ID[t.quest].name}`;
    if (t.kind === 'goal') return `Goal: ${G.goals.name(t.goal)}`;
    if (t.kind === 'sail') return t.target === 'best' ? 'Sailing: best route nearby' : `Sailing: ${B.routeName(G.ROUTES[+t.target])}`;
    if (t.kind === 'salvage') return `Salvage: ${G.ship.ZONES[t.target].name}`;
    const r = G.RECIPE_BY_ID[t.recipe];
    return `${r.verb}: ${r.name}`;
  };

  // ---- stop conditions: an amount (items / kills / laps / logs) and/or a level
  B.unit = t => t.kind === 'goal' ? 'steps done' : t.kind === 'quest' ? 'quests' : t.kind === 'sail' ? 'voyages' : t.kind === 'salvage' ? 'hauls' : t.kind === 'gather' && t.skill === 'thieving' && G.STALLS[t.target] && G.STALLS[t.target].pick ? 'pockets picked' : t.kind === 'combat' ? 'kills' : t.kind === 'firemake' ? 'logs burned' : t.kind === 'gather' && t.skill === 'agility' ? 'laps' : 'items';
  B.goalSkill = t => t.kind === 'sail' || t.kind === 'salvage' ? 'sailing' : t.kind === 'gather' ? t.skill : t.kind === 'firemake' ? 'firemaking' : t.kind === 'farm' ? 'farming' : t.kind === 'process' ? (G.RECIPE_BY_ID[t.recipe] || {}).skill : null;
  B.progress = t => {
    const s = B.stats; if (!s) return 0;
    if (t.kind === 'combat') return s.kills;
    if (t.kind === 'quest') return s.quests || 0;
    if (t.kind === 'goal') return s.steps || 0;
    if (t.kind === 'firemake' || t.kind === 'sail' || t.kind === 'salvage') return s.done || 0;
    if (t.kind === 'farm') return s.gained[t.seed] || 0;
    if (t.kind === 'gather') return t.skill === 'agility' || (t.skill === 'thieving' && B.targetDef(t).pick) ? s.done || 0 : B.products(t).reduce((a, id) => a + (s.gained[id] || 0), 0);
    const r = G.RECIPE_BY_ID[t.recipe];
    return r && r.out ? s.gained[r.out] || 0 : s.done || 0;
  };
  B.goalText = t => [t.amount > 0 ? `${t.amount} ${B.unit(t)}` : '', t.untilLvl > 0 && B.goalSkill(t) ? `level ${t.untilLvl}` : ''].filter(Boolean).join(' or ');
  B.reached = t => (t.kind === 'goal' && G.goals.done(t.goal)) || (t.kind === 'quest' && t.quest !== 'all' && G.questState(t.quest) === 'done') || (t.amount > 0 && B.progress(t) >= t.amount) || (t.untilLvl > 0 && B.goalSkill(t) && G.lvl(B.goalSkill(t)) >= t.untilLvl);

  B.validate = t => {
    if (!t) return 'No task selected.';
    if (t.kind === 'gather') {
      const d = B.targetDef(t); if (!d) return 'Unknown target.';
      const need = d.lvl;
      const skillName = G.SKILL_INFO[t.skill].name;
      if (G.lvl(t.skill) < need) return `You need ${skillName} level ${need} for that.`;
      const tool = B.toolFor(t);
      if (tool && !G.bestTool(tool) && !G.bestBankTool(tool)) return `You need a usable ${G.TOOL_NAMES[tool]} (inventory or bank).`;
      if (d.bait && !G.invCount(d.bait) && !G.player.bank[d.bait]) return `You need some ${G.ITEMS[d.bait].name.toLowerCase()} (inventory or bank).`;
    } else if (t.kind === 'combat') {
      if (t.target !== 'slayer' && !G.MONSTERS[t.target]) return 'Unknown monster.';
    } else if (t.kind === 'firemake') {
      const fl = G.FIRE_LOGS[t.log]; if (!fl) return 'Unknown logs.';
      if (G.lvl('firemaking') < fl[0]) return `You need Firemaking level ${fl[0]} for that.`;
      if (!G.bestTool('tinderbox') && !G.bestBankTool('tinderbox')) return 'You need a tinderbox.';
      if (!G.invCount(t.log) && !G.player.bank[t.log]) return `You have no ${G.ITEMS[t.log].name.toLowerCase()}.`;
    } else if (t.kind === 'farm') {
      const c = G.CROPS[t.seed]; if (!c) return 'Unknown seed.';
      if (G.lvl('farming') < c.lvl) return `You need Farming level ${c.lvl} for that.`;
    } else if (t.kind === 'sail') {
      if (t.target === 'best') return B.sailCandidates().length ? null : 'There are no sea routes you can sail yet.';
      const r = G.ROUTES[+t.target]; if (!r) return 'Unknown route.';
      if (G.lvl('sailing') < r.req) return `You need Sailing level ${r.req} for that route.`;
      if (r.path === null) return 'That sea route is blocked.';
    } else if (t.kind === 'salvage') {
      if (!G.ship.ZONES[t.target]) return 'Unknown waters.';
      const why = G.ship.botLock(t.target); if (why) return why;
    } else if (t.kind === 'goal') {
      if (!G.goals.valid(t.goal)) return 'Unknown goal.';
      if (G.goals.done(t.goal)) return `You have already reached this goal: ${G.goals.name(t.goal)}.`;
    } else if (t.kind === 'quest') {
      if (t.quest === 'all') return null;
      const q = G.QUEST_BY_ID[t.quest]; if (!q) return 'Unknown quest.';
      if (G.questState(q.id) === 'done') return `You have already completed ${q.name}.`;
      if (G.questState(q.id) === 'new' && !G.canStartQuest(q)) return `You don't meet the requirements for ${q.name}.`;
    } else if (t.kind === 'process') {
      const r = G.RECIPE_BY_ID[t.recipe]; if (!r) return 'Unknown recipe.';
      if (G.lvl(r.skill) < r.lvl) return `You need ${G.SKILL_INFO[r.skill].name} level ${r.lvl} for that.`;
      const ok = Object.entries(r.inputs).every(([id, q]) => G.invCount(id) + (G.player.bank[id] || 0) >= q);
      if (!ok) return 'You have no materials for that in your inventory or bank.';
      if (r.tool && !G.bestTool(r.tool) && !G.bestBankTool(r.tool)) return `You need a ${G.TOOL_NAMES[r.tool]}.`;
    }
    return null;
  };

  B.start = (t, fromQueue) => {
    if (!fromQueue) B.qi = -1;
    const err = B.validate(t) || (t.loadout && !G.loadouts.get(t.loadout) ? 'The loadout for this task was deleted.' : null) || (B.reached(Object.assign({}, t, { amount: 0 })) ? `Already at level ${t.untilLvl}.` : null);
    if (err) { G.msg(err, 'bad'); B.status = err; return false; }
    B.task = t; B.active = true; B.paused = false; B.state = 'work'; B.prep = t.loadout || 0;
    if (t.kind === 'combat' && B.autoGear && !t.loadout) { const d = B.combatFoe(t); if (d && B.betterWeapon(d)) B.state = 'bank'; }
    if (t.kind === 'gather' && (t.skill === 'woodcutting' || t.skill === 'mining') && !t.loadout && B.betterBox(t)) B.state = 'bank';
    if (t.kind === 'process' && !t.loadout && G.RECIPE_BY_ID[t.recipe] && B.betterBox({ products: Object.keys(G.RECIPE_BY_ID[t.recipe].inputs) })) B.state = 'bank'; B.stats = B.newStats(); B.status = 'Starting…'; B.patches = null; B.sailRoute = null; B.sailOut = false;
    B.sub = null; B.subKey = ''; B.qCur = null; B.qBlocked = {}; B.gs = null;
    G.player.action = null; G.player.path = [];
    G.msg(`Automation started — ${B.describe(t)}${B.goalText(t) ? ` (until ${B.goalText(t)})` : ''}.`, 'bot');
    return true;
  };
  // reason given = the task itself gave up (out of materials etc.); none = you pressed Stop
  B.stop = reason => {
    if (!B.active) return;
    // while doing quests, a step the bot can't manage only skips that quest (in "every quest" mode)
    if (reason && B.task && B.task.kind === 'quest' && B.questFail(reason)) return;
    if (reason && B.task && B.task.kind === 'goal' && B.goalFail(reason)) return;   // a goal tries another way first
    B.active = false; B.paused = false;
    B.status = reason ? `Stopped: ${reason}` : 'Stopped';
    G.msg(`Automation stopped${reason ? ': ' + reason : ''}.`, 'bot');
    if (reason && B.qi >= 0) B.next();
    else B.qi = -1;
    if (G.ui && G.ui.refreshAuto) G.ui.refreshAuto();
  };
  // ---- task queue
  B.runQueue = () => {
    if (!B.queue.length) { G.msg('The task queue is empty.', 'bad'); return false; }
    B.qi = -1; B.active = false;
    return B.next();
  };
  B.next = () => {
    const n = B.queue.length;
    for (let k = 1; k <= n; k++) {
      let i = B.qi + 1;
      if (i >= n) { if (!B.loop) break; i = 0; }
      B.qi = i;
      const t = B.queue[i];
      if (B.start(t, true)) return true;
      G.msg(`Skipping queued task ${i + 1}: ${B.describe(t)}.`, 'bot');
    }
    B.qi = -1; B.active = false;
    B.status = 'Queue finished';
    G.msg('Task queue finished.', 'bot');
    return false;
  };
  B.complete = () => {
    const t = B.task;
    G.msg(`Task complete — ${B.describe(t)}: ${B.goalText(t) ? `reached ${B.goalText(t)}` : 'all done'}.`, 'lvl');
    B.active = false; B.paused = false; B.status = 'Task complete';
    G.player.action = null; G.player.path = [];
    // a finished task leaves the queue (unless the queue loops), and the next one moves up into its place
    const inQueue = B.qi >= 0;
    if (inQueue && !B.loop) { B.queue.splice(B.qi, 1); B.qi--; }
    if (inQueue) B.next(); else B.qi = -1;
    if (G.ui && G.ui.refreshAuto) G.ui.refreshAuto();
  };
  B.pause = () => {
    if (!B.active || B.paused) return;
    B.paused = true; B.status = 'Paused — you have control';
    G.msg('Automation paused: you took control. Press Resume to hand it back.', 'bot');
  };
  B.resume = () => {
    if (!B.active || !B.paused) return;
    B.paused = false; B.state = 'work'; B.status = 'Resuming…';
    G.player.action = null; G.player.path = [];
    G.msg('Automation resumed.', 'bot');
  };
  B.onDeath = () => { B.state = 'bank'; };

  // ------------------------------------------------------------ helpers
  B.nearestObj = pred => nearestObj(pred);
  // ok: a slower check, only made for objects nearer than the best so far; list: where to look (all objects unless given)
  const nearestObj = (pred, ok, list = G.objects) => {
    const p = G.player; let best = null, bd = Infinity;
    const myComp = G.comp[p.y * G.W + p.x];
    for (const o of list) {
      if (!pred(o) || o.badUntil > G.tickCount || (myComp >= 0 && o.comp >= 0 && o.comp !== myComp) || (o.guild && !G.guildOpen(o.guild))) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bd && (!ok || ok(o))) { bd = d; best = o; }
    }
    return best;
  };
  // every gathering spot of one kind and type, remembered so the whole world isn't searched each time
  const spotLists = {};
  const spots = (kind, type) => {
    const k = kind + ':' + type, c = spotLists[k];
    return c && c.n === G.objects.length ? c.list : (spotLists[k] = { n: G.objects.length, list: G.objects.filter(o => o.kind === kind && o.type === type) }).list;
  };
  // ---- auto-equip: at each bank visit, wear the best armour you own and can use (bank or inventory)
  const ARMOUR = ['head', 'body', 'legs', 'shield', 'cape', 'neck', 'hands', 'feet', 'ring'];
  B.gearScore = id => {
    if (!id) return -1;
    const it = G.ITEMS[id], t = G.bonuses().type;
    const off = t === 'ranged' ? (it.racc || 0) + (it.rstr || 0) : t === 'magic' ? (it.macc || 0) + (it.mdmg || 0) * 2 : (it.acc || 0) + (it.str || 0);
    return (it.def || 0) + off * 0.5 + (it.value || 0) * 1e-6;   // defence first; value only breaks ties
  };
  B.autoEquip = () => {
    const p = G.player, changed = [];
    for (const slot of ARMOUR) {
      if (slot === 'shield' && p.equip.weapon && G.ITEMS[p.equip.weapon].twoHanded) continue;
      let best = null, bs = B.gearScore(p.equip[slot]), from = null;
      const consider = (id, src) => {
        const it = G.ITEMS[id];
        if (!it || it.slot !== slot || G.canEquip(it)) return;
        const sc = B.gearScore(id); if (sc > bs) { bs = sc; best = id; from = src; }
      };
      for (const id in p.bank) if (p.bank[id] > 0) consider(id, 'bank');
      p.inv.forEach((x, i) => { if (x) consider(x.id, i); });
      if (!best) continue;
      if (from === 'bank') { if (--p.bank[best] <= 0) delete p.bank[best]; } else p.inv[from] = null;
      const old = p.equip[slot];
      if (old) p.bank[old] = (p.bank[old] || 0) + 1;
      p.equip[slot] = best;
      changed.push(G.ITEMS[best].name);
    }
    if (changed.length) {
      G.dirty.inv = G.dirty.gear = G.dirty.bank = true;
      G.msg(`The bot puts on better armour: ${changed.join(', ')}.`, 'bot');
    }
    return changed.length;
  };
  // ---- best weapon for a combat task: the highest expected damage per second against the target,
  // keeping the same combat type (melee / ranged / magic) as what you're wielding now
  const wType = it => it.ranged ? 'ranged' : it.magic ? 'magic' : 'melee';
  B.weaponDps = (id, d) => {
    const p = G.player, old = p.equip.weapon;
    p.equip.weapon = id;
    const b = G.bonuses(), dps = G.hitChanceVs(d) * G.maxHit() / 2 / (b.speed * G.TICK_MS / 1000);
    p.equip.weapon = old;
    return dps;
  };
  B.betterWeapon = d => {
    const p = G.player, cur = p.equip.weapon, type = cur ? wType(G.ITEMS[cur]) : 'melee';
    let best = null, bd = cur ? B.weaponDps(cur, d) * 1.001 : 0, from = null;
    const consider = (id, src) => {
      const it = G.ITEMS[id];
      if (!it || it.slot !== 'weapon' || wType(it) !== type || G.canEquip(it)) return;
      const v = B.weaponDps(id, d); if (v > bd) { bd = v; best = id; from = src; }
    };
    for (const id in p.bank) if (p.bank[id] > 0) consider(id, 'bank');
    p.inv.forEach((x, i) => { if (x) consider(x.id, i); });
    return best ? { id: best, from } : null;
  };
  B.autoWeapon = d => {
    const p = G.player, w = B.betterWeapon(d); if (!w) return false;
    if (w.from === 'bank') { if (--p.bank[w.id] <= 0) delete p.bank[w.id]; } else p.inv[w.from] = null;
    const old = p.equip.weapon;
    if (old) p.bank[old] = (p.bank[old] || 0) + 1;
    p.equip.weapon = w.id;
    if (G.ITEMS[w.id].twoHanded && p.equip.shield) { p.bank[p.equip.shield] = (p.bank[p.equip.shield] || 0) + 1; p.equip.shield = null; }
    G.dirty.inv = G.dirty.gear = G.dirty.bank = true;
    G.msg(`The bot wields a better weapon for ${d.boss ? d.name : d.name.toLowerCase() + 's'}: ${G.ITEMS[w.id].name}.`, 'bot');
    return true;
  };
  B.combatFoe = t => { const k = t.target === 'slayer' ? (G.player.slayer && G.player.slayer.left > 0 ? G.player.slayer.type : null) : t.target; return k && G.MONSTERS[k]; };
  const goBank = cb0 => {
    const cb = () => {
      if (B.autoGear && !(B.task && B.task.loadout)) {   // a loadout is the player's own choice of gear
        const ct = B.sub || B.task, d = ct && ct.kind === 'combat' && B.combatFoe(ct);
        const g = ct && ct.kind === 'gather' && G.OUTFITS && G.OUTFITS[ct.skill] ? ct.skill : null;
        if (g) { const r = G.equipBest(g); if (r.changed) G.msg(`The bot dresses for ${G.SKILL_INFO[g].name}: ${r.msg}`, 'bot'); }
        else { if (d) B.autoWeapon(d); B.autoEquip(); }
      }
      cb0();
    };
    if (B.lodeHop(objPts(o => o.kind === 'bank'))) return;
    const booth = nearestObj(o => o.kind === 'bank');
    if (!booth) { if (!voyage(G.objects.filter(o => o.kind === 'bank'), 'the bank')) B.stop('no bank reachable, even by boat'); return; }
    if (!G.interact(booth, { cb, silent: true })) B.status = "Can't reach the bank!";
    else B.status = 'Walking to the bank…';
  };

  // ------------------------------------------------------------ sailing between islands
  // When what the task needs isn't on the current land mass, the bot plans the
  // cheapest walk + sea route (Dijkstra over docks) to a land mass that has it,
  // walks to the dock, pays the fare and sails. It re-plans after every landing.
  const compOf = (x, y) => G.comp[y * G.W + x];
  const dockComp = d => d.comp !== undefined ? d.comp : (d.comp = compOf(d.land.x, d.land.y));
  const dockObj = d => d.obj || (d.obj = G.objects.find(o => o.kind === 'dock' && o.dock === d));
  // pts: [{x, y, comp}] — places that would satisfy the task
  B.planVoyage = pts => {
    const p = G.player, myComp = compOf(p.x, p.y), L = G.lvl('sailing');
    const targ = new Map();
    for (const o of pts) if (o.comp >= 0 && o.comp !== myComp) { if (!targ.has(o.comp)) targ.set(o.comp, []); targ.get(o.comp).push(o); }
    if (!targ.size) return null;
    const n = G.DOCKS.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(null), done = new Array(n).fill(false);
    for (const d of G.DOCKS) if (dockComp(d) === myComp) dist[d.id] = Math.hypot(d.x - p.x, d.y - p.y);
    let best = -1, bestCost = Infinity;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || dist[u] >= bestCost) break;
      done[u] = true;
      const du = G.DOCKS[u], cu = dockComp(du), ts = targ.get(cu);
      if (ts) {
        let m = Infinity; for (const o of ts) m = Math.min(m, Math.hypot(o.x - du.x, o.y - du.y));
        if (dist[u] + m < bestCost) { bestCost = dist[u] + m; best = u; }
      }
      for (const d of G.DOCKS) if (!done[d.id] && dockComp(d) === cu) {
        const c = dist[u] + Math.hypot(d.x - du.x, d.y - du.y);
        if (c < dist[d.id]) { dist[d.id] = c; prev[d.id] = { from: u }; }
      }
      for (const { r, to } of G.routesFrom(du)) {
        if (r.req > L || done[to.id] || r.path === null) continue;
        const c = dist[u] + r.dist * 0.6 + 20; // boats are quicker than walking, but every voyage has some overhead
        if (c < dist[to.id]) { dist[to.id] = c; prev[to.id] = { from: u, route: r }; }
      }
    }
    if (best < 0) return null;
    const legs = [];
    for (let v = best; prev[v]; v = prev[v].from) if (prev[v].route) legs.unshift({ from: G.DOCKS[prev[v].from], route: prev[v].route, to: G.DOCKS[v] });
    return legs.length ? { legs, dest: G.DOCKS[best] } : null;
  };
  // start (or keep doing) the first leg of a voyage towards pts; false if there's no way there
  const voyage = (pts, what) => {
    const p = G.player;
    if (busy('dock')) return true;
    if (B.lodeHop(pts)) return true;
    const plan = B.planVoyage(pts);
    if (!plan) return false;
    const leg = plan.legs[0], fare = leg.route.fare;
    if (p.coins < fare) {
      if (busy('bank')) return true;
      const booth = nearestObj(o => o.kind === 'bank');
      if (!booth || (p.bank.coins || 0) + p.coins < fare) { B.stop(`can't afford the ${fare}-coin boat fare to ${leg.to.name}`); return true; }
      G.interact(booth, { silent: true, cb: () => G.withdraw('coins', Math.min(p.bank.coins || 0, Math.max(fare * 4, 200))) });
      B.status = 'Fetching coins for the boat fare…';
      return true;
    }
    const obj = dockObj(leg.from);
    if (!obj || !G.interact(obj, { silent: true, cb: () => { if (G.sail(leg.from, leg.route, { silent: true })) B.stats.voyages = (B.stats.voyages || 0) + 1; } })) {
      B.stop(`can't reach ${leg.from.name}`); return true;
    }
    B.status = `Heading to ${leg.from.name} to sail to ${leg.to.name} (for ${what})…`;
    return true;
  };
  const objPts = pred => G.objects.filter(o => pred(o) && !(o.guild && !G.guildOpen(o.guild)));   // locked guilds don't count
  // Lodestone shortcut: if an attuned lodestone lands us much closer to the nearest
  // target than walking (or sailing) from here, teleport first.
  const LODE_OVERHEAD = 12, LODE_MIN_SAVING = 30;
  B.lodeHop = pts => {
    const p = G.player;
    if (p.teleporting) return true;
    if (!B.useLodes || !G.LODESTONES || !pts.length) return false;
    const myComp = compOf(p.x, p.y);
    let direct = Infinity;
    for (const o of pts) if (o.comp === myComp) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < direct) direct = d; }
    if (direct === Infinity) direct = 400;   // would need a boat
    if (direct < LODE_OVERHEAD + LODE_MIN_SAVING) return false;
    let best = null, bc = Infinity, bPull = 0;
    for (const tw of G.TOWNS) {
      if (!G.lodeActive(tw.name) || G.townAt(p.x, p.y) === tw) continue;
      const c = compOf(tw.spawn.x, tw.spawn.y);
      // small pull towards lodestones near where we are now, so the trip back to work stays short
      const pull = Math.hypot(tw.spawn.x - p.x, tw.spawn.y - p.y) * 0.25;
      for (const o of pts) if (o.comp === c) { const d = Math.hypot(o.x - tw.spawn.x, o.y - tw.spawn.y); if (d + pull < bc + bPull) { bc = d; bPull = pull; best = tw; } }
    }
    if (!best || bc + LODE_OVERHEAD + LODE_MIN_SAVING > direct) return false;
    if (!G.lodeTeleport(best.name, { silent: true })) return false;
    B.status = `Teleporting to the ${best.name} lodestone…`;
    B.stats.lodes = (B.stats.lodes || 0) + 1;
    return true;
  };
  const withdrawBestTool = kind => {
    const it = G.bestBankTool(kind);
    return it ? G.withdraw(it.id, 1) > 0 : false;
  };
  const isTool = id => !!G.ITEMS[id].tool;
  const toolOf = kind => id => !!kind && G.ITEMS[id].tool === kind;   // keep only the tool this task uses; the rest goes in the bank
  // the best wood/ore box in the bank that holds what this task gathers (if it beats the one we carry)
  B.betterBox = t => {
    const prods = t.products || B.products(t), fits = it => it && it.box && it.holds.some(h => prods.includes(h));
    let cur = 0; for (const x of G.player.inv) if (x && fits(G.ITEMS[x.id])) cur = Math.max(cur, G.ITEMS[x.id].cap);
    let best = null;
    for (const id in G.player.bank) { const it = G.ITEMS[id]; if (G.player.bank[id] > 0 && fits(it) && it.cap > cur && (!best || it.cap > best.cap)) best = it; }
    return best;
  };
  B.takeBox = t => {
    const b = B.betterBox(t); if (!b) return;
    G.player.inv.forEach((x, i) => { if (x && G.ITEMS[x.id].box === b.box && G.ITEMS[x.id].cap < b.cap) G.depositSlot(i, 1); });
    if (G.withdraw(b.id, 1)) G.msg(`The bot takes your ${b.name.toLowerCase()} to carry extra ${b.box === 'wood' ? 'logs' : 'ores'}.`, 'bot');
  };
  const busy = type => G.player.action && G.player.action.type === type;

  // generic "eat if low" safety net used by every task
  const foodSlot = ids => G.player.inv.findIndex(x => x && (ids ? ids.includes(x.id) : G.ITEMS[x.id].food));

  // is this spot inside (or next to) an area whose monsters would attack us on sight and out-level us?
  B.dangerous = (x, y) => {
    const cb = G.combatLevel();
    return G.SPAWNS.some(z => {
      const d = G.MONSTERS[z.type], b = z.box;
      return d.aggressive && cb <= d.lvl * 2 && d.lvl > cb && x >= b[0] - 4 && x <= b[2] + 4 && y >= b[1] - 4 && y <= b[3] + 4;
    });
  };

  // ------------------------------------------------------------ gather
  function gatherTick(t) {
    const p = G.player, kind = GATHER[t.skill], toolKind = B.toolFor(t), def = B.targetDef(t);
    if (busy('bank')) return;
    if (B.state === 'bank') {
      goBank(() => {
        const prods = B.products(t);
        G.depositAll(id => toolOf(toolKind)(id) || id === def.bait || (G.ITEMS[id].box && G.ITEMS[id].holds.some(h => prods.includes(h))));
        if (toolKind && !G.bestTool(toolKind)) withdrawBestTool(toolKind);
        B.takeBox(t);
        if (def.bait && !G.invCount(def.bait)) G.withdraw(def.bait, p.bank[def.bait] || 0);
        B.stats.trips++; B.state = 'work';
      });
      return;
    }
    if (def.bait && !G.invCount(def.bait)) {
      if (p.bank[def.bait]) { B.state = 'bank'; return; }
      return B.stop(`out of ${G.ITEMS[def.bait].name.toLowerCase()}`);
    }
    if (toolKind && !G.bestTool(toolKind)) {
      if (G.bestBankTool(toolKind)) { B.state = 'bank'; return; }
      return B.stop(`no usable ${G.TOOL_NAMES[toolKind]}`);
    }
    if (G.invFree() === 0) {
      if (t.full === 'drop') {
        const prods = B.products(t);
        p.inv.forEach((x, i) => { if (x && prods.includes(x.id)) G.dropSlot(i); });
        if (G.invFree() === 0) B.state = 'bank';
        B.status = 'Dropping items…';
      } else B.state = 'bank';
      return;
    }
    if (busy('gather') && !p.action.obj.depleted) {
      B.status = def.pick ? `Pickpocketing a ${def.who}…` : `${{ woodcutting: 'Chopping', mining: 'Mining', fishing: 'Fishing at', thieving: 'Stealing from', hunter: 'Hunting at', agility: 'Running the', channelling: 'Channelling the', excavation: 'Digging at the' }[t.skill]} ${def.name.toLowerCase()}…`;
      return;
    }
    const safe = o => !B.dangerous(o.x, o.y), list = spots(kind, t.target);
    const obj = nearestObj(o => !o.depleted, safe, list)
      || nearestObj(o => !o.depleted, null, list);
    // a depleted node close by beats walking across the map for a fresh one
    const any = nearestObj(() => true, safe, list);
    if (any && any.depleted && (!obj || Math.hypot(obj.x - p.x, obj.y - p.y) > Math.hypot(any.x - p.x, any.y - p.y) + 25)) {
      if (G.cheb(p, any) > 2 && !p.path.length) G.walkTo(any.x, any.y + 1, { silent: true });
      B.status = 'Waiting for it to respawn…'; return;
    }
    if (B.lodeHop(list.filter(o => !o.depleted && !(o.guild && !G.guildOpen(o.guild))))) return;
    if (!any && !obj) {
      if (!voyage(objPts(o => o.kind === kind && o.type === t.target), def.name.toLowerCase())) B.stop(`no ${def.name.toLowerCase()} reachable, even by boat`);
      return;
    }
    if (!obj) { B.status = 'Waiting for resources to respawn…'; return; }
    if (t.skill === 'thieving' && p.stunUntil > G.tickCount) { B.status = 'Stunned…'; return; }
    G.interact(obj, { silent: true });
  }

  // ------------------------------------------------------------ combat
  // spell runes: a caster keeps them on bank trips and tops up for the best spell they can pay for
  B.isRune = id => G.SPELLS.some(s => s.runes[id]);
  B.runesFor = (casts = 1) => {   // the strongest combat spell there are runes for, bank included
    const p = G.player, own = id => G.invCount(id) + (p.bank[id] || 0), can = s => s.type === 'combat' && G.lvl('magic') >= s.lvl && Object.entries(s.runes).every(([id, q]) => own(id) >= q * casts);
    if (p.spell && p.spell !== 'auto') { const s = G.SPELL_BY_ID[p.spell]; return s && can(s) ? s : null; }
    return G.SPELLS.filter(can).sort((a, b) => b.max - a.max)[0] || null;
  };
  B.packRunes = () => {
    const s = B.runesFor(); if (!s) return;
    for (const id in s.runes) { const n = s.runes[id] * 300 - G.invCount(id); if (n > 0) G.withdraw(id, n); }
  };
  function combatTick(t) {
    const p = G.player, max = G.maxHp();
    let target = t.target;
    if (target === 'slayer') {
      if (!p.slayer || p.slayer.left <= 0) {
        if (busy('npc')) { B.status = 'Walking to the slayer master…'; return; }
        if (B.lodeHop(objPts(o => o.kind === 'npc' && o.type === 'slayer'))) return;
        const npc = nearestObj(o => o.kind === 'npc' && o.type === 'slayer');
        if (!npc) { if (!voyage(objPts(o => o.kind === 'npc' && o.type === 'slayer'), 'a slayer task')) B.stop('no slayer master reachable'); return; }
        G.interact(npc, { silent: true, cb: () => G.slayerAssign(npc) });
        B.status = 'Getting a new slayer task…'; return;
      }
      target = p.slayer.type;
    }
    const md = G.MONSTERS[target];
    const foodIds = Array.isArray(t.food) ? t.food : t.food === 'any' ? G.FOOD_IDS : [t.food];
    const low = p.hp <= Math.ceil(max * t.eatAt / 100);
    if (busy('bank')) { if (low) { const s = foodSlot(foodIds); if (s >= 0) G.eat(s); } return; }
    if (B.state === 'resting') {
      if (p.hp >= max) B.state = 'work';
      else { B.status = `Resting in town (${p.hp}/${max} HP)…`; return; }
    }
    if (B.state === 'bank') {
      goBank(() => {
        const caster = G.bonuses().type === 'magic';
        G.depositAll(id => foodIds.includes(id) || (caster && B.isRune(id)));
        if (caster) B.packRunes();
        let need = t.foodCount - G.player.inv.reduce((a, x) => a + (x && foodIds.includes(x.id) ? 1 : 0), 0);
        for (const id of foodIds) { if (need <= 0) break; need -= G.withdraw(id, need); }
        B.stats.trips++;
        B.state = foodSlot(foodIds) < 0 && p.hp < max * 0.7 ? 'resting' : 'work';
      });
      return;
    }
    if (low) {
      const s = foodSlot(foodIds);
      if (s >= 0) { G.eat(s); return; }
      p.action = null; p.path = []; B.state = 'bank'; B.status = 'Out of food — retreating…';
      return;
    }
    const nonFood = p.inv.some(x => x && !foodIds.includes(x.id) && !isTool(x.id) && x.id !== 'coins');
    if (G.invFree() === 0 && nonFood) { B.state = 'bank'; return; }
    if (busy('attack') && !p.action.mon.dead) { B.status = `Fighting ${md.name.toLowerCase()} (${p.action.mon.hp}/${md.hp})…`; return; }
    const wt = G.bonuses().type;
    if (wt === 'ranged' && !p.equip.ammo) return B.stop('out of arrows (equip some and press Start)');
    if (wt === 'magic' && !G.currentSpell()) return B.stop('out of runes for your combat spell');
    if (t.bury) { const bs = p.inv.findIndex(x => x && G.ITEMS[x.id].bury); if (bs >= 0) { G.bury(bs); B.status = 'Burying bones…'; return; } }
    const attacker = G.monsters.find(m => !m.dead && m.target === p);
    if (attacker) { G.attack(attacker, { silent: true }); return; }
    const map = g => !!G.ITEMS[g.id].tmap;   // treasure maps are fetched even with looting off
    if (t.loot || busy('pickup') || G.ground.some(g => g.loot && !g.bad && map(g))) {
      if (busy('pickup')) { B.status = 'Picking up loot…'; return; }
      let best = null, bd = Infinity;
      for (const g of G.ground) {
        if (!g.loot || g.bad || !(t.loot || map(g)) || !G.canAdd(g.id)) continue;
        const far = Math.max(Math.abs(g.x - p.x), Math.abs(g.y - p.y)), d = map(g) ? -1 : far;   // maps first
        if (far <= 10 && d < bd) { bd = d; best = g; }
      }
      if (best) { G.pickup(best, { silent: true }); return; }
    }
    let foe = null, td = Infinity;
    const myComp = G.comp[p.y * G.W + p.x];
    for (const m of G.monsters) {
      if (m.dead || m.type !== target || G.comp[m.y * G.W + m.x] !== myComp) continue;
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d < td) { td = d; foe = m; }
    }
    if (td > 60 || !foe) {
      const pts = G.monsters.filter(m => m.type === target).map(m => ({ x: m.x, y: m.y, comp: G.comp[m.y * G.W + m.x] }));
      if (B.lodeHop(pts)) return;
    }
    if (foe) { G.attack(foe, { silent: true }); B.status = `Attacking ${md.name.toLowerCase()}…`; }
    else if (!G.monsters.some(m => m.type === target && G.comp[m.y * G.W + m.x] === myComp)) {
      const pts = G.monsters.filter(m => m.type === target).map(m => ({ x: m.x, y: m.y, comp: G.comp[m.y * G.W + m.x] }));
      if (!voyage(pts, G.plural(md.name))) B.stop(`no ${G.plural(md.name)} reachable, even by boat`);
    }
    else B.status = `Waiting for ${G.plural(md.name)} to respawn…`;
  }

  // ------------------------------------------------------------ processing (cook / smelt / smith)
  function processTick(t) {
    const p = G.player, r = G.RECIPE_BY_ID[t.recipe];
    if (busy('bank')) return;
    if (B.state === 'bank') {
      goBank(() => {
        const ins = Object.keys(r.inputs), boxFits = id => G.ITEMS[id].box && G.ITEMS[id].holds.some(h => ins.includes(h));
        G.depositAll(id => toolOf(r.tool)(id) || boxFits(id));
        if (r.tool && !G.bestTool(r.tool) && !withdrawBestTool(r.tool)) return B.stop(`you need a ${G.TOOL_NAMES[r.tool]}`);
        B.takeBox({ products: ins });
        if (ins.some(id => G.invBox(id))) {   // carrying a box that holds some of the materials: pack it first, then the inventory
          const F = G.invFree(), out = r.out && !G.ITEMS[r.out].stack;
          const room = id => G.boxRoom(id);
          const fits = n => {
            let inv = 0;
            for (const [id, q] of Object.entries(r.inputs)) {
              if ((p.bank[id] || 0) < q * n) return false;
              const rest = Math.max(0, q * n - room(id));
              inv += G.ITEMS[id].stack ? (rest > 0 ? 1 : 0) : rest;
            }
            return inv <= F && (!out || n <= F);
          };
          let n = 0; while (n < (t.max || 2000) && fits(n + 1)) n++;
          if (n <= 0) return B.stop('out of materials');
          for (const [id, q] of Object.entries(r.inputs)) {
            const toBox = Math.min(room(id), q * n);
            if (toBox > 0) { p.bank[id] -= toBox; if (p.bank[id] <= 0) delete p.bank[id]; G.boxAdd(id, toBox); }
            if (q * n - toBox > 0) G.withdraw(id, q * n - toBox);
          }
          G.dirty.bank = true; B.stats.trips++; B.state = 'work'; return;
        }
        let free = G.invFree(), per = 0;
        for (const [id, q] of Object.entries(r.inputs)) { if (G.ITEMS[id].stack) free--; else per += q; }
        if (r.out && G.ITEMS[r.out].stack && !G.invCount(r.out)) free--;
        let n = per ? Math.floor(free / per) : 300;
        for (const [id, q] of Object.entries(r.inputs)) n = Math.min(n, Math.floor((p.bank[id] || 0) / q));
        if (t.max) n = Math.min(n, t.max);
        if (n <= 0) return B.stop('out of materials');
        for (const [id, q] of Object.entries(r.inputs)) G.withdraw(id, q * n);
        B.stats.trips++; B.state = 'work';
      });
      return;
    }
    if (G.lvl(r.skill) < r.lvl) return B.stop('level too low');
    if (r.tool && !G.bestTool(r.tool)) { B.state = 'bank'; return; }   // fetch the tool first
    if (G.hasInputs(r)) {
      if (r.out && !busy('station') && !busy('craft') && !G.canAdd(r.out) && !Object.keys(r.inputs).some(id => G.invCount(id))) { B.state = 'bank'; return; }   // the rest is in a box and there's no room for what it makes
      if ((busy('station') || busy('craft')) && p.action.recipe === r) { B.status = `${r.verb} ${r.name.toLowerCase()}…`; return; }
      if (!r.station) { G.craft(r, t.max || 300, { silent: true }); return; }
      const stPred = o => o.kind === r.station && (!r.stationType || o.type === r.stationType);
      if (B.lodeHop(objPts(stPred))) return;
      const st = nearestObj(stPred);
      if (st) G.interact(st, { recipe: r, count: t.max || 300, silent: true });
      else if (!voyage(objPts(o => o.kind === r.station && (!r.stationType || o.type === r.stationType)), 'a ' + r.station)) B.stop(`no ${r.station} reachable, even by boat`);
      return;
    }
    B.state = 'bank';
  }

  // ------------------------------------------------------------ firemaking
  function firemakeTick(t) {
    const p = G.player;
    if (busy('bank')) return;
    const lit = G.bestTool('tinderbox');   // it may have been banked while gathering the logs
    if (B.state === 'bank' || !G.invCount(t.log) || !lit) {
      if (B.state !== 'bank' && lit && !G.player.bank[t.log]) return B.stop('out of logs');
      B.state = 'bank';
      goBank(() => {
        G.depositAll(toolOf('tinderbox'));
        if (!G.bestTool('tinderbox') && !withdrawBestTool('tinderbox')) return B.stop('no tinderbox');
        if (!G.withdraw(t.log, G.invFree())) return B.stop('out of logs');
        B.stats.trips++; B.state = 'work';
      });
      return;
    }
    if (busy('firemake')) { B.status = 'Lighting a fire…'; return; }
    if (p.path.length) return;
    if (G.fireOkTile(p.x, p.y)) { G.lightFire(t.log, { silent: true }); B.status = 'Lighting a fire…'; return; }
    for (let r = 1; r <= 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = p.x + dx, y = p.y + dy;
      if (x < 0 || y < 0 || x >= G.W || y >= G.H || !G.fireOkTile(x, y) || G.townAt(x, y)) continue;
      if (G.walkTo(x, y, { silent: true })) { B.status = 'Finding a clear spot…'; return; }
    }
    B.status = 'No clear ground here…';
  }

  // ------------------------------------------------------------ farming
  function farmTick(t) {
    const p = G.player, seedId = t.seed + '_seed';
    if (busy('bank')) return;
    // patches remembered from an earlier crop (or another errand) that are no longer close by: pick again
    if (B.patches && (B.patches[0].comp !== G.comp[p.y * G.W + p.x] || Math.hypot(B.patches[0].x - p.x, B.patches[0].y - p.y) > 150)) B.patches = null;
    if (!B.patches) {
      if (B.lodeHop(G.PATCHES)) return;
      const myComp = G.comp[p.y * G.W + p.x];
      B.patches = G.PATCHES.filter(o => o.comp === myComp).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 4);
      if (!B.patches.length) {
        B.patches = null;
        if (!voyage(G.PATCHES, 'farm patches')) B.stop('no farm patches reachable');
        return;
      }
    }
    if (B.state === 'bank') {
      goBank(() => {
        G.depositAll(id => id === seedId);
        if (!G.invCount(seedId)) G.withdraw(seedId, 100000);
        B.stats.trips++; B.state = 'work';
      });
      return;
    }
    if (busy('farm')) { B.status = 'Tending the patch…'; return; }
    const ripe = B.patches.find(o => o.crop && o.growLeft <= 0);
    if (ripe) {
      if (!G.canAdd(ripe.crop)) { B.state = 'bank'; return; }
      if (!G.interact(ripe, { silent: true })) { B.patches = null; return; }
      B.status = `Harvesting ${G.CROPS[ripe.crop].name.toLowerCase()}…`; return;
    }
    const empty = B.patches.find(o => !o.crop);
    if (empty) {
      if (G.invCount(seedId)) { if (!G.interact(empty, { silent: true, seed: seedId })) { B.patches = null; return; } B.status = 'Planting seeds…'; return; }
      if (G.player.bank[seedId]) { B.state = 'bank'; return; }
      if (B.patches.every(o => !o.crop)) return B.stop('out of seeds');
    }
    if (G.invFree() < 4 && p.inv.some(x => x && G.CROPS[x.id])) { B.state = 'bank'; return; }
    const g = B.patches.filter(o => o.crop).map(o => 100 - o.growLeft / G.CROPS[o.crop].grow * 100);
    B.status = `Waiting for crops to grow (${Math.round(Math.max(...g))}%)…`;
  }

  // ------------------------------------------------------------ sailing training
  // Sails one route back and forth: each landing gives Sailing XP, then it pays the
  // fare and sails straight back. "Best route" picks the route with the most XP per
  // minute that starts on this land mass (re-picked when the level goes up).
  B.routeName = r => r ? `${G.DOCKS[r.a].name} ⇄ ${G.DOCKS[r.b].name}` : 'unknown route';
  B.sailRate = r => {   // XP per tick, counting the boat's speed and a little time at each dock
    const steps = 2 + Math.floor(G.lvl('sailing') / 35), len = r.path ? r.path.length : r.dist * 1.15;
    return r.xp / (len / steps + 12);
  };
  B.sailCandidates = () => G.ROUTES.filter(r => r.req <= G.lvl('sailing') && r.path !== null && G.DOCKS[r.a] && G.DOCKS[r.b]);
  B.bestRoute = () => {
    const p = G.player, myComp = compOf(p.x, p.y), cash = p.coins + (p.bank.coins || 0);
    const all = B.sailCandidates().filter(r => r.fare * 2 <= cash);
    if (!all.length) return null;
    const near = d => dockComp(d) === myComp ? Math.hypot(d.land.x - p.x, d.land.y - p.y) : Infinity;
    // XP per tick over the next 20 voyages, counting the walk to the route's nearer dock (~1 tile a tick)
    const steps = 2 + Math.floor(G.lvl('sailing') / 35);
    const score = r => {
      const w = Math.min(near(G.DOCKS[r.a]), near(G.DOCKS[r.b])); if (w === Infinity) return -1;
      const one = (r.path ? r.path.length : r.dist * 1.15) / steps + 12;
      return 20 * r.xp / (20 * one + w);
    };
    const here = all.filter(r => score(r) >= 0);
    if (!here.length) return all.sort((a, b) => B.sailRate(b) - B.sailRate(a))[0];
    return here.sort((a, b) => score(b) - score(a))[0];
  };
  function sailTrainTick(t) {
    const p = G.player, L = G.lvl('sailing');
    if (B.sailOut) { B.sailOut = false; B.stats.done = (B.stats.done || 0) + 1; B.stats.voyages = (B.stats.voyages || 0) + 1; if (B.reached(t)) return; }   // just landed
    if (busy('dock') || busy('bank')) return;
    let r;
    if (t.target === 'best') {
      if (!B.sailRoute || B.sailLvl !== L || G.ROUTES[B.sailRoute.idx] !== B.sailRoute.r) {
        const best = B.bestRoute();
        if (!best) return B.stop('no sea route you can sail and afford');
        B.sailRoute = { r: best, idx: G.ROUTES.indexOf(best) }; B.sailLvl = L;
      }
      r = B.sailRoute.r;
    } else r = G.ROUTES[+t.target];
    if (!r) return B.stop('unknown route');
    if (r.path === null) return B.stop('that sea route is blocked');
    const A = G.DOCKS[r.a], Bd = G.DOCKS[r.b], myComp = compOf(p.x, p.y);
    const ends = [A, Bd].filter(d => dockComp(d) === myComp).sort((x, y) => Math.hypot(x.land.x - p.x, x.land.y - p.y) - Math.hypot(y.land.x - p.x, y.land.y - p.y));
    if (!ends.length) {
      const pts = [A, Bd].map(d => ({ x: d.land.x, y: d.land.y, comp: dockComp(d) }));
      if (!voyage(pts, B.routeName(r))) B.stop(`can't get to ${A.name} or ${Bd.name}`);
      return;
    }
    const from = ends[0];
    if (p.coins < r.fare) {
      if ((p.bank.coins || 0) + p.coins < r.fare) return B.stop(`can't afford the ${r.fare}-coin fare`);
      goBank(() => { G.withdraw('coins', Math.min(p.bank.coins || 0, Math.max(r.fare * 20, 500))); B.stats.trips++; });
      B.status = 'Fetching coins for the fares…';
      return;
    }
    const obj = dockObj(from);
    if (!obj || !G.interact(obj, { silent: true, cb: () => { if (G.sail(from, r, { silent: true })) B.sailOut = true; } })) {
      return B.stop(`can't reach ${from.name}`);
    }
    B.status = `Sailing ${B.routeName(r)} (${r.xp} XP a voyage)…`;
  }

  // the HP safety net every non-combat task shares: eat when low, otherwise rest. true = wait this tick
  const safety = t => {
    const p = G.player;
    if (t.kind !== 'combat' && p.hp <= G.maxHp() * 0.4) {
      const s = foodSlot(B.task.kind === 'quest' || B.task.kind === 'goal' ? B.questFood() : null);
      if (s >= 0) G.eat(s);
      else if (B.state !== 'resting') { B.state = 'resting'; p.action = null; p.path = []; }
    }
    if (B.state === 'resting' && t.kind !== 'combat') {
      if (p.hp >= G.maxHp() * 0.9) B.state = 'work';
      else { B.status = `Resting (${p.hp}/${G.maxHp()} HP)…`; return true; }
    }
    return false;
  };
  const runTask = t => {
    if (safety(t)) return;
    if (t.kind === 'gather') gatherTick(t);
    else if (t.kind === 'combat') combatTick(t);
    else if (t.kind === 'firemake') firemakeTick(t);
    else if (t.kind === 'farm') farmTick(t);
    else if (t.kind === 'sail') sailTrainTick(t);
    else processTick(t);
  };
  B._run = runTask;
  B._h = { dockObj, busy, nearestObj, objPts, voyage, goBank, isTool, compOf, foodSlot };

  G.botTick = () => {
    if (!B.active || B.paused) return;
    const t = B.task, p = G.player;
    if (B.reached(t)) { B.complete(); return; }
    if (p.sailing) { B.status = 'Sailing…'; return; }
    if (p.teleporting) { B.status = `Teleporting to the ${p.teleporting.to} lodestone…`; return; }
    if (t.kind === 'salvage' && !B.prep) { G.ship.botTick(t); return; }
    if (G.ship.at()) { G.ship.homeward('Landing your boat first…'); return; }   // every other job starts ashore
    if (B.prep) { G.loadouts.botTick(); return; }
    if (t.kind === 'quest') B.questTick(t);
    else if (t.kind === 'goal') B.goalTick(t);
    else runTask(t);
  };
})();
