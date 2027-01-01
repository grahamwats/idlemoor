'use strict';
// temporary: every autopilot job for a while, then a long absence; every window
const load = require('./load.js'), game = load(), { G, store } = game, B = G.bot;
const fresh = () => { delete store[G.SAVE_KEY]; game.start(); const p = G.player; for (const s of G.SKILLS) p.skills[s] = G.XP_TABLE[99]; p.hp = 99; p.lodestones = G.TOWNS.map(t => t.name); p.coins = 1e6; return p; };
const jobs = [];
const g = { woodcutting: G.TREES, mining: G.ROCKS, fishing: G.SPOTS, thieving: G.STALLS, hunter: G.CREATURES, agility: G.COURSES, channelling: G.GLIMMERS, excavation: G.DIGSITES || G.DIGS };
for (const s in g) if (g[s]) { const k = Object.keys(g[s]); for (const t of new Set([k[0], k[k.length >> 1], k[k.length - 1]])) jobs.push({ kind: 'gather', skill: s, target: t, mode: 'bank', full: 'bank' }); } else console.log('no defs', s);
for (const t of ['rat', 'slayer', Object.keys(G.MONSTERS)[20], Object.keys(G.MONSTERS)[45]]) jobs.push({ kind: 'combat', target: t, food: 'any', foodCount: 10, eatAt: 50, loot: true, bury: true });
jobs.push({ kind: 'farm', seed: Object.keys(G.CROPS)[0] }, { kind: 'quest', quest: 'all' }, { kind: 'firemake', log: Object.keys(G.FIRE_LOGS)[0] }, { kind: 'sail', target: 'best' });
const st = new Map(); for (const r of G.RECIPES) if (r.station && !st.has(r.station)) st.set(r.station, r);
for (const r of st.values()) jobs.push({ kind: 'process', recipe: r.id });
for (const j of jobs) {
  const p = fresh(); p.bank.trout = 500; for (const l in G.FIRE_LOGS) p.bank[l] = 300; for (const c in G.CROPS) p.bank[c + '_seed'] = 50;
  for (const k in G.ITEMS) if (G.ITEMS[k].tool) p.bank[k] = 1;
  if (j.kind === 'process') { const r = G.RECIPES.find(q => q.id === j.recipe); for (const id in r.inputs) p.bank[id] = 300; }
  const no = B.validate(j); if (no) { console.log('skip', JSON.stringify(j), no); continue; }
  try {
    B.start(j); for (let i = 0; i < 2500; i++) G.step(); const mid = B.status, on = B.active;
    let left = 12000; for (const n of G.offline.plan(() => left)) left -= n;
    for (const x of p.inv) if (x && !(x.qty > 0)) console.log('bad stack', x);
    for (const id in p.bank) if (!(p.bank[id] > 0) || !Number.isInteger(p.bank[id])) console.log('bad bank', id, p.bank[id]);
    G.save(); game.start();
    const S = B.stats || {}; console.log(on ? 'ok  ' : 'ended', JSON.stringify(j).slice(0, 70), '|', mid, '| trips', S.trips, 'kills', S.kills, 'done', S.done, 'kinds', Object.keys(S.gained || {}).length);
  } catch (e) { console.log('ERR', JSON.stringify(j), String(e.stack).split('\n').slice(0, 4).join(' ')); }
}
fresh(); const U = G.ui, town = k => G.objects.find(o => o.kind === k);
const wins = { bank: () => { U.openBank(town('bank')); U.renderBank(); }, shop: () => U.openShop(town('shop')), market: () => U.openMarket(town('tradepost')), lode: () => U.openLodestones(), dock: () => U.openDock(0), slayer: () => U.openSlayer(G.objects.find(o => o.kind === 'npc' && o.type !== 'quest')), prayer: () => U.renderPrayer(), magic: () => U.renderMagic(), gear: () => U.renderGear(), skills: () => U.renderSkills(), quests: () => U.renderQuests() };
for (const s of G.SKILLS) wins['guide ' + s] = () => U.openSkillGuide(s);
for (const k of ['furnace', 'anvil', 'range', 'workbench', 'tinkerbench']) wins[k] = () => U.openStation(town(k));
for (const q of G.objects.filter(o => o.kind === 'npc' && o.type === 'quest')) wins['giver ' + q.giver] = () => U.openQuestGiver(q);
for (const k in wins) try { wins[k](); U.closeModal(); } catch (e) { console.log('WIN', k, String(e.stack).split('\n').slice(0, 4).join(' ')); }
for (const id in G.ITEMS) try { U.itemTip(id, 1, 'inv'); U.itemExamine(id, 1); G.wiki.open(id); } catch (e) { console.log('ITEM', id, String(e.stack).split('\n').slice(0, 3).join(' ')); }
console.log('end');
