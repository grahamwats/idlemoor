'use strict';
// ---------------------------------------------------------------------------
// The collection log: every notable drop from each boss, monster, skill and activity,
// with how many you have had and the kill or action count when the first one dropped.
// The pages are built from the game's own data, so new bosses and items join by themselves.
// Saved on the player as p.clog = { c: { page: count }, f: { page: { item: [qty, count at first drop] } }, old }.
// A first-drop count of 0 means "found before the log began" (see backfill).
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, C = G.clog = { fresh: [], unseen: new Set() };
  const NOTABLE_LVL = 40;      // gathering skills: things that need at least this level
  const BOSS_CHANCE = 0.2, MOB_CHANCE = 0.02, THEFT_SHARE = 0.125, THEFT_VALUE = 20;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const odds = c => '1 in ' + Math.round(1 / c).toLocaleString();
  C.empty = () => ({ c: {}, f: {} });

  // ------------------------------------------------------------ the pages
  C.CATS = [['boss', '👑', 'Bosses'], ['mob', '⚔️', 'Monsters'], ['skill', '📊', 'Skills'], ['act', '🧭', 'Activities']];
  C.pages = () => {
    if (C._pages) return C._pages;
    const pages = C._pages = {};
    const page = (id, cat, name, unit, units, entries, extra) => {
      const items = {};
      for (const [iid, note] of entries) if (G.ITEMS[iid] && !items[iid]) items[iid] = note;
      if (Object.keys(items).length) pages[id] = Object.assign({ id, cat, name, unit, units, items }, extra);
    };
    const mobs = Object.entries(G.MONSTERS).sort((a, b) => a[1].lvl - b[1].lvl);
    for (const [k, m] of mobs) page('mob:' + k, m.boss ? 'boss' : 'mob', m.boss ? m.name : cap(m.name), 'kill', 'kills',
      m.drops.filter(d => G.ITEMS[d.id].slot && d.chance <= (m.boss ? BOSS_CHANCE : MOB_CHANCE)).sort((a, b) => b.chance - a.chance).map(d => [d.id, odds(d.chance)]), { sub: 'Level ' + m.lvl });

    const outfit = s => G.OUTFITS[s] ? G.OUTFITS[s].ids.map(id => [id, `${odds(G.OUTFITS[s].chance)}, a piece you don't own`]) : [];
    const high = (defs, item, text) => Object.values(defs).filter(d => d.lvl >= NOTABLE_LVL).sort((a, b) => a.lvl - b.lvl).flatMap(d => [].concat(item(d)).map(id => [id, `${text(d)}, level ${d.lvl}`]));
    const skill = (s, unit, units, entries) => page('skill:' + s, 'skill', G.SKILL_INFO[s].name, unit, units, entries, { icon: G.SKILL_INFO[s].icon });
    skill('woodcutting', 'log', 'logs chopped', [...outfit('woodcutting'), ...high(G.TREES, d => d.log, d => d.name)]);
    skill('mining', 'ore', 'ores mined', [...outfit('mining'), ...G.GEM_TABLE.map(([id, w]) => [id, `${odds(G.GEM_CHANCE * w)}, any rock`]), ...high(G.ROCKS, d => d.ore, d => d.name)]);
    skill('fishing', 'catch', 'catches', [...outfit('fishing'), ...Object.entries(G.FISH).filter(e => e[1].lvl >= NOTABLE_LVL).sort((a, b) => a[1].lvl - b[1].lvl).map(([k, f]) => ['raw_' + k, 'Level ' + f.lvl])]);
    skill('hunter', 'catch', 'catches', [...outfit('hunter'), ...high(G.CREATURES, d => d.loot.filter(l => l[0] !== 'feather').map(l => l[0]), d => d.name)]);
    skill('thieving', 'theft', 'thefts', outfit('thieving'));
    skill('farming', 'harvest', 'crops harvested', Object.entries(G.CROPS).filter(e => e[1].lvl >= NOTABLE_LVL).sort((a, b) => a[1].lvl - b[1].lvl).map(([k, c]) => [k, 'Level ' + c.lvl]));
    skill('channelling', 'harvest', 'glimmers drawn from', high(G.GLIMMERS, d => d.mote, d => d.name));
    skill('excavation', 'dig', 'successful digs', Object.values(G.DIGSITES).flatMap(d => d.relics.map(r => ['encrusted_' + r, `1 in 16, ${d.name.toLowerCase()}`])));

    page('act:relics', 'act', 'Relic restoring', 'restoration', 'relics restored', G.RELICS.map(r => [r.id, G.DIGSITES[r.site].name]), { icon: '🏺' });
    for (const pick of [false, true]) {
      const list = [];
      for (const d of Object.values(G.STALLS).filter(d => !!d.pick === pick).sort((a, b) => a.lvl - b.lvl)) {
        const tot = d.loot.reduce((a, l) => a + (l[3] || 1), 0);
        for (const l of d.loot) if ((l[3] || 1) / tot <= THEFT_SHARE && G.ITEMS[l[0]].value >= THEFT_VALUE) list.push([l[0], `${d.name}, level ${d.lvl}`]);
      }
      if (pick) page('act:pockets', 'act', 'Pickpocketing', 'pocket', 'pockets picked', list, { icon: '👛' });
      else page('act:stalls', 'act', 'Stall robbing', 'theft', 'stalls robbed', list, { icon: '🦝' });
    }
    for (const diff of [...new Set(G.QUESTS.map(q => q.diff))]) {
      const list = G.QUESTS.filter(q => q.diff === diff).flatMap(q => Object.keys((q.reward && q.reward.items) || {}).filter(id => G.ITEMS[id] && G.ITEMS[id].slot).map(id => [id, q.name]));
      if (diff === 'Grandmaster') list.push(['quest_cape', 'Finish every quest']);
      page('quest:' + diff, 'act', diff + ' quests', 'quest', 'quests completed', list, { icon: '📜', exact: true });
    }
    for (const g of G.maps.ORDER) page('map:' + g, 'act', G.maps.GRADES[g].name + ' maps', 'map', 'maps finished', G.maps.COSMETICS[g].map(id => [id, `Sometimes in a ${G.maps.GRADES[g].name} chest`]), { icon: '🗺️', exact: true });
    page('act:salvage', 'act', 'Salvage', 'haul', 'hauls made', G.ship.COSMETICS.map(id => [id, `1 in ${Math.round(1 / G.ship.COSMETIC_CHANCE)} hauls from a wreck`]), { icon: '🪝', exact: true });
    page('act:chart', 'act', 'Sea chart', 'point', 'points charted', G.ship.CHARTWEAR.map((id, i) => [id, i ? 'Chart all of the sea' : 'Chart half of the sea']), { icon: '🧭', exact: true });
    return pages;
  };

  // ------------------------------------------------------------ recording
  const log = () => G.player.clog || (G.player.clog = C.empty());
  const add = (l, pid, id, q, at) => { const f = l.f[pid] = l.f[pid] || {}; if (f[id]) { f[id][0] += q; return false; } f[id] = [q, at]; return true; };
  // one more kill, catch, quest… for a page. Call it before C.find, so the first drop gets the right count
  C.act = pid => { if (!C.pages()[pid]) return; const c = log().c; c[pid] = (c[pid] || 0) + 1; C.changed = true; };
  C.actMany = (pid, n) => { if (!C.pages()[pid] || !(n > 0)) return; const c = log().c; c[pid] = (c[pid] || 0) + n; C.changed = true; };   // offline.js: many at once
  // an item dropped: ignored unless that page lists it
  C.find = (pid, id, q = 1) => {
    const pg = C.pages()[pid]; if (!pg || !pg.items[id] || !(q > 0)) return;
    const l = log(), isNew = add(l, pid, id, q, l.c[pid] || 1);
    C.changed = true;
    if (!isNew) return;
    C.fresh.push([pid, id]); C.unseen.add(pid + '|' + id);
    const t = C.total();
    G.msg(`New collection log entry: ${G.ITEMS[id].name} (${pg.name}, ${pg.unit} ${C.countText(pg, l.f[pid][id][1])}). ${t.have} of ${t.all} found.`, 'lvl');
    if (!G.fastMode && C.toast) C.toast(pid, id);
    if (C.badge) C.badge();
  };
  // a save from before the log only has counts from then on, so they are shown as "12+"
  C.countText = (pg, n) => n.toLocaleString() + (log().old && !pg.exact ? '+' : '');
  C.pageCount = pg => { const f = log().f[pg.id] || {}; return { have: Object.keys(pg.items).filter(id => f[id]).length, all: Object.keys(pg.items).length }; };
  C.total = cat => Object.values(C.pages()).filter(pg => !cat || pg.cat === cat).reduce((a, pg) => { const n = C.pageCount(pg); a.have += n.have; a.all += n.all; return a; }, { have: 0, all: 0 });

  // ------------------------------------------------------------ loading, and filling in older saves
  C.load = (s, data) => {
    if (!s || typeof s !== 'object') return backfill(data);
    const l = C.empty(), int = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    if (s.old) l.old = true;
    for (const [pid, pg] of Object.entries(C.pages())) {
      const c = int(s.c && s.c[pid]); if (c) l.c[pid] = c;
      const f = (s.f && s.f[pid]) || {};
      for (const id in pg.items) if (Array.isArray(f[id]) && int(f[id][0])) (l.f[pid] = l.f[pid] || {})[id] = [int(f[id][0]), int(f[id][1])];
    }
    return l;
  };

  // every place an item can come from, other than buying it from another player
  const origins = () => {
    const o = {}, put = (id, from) => (o[id] = o[id] || new Set()).add(from);
    for (const k in G.MONSTERS) for (const d of G.MONSTERS[k].drops) put(d.id, 'mob:' + k);
    for (const k in G.STALLS) for (const l of G.STALLS[k].loot) put(l[0], G.STALLS[k].pick ? 'act:pockets' : 'act:stalls');
    for (const k in G.CREATURES) for (const l of G.CREATURES[k].loot) put(l[0], 'skill:hunter');
    for (const k in G.TREES) put(G.TREES[k].log, 'skill:woodcutting');
    for (const k in G.ROCKS) put(G.ROCKS[k].ore, 'skill:mining');
    for (const g of G.GEM_TABLE) put(g[0], 'skill:mining');
    for (const k in G.FISH) put('raw_' + k, 'skill:fishing');
    for (const k in G.CROPS) put(k, 'skill:farming');
    for (const k in G.GLIMMERS) put(G.GLIMMERS[k].mote, 'skill:channelling');
    for (const k in G.DIGSITES) { for (const r of G.DIGSITES[k].relics) put('encrusted_' + r, 'skill:excavation'); for (const f of G.DIGSITES[k].finds) put(f[0], 'skill:excavation'); }
    for (const s in G.OUTFITS) for (const id of G.OUTFITS[s].ids) put(id, 'skill:' + s);
    for (const r of G.RECIPES) if (r.out) put(r.out, r.id.startsWith('restore_') ? 'act:relics' : 'recipe');
    for (const id of G.SHOP) put(id, 'shop');
    const X = G.STARTER_EXTRAS; if (X) { for (const [id] of X.inv) put(id, 'starter'); for (const id in X.bank) put(id, 'starter'); }
    for (const q of G.QUESTS) for (const st of q.steps) if (st.loot) put(st.loot, 'quest step');
    return o;   // quest rewards are left out: backfill takes them off what you own instead
  };
  const backfill = data => {
    const p = G.player, l = C.empty(), pages = C.pages(), from = origins(), own = {}; l.old = true;
    const have = (id, q) => { if (id && q > 0) { id = G.unnote(id); own[id] = (own[id] || 0) + q; } };
    for (const id in p.bank) have(id, p.bank[id]);
    for (const x of p.inv) if (x) have(x.id, x.qty);
    for (const k in p.equip) have(p.equip[k], k === 'ammo' ? p.ammoQty : 1);
    for (const id of p.toolbelt) have(id, 1);
    for (const kind in p.boxes) for (const id in p.boxes[kind]) have(id, p.boxes[kind][id]);

    // finished quests: their rewards are certain, and their kill steps give the fewest kills you can have
    for (const q of G.QUESTS) {
      const st = p.quests[q.id]; if (!st) continue;
      const done = st.s < 0, pid = 'quest:' + q.diff;
      q.steps.forEach((step, i) => {
        if (step.type !== 'kill') return;
        const n = done || i < st.s ? step.n : i === st.s ? st.n : 0, k = 'mob:' + step.mon;
        if (n > 0 && pages[k]) l.c[k] = Math.max(l.c[k] || 0, n);   // the same kill can count for two quests, so never add them up
      });
      if (!done) continue;
      if (pages[pid]) l.c[pid] = (l.c[pid] || 0) + 1;
      for (const [id, n] of Object.entries((q.reward && q.reward.items) || {})) {
        if (pages[pid] && pages[pid].items[id]) add(l, pid, id, n, 0);
        if (own[id]) own[id] -= n;
      }
    }
    if (G.QUESTS.every(q => p.quests[q.id] && p.quests[q.id].s < 0)) add(l, 'quest:Grandmaster', 'quest_cape', 1, 0);

    // things you own that only one place in the game gives
    for (const pg of Object.values(pages)) for (const id in pg.items) {
      const o = from[id];
      if (own[id] > 0 && o && o.size === 1 && o.has(pg.id)) add(l, pg.id, id, own[id], 0);
    }
    for (const id of G.RELICS.map(r => r.id)) if (l.f['act:relics'] && l.f['act:relics'][id]) add(l, 'skill:excavation', 'encrusted_' + id, l.f['act:relics'][id][0], 0);   // a restored relic was dug up first

    // the task the bot was on keeps its own tally
    const b = data && data.bot, t = b && b.task, gained = (b && b.stats && b.stats.gained) || {};
    if (t && b.stats) {
      const pid = t.kind === 'combat' ? 'mob:' + t.target : t.kind === 'gather' ? (t.skill === 'thieving' ? (G.STALLS[t.target] && G.STALLS[t.target].pick ? 'act:pockets' : 'act:stalls') : 'skill:' + t.skill) : null, pg = pages[pid];
      if (pg) {
        if (t.kind === 'combat' && b.stats.kills > 0) l.c[pid] = Math.max(l.c[pid] || 0, b.stats.kills);
        for (const id in pg.items) if (gained[id] > 0 && !(l.f[pid] && l.f[pid][id])) add(l, pid, id, gained[id], 0);
      }
    }
    // most things come one per kill or action, so having 30 of one means at least 30 actions
    const many = ['skill:channelling', 'act:stalls', 'act:pockets'];   // these can give several at once
    for (const pid in l.f) if (!pages[pid].exact) l.c[pid] = Math.max(l.c[pid] || 0, 1, ...(many.includes(pid) ? [] : Object.values(l.f[pid]).map(e => e[0])));
    if (data) data.newLog = true;
    return l;
  };

  // ------------------------------------------------------------ the window
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const img = id => `<img src="${G.R.icon(id).url}" alt="">`;
  const pct = n => n.all ? Math.floor(n.have / n.all * 100) : 0;
  const V = C.view = { cat: 'boss', page: null };
  const el = () => document.getElementById('clog');
  const pageHtml = pg => {
    const l = log(), f = l.f[pg.id] || {}, n = C.pageCount(pg), c = l.c[pg.id] || 0;
    return `<h3>${pg.icon ? pg.icon + ' ' : ''}${esc(pg.name)}</h3><div class="cl-sub">${pg.sub ? pg.sub + ' · ' : ''}${c ? C.countText(pg, c) : 'No'} ${c === 1 && pg.unit === 'kill' && !l.old ? 'kill' : pg.units} · ${n.have} of ${n.all} found</div>` +
      Object.entries(pg.items).map(([id, note]) => {
        const e = f[id], isNew = C.unseen.has(pg.id + '|' + id);
        return `<div class="cl-item ${e ? 'got' : ''}">${img(id)}<div class="cl-t"><b>${esc(G.ITEMS[id].name)}${isNew ? ' <em>New</em>' : ''}</b><small>${esc(note)}</small>
          <small class="cl-when">${e ? (e[1] ? `First found at ${pg.unit} ${C.countText(pg, e[1])}` : 'Found before the log began') : 'Not found yet'}</small></div><span class="cl-n">${e ? '×' + e[0].toLocaleString() : ''}</span></div>`;
      }).join('');
  };
  const draw = keep => {
    const w = el(); if (!w) return;
    const pages = Object.values(C.pages()).filter(pg => pg.cat === V.cat), t = C.total(), lp = w.querySelector('.cl-list'), pp = w.querySelector('.cl-page'), ls = lp.scrollTop, ps = pp.scrollTop;
    const cur = C.pages()[V.page] || pages[0];
    w.querySelector('.cl-total').innerHTML = `<span>Total: <b>${t.have}</b> of ${t.all} found (${pct(t)}%)</span><i><u style="width:${t.have / t.all * 100}%"></u></i>`;
    w.querySelector('.cl-tabs').innerHTML = C.CATS.map(([k, ic, nm]) => { const n = C.total(k); return `<button data-cat="${k}" class="${k === V.cat ? 'on' : ''}">${ic} ${nm}<small>${n.have}/${n.all}</small></button>`; }).join('');
    lp.innerHTML = pages.map(pg => { const n = C.pageCount(pg); return `<button data-page="${pg.id}" class="${pg === cur ? 'cur' : ''} ${n.have === n.all ? 'full' : ''}"><span>${pg.icon ? pg.icon + ' ' : ''}${esc(pg.name)}</span><b>${n.have}/${n.all}</b></button>`; }).join('') +
      (V.cat === 'skill' ? '<p>Skills that only make things or train you have no drops, so they have no page.</p>' : '');
    pp.innerHTML = pageHtml(cur);
    w.classList.toggle('paged', !!V.page);   // on a phone the list and the page take turns
    w.querySelector('.cl-back').disabled = !V.page;
    lp.scrollTop = keep ? ls : 0; pp.scrollTop = keep ? ps : 0;
    C.changed = false;
  };
  C.isOpen = () => !!el();
  C.open = pid => {
    if (pid && C.pages()[pid]) { V.page = pid; V.cat = C.pages()[pid].cat; }
    if (G.wiki) G.wiki.close();
    if (!el()) {
      const w = document.createElement('div'); w.id = 'clog';
      w.innerHTML = `<div class="cl-box" role="dialog" aria-label="Collection log"><div class="cl-head"><button class="cl-back" title="Back to the list">◀</button><b>🏆 Collection log</b><button class="cl-x" title="Close (Esc)">✕</button></div>
        <div class="cl-total"></div><div class="cl-tabs"></div><div class="cl-main"><div class="cl-list"></div><div class="cl-page"></div></div></div>`;
      document.body.appendChild(w);
      w.addEventListener('pointerdown', () => { V.down = true; });
      w.addEventListener('scroll', () => { V.touched = performance.now(); }, true);
      w.onclick = e => {
        if (e.target === w || e.target.closest('.cl-x')) { C.close(); return; }
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.cat) { V.cat = b.dataset.cat; V.page = null; draw(); }
        else if (b.dataset.page) { V.page = b.dataset.page; const s = w.querySelector('.cl-list').scrollTop; draw(); w.querySelector('.cl-list').scrollTop = s; }
        else if (b.classList.contains('cl-back')) { V.page = null; draw(true); }
      };
    }
    draw();
  };
  C.close = () => { const w = el(); if (!w) return; w.remove(); V.down = false; C.unseen.clear(); C.badge(); };
  // live counts while it is open, but never in the middle of a tap or a scroll
  setInterval(() => { if (C.changed && C.isOpen() && !V.down && performance.now() - (V.touched || 0) > 1500) draw(true); }, 1000);
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { V.down = false; V.touched = performance.now(); });

  // new entries: a banner you can tap to see the page
  C.toast = (pid, id) => {
    let box = document.getElementById('cltoasts');
    if (!box) { box = document.createElement('div'); box.id = 'cltoasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const b = document.createElement('button');
    b.innerHTML = `${img(id)}<span><small>New collection log entry</small><b>${esc(G.ITEMS[id].name)}</b></span>`;
    b.onclick = () => { b.remove(); C.open(pid); };
    box.appendChild(b); while (box.childNodes.length > 3) box.firstChild.remove();
    setTimeout(() => b.remove(), 5000);
  };
  C.freshHtml = since => { const n = C.fresh.slice(since); return n.length ? `<div class="sect">New collection log entries</div><div class="gains">${n.map(([, id]) => `<span class="gi">${img(id)}${esc(G.ITEMS[id].name)}</span>`).join('')}</div>` : ''; };

  // the 🏆 button beside the map and wiki buttons, and the C key
  const btn = document.createElement('button');
  btn.id = 'openclog'; btn.title = 'Collection log (C)'; btn.innerHTML = '🏆<i class="hidden"></i>';
  btn.onclick = () => C.isOpen() ? C.close() : C.open();
  C.badge = () => { const i = btn.querySelector('i'); i.textContent = C.unseen.size; i.classList.toggle('hidden', !C.unseen.size); };
  const mw = document.getElementById('miniwrap'); if (mw) mw.appendChild(btn);
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'Escape' && C.isOpen()) C.close();
    else if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && !(G.map && G.map.open)) C.isOpen() ? C.close() : C.open();
  });
})();
