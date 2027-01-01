'use strict';
// ---------------------------------------------------------------------------
// Slayer: who hands out tasks, the three to choose from, points, the row of finished
// tasks and what points buy. Each region file adds its own master to G.slayer.LISTS.
// The window is in slayerui.js. G.slayerAssign(master) is what the autopilot calls:
// it takes a task of the preferred size and never spends points.
// Saved as player.slayer (the task) and player.slay (everything else).
// ---------------------------------------------------------------------------
(function () {
  const G = window.G;
  // flag: what marks the master and their land's monsters. pay: points for a normal task. kills: size of a normal task.
  // Regions add: slayer and cb (levels needed), no (what they say before that), xp2 (double Slayer XP).
  const LISTS = { old: { land: 'the old kingdom', pay: 4, kills: [15, 35], reach: cb => cb * 1.4 + 4, least: cb => Math.min(cb * 0.35, 20), first: 'hen' } };
  const SIZES = {   // kills and points against a normal task, and the finishing bonus in multiples of the monster's HP
    short: { name: 'Short', kills: 0.5, pay: 0.4, xp: 2.5 },
    normal: { name: 'Normal', kills: 1, pay: 1, xp: 5 },
    long: { name: 'Long', kills: 2, pay: 2.25, xp: 10 },
    boss: { name: 'Boss', kills: [3, 6], pay: 3, xp: 1 },
  };
  const COST = { cancel: 10, extend: 8, block: 30, drops: 300, boss: 200, hood: 120 };
  const UNLOCKS = ['drops', 'boss', 'hood'], PICKS = ['short', 'normal', 'long'], MAX_BLOCK = 5, ROW = 10, DROPS = 1.1;
  const S = G.slayer = { LISTS, SIZES, COST, PICKS, MAX_BLOCK, ROW, COWL: '#4a3a5c' };   // COWL: the Duskwatch hood's colour
  const P = () => G.player, M = k => G.MONSTERS[k], any = a => a[Math.floor(Math.random() * a.length)];
  const landOf = type => Object.keys(LISTS).find(k => k !== 'old' && M(type)[k]) || 'old';

  // ------------------------------------------------------------ state
  S.fresh = () => ({ pts: 0, earned: 0, done: 0, row: 0, rowPts: 0, block: [], own: [], bossOn: true, hoodOn: true, pref: 'normal', offers: {} });
  S.load = s => {   // older saves have none: no points yet, and the task in hand carries on
    const o = S.fresh(); if (!s || typeof s !== 'object') return o;
    for (const k of ['pts', 'earned', 'done', 'row', 'rowPts']) o[k] = Math.max(0, Math.floor(+s[k] || 0));
    const list = v => Array.isArray(v) ? [...new Set(v)] : [];
    o.block = list(s.block).filter(k => M(k)).slice(0, MAX_BLOCK);
    o.own = list(s.own).filter(k => UNLOCKS.includes(k));
    o.bossOn = s.bossOn !== false; o.hoodOn = s.hoodOn !== false;
    if (PICKS.includes(s.pref)) o.pref = s.pref;
    for (const k in LISTS) {
      const a = s.offers && s.offers[k];
      if (Array.isArray(a)) o.offers[k] = a.filter(x => x && M(x.type) && SIZES[x.size] && x.n > 0).map(x => ({ size: x.size, type: x.type, n: Math.floor(x.n) }));
    }
    return o;
  };
  S.task = () => { const t = P().slayer; return t && t.left > 0 ? t : null; };
  S.has = k => P().slay.own.includes(k);
  S.hood = () => S.has('hood') && P().slay.hoodOn;

  // ------------------------------------------------------------ offers
  const home = master => Object.keys(LISTS).find(k => k !== 'old' && master && master[k]) || 'old';
  const ready = L => G.lvl('slayer') >= (L.slayer || 1) && G.combatLevel() >= (L.cb || 1);
  // whose tasks this master gives you now: their own land's, or the old kingdom's until you meet their levels
  S.listFor = master => { const k = home(master); return ready(LISTS[k]) ? k : 'old'; };
  S.refusal = master => { const L = LISTS[home(master)]; return ready(L) ? '' : L.no; };
  const pool = (key, boss, loose) => {
    const L = LISTS[key], cb = G.combatLevel(), here = new Set(G.SPAWNS.map(z => z.type)), block = P().slay.block;
    return Object.keys(G.MONSTERS).filter(k => here.has(k) && !M(k).boss === !boss && landOf(k) === key && !block.includes(k)
      && M(k).lvl <= L.reach(cb) && (boss || loose || !L.least || M(k).lvl >= L.least(cb)));
  };
  const choices = key => { let c = pool(key); if (c.length < 3) c = pool(key, false, true); return c; };
  S.blockable = key => choices(key).sort((a, b) => M(a).lvl - M(b).lvl);
  // the tasks on offer. They stay the same until one is taken, so coming back never changes them.
  S.offers = master => {
    const s = P().slay, key = S.listFor(master), L = LISTS[key], old = s.offers[key] || [], out = [], c = choices(key);
    for (const size of PICKS) {
      let o = old.find(x => x.size === size && !s.block.includes(x.type));
      if (!o) {
        const used = old.concat(out).map(x => x.type), free = c.filter(k => !used.includes(k));
        o = { size, type: any(free.length ? free : c.length ? c : [L.first]), n: Math.max(1, Math.round(G.randInt(...L.kills) * SIZES[size].kills)) };
      }
      out.push(o);
    }
    let b = old.find(x => x.size === 'boss' && !s.block.includes(x.type));
    if (!b && S.has('boss') && s.bossOn) { const bs = pool(key, true); if (bs.length) b = { size: 'boss', type: any(bs), n: G.randInt(...SIZES.boss.kills) }; }
    s.offers[key] = b ? out.concat(b) : out;
    return b && S.has('boss') && s.bossOn ? out.concat(b) : out;
  };
  S.pay = (type, size) => Math.max(1, Math.round(LISTS[landOf(type)].pay * (SIZES[size] || SIZES.normal).pay));
  S.take = (master, size) => {
    const p = P(), o = S.offers(master).find(x => x.size === size); if (!o || S.task()) return null;
    const key = S.listFor(master), L = LISTS[key], name = M(o.type).name;
    p.slayer = { type: o.type, left: o.n, total: o.n, size };
    if (L.xp2) p.slayer.isle = true;   // (isle: the double-XP kind of task)
    delete p.slay.offers[key];
    G.dirty.gear = true;
    G.msg(`Slayer task: kill ${o.n} ${o.n === 1 ? name : G.plural(name)} for ${S.pay(o.type, size)} slayer points.${L.xp2 ? ' (Double Slayer XP.)' : ''}`, 'lvl');
    return p.slayer;
  };
  G.slayerAssign = master => {
    const no = S.refusal(master); if (no) G.msg(no, 'bad');
    return S.take(master, P().slay.pref);
  };

  // ------------------------------------------------------------ kills and finishing (called from G.killCredit)
  S.kill = type => {
    const p = P(), t = S.task(), s = p.slay; if (!t || t.type !== type) return;
    const hp = M(type).hp, twice = t.isle ? 2 : 1;
    t.left--; G.addXp('slayer', hp * twice); G.dirty.gear = true;
    if (t.left > 0) return;
    G.addXp('slayer', Math.round(hp * twice * (SIZES[t.size] || SIZES.normal).xp));
    const pts = S.pay(type, t.size); let bonus = 0;
    s.done++; s.row++; s.rowPts += pts;
    if (s.row % ROW === 0) { bonus = Math.max(1, Math.round(s.rowPts / 2)); s.rowPts = 0; }   // half of what the last ten paid
    s.pts += pts + bonus; s.earned += pts + bonus;
    G.msg(`Slayer task complete! +${pts} slayer points. Visit a slayer master for a new one.`, 'lvl');
    if (bonus) G.msg(`${s.row} slayer tasks in a row! +${bonus} bonus points.`, 'lvl');
  };
  // better drops: only from the monster you are sent after, and only for things it doesn't always drop
  S.boosted = type => { const t = S.task(); return !!t && t.type === type && S.has('drops'); };
  S.dropChance = (type, d) => d.chance < 1 && S.boosted(type) ? Math.min(1, d.chance * DROPS) : d.chance;

  // ------------------------------------------------------------ spending points: each returns '' when done, or why not
  const buy = (cost, why, fn) => {
    const s = P().slay;
    if (!why && s.pts < cost) why = `You need ${cost} slayer points and have ${s.pts}.`;
    if (why) return why;
    s.pts -= cost; fn(s); G.dirty.gear = true; return '';
  };
  S.cancel = () => buy(COST.cancel, S.task() ? '' : 'You have no slayer task.', () => { P().slayer = null; });
  S.giveUp = () => { if (!S.task()) return 'You have no slayer task.'; const p = P(); p.slayer = null; p.slay.row = p.slay.rowPts = 0; G.dirty.gear = true; return ''; };
  S.more = t => Math.ceil(t.total / 2);
  S.extend = () => { const t = S.task(); return buy(COST.extend, !t ? 'You have no slayer task.' : t.ext ? 'This task has been extended already.' : '', () => { const n = S.more(t); t.left += n; t.total += n; t.ext = true; }); };
  S.block = type => {
    const s = P().slay, d = M(type);
    const why = !d || d.boss ? 'Pick a monster to block.' : s.block.includes(type) ? 'That monster is blocked already.' : s.block.length >= MAX_BLOCK ? `You can block up to ${MAX_BLOCK} monsters. Unblock one first.`
      : choices(landOf(type)).filter(k => k !== type).length < 3 ? 'The slayer master needs at least three monsters to choose from.' : '';
    return buy(COST.block, why, () => { s.block.push(type); });
  };
  S.unblock = type => { const s = P().slay; s.block = s.block.filter(k => k !== type); };
  S.unlock = k => buy(COST[k], !UNLOCKS.includes(k) ? 'There is no such reward.' : S.has(k) ? 'You have this already.' : '', s => { s.own.push(k); });
})();
