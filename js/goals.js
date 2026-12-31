'use strict';
// ---------------------------------------------------------------------------
// The goal planner: pin a skill level, a quest or an item, and it works out every
// level, quest, fight and material still missing, from the same game data the wiki
// and the quest bot use. The bot part at the bottom works through the plan with
// tasks the bot already knows (gather, make, fight, farm, sail, quests).
// Saved on the player as p.goals = { list: [{ kind, id, n, done }], cur: key, hide }.
// The window and the on-screen tracker are in goalui.js.
// ---------------------------------------------------------------------------
(function () {
  const GL = G.goals = { MAX: 12 };
  const B = G.bot, H = B._h, P = () => G.player;
  const lname = id => G.ITEMS[id].name.toLowerCase();
  const near = (x, y) => G.nearestTown(x, y).name;

  // ------------------------------------------------------------ the pinned goals
  GL.empty = () => ({ list: [], cur: null, hide: false });
  GL.state = () => P().goals || (P().goals = GL.empty());
  GL.key = g => g.kind + ':' + g.id;
  GL.valid = g => !!g && (g.kind === 'skill' ? G.SKILLS.includes(g.id) && g.n >= 2 && g.n <= 99
    : g.kind === 'quest' ? !!G.QUEST_BY_ID[g.id]
      : g.kind === 'item' && !!G.ITEMS[g.id] && !G.ITEMS[g.id].noted && g.id !== 'coins' && g.n >= 1 && g.n <= 1e6);
  const clean = g => g && typeof g === 'object' ? { kind: String(g.kind), id: String(g.id), n: g.kind === 'quest' ? 1 : Math.floor(+g.n) || 0, done: !!g.done } : null;
  GL.load = s => {
    const st = GL.empty(); if (!s || typeof s !== 'object') return st;
    for (const raw of Array.isArray(s.list) ? s.list : []) {
      const g = clean(raw);
      if (GL.valid(g) && st.list.length < GL.MAX && !st.list.some(x => GL.key(x) === GL.key(g))) st.list.push(g);
    }
    st.cur = typeof s.cur === 'string' ? s.cur : null; st.hide = !!s.hide;
    return st;
  };
  GL.name = g => g.kind === 'skill' ? `${G.SKILL_INFO[g.id].name} level ${g.n}` : g.kind === 'quest' ? G.QUEST_BY_ID[g.id].name : `${g.n > 1 ? g.n.toLocaleString() + ' × ' : ''}${G.ITEMS[g.id].name}`;
  GL.current = () => { const s = GL.state(); return s.list.find(g => GL.key(g) === s.cur) || s.list.find(g => !g.done) || s.list[0] || null; };
  GL.add = g => {
    g = clean(g); const s = GL.state(), k = g && GL.key(g);
    if (!GL.valid(g)) return null;
    const old = s.list.findIndex(x => GL.key(x) === k);
    if (old < 0 && s.list.length >= GL.MAX) { G.msg(`You can pin up to ${GL.MAX} goals. Remove one first.`, 'bad'); return null; }
    if (old >= 0) s.list[old] = g; else s.list.push(g);
    s.cur = k; s.hide = false; GL.done(g);
    G.msg(`Goal pinned: ${GL.name(g)}.`, 'lvl');
    return g;
  };
  GL.remove = k => { const s = GL.state(); s.list = s.list.filter(g => GL.key(g) !== k); if (s.cur === k) s.cur = null; };
  GL.track = k => { const s = GL.state(); s.cur = k; s.hide = false; };

  const worn = id => { const p = P(); let n = p.toolbelt && p.toolbelt.includes(id) ? 1 : 0; for (const k in p.equip) if (p.equip[k] === id) n += k === 'ammo' ? p.ammoQty : 1; return n; };
  GL.stock = id => G.haveCount(id) + (P().bank[id] || 0);                  // what the bot can hand in or use up
  GL.owned = id => GL.stock(id) + worn(id) + (G.noteOf(id) ? G.invCount(G.noteOf(id)) : 0);
  // once reached, a pinned goal stays reached (even if the item is used up later)
  GL.done = g => {
    if (g.done) return true;
    if (!(g.kind === 'skill' ? G.lvl(g.id) >= g.n : g.kind === 'quest' ? G.questState(g.id) === 'done' : GL.owned(g.id) >= g.n)) return false;
    g.done = true; return true;
  };
  // how far along: { have, need, text }
  GL.progress = g => {
    if (g.kind === 'skill') { const xp = P().skills[g.id], need = G.XP_TABLE[g.n]; return { f: Math.min(1, xp / need), text: `Level ${G.lvl(g.id)} of ${g.n}` }; }
    if (g.kind === 'quest') { const q = G.QUEST_BY_ID[g.id], s = G.questState(g.id), at = s === 'done' ? q.steps.length + 1 : s === 'new' ? 0 : P().quests[g.id].s; return { f: at / (q.steps.length + 1), text: s === 'new' ? 'Not started' : s === 'done' ? 'Complete' : `Step ${Math.min(at + 1, q.steps.length + 1)} of ${q.steps.length + 1}` }; }
    const n = GL.owned(g.id); return { f: Math.min(1, n / g.n), text: `${n.toLocaleString()} of ${g.n.toLocaleString()}` };
  };

  // ------------------------------------------------------------ where things are
  let kinds = null;
  const exists = (kind, type) => {
    if (!kinds) { kinds = new Set(); for (const o of G.objects) { kinds.add(o.kind); if (o.type) kinds.add(o.kind + '/' + o.type); } }
    return kinds.has(type ? kind + '/' + type : kind);
  };
  const dist = o => { const p = P(); return Math.hypot(o.x - p.x, o.y - p.y) + (o.comp !== undefined && o.comp !== G.comp[p.y * G.W + p.x] ? 600 : 0); };   // across the sea counts as further
  const closest = list => { let b = null, bd = Infinity; for (const o of list) { const d = dist(o); if (d < bd) { bd = d; b = o; } } return b; };
  const at = (o, what) => o && { x: o.x, y: o.y, d: dist(o), label: `${what} near ${near(o.x, o.y)}` };
  GL.objAt = (kind, type, what) => at(closest(G.objects.filter(o => o.kind === kind && (!type || o.type === type) && !(o.guild && !G.guildOpen(o.guild)))), what);
  GL.monAt = mon => { const z = closest(G.SPAWNS.filter(z => z.type === mon).map(z => { const x = (z.box[0] + z.box[2]) >> 1, y = (z.box[1] + z.box[3]) >> 1; return { x, y, comp: G.comp[y * G.W + x] }; })); return at(z, G.MONSTERS[mon].name); };
  const STATION = { range: 'Range', furnace: 'Furnace', anvil: 'Anvil', workbench: 'Workbench', shrine: 'Shrine', altar: 'Altar', tinkerbench: "Tinker's bench" };
  const DEFS = { woodcutting: 'TREES', mining: 'ROCKS', fishing: 'SPOTS', thieving: 'STALLS', hunter: 'CREATURES', agility: 'COURSES', channelling: 'GLIMMERS', excavation: 'DIGSITES' };
  // the place to go for one way of getting an item
  GL.sourceAt = s => {
    if (!s) return null;
    if (s.type === 'buy') return GL.objAt('shop', null, 'General store');
    if (s.type === 'recipe') return s.r.station ? GL.objAt(s.r.station, s.r.stationType, STATION[s.r.station] || G.cap(s.r.station)) : null;
    if (s.type === 'gather') return GL.objAt(B.GATHER[s.skill], s.target, G[DEFS[s.skill]][s.target].name);
    if (s.type === 'kill') return GL.monAt(s.mon);
    if (s.type === 'farm') return GL.objAt('patch', null, 'Farm patch');
    if (s.type === 'quest') return GL.questAt(s.quest);
    if (s.type === 'trade') return GL.objAt('tradepost', null, 'Trading post');
    return null;
  };
  GL.questAt = id => { const t = G.questTarget(G.QUEST_BY_ID[id]); return t && { x: t.x, y: t.y, d: dist(t), label: t.label }; };

  // ------------------------------------------------------------ ways to get an item: the quest bot's list, plus the rarer ones
  let EXTRA = null;
  const sources = id => {
    if (!EXTRA) {
      EXTRA = {};
      const add = (it, s) => (EXTRA[it] = EXTRA[it] || []).push(s);
      for (const k in G.MONSTERS) for (const d of G.MONSTERS[k].drops || []) if (d.chance > 0 && d.chance < 0.02) add(d.id, { type: 'kill', mon: k, chance: d.chance, rare: true });
      for (const [g] of G.GEM_TABLE || []) add(g, { type: 'gem' });
      for (const q of G.QUESTS) for (const it in q.reward.items || {}) add(it, { type: 'quest', quest: q.id });
      for (const s in G.OUTFITS || {}) for (const it of G.OUTFITS[s].ids) add(it, { type: 'outfit', skill: s });
      add('quest_cape', { type: 'cape' });
    }
    return B.itemSources(id).concat(EXTRA[id] || []);
  };
  GL.canGet = id => GL.valid({ kind: 'item', id, n: 1 }) && (sources(id).length > 0 || (G.market.tradable(id) && !G.ITEMS[id].noTrade && !G.ITEMS[id].questItem));   // not the props a quest hands you
  const gap = (s, l) => Math.max(0, l - G.lvl(s));
  const avgDrop = s => { const d = G.MONSTERS[s.mon].drops.filter(d => d.chance === s.chance); return s.chance * (d.length ? ((d[0].min || 1) + (d[0].max || 1)) / 2 : 1); };
  // rough effort of one source, mostly missing levels, so the plan suggests the way that is closest for this player
  const effort = (id, s, memo, stack) => {
    if (s.type === 'buy') return G.ITEMS[id].value / 2000;
    if (s.type === 'recipe') {
      if (s.r.station && !exists(s.r.station, s.r.stationType)) return Infinity;
      let e = 1 + gap(s.r.skill, s.r.lvl);
      for (const inp in s.r.inputs) e += itemEffort(inp, memo, stack);
      return e;
    }
    if (s.type === 'gather') return exists(B.GATHER[s.skill], s.target) ? (s.skill === 'thieving' ? 6 : 2) + gap(s.skill, s.lvl) : Infinity;
    if (s.type === 'kill') { const m = G.MONSTERS[s.mon]; return G.SPAWNS.some(z => z.type === s.mon) ? 8 + (G.fightOdds(m).win ? 0 : 15 + 2 * Math.max(0, m.lvl - G.combatLevel())) + (m.boss ? 10 : 0) - Math.log10(s.chance) * 20 : Infinity; }
    if (s.type === 'farm') return 4 + gap('farming', G.CROPS[s.seed].lvl) + itemEffort(s.seed + '_seed', memo, stack);
    if (s.type === 'quest') return G.questState(s.quest) === 'done' ? Infinity : 15 + Object.entries((G.QUEST_BY_ID[s.quest].req || {}).skills || {}).reduce((a, [k, v]) => a + gap(k, v), 0);
    return s.type === 'gem' ? 40 : s.type === 'outfit' ? 60 : s.type === 'cape' ? (G.questPoints() < G.QP_TOTAL ? 90 : Infinity) : 500;
  };
  const itemEffort = (id, memo, stack) => {
    if (GL.stock(id) > 0) return 0;
    if (memo[id] !== undefined) return memo[id];
    if (stack.includes(id) || stack.length > 9) return Infinity;
    const b = pick(id, memo, stack), e = b ? b.e : Infinity;
    if (e < Infinity) memo[id] = e;
    return e;
  };
  const pick = (id, memo, stack) => {
    let best = null; const st = stack.concat(id);
    for (const s of sources(id)) { const e = effort(id, s, memo, st); if (e < (best ? best.e : Infinity)) best = { s, e }; }
    if (!best && G.market.tradable(id) && !G.ITEMS[id].noTrade && !G.ITEMS[id].questItem) best = { s: { type: 'trade' }, e: 500 };
    return best;
  };

  // ------------------------------------------------------------ the plan
  // { skills: Map, quests: [], items: Map, fights: Map, qp, coins, order } — order lists the steps so that whatever a step needs comes before it
  GL.plan = g => {
    const c = { goal: g, skills: new Map(), quests: [], items: new Map(), fights: new Map(), qp: 0, coins: 0, order: [] };
    const pool = {}, memo = {}, seen = new Set();
    const why = (row, w) => { if (w && !row.why.includes(w)) row.why.push(w); };
    const needSkill = (s, l, w) => {
      if (G.lvl(s) >= l) return;
      let r = c.skills.get(s);
      if (!r) { c.skills.set(s, r = { skill: s, lvl: l, why: [] }); c.order.push({ t: 'skill', r }); }
      r.lvl = Math.max(r.lvl, l); why(r, w);
    };
    const needFight = (mon, n, w, est) => { let r = c.fights.get(mon); if (!r) c.fights.set(mon, r = { mon, n: 0, why: [], est: false }); r.n += n; r.est = r.est || !!est; why(r, w); };
    const needQp = n => { if (G.questPoints() >= n) return; c.qp = Math.max(c.qp, n); c.order.push({ t: 'qp', n }); };
    const needTool = (kind, w) => {
      if (!kind || G.bestTool(kind) || G.bestBankTool(kind)) return;
      const t = B.toolStep(kind); if (t && t.buy && !c.items.has(t.buy)) needItem(t.buy, 1, w, []);
    };
    const needQuest = (id, w) => {
      const q = G.QUEST_BY_ID[id], s = G.questState(id);
      if (s === 'done' || seen.has(id)) return;
      seen.add(id);
      if (s === 'new') {
        const r = q.req || {};
        for (const k of r.quests || []) needQuest(k, q.name);
        for (const k in r.skills || {}) needSkill(k, r.skills[k], q.name);
        if (r.qp) needQp(r.qp);
      }
      const given = new Set(q.steps.map(x => x.loot).filter(Boolean).concat(Object.keys((q.start && q.start.items) || {})));   // the quest hands these to you itself
      q.steps.forEach((x, i) => {
        const now = s === 'active' ? P().quests[id].s : 0; if (i < now) return;
        if (x.type === 'kill') needFight(x.mon, x.n - (i === now && s === 'active' ? P().quests[id].n : 0), q.name);
        if (x.type === 'give') for (const it in x.items) if (!given.has(it)) needItem(it, x.items[it], q.name, []);
      });
      c.quests.push({ id, why: w }); c.order.push({ t: 'quest', id });
    };
    const needItem = (id, n, w, stack) => {
      if (pool[id] === undefined) pool[id] = stack.length || g.kind !== 'item' || id !== g.id ? GL.stock(id) : GL.owned(id);
      const use = Math.min(pool[id], n), miss = n - use; pool[id] -= use;
      let r = c.items.get(id); if (!r) c.items.set(id, r = { id, need: 0, have: 0, why: [], depth: stack.length });
      r.need += n; r.have += use; why(r, w);
      if (!miss) return;
      const b = stack.includes(id) || stack.length > 9 ? null : pick(id, memo, stack), s = b && b.s, sub = stack.concat(id), nm = G.ITEMS[id].name;
      r.src = s; if (!s) return;
      if (s.type === 'buy') c.coins += miss * G.ITEMS[id].value;
      else if (s.type === 'trade') c.coins += miss * G.market.guide(id);
      else if (s.type === 'recipe') {
        const out = s.r.outQty || 1, keep = s.r.burn ? Math.max(0.3, 1 - G.burnChance(s.r)) : 1, runs = Math.ceil(miss / out / keep);   // some food burns
        needSkill(s.r.skill, s.r.lvl, nm); needTool(s.r.tool, nm);
        for (const inp in s.r.inputs) needItem(inp, s.r.inputs[inp] * runs, nm, sub);
        pool[id] += Math.max(0, Math.floor(runs * keep) * out - miss);
      } else if (s.type === 'gather') {
        needSkill(s.skill, s.lvl, nm); needTool(B.toolFor(s), nm);
        const bait = G[DEFS[s.skill]][s.target].bait; if (bait) needItem(bait, miss, nm, sub);
      } else if (s.type === 'kill') needFight(s.mon, Math.max(1, Math.ceil(miss / avgDrop(s))), nm, true);
      else if (s.type === 'farm') { const cr = G.CROPS[s.seed]; needSkill('farming', cr.lvl, nm); needItem(s.seed + '_seed', Math.ceil(miss * 2 / (cr.yield[0] + cr.yield[1])), nm, sub); }
      else if (s.type === 'quest') needQuest(s.quest, nm);
      else if (s.type === 'cape') needQp(G.QP_TOTAL);
    };
    if (GL.done(g)) return c;
    if (g.kind === 'skill') needSkill(g.id, g.n, '');
    else if (g.kind === 'quest') needQuest(g.id, '');
    else { needItem(g.id, g.n, '', []); c.order.push({ t: 'item', id: g.id, n: g.n }); }
    // levels next to each other: gathering first, so there are better materials for the crafts
    for (let i = 0; i < c.order.length; i++) {
      let j = i; while (j < c.order.length && c.order[j].t === 'skill') j++;
      if (j - i > 1) { const run = c.order.slice(i, j); c.order.splice(i, j - i, ...run.filter(x => DEFS[x.r.skill]), ...run.filter(x => !DEFS[x.r.skill])); }
      i = Math.max(i, j);
    }
    if (c.coins) c.coinsHave = P().coins + (P().bank.coins || 0);
    if (c.qp) {   // quests you could do now towards the points, easiest first
      const got = c.quests.reduce((a, x) => a + G.QUEST_BY_ID[x.id].qp, 0), inPlan = new Set(c.quests.map(x => x.id));
      c.qpShort = Math.max(0, c.qp - G.questPoints() - (g.kind === 'quest' ? got - G.QUEST_BY_ID[g.id].qp : got));
      const hard = q => Object.values((q.req || {}).skills || {}).reduce((a, b) => a + b, 0);
      c.qpIdeas = c.qpShort ? G.QUESTS.filter(q => !inPlan.has(q.id) && (G.questState(q.id) === 'active' || G.canStartQuest(q))).sort((a, b) => hard(a) - hard(b)).slice(0, 4).map(q => q.id) : [];
    }
    return c;
  };

  // ------------------------------------------------------------ ways to train a skill now, best first: { key, name, xp, task | recipe | log | crop | mon, at }
  const FIGHT = { attack: 'accurate', strength: 'aggressive', defence: 'defensive', hitpoints: null, ranged: 'accurate', magic: 'accurate' };
  // one line on what to do next, and where: { text, at, item }
  GL.next = c => {
    const step = c.order[0]; if (!step) return null;
    const getItem = () => {
      const miss = [...c.items.values()].filter(r => r.have < r.need).sort((a, b) => b.depth - a.depth), r = miss.find(x => !x.src || x.src.type !== 'recipe') || miss[0];
      if (!r) return null;
      const verb = !r.src ? 'Find' : r.src.type === 'buy' || r.src.type === 'trade' ? 'Buy' : r.src.type === 'recipe' ? 'Make' : 'Get';
      return { text: `${verb} ${(r.need - r.have).toLocaleString()} × ${G.ITEMS[r.id].name}`, at: GL.sourceAt(r.src), item: r.id };
    };
    if (step.t === 'skill') { const m = GL.advice(step.r.skill); return { text: `Train ${G.SKILL_INFO[step.r.skill].name} to ${step.r.lvl}${m ? `: ${m.name}` : ''}`, at: m && m.at }; }
    if (step.t === 'qp') return { text: `Earn ${step.n - G.questPoints()} more quest points`, at: c.qpIdeas && c.qpIdeas[0] ? GL.questAt(c.qpIdeas[0]) : null };
    if (step.t === 'quest') {
      const q = G.QUEST_BY_ID[step.id], cur = G.questStep(q), st = G.questState(q.id);
      if (st === 'active' && cur && cur.type === 'give' && !Object.entries(cur.items).every(([id, n]) => GL.stock(id) >= n)) { const n = getItem(); if (n) return n; }
      const t = GL.questAt(q.id);
      return { text: st === 'new' ? `Start ${q.name} with ${G.QUEST_GIVERS[q.giver].name}` : cur ? cur.text : `Claim your reward for ${q.name}`, at: t };
    }
    return getItem();
  };
  // the best way to train a skill right now, remembered for a little while (it looks through the whole world)
  const tips = {};
  GL.advice = skill => {
    const L = G.lvl(skill), t = tips[skill], now = performance.now();
    if (t && t.L === L && now - t.at < 20000) return t.m;
    const m = GL.bestMethod(skill); tips[skill] = { L, at: now, m };
    if (m && !m.at) m.at = m.recipe && m.recipe.station ? GL.sourceAt({ type: 'recipe', r: m.recipe }) : m.crop ? GL.sourceAt({ type: 'farm' }) : null;
    return m;
  };
  const plain = id => { const it = G.ITEMS[id]; return !it.slot && !it.questItem && !it.noTrade; };   // never use up gear or quest items for training
  GL.methods = skill => {
    const L = G.lvl(skill), out = [];
    const far = o => o ? Math.min(25, o.d / 60) + (H && B.dangerous(o.x, o.y) ? 15 : 0) : 0;
    if (DEFS[skill]) {
      const defs = G[DEFS[skill]];
      for (const k in defs) {
        const d = defs[k]; if (d.lvl > L) continue;
        const o = GL.objAt(B.GATHER[skill], k, d.name); if (!o) continue;
        const xp = d.fish ? Math.max(...d.fish.filter(f => G.FISH[f].lvl <= L).map(f => G.FISH[f].xp)) : d.xp;
        out.push({ key: k, name: d.name, xp, at: o, score: d.lvl + Math.log2(Math.max(1, xp)) * 4 - far(o), task: { kind: 'gather', skill, target: k, full: 'bank' } });
      }
    } else if (skill === 'firemaking') {
      for (const id in G.FIRE_LOGS) { const [lv, xp] = G.FIRE_LOGS[id]; if (lv <= L) out.push({ key: id, name: 'Burn ' + lname(id), xp, log: id, score: lv }); }
    } else if (skill === 'farming') {
      for (const k in G.CROPS) { const cr = G.CROPS[k]; if (cr.lvl <= L) out.push({ key: k, name: 'Grow ' + cr.name.toLowerCase(), xp: cr.plantXp + cr.harvestXp * (cr.yield[0] + cr.yield[1]) / 2, crop: k, score: cr.lvl }); }
    } else if (skill === 'sailing') {
      const r = B.bestRoute(); if (r) out.push({ key: 'best', name: 'Sail ' + B.routeName(r), xp: r.xp, task: { kind: 'sail', target: 'best' }, score: 1 });
    } else if (skill === 'slayer') {
      const o = GL.objAt('npc', 'slayer', 'Slayer master'); if (o) out.push({ key: 'slayer', name: 'Slayer tasks', at: o, mon: 'slayer', score: 1 });
    } else if (skill in FIGHT) {
      const cb = G.combatLevel();
      for (const k in G.MONSTERS) {
        const m = G.MONSTERS[k]; if (m.boss || m.lvl > cb + 5) continue;
        if (!G.fightOdds(m).win) continue;
        const o = GL.monAt(k); if (o) out.push({ key: k, name: 'Fight ' + G.plural(m.name), xp: skill === 'hitpoints' ? m.hp * 1.33 : skill === 'magic' ? m.hp * 2 : m.hp * 4, mon: k, at: o, score: m.lvl - Math.min(25, o.d / 60) });
      }
    } else {
      for (const r of G.RECIPES) {
        if (r.skill !== skill || r.legacy || r.lvl > L || !(r.xp > 0) || (r.out && G.ITEMS[r.out].box) || !Object.keys(r.inputs).every(plain) || (r.station && !exists(r.station, r.stationType))) continue;
        out.push({ key: r.id, name: r.name.toLowerCase().startsWith(r.verb.toLowerCase().slice(0, 4)) ? r.name : `${r.verb} ${r.name.toLowerCase()}`, xp: r.xp, recipe: r, score: r.lvl + (Object.keys(r.inputs).every(i => GL.stock(i) >= r.inputs[i]) ? 8 : 0) });   // a head start for materials you already have
      }
    }
    return out.sort((a, b) => b.score - a.score || b.xp - a.xp);
  };
  // the quest bot's way to get an item, but without fights you'd only keep running away from
  const planItem = (id, n) => {
    const a = B.planItem(id, n), m = a && a.sub && a.sub.kind === 'combat' && G.MONSTERS[a.sub.target];
    return m && !G.fightOdds(m).win ? { fail: `${m.name} (level ${m.lvl}) is too strong for your current gear and food` } : a;
  };
  // can the bot get what this method uses?
  const BATCH = 14;   // small enough that the first level-up isn't hours away
  const feasible = m => {
    if (m.log) return GL.stock(m.log) > 0 || !(planItem(m.log, BATCH) || {}).fail;
    if (m.crop) return GL.stock(m.crop + '_seed') > 0 || !(planItem(m.crop + '_seed', 8) || {}).fail;
    if (m.recipe) return Object.entries(m.recipe.inputs).every(([i, q]) => GL.stock(i) >= q) || Object.entries(m.recipe.inputs).every(([i, q]) => !(planItem(i, q * BATCH) || {}).fail);
    if (m.task && m.task.kind === 'gather') return !(B.toolStep(B.toolFor(m.task)) || {}).fail;
    return true;
  };
  GL.bestMethod = (skill, bad) => GL.methods(skill).find(m => !(bad && bad[`${skill}:${m.key}`]) && feasible(m)) || null;

  // ------------------------------------------------------------ the bot working on a goal
  // B.gs = { a: what it's doing now, key, step, planAt, stepAt, blocked: { key: reason }, mark }
  // The plan is re-made now and then and after every hiccup; a step that can't go on is blocked and the next possible one is tried.
  const gs = () => B.gs || (B.gs = { a: null, blocked: {}, planAt: 0, stepAt: 0 });
  const totalXp = () => { let n = 0; for (const s of G.SKILLS) n += P().skills[s]; return n; };
  const reset = () => { B.sub = null; B.subKey = ''; B.state = 'work'; };
  const blockedOr = (key, a) => { const w = gs().blocked[key]; return w ? { fail: w } : Object.assign({ key }, a); };
  B.goalFail = reason => {
    const s = gs(); if (!s.a) return false;   // nothing left to try: really stop
    if (s.a.quest && B.questFail(reason)) return true;
    const xp = totalXp();
    if (!(s.mark && s.mark.key === s.a.key && xp > s.mark.xp)) { s.blocked[s.a.key] = reason; }   // no progress since it last failed
    s.mark = null;
    s.a = null; s.m = null; s.planAt = 0; reset(); B.qCur = null;
    P().action = null; P().path = [];
    return true;
  };

  const weaponFor = skill => {   // a weapon of the right kind (and something to shoot), or how to get one
    const p = P(), want = skill === 'ranged' ? 'ranged' : skill === 'magic' ? 'magic' : 'melee';
    const type = it => it.ranged ? 'ranged' : it.magic ? 'magic' : 'melee';
    const mine = Object.keys(p.bank).filter(id => p.bank[id] > 0).concat(p.inv.filter(Boolean).map(x => x.id), Object.values(p.equip).filter(Boolean)).map(id => G.ITEMS[id]).filter(it => it && !it.noted && !G.canEquip(it));
    if (!mine.some(it => it.slot === 'weapon' && type(it) === want)) return planItem({ ranged: 'pine_shortbow', magic: 'apprentice_staff', melee: 'bronze_sword' }[want], 1);
    const buy = (id, ns) => { let r = null; for (const n of ns) { r = planItem(id, n); if (r && r.sub && r.sub.kind === 'combat') r = { fail: `out of ${lname(id)}s, and no coins to buy more` }; if (!r || !r.fail) return r; } return r; };   // as many as you can afford; no fighting for them unarmed
    if (want === 'ranged' && !mine.some(it => it.slot === 'ammo')) return buy('bronze_arrows', [100, 30, 10]);
    if (want === 'magic' && !G.currentSpell()) {
      const own = B.runesFor(5) || B.runesFor(); if (own) return { bank: Object.fromEntries(Object.entries(own.runes).map(([k, q]) => [k, Math.min(GL.stock(k), q * 300)])) };
      const sp = G.SPELLS.filter(x => x.type === 'combat' && x.lvl <= G.lvl('magic')).sort((a, b) => a.max - b.max)[0];
      for (const id in sp ? sp.runes : {}) { const r = buy(id, [sp.runes[id] * 60, sp.runes[id] * 10]); if (r) return r; }
    }
    return null;
  };
  const train = (skill, lvl) => {
    const s = gs(), L = G.lvl(skill);
    // keep going with the same method until the level changes, it fails, or its materials run out
    if (skill in FIGHT) { const w = weaponFor(skill); if (w) { if (s.m) s.m.dressed = false; return w.fail ? w : Object.assign({ key: skill + ':gear' }, w); } }   // gear, arrows and runes first
    let m = s.m && s.m.skill === skill && (s.m.lvl === L || s.m.make) ? s.m : null;
    if (!m) {
      const best = GL.bestMethod(skill, s.blocked);
      if (!best) return { fail: Object.entries(s.blocked).filter(([k]) => k.startsWith(skill + ':')).map(([, w]) => w)[0] || `no way to train ${G.SKILL_INFO[skill].name} at level ${L} yet` };
      m = s.m = Object.assign({ skill, lvl: L, make: false, dressed: !!(s.m && s.m.mon && s.m.dressed && s.m.skill === skill) }, best);
    }
    const key = `${skill}:${m.key}`, what = `${m.name} for ${G.SKILL_INFO[skill].name} ${lvl}`, ok = r => Object.assign({ key }, r, { what: r.what && !r.sub ? r.what : what });
    if (m.task) {
      if (m.task.kind === 'gather') {
        const tool = B.toolStep(B.toolFor(m.task)); if (tool) return ok(tool);
        const bait = B.targetDef(m.task).bait; if (bait && !GL.stock(bait)) { const r = planItem(bait, 50); if (r) return ok(r); }
      }
      return ok({ sub: m.task });
    }
    if (m.mon) {
      if (!m.dressed && skill in FIGHT) return ok({ dress: skill === 'hitpoints' ? 'attack' : skill });
      const o = m.mon === 'slayer' ? null : G.fightOdds(G.MONSTERS[m.mon]);
      if (o && !o.win) return { key, fail: `${G.MONSTERS[m.mon].name} is too strong for your current gear and food` };
      return ok({ sub: { kind: 'combat', target: m.mon, food: B.questFood(), foodCount: 10, eatAt: o ? o.eatAt : 50, loot: true } });
    }
    const left = G.XP_TABLE[lvl] - P().skills[skill], runs = Math.max(1, Math.min(BATCH, Math.ceil(left / m.xp)));
    const inputs = m.log ? { [m.log]: 1 } : m.crop ? { [m.crop + '_seed']: 1 } : m.recipe.inputs;
    if (m.crop && G.PATCHES.some(o => o.crop === m.crop)) m.make = true;   // still growing: wait for it
    if (!m.make) {   // first collect a batch of materials (using what's there already), then use it all up
      const enough = m.fresh === undefined && Object.entries(inputs).every(([i, q]) => GL.stock(i) >= q * Math.min(runs, 5)); m.fresh = false;
      if (!enough) for (const i in inputs) {
        const r = planItem(i, inputs[i] * (m.crop ? Math.min(runs, 8) : runs)); if (r) return ok(r);
      }
      if (m.recipe) { const tool = B.toolStep(m.recipe.tool); if (tool) return ok(tool); }
      if (m.log) { const tool = B.toolStep('tinderbox'); if (tool) return ok(tool); }
      m.make = true;
    }
    if (Object.entries(inputs).some(([i, q]) => GL.stock(i) < q) && !(m.crop && G.PATCHES.some(o => o.crop === m.crop))) { s.m = null; return s.again ? { key, fail: `out of materials for ${G.SKILL_INFO[skill].name}` } : again(() => train(skill, lvl)); }
    return ok({ sub: m.log ? { kind: 'firemake', log: m.log } : m.crop ? { kind: 'farm', seed: m.crop } : { kind: 'process', recipe: m.recipe.id } });
  };
  const again = fn => { const s = gs(); s.again = true; try { return fn(); } finally { s.again = false; } };

  // what to do for one step of the plan: an action for B.perform, { quest }, { dress } or { fail }
  const act = step => {
    const s = gs();
    if (step.t === 'skill') { const a = train(step.r.skill, step.r.lvl); if (a.fail && a.key) s.blocked[a.key] = a.fail; return a; }
    if (step.t === 'qp') return blockedOr('qp', { quest: 'all' });
    if (step.t === 'quest') {
      const q = G.QUEST_BY_ID[step.id], k = 'quest:' + q.id;
      if (s.blocked[k]) return { fail: s.blocked[k] };
      if (G.questState(q.id) === 'new') { if (!G.canStartQuest(q)) return { fail: `can't start ${q.name} yet` }; const w = B.questBlocker(q); if (w) return { fail: w }; }
      return { key: k, quest: q.id };
    }
    const n = step.n - (GL.owned(step.id) - GL.stock(step.id));   // what you're wearing counts
    let r = planItem(step.id, Math.max(1, n));
    if (!r) return { fail: `you already have ${lname(step.id)}` };
    if (r.fail) {
      let drop = null;
      for (const x of sources(step.id)) {   // a drop from something you can beat
        if (x.type !== 'kill' || !G.monsters.some(m => m.type === x.mon)) continue;
        const md = G.MONSTERS[x.mon], o = G.fightOdds(md), key = `item:${step.id}:${x.mon}`; drop = md;
        if (o.win && !s.blocked[key]) return { key, sub: { kind: 'combat', target: x.mon, food: B.questFood(), foodCount: Math.max(8, o.foodCount), eatAt: o.eatAt, loot: true }, what: `${G.plural(md.name)} for ${lname(step.id)}` };
      }
      if (/^no way/.test(r.fail)) r = { fail: drop ? `${drop.name} (level ${drop.lvl}) is too strong for your current gear and food` : G.market.tradable(step.id) && !sources(step.id).length ? `${lname(step.id)} has to be bought at a trading post` : r.fail };
    }
    return r.fail ? r : blockedOr('item:' + step.id, r);
  };
  const same = (a, b) => a && b && a.t === b.t && (a.t === 'skill' ? a.r.skill === b.r.skill : a.t === 'qp' || a.id === b.id);
  const choose = g => {
    const s = gs(), order = GL.plan(g).order, why = [];
    for (const step of order) {
      let a = act(step);
      for (let i = 0; a.fail && a.key && i < 6; i++) { s.m = null; a = act(step); }   // that method can't work: try the next one
      if (a.fail) { why.push(a.fail); continue; }
      if (s.step && !same(s.step, step)) B.stats.steps = (B.stats.steps || 0) + 1;
      s.step = step; return a;
    }
    return { fail: [...new Set(why)].slice(0, 3).join('; ') || 'no step the bot knows how to do' };
  };
  const take = a => { const s = gs(); s.a = a; if (!s.mark || s.mark.key !== a.key) s.mark = { key: a.key, xp: totalXp() }; };   // remember the XP it started at, to tell a hiccup from a dead end
  B.goalTick = t => {
    const s = gs(), now = G.tickCount;
    if (H.busy('bank') && !(B.sub && s.a && s.a.sub) || H.busy('shop') || H.busy('npc') || H.busy('dock')) return;
    if (!s.a || now >= s.planAt || now < s.stepAt - 50) {
      const a = choose(t.goal);
      if (a.fail) { s.a = null; return B.stop(a.fail); }
      take(a); s.planAt = now + 100; s.stepAt = now + 5;
    } else if (now >= s.stepAt && !s.a.quest) {   // the same step, but maybe its next part (enough ore: on to the furnace)
      const a = act(s.step); if (a.fail) { s.a = null; s.planAt = 0; return; }
      take(a); s.stepAt = now + 5;
    }
    const a = s.a;
    if (a.quest) { B.questTick({ kind: 'quest', quest: a.quest }); if (a.quest !== 'all' && G.questState(a.quest) === 'done') s.a = null; return; }
    if (a.dress) {
      reset();
      H.goBank(() => { const r = G.equipBest(a.dress); if (r.changed !== 0 && r.msg) G.msg('The bot gets ready: ' + r.msg, 'bot'); if (FIGHT[a.dress]) P().style = FIGHT[a.dress]; if (s.m) s.m.dressed = true; s.stepAt = 0; B.stats.trips++; });
      return;
    }
    // a different job from a moment ago: drop the old walk or bank trip, so it can't finish on the new job's behalf
    const job = a.sub ? [a.sub.kind, a.sub.target, a.sub.recipe, a.sub.log, a.sub.seed].join() : '';
    if (job && s.job && job !== s.job) { P().action = null; P().path = []; }
    if (job) s.job = job;
    B.perform('Goal', a);
    if (!a.sub) s.stepAt = 0;   // errands (shopping, fetching) are checked again as soon as they're done
  };
})();
