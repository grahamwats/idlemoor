'use strict';
// Small tests for the rules that matter most. Run: node tests/run.js
const assert = require('assert'), load = require('./load.js');
const plain = v => JSON.parse(JSON.stringify(v === undefined ? null : v));
let failed = 0;
const only = process.argv[2] && new RegExp(process.argv[2]);   // node tests/run.js home: just the tests with that in their name
const test = (name, fn) => {
  if (only && !only.test(name)) return;
  try { fn(); console.log('ok   ' + name); } catch (e) { failed++; process.exitCode = 1; console.log('FAIL ' + name + '\n     ' + String(e.stack).split('\n').slice(0, 12).join('\n     ')); }
};
const game = load(), { G, store } = game;
const max = p => { for (const s of G.SKILLS) p.skills[s] = G.XP_TABLE[99]; p.hp = 99; };
const fresh = () => { delete store[G.SAVE_KEY]; game.start(); return G.player; };

test('a new character can walk and the world keeps ticking', () => {
  const p = fresh(); let moved = false;
  for (let d = 2; d < 8 && !moved; d++) { G.walkTo(p.x + d, p.y); const x = p.x; for (let i = 0; i < 20; i++) G.step(); moved = p.x !== x; }
  assert(moved);
});

test('items are never lost or doubled between pack and bank', () => {
  const p = fresh(); p.inv.fill(null);
  const id = Object.keys(G.ITEMS).find(k => !G.ITEMS[k].stack && G.noteOf(k)); p.bank = { [id]: 40 };
  assert.equal(G.withdraw(id, 99), 28); assert.equal(p.bank[id], 12);
  assert.equal(G.withdraw(id, 5), 0); assert.equal(p.bank[id], 12);
  G.depositAll(); assert.equal(p.bank[id], 40);
  G.withdraw(id, 40, true); assert.equal(G.invFree(), 27);
  G.depositAll(); assert.deepEqual(plain(p.bank), { [id]: 40 });
});

test('banking worn gear keeps every arrow', () => {
  const p = fresh(), arrows = Object.keys(G.ITEMS).find(k => G.ITEMS[k].slot === 'ammo'), sword = p.equip.weapon;
  p.equip.ammo = arrows; p.ammoQty = 250; p.bank = {};
  G.depositWorn(); assert.deepEqual(plain(p.bank), { [sword]: 1, [arrows]: 250 }); assert.equal(p.ammoQty, 0);
});

test('a save loads back the same',() => {
  const p = fresh(); max(p); p.coins = 1234; p.lodestones.push('Haymere'); G.step();
  G.save(); game.start(); G.save();   // twice: settings a new character has not touched get their defaults on loading
  const a = JSON.parse(store[G.SAVE_KEY]).player;
  game.start(); G.save(); const b = JSON.parse(store[G.SAVE_KEY]).player;
  for (const k in a) assert.deepEqual(b[k], a[k], k);
});

test('an old save without the newer parts still loads, and proves what it can', () => {
  const p = fresh(); max(p); p.coins = 77; p.lodestones.push('Haymere'); p.quests = { feast: { s: -1, n: 0 } }; p.clog.c['mob:grimtusk'] = 2;
  G.save(); const d = JSON.parse(store[G.SAVE_KEY]);
  for (const k of ['tasks', 'goals', 'pets', 'tut', 'qtrack', 'offers', 'boxes', 'toolbelt', 'loadouts']) delete d.player[k];
  store[G.SAVE_KEY] = JSON.stringify(d);
  const save = game.start(), T = G.tasks;
  assert.equal(G.player.coins, 77); assert.equal(save.newTasks, true);
  for (const id of ['go:Haymere', 'quest:feast', 'kill:grimtusk']) assert(T.isDone(T.BY_ID[id]), id);
  assert(!T.isDone(T.BY_ID['quest:cinders']));
});

test('every region task has a place to do it, in its own land', () => {
  fresh(); const T = G.tasks, bad = [];
  assert.equal(new Set(T.ALL.map(t => t.id)).size, T.ALL.length);
  for (const t of T.ALL) {
    const at = T.where(t); if (!at) { bad.push(t.id + ' nowhere'); continue; }
    const land = T.landAt(at.x, at.y);
    if (t.kind !== 'quest' && land !== t.region) bad.push(`${t.id} in ${land}`);
  }
  assert.deepEqual(bad, []);
});

test('doing a region task counts it', () => {
  const p = fresh(), T = G.tasks, bad = []; max(p);
  for (const id in G.ITEMS) if (G.canBelt(id) && !p.toolbelt.includes(id)) p.toolbelt.push(id);
  const supplies = () => {
    p.inv.fill(null); p.hp = 99;
    for (const s of Object.values(G.SPOTS)) if (s.bait && !G.invCount(s.bait)) G.invAdd(s.bait, 50);
  };
  for (const t of T.ALL) {
    if (['quest', 'go', 'kill', 'sail'].includes(t.kind)) continue;
    const o = T.where(t); let spot = null, last = '';
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (!spot && G.walkable(o.x + dx, o.y + dy)) spot = { x: o.x + dx, y: o.y + dy };
    if (!spot) { bad.push(t.id + ' out of reach'); continue; }
    Object.assign(p, { path: [], action: null, teleporting: null, stunUntil: 0 });
    const msg = G.msg; G.msg = m => { last = m; };
    let ok = false;
    for (let i = 0; i < 800 && !ok; i++) {
      if (i % 20 === 0) { supplies(); if (t.kind === 'altar') for (const [id, q] of Object.entries(G.RECIPE_BY_ID['rc_' + o.type].inputs)) G.invAdd(id, q * 5); p.x = p.px = spot.x; p.y = p.py = spot.y; }
      if (!p.action) { o.depleted = false; G.interact(o); }
      G.step(); ok = T.isDone(t) || p.tasks.c[t.id] > 0;
    }
    G.msg = msg;
    if (!ok) bad.push(`${t.id} (${last})`);
  }
  assert.deepEqual(bad, []);
});

test('kills and boat trips count, and each finished tier gives its perk', () => {
  const p = fresh(), T = G.tasks; max(p);
  G.killCredit('grimtusk'); G.step(); assert(T.isDone(T.BY_ID['kill:grimtusk']));
  p.coins = 1e6;
  const r = G.ROUTES.find(r => [r.a, r.b].some(i => T.kingdomAt(G.DOCKS[i].land.x, G.DOCKS[i].land.y).id === 'kelp'));
  const kelpA = T.kingdomAt(G.DOCKS[r.a].land.x, G.DOCKS[r.a].land.y).id === 'kelp';
  assert(G.sail(G.DOCKS[kelpA ? r.b : r.a], r)); G.step(); assert(T.isDone(T.BY_ID['sail:any@kelp']));
  for (let i = 0; i < 2000 && p.sailing; i++) G.step(); assert(!p.sailing);

  Object.assign(p, { x: G.SPAWN.x, y: G.SPAWN.y }); const old = T.LAND_BY_ID.old;
  const rate = T.sellRate(), speed = G.outfitSpeed('mining'), xp = G.outfitXp('cooking');
  const finish = i => old.tiers[i].forEach(t => { p.tasks.d[t.id] = 1; });
  finish(0); assert(T.sellRate() > rate);
  finish(1); assert(G.outfitSpeed('mining') > speed);
  finish(2); const better = G.outfitXp('cooking'); assert(better > xp);
  finish(3); assert(G.outfitXp('cooking') > better);
  const away = G.TOWNS.find(t => t.name === 'Haymere').spawn; p.x = away.x; p.y = away.y;
  assert.equal(T.sellRate(), rate); assert.equal(G.outfitSpeed('mining'), speed); assert.equal(G.outfitXp('cooking'), xp);
});

test('selling swaps one item for its price', () => {
  const p = fresh(); p.coins = 500; const inv = plain(p.inv);
  const price = G.ui.sellPrice('bread'), slot = p.inv.findIndex(x => x && x.id === 'bread');
  G.ui.sell(slot, 1); assert.equal(p.coins, 500 + price); assert.equal(G.invCount('bread'), inv.filter(x => x && x.id === 'bread').length - 1);
});

test('sound waits for the first tap, obeys mute, and stays out of the save', () => {
  const heard = [], node = () => ({ gain: param(), frequency: param(), Q: param(), connect() {}, start() { heard.push(1); }, stop() {} });
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  let made = 0;
  game.window.AudioContext = function () {
    made++;
    Object.assign(this, { state: 'suspended', currentTime: 0, sampleRate: 8, resume() { this.state = 'running'; return Promise.resolve(); }, suspend() { this.state = 'suspended'; return Promise.resolve(); },
      createBuffer: () => ({ getChannelData: () => new Float32Array(8) }), createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createDynamicsCompressor: node });
  };
  assert.equal(G.sound.play('chop'), false); assert.equal(made, 0);
  game.document.listeners.touchend.forEach(fn => fn({})); assert.equal(made, 1);
  for (const name of ['tap', 'chop', 'eat']) assert.equal(G.sound.play(name), true, name);
  assert(heard.length > 0);
  G.sound.set('mute', true); assert.equal(G.sound.play('mine'), false); assert.equal(JSON.parse(store.idlemoor_sound).mute, true);
  G.sound.set('mute', false); assert.equal(G.sound.play('mine'), true);
});

// ------------------------------------------------------------ slayer
const master = flag => G.objects.find(o => o.kind === 'npc' && o.type === 'slayer' && (flag ? o[flag] : !['isle', 'realm', 'deep', 'north', 'east', 'west'].some(k => o[k])));
const finishTask = () => { const t = G.player.slayer; while (t.left > 0) G.killCredit(t.type); };

test('every slayer master offers a short, a normal and a long task from their own land', () => {
  const p = fresh(), S = G.slayer; max(p);
  for (const k in S.LISTS) {
    const at = master(k === 'old' ? '' : k); assert(at, k); assert.equal(S.listFor(at), k);
    const o = S.offers(at); assert.deepEqual(plain(o.map(x => x.size)), ['short', 'normal', 'long']);
    assert.equal(new Set(o.map(x => x.type)).size, 3, k);
    for (const x of o) { assert(!G.MONSTERS[x.type].boss); if (k !== 'old') assert(G.MONSTERS[x.type][k]); }
    const pay = o.map(x => S.pay(x.type, x.size)); assert(pay[0] < pay[1] && pay[1] < pay[2], k);
    assert.deepEqual(plain(S.offers(at)), plain(o));   // asking again changes nothing
  }
  assert(S.LISTS.deep.pay > S.LISTS.old.pay);
  const q = fresh(); assert.equal(q.slay.pts, 0);
  assert.equal(S.listFor(master('deep')), 'old'); assert(S.refusal(master('deep')));   // too low for the Sunderlands
  assert.equal(new Set(S.offers(master('')).map(x => x.type)).size, 3);
});

test('finished slayer tasks pay points, with a bonus on every tenth in a row', () => {
  const p = fresh(), at = master(''); max(p);
  for (let i = 1; i <= 20; i++) { G.slayerAssign(at); assert.equal(p.slayer.size, 'normal'); finishTask(); assert.equal(p.slay.row, i); if (i === 9) assert.equal(p.slay.pts, 36); if (i === 10) assert.equal(p.slay.pts, 60); }
  assert.equal(p.slay.pts, 120); G.killCredit(p.slayer.type); assert.equal(p.slay.pts, 120);
  for (const size of ['short', 'long']) { p.slay.pref = size; assert.equal(G.slayerAssign(at).size, size); finishTask(); }
});

test('slayer points buy what they should, once, and never go below zero', () => {
  const p = fresh(), S = G.slayer, at = master(''); max(p); G.slayerAssign(at);
  for (const f of [S.cancel, S.extend, () => S.block('wolf'), () => S.unlock('drops')]) assert(f());
  assert.equal(p.slay.pts, 0); assert(p.slayer);
  p.slay.pts = 1000; p.slay.row = 4;
  const n = p.slayer.left, d = { chance: 0.5 }, type = p.slayer.type;
  assert.equal(S.extend(), ''); assert.equal(p.slayer.left, n + Math.ceil(n / 2)); assert(S.extend());
  assert.equal(S.dropChance(type, d), 0.5); assert.equal(S.unlock('drops'), ''); assert(S.unlock('drops'));
  assert(Math.abs(S.dropChance(type, d) - 0.55) < 1e-9); assert.equal(S.dropChance(type, { chance: 1 }), 1);
  assert.equal(S.cancel(), ''); assert.equal(p.slayer, null); assert.equal(p.slay.row, 4); assert.equal(p.slay.pts, 1000 - 8 - 300 - 10);
  G.slayerAssign(at); assert.equal(S.giveUp(), ''); assert.equal(p.slay.row, 0);
  p.slay.pts = 1000; for (let i = 0; i < 5; i++) { const k = S.offers(at)[0].type; assert.equal(S.block(k), ''); assert(!S.offers(at).some(o => o.type === k)); }
  assert(S.block(S.offers(at)[0].type)); assert.equal(p.slay.pts, 850);
  S.unlock('boss'); const boss = S.offers(at).find(o => o.size === 'boss'); assert(G.MONSTERS[boss.type].boss);
  S.take(at, 'boss'); assert.equal(p.slayer.type, boss.type); finishTask(); assert.equal(p.slay.pts, 650 + 12);
  p.slay.bossOn = false; assert.equal(S.offers(at).length, 3);
  S.unlock('hood'); assert(S.hood());
  const before = plain(p.slay); G.save(); game.start(); assert.deepEqual(plain(G.player.slay), before);
});

test('a slayer task in an old save carries on and pays', () => {
  const p = fresh(); max(p); G.save(); const d = JSON.parse(store[G.SAVE_KEY]);
  delete d.player.slay; d.player.slayer = { type: 'tusker', left: 2, total: 30, isle: true }; store[G.SAVE_KEY] = JSON.stringify(d); game.start();
  assert.equal(G.player.slay.pts, 0); assert.equal(G.player.slayer.left, 2); finishTask(); assert.equal(G.player.slay.pts, 18);
});

test('time away on slayer tasks earns points and spends none', () => {
  const p = fresh(), at = master(''); max(p); p.bank.bread = 5000;
  const best = Object.keys(G.ITEMS).filter(k => G.ITEMS[k].slot === 'weapon' && G.ITEMS[k].str && !G.ITEMS[k].twoHanded).sort((a, b) => G.ITEMS[b].str - G.ITEMS[a].str)[0]; p.equip.weapon = best;
  for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) if (G.walkable(at.x + dx, at.y + dy)) { p.x = p.px = at.x + dx; p.y = p.py = at.y + dy; break; }
  p.slay.own = ['drops', 'boss']; p.slay.pts = 500;
  const near = () => { p.slay.offers.old = ['short', 'normal', 'long'].map((size, i) => ({ size, type: ['rat', 'hen', 'boar'][i], n: 20 })); };
  // straight at the task's monster: worked out from averages, and the last kill still pays
  near(); const t = G.slayerAssign(at), done = p.slay.done; t.left = t.total = 40;
  G.bot.start({ kind: 'combat', target: t.type, food: 'any', foodCount: 10, eatAt: 50, loot: false, bury: false });
  let left = 30000; for (const n of G.offline.plan(() => left)) left -= n;
  assert(p.slay.done > done, `${t.left} ${t.type} left, ${G.bot.status}`); const mid = p.slay.pts; assert(mid > 500);
  near(); G.bot.start({ kind: 'combat', target: 'slayer', food: 'any', foodCount: 10, eatAt: 50, loot: false, bury: false });
  left = 30000; for (const n of G.offline.plan(() => left)) left -= n;
  assert(p.slay.pts > mid, `${JSON.stringify(p.slayer)} ${G.bot.status}`); assert.equal(p.slay.pts - 500, p.slay.earned); assert(!p.slayer || p.slayer.size === 'normal');
  G.bot.stop();
});

test('the slayer window opens, and its buttons work', () => {
  const p = fresh(), U = G.ui, at = master(''), body = game.document.querySelector('#modal-body');
  const tap = (sl, v) => body.onclick({ target: { closest: () => ({ dataset: { sl, v } }) } });
  U.openSlayer(at); assert(/Short: /.test(body.innerHTML) && /Long: /.test(body.innerHTML)); assert.equal(p.slayer, null);
  tap('take', 'long'); assert.equal(p.slayer.size, 'long'); tap('tab', 'rewards'); assert(/Duskwatch hood/.test(body.innerHTML));
  p.slay.pts = 10; p.slay.row = 2; tap('cancel'); assert.equal(p.slayer, null); assert.equal(p.slay.row, 2);
  tap('tab', 'task'); tap('take', 'short'); tap('giveup'); assert(p.slayer); tap('giveup'); assert.equal(p.slayer, null); assert.equal(p.slay.row, 0);
  assert(/in a row/.test(U.slayerPanel())); U.closeModal();
});

// ---- the player's home
const P0 = G.HOME_PLOT, toPlot = p => { p.x = p.px = P0.x + 9; p.y = p.py = P0.y + 13; p.path = []; p.action = null; };
const homeowner = () => { const p = fresh(); max(p); p.inv.fill(null); p.bank = { plank: 500, oak_plank: 500, maple_plank: 500, hammer: 1 }; p.coins = 1e6; toPlot(p); assert(G.home.buy()); return p; };
const everyRoom = ['kitchen', 'bedroom', 'garden', 'workshop', 'study', 'trophy'];
const furnish = p => { for (const k in G.home.SPOTS) for (const id of G.FURNITURE) if (!p.home.put[k]) { p.bank[id] = (p.bank[id] || 0) + 1; if (!G.home.place(k, id) && !--p.bank[id]) delete p.bank[id]; } };
const worth = p => { const n = {}; for (const id of G.FURNITURE) n[id] = (p.bank[id] || 0) + G.invCount(id) + Object.values(p.home.put).filter(v => v === id).length; return n; };

test('the home deed and rooms cost what they say, in order, and only at the plot', () => {
  const p = fresh(), H = G.home; p.bank = {}; p.coins = 999; toPlot(p); assert(!H.buy()); p.coins = 1500; p.x += 60; assert(!H.buy()); toPlot(p);
  assert(H.buy()); assert(!H.buy()); assert.equal(p.coins, 500); assert.deepEqual(plain(p.home.rooms), ['hall']);
  p.bank.plank = 12; p.coins = 750; assert(!H.buildRoom('kitchen'));   // level too low
  max(p); assert(!H.buildRoom('trophy')); assert(H.buildRoom('kitchen')); assert.equal(p.coins, 0); assert(!p.bank.plank); assert(!H.buildRoom('kitchen'));
});

test('a full home can be walked to every spot, and adds nothing twice', () => {
  const p = homeowner(), H = G.home, patches = G.PATCHES.length; for (const r of everyRoom) assert(H.buildRoom(r), r);
  furnish(p); assert.equal(Object.keys(p.home.put).length, Object.keys(H.SPOTS).length);
  const n = G.objects.length; H.apply(); H.apply(); assert.equal(G.objects.length, n); assert.equal(G.PATCHES.length, patches + 1);
  const inside = G.objects.filter(o => o.x >= P0.x && o.x < P0.x + P0.w && o.y >= P0.y && o.y < P0.y + P0.h);
  for (const k of ['range', 'workbench', 'patch', 'lodestone']) assert(inside.some(o => o.kind === k), k);
  for (const o of inside) { toPlot(p); G.interact(o); assert(p.action, `${o.type} ${o.item || ''} at ${o.x - P0.x},${o.y - P0.y}`);
    for (let i = 0; i < 60 && p.path.length; i++) G.step(); assert(Math.max(Math.abs(p.x - o.x), Math.abs(p.y - o.y)) <= 1, `${o.type} ${o.item || ''} ${o.x - P0.x},${o.y - P0.y}`); p.hp = 99; G.ui.closeModal(); }
  fresh(); assert.equal(G.PATCHES.length, patches); assert.equal(G.tiles[P0.y * G.W + P0.x + 9] === G.T.WALL, false);
});

test('furniture is swapped and taken back without loss, even with a full pack', () => {
  const p = homeowner(), H = G.home; p.bank.wooden_chair = 1; p.bank.oak_chair = 1; p.bank.bookcase = 1; const all = worth(p);
  assert(!H.place('hall_4', 'bookcase')); assert(H.place('hall_4', 'wooden_chair')); assert(H.place('hall_4', 'oak_chair')); assert.deepEqual(worth(p), all);
  while (G.invFree()) G.invAdd('wooden_table'); const full = worth(p);
  assert(H.takeBack('hall_4')); assert(!H.takeBack('hall_4')); assert.deepEqual(worth(p), full); assert.equal(p.bank.oak_chair, 1);
});

test('a piece made on the spot uses the normal recipe and is set up when done', () => {
  const p = homeowner(), H = G.home; G.invAdd('hammer'); const r = G.RECIPES.find(x => x.out === 'wooden_chair');
  for (const id in r.inputs) p.bank[id] = r.inputs[id]; const xp = p.skills.construction;
  assert(H.make('hall_4', 'wooden_chair')); for (let i = 0; i < 40 && !p.home.put.hall_4; i++) G.step();
  assert.equal(p.home.put.hall_4, 'wooden_chair'); assert.equal(G.invCount('wooden_chair'), 0); assert(p.skills.construction > xp); for (const id in r.inputs) assert(!p.bank[id], id);
  for (const id in r.inputs) p.bank[id] = r.inputs[id];
  p.home.put = {}; H.apply(); assert(H.make('hall_4', 'wooden_chair')); p.action = null; for (let i = 0; i < 40; i++) G.step(); assert(!p.home.put.hall_4);   // stopped: nothing appears
});

test('a home is saved with its crops, and a damaged one loses no furniture', () => {
  const p = homeowner(), H = G.home; for (const r of everyRoom) H.buildRoom(r); furnish(p);
  const crop = Object.keys(G.CROPS)[0], pt = G.PATCHES[G.PATCHES.length - 1]; assert.equal(pt.x, P0.x + 2); pt.crop = crop; pt.stage = 1;
  p.x = p.px = P0.x + 9; p.y = p.py = P0.y + 8 - 1; G.save(); const was = plain(p.home); game.start();
  assert.deepEqual(plain(G.player.home), was); assert.equal(G.PATCHES[G.PATCHES.length - 1].crop, crop); assert.equal(G.player.y, P0.y + 7);
  const d = JSON.parse(store[G.SAVE_KEY]); d.player.home = { deed: true, rooms: ['trophy', 'nope'], put: { hall_4: 'bookcase', gone_1: 'oak_bed', bedroom_0: 'oak_bed', hall_3: 7 } }; d.player.bank = {};
  store[G.SAVE_KEY] = JSON.stringify(d); game.start(); assert.deepEqual(plain(G.player.home), { deed: true, rooms: ['hall'], put: {} }); assert.equal(G.player.bank.oak_bed, 2); assert.equal(G.player.bank.bookcase, 1);
  delete d.player.home; store[G.SAVE_KEY] = JSON.stringify(d); game.start(); assert.equal(G.player.home.deed, false);
});

test('a finished hall links a lodestone, and a bed restores health out of combat', () => {
  const p = homeowner(), H = G.home; assert(!G.lodeActive('Home')); furnish(p); assert(G.lodeActive('Home')); assert(H.buildRoom('bedroom')); furnish(p);
  const bed = G.objects.find(o => o.spot && o.spot.kind === 'bed'), m = G.monsters[0]; p.hp = 5; m.target = p; H.use(bed); assert.equal(p.hp, 5); m.target = null; H.use(bed); assert.equal(p.hp, G.maxHp());
  const tw = G.TOWNS[0]; p.x = p.px = tw.spawn.x; p.y = p.py = tw.spawn.y; G.lodeTeleport('Home'); for (let i = 0; i < 40; i++) G.step(); assert(H.near());
});

test('the home window opens on every page, and the planner and wiki know the furniture', () => {
  const p = fresh(), H = G.home, body = game.document.querySelector('#modal-body'); H.open(); assert(/Buy the deed/.test(body.innerHTML));
  homeowner(); H.open(); assert(/Build mode/.test(body.innerHTML)); for (const r in H.ROOMS) { H.open({ room: r }); assert(body.innerHTML.includes(H.ROOMS[r].name)); } H.open({ spot: 'hall_4' }); assert(/Oak chair/.test(body.innerHTML)); H.openTrophies(); G.ui.closeModal();
  for (const id of G.FURNITURE) { assert(G.home.usesOf(id), id); assert(G.goals.valid({ kind: 'item', id, n: 1 })); }
});

// ---- treasure maps (maps.js)
const lucky = (v, fn) => { const r = Math.random; Math.random = () => v; try { return fn(); } finally { Math.random = r; } };
const standFor = g => {   // put the player where the step wants them, dressed for it
  const p = G.player, s = G.maps.step(g), town = s.town && G.TOWNS.find(t => t.name === s.town);
  const near = s.k === 'person' ? G.QUEST_GIVERS[s.id].obj : town ? G.objects.find(o => o.kind === (s.at || 'lodestone') && !o.guild && G.townAt(o.x, o.y) === town) : s;
  p.sailing = null; p.path = [];
  for (let r = 0; r <= 3; r++) for (let y = near.y - r; y <= near.y + r; y++) for (let x = near.x - r; x <= near.x + r; x++) if (G.walkable(x, y) && G.reach[y * G.W + x]) { p.x = x; p.y = y; if (G.maps.atSpot(g)) { if (s.items) for (const id of s.items) p.equip[G.ITEMS[id].slot] = id; return; } }
  throw new Error('no place to stand for ' + JSON.stringify(s));
};

test('treasure map steps only lead to reachable places in lands that suit the grade', () => {
  const p = fresh(), M = G.maps; max(p); p.lodestones = G.TOWNS.map(t => t.name);
  for (const g of M.ORDER) for (const kind of ['riddle', 'sketch', 'coords', 'wear']) {
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      const s = M.makeStep(kind, g); seen.add(JSON.stringify(s)); assert(M.text(s).hint, 'hint');
      const o = s.k === 'person' ? G.QUEST_GIVERS[s.id].obj : s.town ? G.objects.find(q => q.kind === (s.at || 'lodestone') && !q.guild && G.townAt(q.x, q.y) === G.TOWNS.find(t => t.name === s.town)) : s;
      const own = G.owner[o.y * G.W + o.x]; if (own) assert.strictEqual(M.lands()[own], g, `${kind} ${G.KINGDOMS[own - 1].name}`);
      if (s.x) assert(G.reach[s.y * G.W + s.x] && G.walkable(s.x, s.y));
      if (s.items) { assert(s.items.length >= 2); assert.strictEqual(new Set(s.items.map(id => G.ITEMS[id].slot)).size, s.items.length); for (const id of s.items) assert(!G.canEquip(G.ITEMS[id])); }
    }
    assert(seen.size > 5, `${g} ${kind} varies`);
  }
});
test('a new character is never sent over the sea, whatever the grade', () => {
  const p = fresh(), M = G.maps, home = G.comp[p.y * G.W + p.x];
  for (const g of M.ORDER) for (let i = 0; i < 6; i++) { const s = M.makeStep('coords', g); if (s.x) assert(M.comps().has(G.comp[s.y * G.W + s.x])); }
  assert(M.comps().has(home));
  for (let i = 0; i < 10; i++) for (const id of M.makeStep('wear', 'farthest').items) assert(!G.canEquip(G.ITEMS[id]));
});
test('a map of each grade can be finished by digging, and its chest pays out', () => {
  const p = fresh(), M = G.maps; max(p); p.lodestones = G.TOWNS.map(t => t.name);
  for (const g of M.ORDER) {
    G.invAdd('map_' + g, 1); const n = M.state(g).steps.length; assert(n >= 2 && n <= 5);
    p.equip = {}; for (let i = 0; i < n; i++) { assert(M.carried(g)); standFor(g); if (M.step(g).items) { const e = p.equip; p.equip = {}; assert(!M.dig(g), 'undressed'); p.equip = e; } assert(M.dig(g), M.refusal(g)); }
    assert(!M.has(g)); assert.strictEqual(G.invCount('mapchest_' + g), 1); assert.strictEqual(p.clog.c['map:' + g], 1);
    const coins = G.invCount('coins'), got = lucky(0, () => M.openChest(g)); assert(got.some(x => M.COSMETICS[g].includes(x[0])), 'a cosmetic');
    assert(got[0][1] >= M.GRADES[g].coins[0]); assert.strictEqual(M.openChest(g), null);
    for (const [id] of M.GRADES[g].loot) assert(G.ITEMS[id], id);
  }
  assert.strictEqual(Object.values(M.COSMETICS).flat().length, 16);
});
test('treasure cosmetics can be worn by anyone and give no bonus', () => {
  const p = fresh(), stats = () => JSON.stringify(G.bonus ? G.bonus() : G.bonuses ? G.bonuses() : null), was = stats();
  for (const id of Object.values(G.maps.COSMETICS).flat()) {
    const it = G.ITEMS[id]; assert(!G.canEquip(it), id); for (const k of ['att', 'str', 'def', 'req', 'atk', 'rng', 'mag', 'pray', 'bonus']) assert(!it[k], id + ' ' + k);
    G.invAdd(id, 1); G.equipSlot(p.inv.findIndex(x => x && x.id === id)); assert.strictEqual(p.equip[it.slot], id); assert.strictEqual(stats(), was);
  }
});
test('kills and gathering give one map of each grade, set by level', () => {
  G.ground.length = 0; const p = fresh(), M = G.maps, foe = (lvl, boss) => ({ d: { lvl, boss }, x: p.x, y: p.y });
  assert.deepStrictEqual([1, 29, 30, 59, 60, 89, 90, 140].map(M.gradeOf), ['hedgerow', 'hedgerow', 'highroad', 'highroad', 'wildland', 'wildland', 'farthest', 'farthest']);
  lucky(0.999, () => M.drop(foe(5))); assert(!M.has('hedgerow'));
  lucky(0, () => { M.drop(foe(5)); M.drop(foe(5)); }); assert.strictEqual(G.ground.filter(g => g.id === 'map_hedgerow').length, 1);
  lucky(0, () => { M.gather('woodcutting', 45); M.gather('mining', 50); }); assert.strictEqual(G.invCount('map_highroad'), 1);
  while (G.invFree()) G.invAdd('bread', 1);
  lucky(0, () => M.gather('fishing', 70)); assert.strictEqual(p.bank.map_wildland, 1);
});
test('dropping a map gives up on it, and picking it up again carries on', () => {
  const p = fresh(), M = G.maps; G.ground.length = 0; G.invAdd('map_hedgerow', 1); const steps = M.state('hedgerow').steps;
  G.dropSlot(p.inv.findIndex(x => x && x.id === 'map_hedgerow')); assert(!M.has('hedgerow')); assert(!p.maps.held.hedgerow);
  const gi = G.ground.find(g => g.id === 'map_hedgerow'); G.pickup(gi); for (let i = 0; i < 10 && !M.carried('hedgerow'); i++) G.step();
  assert(M.carried('hedgerow')); assert.strictEqual(M.state('hedgerow').steps, steps);
  G.dropSlot(p.inv.findIndex(x => x && x.id === 'map_hedgerow')); G.invAdd('map_hedgerow', 1);
  assert.strictEqual(G.pickup(G.ground.find(g => g.id === 'map_hedgerow')), false);
});
test('maps are saved, older saves load without them, and damaged steps are replaced', () => {
  fresh(); G.invAdd('map_highroad', 1); const h = plain(G.maps.state('highroad')); G.save(); game.start();
  assert.deepStrictEqual(plain(G.maps.state('highroad')), h); G.save();
  const raw = JSON.parse(store[G.SAVE_KEY]), P = raw.player || raw; P.maps.held.highroad = { at: 0, steps: [{ k: 'place', town: 'Nowhere', at: 'bank', v: 0 }, { k: 'coords', x: -4, y: 2 }, { k: 'zzz' }] }; store[G.SAVE_KEY] = JSON.stringify(raw); game.start();
  for (const s of G.maps.state('highroad').steps) assert(G.maps.text(s).hint);
  G.save(); const old = JSON.parse(store[G.SAVE_KEY]); delete (old.player || old).maps; store[G.SAVE_KEY] = JSON.stringify(old); game.start();
  assert.deepStrictEqual(plain(G.player.maps), { held: {} }); assert(G.maps.state('highroad').steps.length >= 2);
});
test('the autopilot fetches a map even with looting off, but never solves one', () => {
  const p = fresh(); max(p); G.bot.start({ kind: 'combat', target: 'rat', food: 'any', foodCount: 0, eatAt: 50, loot: false, bury: false });
  for (let i = 0; i < 3000 && !G.bot.stats.kills; i++) G.step();
  const spot = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [p.x + a, p.y + b]).find(([x, y]) => G.walkable(x, y)); G.spawnGround('map_hedgerow', 1, ...spot, true);
  for (let i = 0; i < 100 && !G.maps.carried('hedgerow'); i++) G.step();
  assert(G.maps.carried('hedgerow')); for (let i = 0; i < 300; i++) G.step(); assert(G.maps.has('hedgerow')); assert(!p.maps.held.hedgerow);
});
test('time away rolls for a map for each kill and each thing gathered', () => {
  const p = fresh(); max(p); G.bot.start({ kind: 'combat', target: 'rat', food: 'any', foodCount: 10, eatAt: 50, loot: false, bury: false });
  let left = 60000; for (const n of G.offline.plan(() => left)) left -= n;
  assert(G.bot.stats.kills > 1500, 'kills ' + G.bot.stats.kills); assert(G.maps.has('hedgerow')); assert.strictEqual((p.bank.map_hedgerow || 0) + G.invCount('map_hedgerow'), 1);
  fresh(); G.bot.start({ kind: 'combat', target: 'rat', food: 'any', foodCount: 10, eatAt: 50, loot: false, bury: false }); G.maps.gather('mining', 75);
  lucky(0, () => G.maps.away('mining', 5)); assert.strictEqual(G.player.bank.map_wildland, 1); assert.strictEqual(G.bot.stats.gained.map_wildland, 1);
});
test('the map and chest windows open, and the log and wiki know them', () => {
  const p = fresh(), M = G.maps, body = game.document.querySelector('#modal-body'); max(p);
  for (const g of M.ORDER) { G.invAdd('map_' + g, 1); for (const kind of ['riddle', 'sketch', 'coords', 'wear']) { p.maps.held[g] = { at: 0, steps: [M.makeStep(kind, g)] }; M.open(g); assert(/Dig here/.test(body.innerHTML)); G.ui.closeModal(); } G.invAdd('mapchest_' + g, 1); M.openWindow(g); assert(/Open the chest/.test(body.innerHTML)); G.ui.closeModal(); assert.strictEqual(G.clog.pages()['map:' + g].cat, 'act'); G.wiki.open(M.COSMETICS[g][0]); G.ui.closeModal(); }
});

// ---- land masses (world.js)
test('every usable object belongs to the land mass of the ground beside it', () => {
  fresh(); const bad = {}, banks = new Set();
  for (const o of G.objects) {
    const beside = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => [o.x + a, o.y + b]).filter(([x, y]) => G.walkable(x, y)).map(([x, y]) => G.comp[y * G.W + x]);
    if (beside.length && !beside.includes(o.comp)) bad[o.kind] = (bad[o.kind] || 0) + 1;
    if (o.kind === 'bank') { assert(beside.length, `no way to the bank at ${o.x}, ${o.y}`); banks.add(o.comp); }
  }
  assert.deepStrictEqual(bad, {});
  for (const t of G.TOWNS) assert(banks.has(G.comp[t.spawn.y * G.W + t.spawn.x]), 'no bank in the land of ' + t.name);
});
test('the autopilot uses the local bank in Southmoor and does not teleport away', () => {
  const p = fresh(), tw = G.TOWNS.find(t => t.name === 'Southmoor'), home = G.TOWNS.find(t => t.name === 'Idlemoor'); max(p);
  p.x = tw.spawn.x; p.y = tw.spawn.y; p.path = []; p.lodestones = [home.name, tw.name];
  while (G.invFree()) G.invAdd('bread', 1);
  G.bot.start({ kind: 'gather', skill: 'woodcutting', target: 'tree', mode: 'bank' }); G.bot.state = 'bank';
  const booth = G.bot.nearestObj(o => o.kind === 'bank'); assert.strictEqual(G.townAt(booth.x, booth.y), tw);
  for (let i = 0; i < 300 && !p.bank.bread; i++) { G.step(); assert(!p.teleporting, 'teleported to ' + (p.teleporting || {}).to); }
  assert(p.bank.bread, 'never banked: ' + G.bot.status); assert.strictEqual(G.townAt(p.x, p.y), tw); G.bot.stop();
});

test('the nearest bank can be walked to and opened from every town', () => {
  const openBank = G.ui.openBank, bad = [];
  try {
    for (const t of G.TOWNS) {
      const p = fresh(); let opened = false; max(p); p.lodestones = G.TOWNS.map(q => q.name); p.x = t.spawn.x; p.y = t.spawn.y; p.path = [];
      G.ui.openBank = () => { opened = true; };
      G.interact(G.bot.nearestObj(o => o.kind === 'bank'), {});
      for (let i = 0; i < 400 && !opened; i++) { p.hp = 99; G.step(); }
      if (!opened) bad.push(t.name);
    }
  } finally { G.ui.openBank = openBank; }
  assert.deepStrictEqual(bad, []);
});
test('treasure maps hold together for characters of any level, through saving and dropping', () => {
  const M = G.maps;
  for (let i = 0; i < 24; i++) {
    const p = fresh(); G.ground.length = 0;
    for (const s of G.SKILLS) p.skills[s] = Math.max(p.skills[s], G.XP_TABLE[1 + i * 17 % 99]);
    p.lodestones = G.TOWNS.filter((t, j) => (j + i) % 3 === 0).map(t => t.name);
    for (const g of M.ORDER) {
      G.invAdd('map_' + g, 1); const was = plain(M.state(g)); G.save(); game.start(); assert.deepStrictEqual(plain(M.state(g)), was);
      for (const s of was.steps) { const t = M.text(s); assert(!/undefined|null|\{/.test([t.kind, t.verse || '', t.say || '', t.hint].join())); if (s.items) assert(s.items.length >= 2); }
      const slot = () => G.player.inv.findIndex(x => x && x.id === 'map_' + g);
      G.dropSlot(slot()); G.pickup(G.ground.find(x => x.id === 'map_' + g)); for (let n = 0; n < 5 && slot() < 0; n++) G.step();
      assert.deepStrictEqual(plain(M.state(g)), was);
    }
  }
});

test('choosing the best gear leaves looks-only pieces alone when nothing better is owned', () => {
  const p = fresh(); max(p); p.equip.cape = 'patchroad_cape'; p.equip.head = 'milepost_tricorne'; p.bank = { bramblehem_cape: 1, burrdock_bonnet: 1 };
  G.equipBest('attack'); assert.strictEqual(p.equip.cape, 'patchroad_cape'); assert.strictEqual(p.equip.head, 'milepost_tricorne');
  assert.deepStrictEqual(plain([p.bank.bramblehem_cape, p.bank.burrdock_bonnet]), [1, 1]);
});

test('holding a shop item offers to buy one or many, for the right price', () => {
  const p = fresh(), U = G.ui, body = game.document.querySelector('#modal-body'), grid = {}, find = body.querySelector, menu = U.showMenu;
  let opts; body.querySelector = () => grid; U.showMenu = (x, y, o) => { opts = o; };
  try {
    p.inv.fill(null); p.coins = 100000; U.openShop(null);
    for (const [id, n] of [['fishing_bait', 100], ['hammer', 10]]) {
      grid.oncontextmenu({ preventDefault() {}, target: { closest: () => ({ dataset: { id } }) } });
      assert.equal(opts.length, 2); const had = G.invCount('coins');
      opts[0].fn(); assert.equal(G.invCount(id), 1); opts[1].fn(); assert.equal(G.invCount(id), n + 1);
      assert.equal(G.invCount('coins'), had - (n + 1) * G.ITEMS[id].value);
    }
  } finally { body.querySelector = find; U.showMenu = menu; U.closeModal(); }
});

// ------------------------------------------------------------ the player's ship (ship.js)
const S = G.ship;
const captain = (lvl = 99) => {   // a boat owner standing at the first dock
  const p = fresh(); max(p); p.skills.sailing = G.XP_TABLE[lvl]; p.inv.fill(null); p.bank = { coins: 1e6 };
  p.ship.own = true; const d = G.DOCKS[0]; p.x = p.px = d.land.x; p.y = p.py = d.land.y; S.finds(); return p;
};
const sail = (n = 4000) => { let k = 0; while (S.at() && S.busy() && k++ < n) G.step(); return k; };
// safe water: afloat in water of its level, at a dock it may use, or on land
const sane = p => { if (S.at()) assert(S.water(p.x, p.y) && S.zoneAt(p.x, p.y) <= S.rough()); else assert(G.comp[p.y * G.W + p.x] >= 0); };

test('ship: bought at Sailing 15 from the shipwright, and upgrades use up their materials', () => {
  const p = captain(14); p.ship.own = false; assert(S.wright);
  assert(!S.buy()); p.x = S.wright.x; p.y = S.wright.y + 1;
  assert(!S.buy()); p.skills.sailing = G.XP_TABLE[15]; const had = S.have('coins'); assert(S.buy()); assert.equal(S.have('coins'), had - S.PRICE); assert(!S.buy());
  for (const k in S.PARTS) for (let n = 0; n < 4; n++) {
    const t = S.nextTier(k); assert(!S.upgrade(k), 'fitted without materials');
    for (const id in t.cost) { assert(G.ITEMS[id], id); p.bank[id] = (p.bank[id] || 0) + t.cost[id]; }
    const was = Object.assign({}, p.bank); assert(S.upgrade(k), t.name);
    for (const id in t.cost) assert.equal(p.bank[id] || 0, was[id] - t.cost[id], id);
  }
  for (const k in S.PARTS) assert(!S.nextTier(k));
});

test('ship: finds have a fixed place, off the docks and routes, and all their loot exists', () => {
  fresh(); const list = S.finds(), line = new Set();
  for (const r of G.ROUTES) for (const t of r.path || []) line.add(t.y * G.W + t.x);
  for (const f of list) {
    assert(S.water(f.x, f.y)); assert.equal(S.zoneAt(f.x, f.y), f.zone);
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) assert(!line.has((f.by + y) * G.W + f.bx + x), 'on a route');
    for (const d of G.DOCKS) assert(G.cheb(d, { x: f.bx, y: f.by }) > 8, d.name);
  }
  for (const z of S.ZONES) for (const l of z.loot) assert(G.ITEMS[l[0]], l[0]);
  for (let z = 0; z < S.ZONES.length; z++) for (const k of ['wreck', 'chart', 'crate']) assert(list.some(f => f.zone === z && f.kind === k), z + k);
  const other = load(); other.start(); const again = other.G.ship.finds();
  assert.deepEqual(plain(again.map(f => [f.kind, f.bx, f.by])), plain(list.map(f => [f.kind, f.bx, f.by])));
});

test('ship: sails to open water, hauls, charts, lands and unloads into the bank', () => {
  const p = captain(), d = G.DOCKS[0]; assert(S.board(d)); assert(G.afloat());
  const near = k => S.finds().filter(f => f.kind === k && S.there(f) && f.zone === 0).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  const w = near('wreck'); S.goFind(w); sail(3000); assert(S.aboard() > 0, 'nothing hauled');
  const c = near('chart'); S.goFind(c); sail(); assert(p.ship.chart.includes(c.no));
  const had = p.inv.find(s => s && s.id === 'coins'), coins = had ? had.qty : 0; S.goFind(near('crate')); sail(); assert(G.invCount('coins') > coins);
  const cargo = Object.assign({}, p.ship.cargo); S.goDock(d); sail(); assert(!S.at());
  for (const id in cargo) assert.equal(p.bank[id], cargo[id]);
  assert(p.clog.c['act:salvage'] > 0 && p.clog.c['act:chart'] === 1);
});

test('ship: cannot reach rough water or docks the fares would not', () => {
  const p = captain(15); S.board(G.DOCKS[0]);
  const rough = S.finds().find(f => f.zone >= 2); assert(!S.goFind(rough)); assert(!S.sailTo(rough.x, rough.y));
  const shut = G.DOCKS.filter(d => !S.docks(0).includes(d)); assert(shut.length);
  for (const d of shut) { assert(!S.goDock(d)); assert(!S.sailTo(d.x, d.y)); }
  const open = G.DOCKS.filter(d => G.ROUTES.some(r => r.req <= 15 && [r.a, r.b].includes(d.id)));
  for (const d of S.docks(0)) assert(open.includes(d) || d.id === 0, d.name);
  G.walkTo(p.x, p.y); sane(p);
});

test('ship: a worn out hull is towed in for a fee, and nothing is lost', () => {
  const p = captain(); S.board(G.DOCKS[0]); p.ship.cargo = { oak_logs: 7 }; p.inv[3] = { id: 'bronze_axe', qty: 1 };
  const f = S.finds().filter(k => k.zone === 3 && k.kind === 'chart')[0]; S.goFind(f);
  for (let k = 0; k < 6000 && S.at(); k++) { if (S.zoneAt(p.x, p.y) > 0) p.ship.hp = 0.01; G.step(); }
  assert(!S.at()); assert.equal(p.bank.oak_logs, 7); assert.equal(p.inv[3].id, 'bronze_axe'); assert(p.bank.coins < 1e6); assert.equal(p.ship.hp, S.max()); sane(p);
  const q = captain(); q.bank = {}; S.board(G.DOCKS[0]); q.ship.hp = 0.01; S.goFind(f); for (let k = 0; k < 6000 && S.at(); k++) G.step(); assert(!S.at()); assert(!(q.bank.coins < 0));
});

test('ship: a long trip never holds up a tick, and a save at sea reloads on the water', () => {
  const p = captain(); S.board(G.DOCKS[0]); let worst = 0;
  const far = S.finds().slice().sort((a, b) => Math.hypot(b.x - p.x, b.y - p.y) - Math.hypot(a.x - p.x, a.y - p.y))[0];
  p.ship.up.hull = 4; p.ship.hp = S.max(); S.goFind(far); assert(S.at().search || S.at().path.length);
  for (let k = 0; k < 250; k++) { const t = process.hrtime.bigint(); S.tick(); worst = Math.max(worst, Number(process.hrtime.bigint() - t) / 1e6); }
  assert(S.at().path.length > 50, 'not under way'); assert(worst < 120, `a tick took ${worst} ms`);
  p.ship.cargo = { oak_logs: 3 }; const at = [p.x, p.y]; G.save(); game.start(); const q = G.player;
  assert(S.at()); assert.deepEqual([q.x, q.y], at); assert.equal(q.ship.cargo.oak_logs, 3); sane(q);
  S.goDock(S.nearestDock()); sail(); assert(!S.at()); assert.equal(q.bank.oak_logs, 3);
});

test('ship: old saves load without one, and broken ship data does no harm', () => {
  const p = fresh(); G.save(); const d = JSON.parse(store[G.SAVE_KEY]); delete d.player.ship;
  store[G.SAVE_KEY] = JSON.stringify(d); game.start(); assert.equal(G.player.ship.own, false); sane(G.player);
  for (const bad of [null, 7, { own: true, up: { hull: 99 }, hp: 'x', cargo: { nope: 4 }, chart: 'a', zones: [99], sea: { from: 999, x: -4, y: 1 } }]) {
    d.player.ship = bad; store[G.SAVE_KEY] = JSON.stringify(d); game.start(); assert(!S.at()); sane(G.player); for (let k = 0; k < 5; k++) G.step();
  }
});

test('ship: the autopilot salvages only zones visited by hand, awake and away', () => {
  const p = captain(); p.ship.up = { hull: 2, sails: 3, hold: 1, hook: 3 }; p.ship.hp = S.max(); const B = G.bot, t = z => ({ kind: 'salvage', target: z });
  assert(B.validate(t(1))); p.ship.zones = [0, 1]; assert.equal(B.validate(t(1)), null); assert(B.validate(t(2)));
  B.start(t(1)); assert(B.describe(t(1)).includes(S.ZONES[1].name));
  for (let k = 0; k < 12000 && B.active; k++) { G.step(); if (k % 50 === 0) sane(p); }
  assert(B.active, B.status); assert(B.stats.done > 40, 'hauls ' + B.stats.done); assert(B.stats.trips >= 1);
  assert.deepEqual(plain(p.ship.zones), [0, 1]);
  const count = () => S.ZONES[1].loot.reduce((a, l) => a + (p.bank[l[0]] || 0), 0), had = count(), done = B.stats.done, log = p.clog.c['act:salvage'];
  let left = 60000; for (const n of G.offline.plan(() => left)) left -= n;
  assert(B.active, B.status); assert(B.stats.done > done * 2, `${done} then ${B.stats.done}`); assert(count() > had); assert.equal(p.clog.c['act:salvage'] - log, B.stats.done - done); assert(p.bank.coins >= 0);
  const rate = (B.stats.done - done) / 60000, awake = done / 12000; assert(rate > awake * 0.6 && rate < awake * 1.6, `${awake} awake, ${rate} away`);
  B.start({ kind: 'sail', target: 'best' }); for (let k = 0; k < 4000 && S.at(); k++) G.step(); assert(!S.at(), 'other jobs land first'); B.stop();
});

// ------------------------------------------------------------ loadouts
const LO = G.loadouts;
const ownedAll = () => {   // everything, wherever it is; notes count as the item
  const p = G.player, o = {}, add = (id, n) => { if (n) { id = G.unnote(id); o[id] = (o[id] || 0) + n; } };
  for (const id in p.bank) add(id, p.bank[id]);
  for (const x of p.inv) if (x) add(x.id, x.qty);
  for (const k in p.boxes) for (const id in p.boxes[k]) add(id, p.boxes[k][id]);
  for (const k in p.equip) if (p.equip[k]) add(p.equip[k], k === 'ammo' ? p.ammoQty : 1);
  return o;
};
const gearOf = (slot, f = () => true) => Object.keys(G.ITEMS).filter(k => G.ITEMS[k].slot === slot && !G.ITEMS[k].noted && f(G.ITEMS[k]));
const holding = () => G.boxes() && plain((({ inv, equip, ammoQty, bank, boxes, style, spell, prayers }) => ({ inv, equip, ammoQty, bank, boxes, style, spell, prayers }))(G.player));
const ARROW = gearOf('ammo')[0], FOOD = Object.keys(G.ITEMS).find(k => G.ITEMS[k].food && G.noteOf(k));

test('loadouts: loading at a bank brings the whole setup back, notes as notes', () => {
  const p = fresh(); max(p); p.prayer = 50; p.inv.fill(null); const pr = G.PRAYERS[0].id, sp = G.SPELLS.find(s => s.type === 'combat').id;
  p.equip.ammo = ARROW; p.ammoQty = 120; p.bank = { [FOOD]: 30 };
  p.inv[3] = { id: FOOD, qty: 1 }; p.inv[9] = { id: G.noteOf(FOOD), qty: 12 }; p.style = 'defensive'; p.spell = sp; p.prayers = [pr];
  const lo = LO.add('  Night   watch ', FOOD), was = holding(), all = ownedAll(); assert.equal(lo.name, 'Night watch');
  G.depositAll(); G.depositWorn(); p.style = 'accurate'; p.spell = 'auto'; p.prayers = [];
  const r = LO.use(lo.id, true); assert(r.ok); assert.deepEqual(plain([r.short, r.blocked, r.notes]), [[], [], []]);
  assert.deepEqual(holding(), was); assert.deepEqual(ownedAll(), all);
});

test('loadouts: what is missing or too hard to wear is listed, and the rest is loaded', () => {
  const p = fresh(), hard = gearOf('head', it => it.req && Object.values(it.req)[0] > 20)[0]; max(p); p.inv.fill(null); p.bank = {};
  p.equip.head = hard; p.equip.ammo = ARROW; p.ammoQty = 100; for (let i = 0; i < 5; i++) p.inv[i] = { id: FOOD, qty: 1 };
  const lo = LO.add('A', FOOD); p.ammoQty = 40; p.inv[0] = p.inv[1] = null; for (const s in G.ITEMS[hard].req) p.skills[s] = 0;
  const all = ownedAll(), r = LO.use(lo.id, true);
  assert(r.ok); assert.deepEqual(plain(Object.fromEntries(r.short)), { [ARROW]: 60, [FOOD]: 2 }); assert.equal(r.blocked[0][0], hard);
  assert.equal(p.equip.head, null); assert.equal(p.bank[hard], 1); assert.equal(p.ammoQty, 40); assert.equal(G.invCount(FOOD), 3); assert.deepEqual(ownedAll(), all);
  assert(LO.text(r).includes(G.ITEMS[FOOD].name) && LO.text(r).includes(G.ITEMS[hard].name));
});

test('loadouts: away from a bank only carried items are used, and a full pack stops it untouched', () => {
  const p = fresh(); max(p); p.inv.fill(null); const [w1, w2] = gearOf('weapon', it => !it.twoHanded && !it.stack); const big = gearOf('weapon', it => it.twoHanded)[0], sh = gearOf('shield')[0];
  p.equip.weapon = big; p.equip.shield = null; p.bank = { [FOOD]: 9 }; p.inv[0] = { id: FOOD, qty: 1 }; const lo = LO.add('Big', big);
  p.equip.weapon = w1; p.equip.shield = sh; p.inv.fill(null); p.inv[5] = { id: big, qty: 1 }; p.inv[6] = { id: G.noteOf(FOOD), qty: 3 };
  for (let i = 0; i < 28; i++) if (!p.inv[i]) p.inv[i] = { id: w2, qty: 1 };
  const was = holding(), no = LO.use(lo.id, false); assert(!no.ok && /1 more free inventory space /.test(no.why), no.why); assert.deepEqual(holding(), was);
  p.inv[0] = null; const all = ownedAll(), r = LO.use(lo.id, false);
  assert(r.ok, r.why); assert.equal(p.equip.weapon, big); assert.equal(p.equip.shield, null); assert.deepEqual(plain(r.short), [[FOOD, 1]]);
  assert.equal(p.bank[FOOD], 9); assert.equal(G.invCount(G.noteOf(FOOD)), 3); assert.deepEqual(ownedAll(), all);
});

test('loadouts: a gizmo stays carried, or the bank load stops before anything moves', () => {
  const p = fresh(), giz = Object.keys(G.ITEMS).find(k => G.ITEMS[k].gizmo); p.inv.fill(null); p.bank = {};
  for (let i = 0; i < 28; i++) p.inv[i] = { id: FOOD, qty: 1 };
  const lo = LO.add('Full', FOOD); p.inv[4] = { id: giz, qty: 1 }; p.bank[FOOD] = 1;
  const was = holding(), no = LO.use(lo.id, true); assert(!no.ok); assert.deepEqual(holding(), was);
  LO.get(lo.id).inv[27] = null; assert(LO.use(lo.id, true).ok); assert.equal(G.invCount(giz), 1); assert.equal(G.invCount(FOOD), 27);
});

test('loadouts: hundreds of random swaps never lose, double or wrongly wear an item', () => {
  const p = fresh(), rnd = a => a[Math.floor(Math.random() * a.length)], slots = Object.keys(p.equip), ids = Object.keys(G.ITEMS).filter(k => k !== 'coins' && !G.ITEMS[k].noted);
  const few = [...Array.from({ length: 25 }, () => rnd(ids)), ...slots.map(k => rnd(gearOf(k))), FOOD, ARROW, rnd(gearOf('weapon', it => it.twoHanded)), ids.find(k => G.ITEMS[k].gizmo), 'courier_wisp'];
  const shuffle = () => {
    for (const s of G.SKILLS) p.skills[s] = G.XP_TABLE[Math.random() < 0.7 ? 99 : 10]; p.prayer = Math.random() < 0.5 ? 0 : 9;
    for (const k of slots) { const id = rnd(few.filter(i => G.ITEMS[i].slot === k)); p.equip[k] = Math.random() < 0.6 ? id : null; }
    if (p.equip.weapon && G.ITEMS[p.equip.weapon].twoHanded) p.equip.shield = null; p.ammoQty = p.equip.ammo ? 1 + Math.floor(Math.random() * 50) : 0;
    p.inv.fill(null); for (let n = Math.random() * 45; n > 0; n--) { const id = rnd(few); G.invAdd(Math.random() < 0.3 && G.noteOf(id) || id, 1 + Math.floor(Math.random() * 3)); }
    p.bank = {}; for (const id of few) if (Math.random() < 0.6) p.bank[id] = 1 + Math.floor(Math.random() * 5); p.boxes = { wood: {}, ore: {} }; if (Math.random() < 0.3) p.boxes.ore.copper_ore = 7;
  };
  let good = 0, bad = 0;
  for (let n = 0; n < 800; n++) {
    shuffle(); p.loadouts = LO.empty(); const lo = LO.add('R', FOOD); shuffle();
    const all = ownedAll(), was = holding(), bank = Math.random() < 0.5, r = LO.use(lo.id, bank);
    assert.deepEqual(ownedAll(), all); if (!r.ok) { bad++; assert.deepEqual(holding(), was); continue; } good++;
    if (!bank) assert.deepEqual(plain([p.bank, p.boxes]), [was.bank, was.boxes]);
    assert.equal(p.inv.length, 28); for (const x of p.inv) assert(!x || (x.qty > 0 && (x.qty === 1 || G.ITEMS[x.id].stack)));
    for (const k of slots) { const id = p.equip[k]; if (id && id !== was.equip[k]) assert.equal(G.canEquip(G.ITEMS[id]), null); }
    assert(!(p.equip.shield && p.equip.weapon && G.ITEMS[p.equip.weapon].twoHanded)); assert.equal(!p.equip.ammo, !p.ammoQty); assert(Object.values(p.bank).every(q => q > 0));
  }
  assert(good > 300 && bad > 5, `${good} done, ${bad} stopped`);
});

test('loadouts: ten at most, kept in saves, and old or broken saves still load', () => {
  let p = fresh(); for (let i = 0; i < 12; i++) LO.add('L' + i, FOOD); assert.equal(LO.list().length, 10);
  const [a, b] = LO.list(); LO.move(b.id, -1); assert.equal(LO.list()[0].id, b.id); LO.edit(a.id, 'Renamed', ARROW); LO.remove(b.id);
  const was = plain(p.loadouts); G.save(); game.start(); assert.deepEqual(plain(G.player.loadouts), was);
  assert(LO.add('New', FOOD).id > 10, 'ids are not used twice');
  const d = JSON.parse(store[G.SAVE_KEY]); delete d.player.loadouts; delete d.bot.prep; store[G.SAVE_KEY] = JSON.stringify(d); game.start(); assert.equal(LO.list().length, 0);
  d.player.loadouts = { next: 'x', list: [null, 5, { id: 2, name: '', icon: 'constructor', equip: { weapon: 'gone', head: ARROW }, inv: [{ id: 'gone', qty: 2 }, { id: FOOD, qty: 1e9 }, 7], prayers: 'x', spell: 'toString' }, { id: 2 }] };
  store[G.SAVE_KEY] = JSON.stringify(d); game.start(); const [x] = LO.list(); assert.equal(LO.list().length, 1); assert.deepEqual(plain(x.equip), {}); assert.equal(x.inv[1].qty, 1); assert.equal(x.spell, 'auto'); assert.equal(G.player.loadouts.next, 3);
});

test('loadouts: an autopilot task loads its own at the bank first, and keeps that gear on', () => {
  const p = fresh(), B = G.bot; max(p); p.inv.fill(null); const [w1] = gearOf('weapon', it => !it.twoHanded && !it.ranged && !it.magic && !it.tool), log = Object.keys(G.TREES)[0];
  p.equip.weapon = w1; p.bank = { [FOOD]: 5 }; p.inv[2] = { id: FOOD, qty: 1 }; const lo = LO.add('Axe day', FOOD);
  G.depositAll(); G.depositWorn(); for (const k of gearOf('body').slice(-3)) p.bank[k] = 1; p.bank.bronze_axe = 1; B.autoGear = true;
  const t = { kind: 'gather', skill: 'woodcutting', target: log, full: 'bank', amount: 40, untilLvl: 0, loadout: lo.id };
  assert(B.start(t)); assert(B.describe(t).includes('Axe day')); assert(B.prep); let seen = false;
  for (let k = 0; k < 6000 && B.active; k++) { G.step(); if (!B.prep && !seen) { seen = true; assert.equal(G.invCount(FOOD), 1); assert.equal(p.equip.weapon, w1); } if (seen) assert.equal(p.equip.body, null); }
  assert(seen && !B.active, B.status); assert(!p.equip.body && p.equip.weapon === w1);
  LO.remove(lo.id); assert.equal(B.start(t), false); assert(/deleted/.test(B.status));
});

test('loadouts: a load that cannot be done stops the task with the reason; a reload carries on preparing', () => {
  const p = fresh(), B = G.bot, giz = Object.keys(G.ITEMS).find(k => G.ITEMS[k].gizmo); for (let i = 0; i < 28; i++) p.inv[i] = { id: FOOD, qty: 1 };
  const lo = LO.add('Full', FOOD); p.inv[0] = { id: giz, qty: 1 }; p.bank[FOOD] = 1; p.bank.bronze_axe = 1;
  B.start({ kind: 'gather', skill: 'woodcutting', target: Object.keys(G.TREES)[0], full: 'bank', amount: 5, untilLvl: 0, loadout: lo.id });
  G.save(); assert.equal(JSON.parse(store[G.SAVE_KEY]).bot.prep, lo.id);
  let left = 3000; for (const n of G.offline.plan(() => left)) left -= n;   // played out while away as well
  assert(!B.active && /can't be loaded/.test(B.status), B.status); assert.equal(G.invCount(giz), 1);
});

console.log(failed ?`${failed} failed` : 'All passed');
