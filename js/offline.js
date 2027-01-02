'use strict';
// ---------------------------------------------------------------------------
// Long absences. Instead of replaying every tick, the bot really plays a few rounds of
// its task (work, walk, bank), and the averages from those fill in the rest of the time.
// The average is taken again as levels rise. Anything rare (boss drops, gems, outfit
// pieces, companions) is never multiplied up: it is rolled for every kill or action.
// Jobs that keep changing (quests, goals, slayer tasks, farming) are still played out,
// just without drawing them.
// main.js runs G.offline.plan(left): a generator that yields how many ticks it has covered.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, B = G.bot, C = G.clog;
  const MIN = 1200, MAX = 5000;   // ticks in one sample: at least MIN, then up to the end of a bank trip
  const SHARE = 5;                // one average never covers more than 1/5 of the time away
  const RARE = 0.25;              // monster drops rarer than this are rolled, not averaged
  const O = G.offline = { FROM: 3000 };   // shorter absences (15 minutes of play) are simply played out

  const running = () => B.active && !B.paused;
  const steady = t => !!t && !B.prep && (t.kind === 'gather' || t.kind === 'process' || t.kind === 'firemake' || t.kind === 'sail' || t.kind === 'salvage' || (t.kind === 'combat' && t.target !== 'slayer'))
    && !(G.ship.at() && t.kind !== 'salvage')   // the bot lands the boat before any other job
    && !G.player.prayers.length && !Object.keys(G.player.boosts).length;   // a potion or prayer wears off first
  const round = x => Math.floor(x) + (Math.random() < x % 1 ? 1 : 0);
  const laps = t => !(t.kind === 'gather' && (t.full === 'drop' || t.skill === 'agility' || B.targetDef(t).pick));   // these never need the bank
  const lap = t => t.kind === 'sail' ? B.stats.done || 0 : B.stats.trips;

  // ------------------------------------------------------------ measuring
  let rec = null;
  const act = C.act, find = C.find;
  C.act = pid => { if (rec) rec.acts[pid] = (rec.acts[pid] || 0) + 1; act(pid); };
  C.find = (pid, id, q = 1) => { if (rec && q > 0) { const f = rec.finds[pid] = rec.finds[pid] || {}; f[id] = (f[id] || 0) + q; } find(pid, id, q); };

  const owned = () => {   // everything you have, wherever it is, so moving things about never looks like a gain
    const p = G.player, o = {}, add = (id, n) => { if (id && n) { id = G.unnote(id); o[id] = (o[id] || 0) + n; } };
    for (const id in p.bank) add(id, p.bank[id]);
    for (const x of p.inv) if (x) add(x.id, x.qty);
    for (const k in p.boxes || {}) for (const id in p.boxes[k]) add(id, p.boxes[k][id]);
    for (const id in p.ship.cargo) add(id, p.ship.cargo[id]);
    for (const k in p.equip) add(p.equip[k], k === 'ammo' ? p.ammoQty : 1);
    add('coins', p.coins);
    return o;
  };
  const begin = t => ({ own: owned(), xp: Object.assign({}, G.player.skills), stats: Object.assign({}, B.stats), gained: Object.assign({}, B.stats.gained), progress: B.progress(t), acts: {}, finds: {}, tasks: G.tasks.snap() });
  const minus = (a, b) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = (a[k] || 0) - (b[k] || 0); if (d) o[k] = d; } return o; };
  const COUNTS = ['trips', 'done', 'voyages', 'lodes'];
  const end = (s, t, n) => {
    const r = { n, own: minus(owned(), s.own), xp: minus(G.player.skills, s.xp), gained: minus(B.stats.gained, s.gained), counts: {}, progress: B.progress(t) - s.progress, acts: s.acts, finds: s.finds, tasks: minus(G.tasks.snap(), s.tasks) };
    for (const k of COUNTS) r.counts[k] = (B.stats[k] || 0) - (s.stats[k] || 0);
    // take the rare things out of the averages
    r.rare = new Set();
    const common = new Set();
    for (const pid in r.acts) if (pid.startsWith('mob:')) for (const d of G.MONSTERS[pid.slice(4)].drops) (d.chance < RARE ? r.rare : common).add(d.id);
    for (const id of common) r.rare.delete(id);
    if (r.acts['skill:mining']) for (const [id] of G.GEM_TABLE) r.rare.add(id);
    for (const pid in r.acts) { const o = pid.startsWith('skill:') && G.OUTFITS[pid.slice(6)]; if (o) for (const id of o.ids) { delete r.own[id]; r.rare.add(id); } }
    if (r.acts['act:salvage']) for (const id of G.ship.COSMETICS) r.rare.add(id);
    for (const g of G.maps.ORDER) r.rare.add('map_' + g);   // rolled one by one too
    for (const id in r.gained) if (r.rare.has(G.unnote(id))) { const k = G.unnote(id); r.own[k] = (r.own[k] || 0) - r.gained[id]; if (!r.own[k]) delete r.own[k]; delete r.gained[id]; }
    // only what the job itself brought in may grow: a quest item that turned up during the sample stays a one-off
    const got = {}; for (const id in r.gained) { const k = G.unnote(id); got[k] = (got[k] || 0) + r.gained[id]; }
    for (const id in r.own) if (r.own[id] > 0 && id !== 'burnt_food') { r.own[id] = Math.min(r.own[id], got[id] || 0); if (!r.own[id] || t.full === 'drop') delete r.own[id]; }
    if (Object.keys(r.acts).some(k => k.startsWith('mob:'))) delete r.xp.slayer;   // paid for each kill instead
    return r;
  };

  // ------------------------------------------------------------ how far one average may reach
  const stock = id => (G.player.bank[id] || 0) + G.invCount(id);
  const reach = (r, t, most) => {
    let j = most; const p = G.player, cap = (left, used) => { if (used > 0) j = Math.min(j, (left / used - 1) * r.n); };   // stop a round early, so the real end is played out
    if (t.amount > 0) cap(t.amount - B.progress(t), r.progress);
    const s = B.goalSkill(t); if (t.untilLvl > 0 && s) cap(G.XP_TABLE[t.untilLvl] - p.skills[s], r.xp[s]);
    if (p.slayer && G.slayer.boosted(p.slayer.type)) cap(p.slayer.left, r.acts['mob:' + p.slayer.type]);   // better drops end with the slayer task
    for (const id in r.own) if (r.own[id] < 0) cap(id === p.equip.ammo ? p.ammoQty : stock(id), -r.own[id]);
    return Math.floor(j);
  };

  // ------------------------------------------------------------ filling in the time
  const give = (id, n) => {
    const p = G.player; if (!n) return;
    if (id === p.equip.ammo && n < 0) { p.ammoQty = Math.max(1, p.ammoQty + n); return; }
    if (n > 0) { if (id === 'coins') p.coins += n; else p.bank[id] = (p.bank[id] || 0) + n; return; }
    const fromBank = Math.min(-n, p.bank[id] || 0);
    if (fromBank) { p.bank[id] -= fromBank; if (p.bank[id] <= 0) delete p.bank[id]; }
    if (-n - fromBank > 0) G.invRemove(id, -n - fromBank);
  };
  // roll something n times: how many came up, and which try was the first
  const rolls = (n, chance) => { let hits = 0, first = 0; for (let i = 1; i <= n; i++) if (Math.random() < chance) { if (!hits) first = i; hits++; } return { hits, first }; };
  const fill = (r, t, ticks) => {
    const p = G.player, k = ticks / r.n, S = B.stats, log = p.clog;
    for (const s in r.xp) if (r.xp[s] > 0) G.addXp(s, r.xp[s] * k / (G.outfitXp ? G.outfitXp(s) : 1));   // the outfit bonus is in the average already
    for (const id in r.own) give(id, Math.sign(r.own[id]) * round(Math.abs(r.own[id]) * k));
    for (const id in r.gained) S.gained[id] = (S.gained[id] || 0) + round(r.gained[id] * k);
    for (const c of COUNTS) if (r.counts[c]) S[c] = (S[c] || 0) + round(r.counts[c] * k);
    S.ticks += ticks;
    const found = (id, n) => { give(id, n); S.gained[id] = (S.gained[id] || 0) + n; };
    for (const pid in r.acts) {
      const n = round(r.acts[pid] * k), before = log.c[pid] || 0, kind = pid.slice(pid.indexOf(':') + 1);
      const drop = (id, chance, qty, mine) => {
        const h = rolls(n, chance); if (!h.hits) return;
        let q = 0; const one = qty(); for (let i = 1; i < h.hits; i++) q += qty();
        const c = log.c[pid]; if (c) log.c[pid] = before + h.first;   // so the log shows the right kill count for a first drop
        find(pid, id, one); if (c) log.c[pid] = c; if (q) find(pid, id, q);
        if (mine) found(id, one + q);
      };
      C.actMany(pid, n);   // the log's counts, and the companion's chance
      if (pid.startsWith('mob:')) {
        S.kills += n;
        for (const d of G.MONSTERS[kind].drops) if (r.rare.has(d.id)) drop(d.id, G.slayer.dropChance(kind, d), () => G.randInt(d.min || 1, d.max || 1), t.loot);
        for (let i = 0; i < n; i++) G.killCredit(kind);
        G.maps.away(kind, n);
      }
      if (pid === 'skill:mining') for (const [id, w] of G.GEM_TABLE) drop(id, G.GEM_CHANCE * w, () => 1, true);
      if (pid.startsWith('skill:')) G.maps.away(kind, n);
      if (pid.startsWith('skill:') && G.OUTFITS[kind]) for (let i = Math.min(4, rolls(n, G.OUTFITS[kind].chance).hits); i > 0; i--) G.outfitGive(kind);
      if (pid === 'act:salvage') for (let i = rolls(n, G.ship.COSMETIC_CHANCE).hits; i > 0; i--) G.ship.giveCosmetic();
      for (const id in r.finds[pid] || {}) if (!r.rare.has(id)) find(pid, id, round(r.finds[pid][id] * k));
    }
    G.tasks.fill(r.tasks, k);   // region tasks
    // the world moves on too
    for (const o of G.PATCHES) if (o.crop && o.growLeft > 0) o.growLeft = Math.max(0, o.growLeft - ticks);
    const until = G.tickCount + ticks;
    if (p.offers.some(o => o.state === 'active')) for (G.tickCount += 5 - G.tickCount % 5; G.tickCount < until; G.tickCount += 5) G.marketTick();
    G.tickCount = until;
    for (const d of ['inv', 'skills', 'gear', 'bank', 'quests']) G.dirty[d] = true;
  };

  // ------------------------------------------------------------ the whole absence
  O.plan = function* (left) {
    const most = Math.ceil(left() / SHARE); let lined = false;
    try {
      while (left() >= 1 && running()) {
        const t = B.task;
        if (!steady(t)) { lined = false; G.step(); yield 1; continue; }
        const stats = B.stats, same = () => running() && B.task === t && B.stats === stats;
        if (!lined && laps(t)) {   // start counting from the end of a bank trip, so a sample is whole rounds
          const l = lap(t); let n = 0;
          while (left() >= 1 && n++ < MIN * 2 && same() && lap(t) === l) { G.step(); yield 1; }
          lined = true; continue;
        }
        const s = rec = begin(t); let n = 0, l;
        do { l = lap(t); G.step(); n++; yield 1; } while (left() >= 1 && n < MAX && same() && (n < MIN || (laps(t) && lap(t) === l)));
        rec = null;
        if (!same()) { lined = false; continue; }
        const r = end(s, t, n), j = reach(r, t, Math.min(most, Math.floor(left())));
        if (j >= n / 2) { fill(r, t, j); yield j; }
      }
    } finally { rec = null; }
  };
})();
