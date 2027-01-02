'use strict';
// ---------------------------------------------------------------------------
// The item wiki: for any item, where you can get it and what it is used for.
// Built from the game's own data (shops, recipes, gathering spots, monster drops,
// quests), so it always matches the world. Open it with the 📖 button, the W key,
// or "Wiki" when you right-click an item in your inventory, bank or equipment.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, U = G.ui;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Math.floor(n).toLocaleString();
  const extra = id => Object.prototype.hasOwnProperty.call(W.extra, id) ? W.extra[id] : null;   // pages that aren't items
  const nameOf = id => (extra(id) || G.ITEMS[id]).name;
  const img = id => `<img src="${extra(id) ? extra(id).pic() : G.R.icon(id).url}" alt="">`;
  const link = (id, q) => G.ITEMS[id] || extra(id) ? `<a class="wk-l" data-w="${id}">${img(id)}${q > 1 ? q + '× ' : ''}${esc(nameOf(id))}</a>` : esc(id);
  const sk = s => `${G.SKILL_INFO[s].icon} ${G.SKILL_INFO[s].name}`;
  const STATION = { range: 'a range or fire', furnace: 'a furnace', anvil: 'an anvil', workbench: 'a workbench', shrine: 'a shrine', altar: 'a runecraft altar', tinkerbench: "a tinker's bench" };
  const pct = c => c >= 1 ? 'always' : c >= 0.1 ? Math.round(c * 100) + '%' : c >= 0.01 ? (c * 100).toFixed(1) + '%' : '1 in ' + fmt(1 / c);

  // the towns nearest to the objects of one kind and type, e.g. "12 spots, near Idlemoor, Hollowmere"
  const where = (kind, types) => {
    const objs = G.objects.filter(o => o.kind === kind && types.includes(o.type));
    if (!objs.length) return '';
    const p = G.player, towns = [...new Set(objs.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).map(o => G.nearestTown(o.x, o.y).name))];   // nearest to you first
    return `${objs.length} spot${objs.length > 1 ? 's' : ''}, near ${towns.slice(0, 3).join(', ')}${towns.length > 3 ? ` and ${towns.length - 3} more town${towns.length > 4 ? 's' : ''}` : ''}`;
  };
  const spawnWhere = type => {
    const zs = G.SPAWNS.filter(z => z.type === type); if (!zs.length) return '';
    const p = G.player, d = z => Math.hypot((z.box[0] + z.box[2]) / 2 - p.x, (z.box[1] + z.box[3]) / 2 - p.y);
    const towns = [...new Set(zs.slice().sort((a, b) => d(a) - d(b)).map(z => G.nearestTown((z.box[0] + z.box[2]) / 2, (z.box[1] + z.box[3]) / 2).name))];
    return `near ${towns.slice(0, 2).join(', ')}${towns.length > 2 ? '…' : ''}`;
  };

  // ------------------------------------------------------------ where it comes from
  const sources = id => {
    const out = [], it = G.ITEMS[id], add = (tag, html, sub) => out.push({ tag, html, sub: sub || '' });
    if (G.SHOP.includes(id)) add('🛒 Shop', `General store, ${fmt(it.value)} gp`, 'Every town has one');
    for (const r of G.RECIPES) if (r.out === id && !r.legacy)
      add('🔨 Make', `${sk(r.skill)} ${r.lvl}: ${esc(r.verb.toLowerCase())}${r.outQty > 1 ? ` (makes ${r.outQty})` : ''}`, `${Object.entries(r.inputs).map(([k, q]) => link(k, q)).join(' + ')}${r.tool ? ` · needs a ${esc(G.TOOL_NAMES[r.tool])}` : ''} · ${r.station ? 'at ' + (STATION[r.station] || r.station) : 'anywhere'}`);
    for (const k in G.TREES) if (G.TREES[k].log === id) add('🪓 Gather', `${sk('woodcutting')} ${G.TREES[k].lvl}: chop ${esc(G.TREES[k].name.toLowerCase())}s`, where('tree', [k]));
    for (const k in G.ROCKS) if (G.ROCKS[k].ore === id) add('⛏️ Gather', `${sk('mining')} ${G.ROCKS[k].lvl}: mine ${esc(G.ROCKS[k].name.toLowerCase())}`, where('rock', [k]));
    if (G.GEM_TABLE && G.GEM_TABLE.some(g => g[0] === id)) add('⛏️ Gather', `${sk('mining')}: found now and then while mining any rock`, `${pct(G.GEM_CHANCE * G.GEM_TABLE.find(g => g[0] === id)[1])} per ore`);
    for (const k in G.SPOTS) { const s = G.SPOTS[k]; for (const f of s.fish) if ('raw_' + f === id) add('🎣 Gather', `${sk('fishing')} ${G.FISH[f].lvl}: ${esc(s.name.toLowerCase())}`, `needs a ${esc(G.TOOL_NAMES[s.tool])}${s.bait ? ' and ' + link(s.bait) : ''} · ${where('fish', [k])}`); }
    for (const k in G.CREATURES) if (G.CREATURES[k].loot.some(l => l[0] === id)) add('🪤 Gather', `${sk('hunter')} ${G.CREATURES[k].lvl}: ${esc(G.CREATURES[k].name.toLowerCase())}`, where('hunt', [k]));
    for (const k in G.STALLS) if (G.STALLS[k].loot.some(l => l[0] === id)) { const d = G.STALLS[k]; add('💰 Steal', `${sk('thieving')} ${d.lvl}: ${d.pick ? 'pickpocket a ' + esc(d.who) : esc(d.name.toLowerCase())}`, where('stall', [k])); }
    for (const k in G.GLIMMERS || {}) if (G.GLIMMERS[k].mote === id) add('🔮 Gather', `${sk('channelling')} ${G.GLIMMERS[k].lvl}: ${esc(G.GLIMMERS[k].name.toLowerCase())}s`, where('glimmer', [k]));
    for (const k in G.DIGSITES || {}) {
      const d = G.DIGSITES[k];
      if (d.relics.some(r => 'encrusted_' + r === id)) add('🏺 Dig', `${sk('excavation')} ${d.lvl}: ${esc(d.name.toLowerCase())}`, `about 1 dig in 16 · ${where('dig', [k])}`);
      if (d.finds.some(f => f[0] === id)) add('🏺 Dig', `${sk('excavation')} ${d.lvl}: found in the soil at a ${esc(d.name.toLowerCase())}`, where('dig', [k]));
    }
    if (G.CROPS && G.CROPS[id]) add('🌱 Grow', `${sk('farming')} ${G.CROPS[id].lvl}: plant ${link(id + '_seed')} in a farm patch`);
    const drops = [];
    for (const k in G.MONSTERS) for (const d of G.MONSTERS[k].drops || []) if (d.id === id) drops.push([k, d]);
    drops.sort((a, b) => (b[1].chance || 0) - (a[1].chance || 0) || G.MONSTERS[a[0]].lvl - G.MONSTERS[b[0]].lvl);
    for (const [k, d] of drops.slice(0, 12)) { const m = G.MONSTERS[k]; add('⚔️ Drop', `${m.boss ? '👑 ' : ''}${esc(m.name)} (level ${m.lvl})`, `${pct(d.chance || 1)}${d.max > 1 ? `, ${d.min || 1}–${d.max} at a time` : ''}${spawnWhere(k) ? ' · ' + spawnWhere(k) : ''}`); }
    if (drops.length > 12) add('⚔️ Drop', `…and ${drops.length - 12} more monsters`);
    for (const q of G.QUESTS || []) if (q.reward && q.reward.items && q.reward.items[id]) add('📜 Quest', `Reward from ${esc(q.name)}`, `${q.diff} · start with ${esc(G.QUEST_GIVERS[q.giver].name)} in ${esc(G.QUEST_GIVERS[q.giver].town)}`);
    if (it.cosmetic) add('🗺️ Treasure maps', `Sometimes in the chest at the end of a ${G.maps.GRADES[it.cosmetic].name} map`, 'Looks only');
    for (const z of G.ship.ZONES) { const l = z.loot.find(e => e[0] === id); if (l) add('🪝 Salvage', `${sk('sailing')} ${z.lvl}: wrecks and crates in ${esc(z.name)}`, `${pct(l[1] / z.loot.reduce((a, e) => a + e[1], 0))} of hauls${l[3] > 1 ? `, ${l[2]}–${l[3]} at a time` : ''} · needs your own boat`); }
    if (it.shipwear) add(G.ship.COSMETICS.includes(id) ? '🪝 Salvage' : '🧭 Sea chart', G.ship.COSMETICS.includes(id) ? 'Now and then in a haul from a wreck' : id === G.ship.CHARTWEAR[0] ? 'Chart half of the sea' : 'Chart all of the sea', 'Looks only');
    if (it.tmap) add('🗺️ Treasure maps', `Monsters and gathering, level ${G.maps.GRADES[it.tmap].lo}${it.tmap === 'farthest' ? ' and up' : ' to ' + G.maps.GRADES[it.tmap].hi}`, 'A small chance each time');
    if (it.mapchest) add('🗺️ Treasure maps', `The last step of a ${G.maps.GRADES[it.mapchest].name} map`, '');
    if (it.outfit) add('✨ Rare', `Turns up now and then while training ${sk(it.outfit)}`, 'One piece you don\'t own yet each time');
    if (G.market && G.market.tradable(id) && !G.SHOP.includes(id)) add('⚖️ Trade', 'Buy it from other traders at a trading post');
    return out;
  };

  // ------------------------------------------------------------ what it is for
  const uses = id => {
    const out = [], it = G.ITEMS[id], add = (tag, html, sub) => out.push({ tag, html, sub: sub || '' });
    if (it.slot) {
      const req = Object.entries(it.req || {}).map(([k, v]) => `${G.SKILL_INFO[k].name} ${v}`).join(', ');
      add('🛡️ Wear', `${it.slot === 'weapon' ? 'Wield' : 'Wear'} it (${it.slot} slot)${req ? ' · needs ' + esc(req) : ''}`, U.statLine ? U.statLine(it) : '');
    }
    if (it.food) add('🍖 Eat', `Heals ${it.food} HP`);
    if (it.bury) add('🙏 Bury', `${sk('prayer')}: ${it.bury} XP`);
    if (it.potion) add('🧪 Drink', 'A temporary boost to your skills');
    if (G.FIRE_LOGS[id]) add('🔥 Burn', `${sk('firemaking')} ${G.FIRE_LOGS[id][0]}: ${G.FIRE_LOGS[id][1]} XP a log`);
    if (it.gizmo) add('⚙️ Gizmo', G.gizmoText(id));
    if (it.courier) add('🔮 Courier', G.courierText());
    if (it.tool) {
      const tk = it.tool;
      const gather = { axe: ['woodcutting', 'Chop trees'], pickaxe: ['mining', 'Mine rocks'], trap: ['hunter', 'Trap creatures'], trowel: ['excavation', 'Dig at dig sites'], tinderbox: ['firemaking', 'Light fires'] }[tk];
      if (gather) add('🧰 Tool', `${sk(gather[0])}: ${gather[1]}${it.toolReq ? ` (needs level ${it.toolReq})` : ''}`, 'Works from your inventory or toolbelt');
      for (const k in G.SPOTS) if (G.SPOTS[k].tool === tk) add('🧰 Tool', `${sk('fishing')}: ${esc(G.SPOTS[k].name.toLowerCase())}`, G.SPOTS[k].fish.map(f => link('raw_' + f)).join(' '));
      const rs = G.RECIPES.filter(r => r.tool === tk && !r.legacy);
      if (rs.length) add('🧰 Tool', `Needed for ${rs.length} recipe${rs.length > 1 ? 's' : ''}`, rs.slice(0, 10).map(r => r.out ? link(r.out) : esc(r.name)).join(' ') + (rs.length > 10 ? ' …' : ''));
    }
    for (const k in G.SPOTS) if (G.SPOTS[k].bait === id) add('🎣 Bait', `${sk('fishing')}: ${esc(G.SPOTS[k].name.toLowerCase())}`, G.SPOTS[k].fish.map(f => link('raw_' + f)).join(' '));
    if (id.endsWith('_seed') && G.CROPS && G.CROPS[id.slice(0, -5)]) add('🌱 Plant', `${sk('farming')} ${G.CROPS[id.slice(0, -5)].lvl}: grows into ${link(id.slice(0, -5))}`);
    const rs = G.RECIPES.filter(r => r.inputs[id] && !r.legacy).sort((a, b) => a.skill.localeCompare(b.skill) || a.lvl - b.lvl);
    for (const r of rs.slice(0, 60))
      add('🔨 Make', `${sk(r.skill)} ${r.lvl}: ${r.out ? link(r.out, r.outQty) : esc(r.name)}`, `${Object.entries(r.inputs).map(([k, q]) => link(k, q)).join(' + ')} · ${r.station ? 'at ' + (STATION[r.station] || r.station) : 'anywhere'}`);
    if (rs.length > 60) add("🔨 Make", `…and ${rs.length - 60} more recipes`);
    const home = G.home.usesOf(id); if (home) add('🏠 Home', ...home);
    for (const q of G.QUESTS || []) for (const s of q.steps || []) if (s.items && s.items[id]) add('📜 Quest', `${esc(q.name)}: hand in ${s.items[id]}`, esc(s.text || ''));
    if (id !== 'coins') add('🪙 Sell', `General store pays ${fmt(Math.floor(it.value / 2))} gp`, G.market && G.market.tradable(id) ? 'Can also be traded at a trading post' : '');
    return out;
  };

  // ------------------------------------------------------------ the window
  // W.extra: { id: { name, pic(), page(W, self), find: more words to search by, pin: always listed first } }, filled in by companions.js
  const W = G.wiki = { hist: [], q: '', extra: {}, link, spawnWhere };
  const list = rows => rows.length ? rows.map(r => `<div class="wk-row"><span class="wk-tag">${r.tag}</span><div><div>${r.html}</div>${r.sub ? `<small>${r.sub}</small>` : ''}</div></div>`).join('') : '<div class="wk-none">Nothing known.</div>';
  W.rows = list;
  const page = id => {
    if (extra(id)) return extra(id).page(W, extra(id));
    const it = G.ITEMS[id], p = G.player, own = (p.bank[id] || 0) + G.invCount(id);
    return `<div class="wk-top">${img(id)}<div><h3>${esc(it.name)}</h3><small>${fmt(it.value)} gp value${it.stack ? ' · stacks' : ''} · you own ${fmt(own)}</small></div></div>
      <div class="wk-ex">${U.itemExamine ? esc(String(U.itemExamine(id, own)).replace(/^[\d,]+ × /, '')) : ''}</div>
      ${G.goals.canGet(id) ? `<button class="wk-goal" data-goalitem="${id}">🎯 Set as goal</button>` : ''}
      <div class="wk-sec">Where to get it</div>${list(sources(id))}
      <div class="wk-sec">What it's used for</div>${list(uses(id))}`;
  };
  const allIds = () => Object.keys(G.ITEMS).filter(id => !G.ITEMS[id].noted).sort((a, b) => G.ITEMS[a].name.localeCompare(G.ITEMS[b].name));
  const draw = () => {
    const el = document.getElementById('wiki'); if (!el) return;
    const q = W.q.toLowerCase(), more = Object.keys(W.extra).filter(id => q ? (nameOf(id) + ' ' + W.extra[id].find).toLowerCase().includes(q) : W.extra[id].pin),
      ids = more.concat(allIds().filter(id => !q || G.ITEMS[id].name.toLowerCase().includes(q)));
    el.querySelector('.wk-list').innerHTML = ids.slice(0, 400).map(id => `<a class="wk-l ${id === W.cur ? 'on' : ''}" data-w="${id}">${img(id)}${esc(nameOf(id))}</a>`).join('') + (ids.length > 400 ? `<div class="wk-none">${ids.length - 400} more… keep typing</div>` : '');
    el.querySelector('.wk-page').innerHTML = W.cur ? page(W.cur) : '<div class="wk-none">Pick an item on the left, or search for one.</div>';
    el.classList.toggle('paged', !!W.cur && !W.finding);   // on a phone the list and the page take turns
    el.querySelector('.wk-back').disabled = !W.hist.length;
    el.querySelector('.wk-page').scrollTop = 0;
  };
  W.open = id => {
    W.finding = !id && !W.cur;
    let el = document.getElementById('wiki');
    if (!el) {
      el = document.createElement('div'); el.id = 'wiki';
      el.innerHTML = `<div class="wk-box"><div class="wk-head"><button class="wk-back" title="Back">◀</button><b>📖 Item wiki</b><input class="wk-q" placeholder="Search items…"><button class="wk-x" title="Close (Esc)">✕</button></div>
        <div class="wk-main"><div class="wk-list"></div><div class="wk-page"></div></div></div>`;
      document.body.appendChild(el);
      const qi = el.querySelector('.wk-q');
      qi.value = W.q;
      qi.oninput = () => { W.q = qi.value; W.finding = true; draw(); };
      qi.onfocus = () => { W.finding = true; el.classList.remove('paged'); };
      qi.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') W.close(); };
      el.querySelector('.wk-x').onclick = () => W.close();
      el.querySelector('.wk-back').onclick = () => { if (W.hist.length) { W.cur = W.hist.pop(); draw(); } };
      el.onclick = e => {
        if (e.target === el) { W.close(); return; }
        const a = e.target.closest('[data-w]'); if (!a) return;
        if (W.cur && W.cur !== a.dataset.w) W.hist.push(W.cur);
        W.cur = a.dataset.w; W.finding = false; draw();
      };
    }
    if (id && (G.ITEMS[id] || extra(id))) { id = G.unnote ? G.unnote(id) : id; if (W.cur && W.cur !== id) W.hist.push(W.cur); W.cur = id; }
    draw();
  };
  W.close = () => { const el = document.getElementById('wiki'); if (el) el.remove(); };
  W.isOpen = () => !!document.getElementById('wiki');

  // the 📖 button beside the map button, and the W key
  const btn = document.createElement('button');
  btn.id = 'openwiki'; btn.title = 'Item wiki (W)'; btn.textContent = '📖';
  btn.onclick = () => W.isOpen() ? W.close() : W.open();
  const mw = document.getElementById('miniwrap'); if (mw) mw.appendChild(btn);
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'Escape' && W.isOpen()) W.close();
    else if ((e.key === 'w' || e.key === 'W') && !e.ctrlKey && !e.metaKey && !(G.map && G.map.open)) W.isOpen() ? W.close() : W.open();
  });
})();
