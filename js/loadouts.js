'use strict';
// ---------------------------------------------------------------------------
// Loadouts: up to ten setups the player saves and names. Each holds what is worn, the arrows, the
// pack with its amounts, the combat style, the chosen spell and the active prayers.
//  - At a bank: everything carried and worn goes in, then the saved setup comes out.
//  - Anywhere else: only what is worn or in the pack is used, and nothing leaves the player.
// Either way the whole change is worked out on copies first, so it happens in full or not at all.
// The windows are in loadoutui.js. Loaded after bankplus.js (banknotes) and lore.js (gizmos).
// ---------------------------------------------------------------------------
(function () {
  const G = window.G;
  const SLOTS = ['weapon', 'shield', 'head', 'body', 'legs', 'cape', 'neck', 'hands', 'feet', 'ring', 'ammo'];
  const STYLES = ['accurate', 'aggressive', 'defensive'];
  const L = G.loadouts = { MAX: 10, NAME: 24, last: null };   // last: how the latest loading went, for the windows
  const mine = () => G.player.loadouts;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const item = id => typeof id === 'string' && has(G.ITEMS, id) && id !== 'coins' ? G.ITEMS[id] : null;
  const whole = n => Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  const cleanName = (s, or) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, L.NAME).trim() || or;
  const stays = id => !!(G.ITEMS[id].gizmo || G.ITEMS[id].courier);   // banking never puts these away (lore.js)
  const two = id => !!(id && G.ITEMS[id].twoHanded);

  // ------------------------------------------------------------ the saved list
  L.empty = () => { L.last = null; return { next: 1, list: [] }; };   // ids are never used twice, so a queued task can't end up with another loadout
  L.load = s => {   // from a save: anything broken, or no longer in the game, is left out
    const o = L.empty(); if (!s || !Array.isArray(s.list)) return o;
    for (const x of s.list) {
      if (!x || typeof x !== 'object' || o.list.length >= L.MAX) continue;
      const id = whole(x.id), e = x.equip || {}, lo = { id, name: cleanName(x.name, 'Loadout'), icon: item(x.icon) ? G.unnote(x.icon) : 'bronze_sword', equip: {}, ammoQty: 0, inv: new Array(28).fill(null) };
      if (!id || o.list.some(y => y.id === id)) continue;
      for (const k of SLOTS) if (item(e[k]) && G.ITEMS[e[k]].slot === k) lo.equip[k] = e[k];
      if (two(lo.equip.weapon)) delete lo.equip.shield;
      if (lo.equip.ammo) { lo.ammoQty = whole(x.ammoQty); if (!lo.ammoQty) delete lo.equip.ammo; }
      (Array.isArray(x.inv) ? x.inv : []).slice(0, 28).forEach((y, i) => { const q = y && item(y.id) ? whole(y.qty) : 0; if (q) lo.inv[i] = { id: y.id, qty: G.ITEMS[y.id].stack ? q : 1 }; });
      lo.style = STYLES.includes(x.style) ? x.style : 'accurate';
      lo.spell = typeof x.spell === 'string' && has(G.SPELL_BY_ID, x.spell) ? x.spell : 'auto';
      lo.prayers = (Array.isArray(x.prayers) ? x.prayers : []).filter((p, i, a) => typeof p === 'string' && has(G.PRAYER_BY_ID, p) && a.indexOf(p) === i);
      o.list.push(lo); o.next = Math.max(o.next, id + 1);
    }
    o.next = Math.max(o.next, whole(s.next));
    return o;
  };
  L.list = () => mine().list;
  L.get = id => mine().list.find(x => x.id === id) || null;
  const capture = () => {
    const p = G.player, equip = {};
    for (const k of SLOTS) if (p.equip[k]) equip[k] = p.equip[k];
    return { equip, ammoQty: p.equip.ammo ? p.ammoQty : 0, inv: p.inv.map(x => x ? { id: x.id, qty: x.qty } : null), style: p.style, spell: p.spell || 'auto', prayers: p.prayers.slice() };
  };
  L.add = (name, icon) => {
    const m = mine(); if (m.list.length >= L.MAX) { G.msg(`All ${L.MAX} loadout slots are in use. Overwrite or delete one first.`, 'bad'); return null; }
    const lo = Object.assign({ id: m.next++, name: cleanName(name, `Loadout ${m.list.length + 1}`), icon: item(icon) ? G.unnote(icon) : 'bronze_sword' }, capture());
    m.list.push(lo); G.msg(`Loadout “${lo.name}” saved.`); return lo;
  };
  L.edit = (id, name, icon) => { const lo = L.get(id); if (!lo) return; lo.name = cleanName(name, lo.name); if (item(icon)) lo.icon = G.unnote(icon); };
  L.overwrite = id => { const lo = L.get(id); if (!lo) return; Object.assign(lo, capture()); G.msg(`Loadout “${lo.name}” now holds your current setup.`); };
  L.move = (id, by) => { const a = mine().list, i = a.findIndex(x => x.id === id), j = i + by; if (i >= 0 && j >= 0 && j < a.length) [a[i], a[j]] = [a[j], a[i]]; };
  L.remove = id => { const a = mine().list, i = a.findIndex(x => x.id === id); if (i >= 0) { G.msg(`Loadout “${a[i].name}” deleted.`); a.splice(i, 1); } };
  L.queued = id => { const B = G.bot; return B.queue.filter(t => t.loadout === id).length + (B.active && B.prep === id && B.qi < 0 ? 1 : 0); };

  // ------------------------------------------------------------ working out the change (nothing is moved here)
  // Both give { equip, ammoQty, inv, bank?, short: {id: n}, blocked: [[id, why]] }, or { why } when it can't be done.
  const lacks = (r, id, n) => { if (n > 0) r.short[id] = (r.short[id] || 0) + n; };

  const planBank = lo => {
    const p = G.player, r = { equip: {}, ammoQty: 0, inv: new Array(28).fill(null), bank: {}, short: {}, blocked: [] }, pool = r.bank, kept = {};
    const add = (o, id, n) => { if (n > 0) o[id] = (o[id] || 0) + n; };
    const take = (o, id, n) => { const k = Math.min(n, o[id] || 0); if (k) o[id] -= k; return k; };
    for (const id in p.bank) add(pool, id, p.bank[id]);
    for (const k in G.boxes()) for (const id in p.boxes[k]) add(pool, id, p.boxes[k][id]);   // banking empties the boxes too
    for (const x of p.inv) if (x) { if (stays(x.id)) add(kept, x.id, x.qty); else add(pool, G.unnote(x.id), x.qty); }
    for (const k of SLOTS) if (p.equip[k]) add(pool, p.equip[k], k === 'ammo' ? p.ammoQty : 1);
    for (const k of SLOTS) {
      const id = lo.equip[k]; r.equip[k] = null; if (!id) continue;
      const want = k === 'ammo' ? lo.ammoQty : 1, err = G.canEquip(G.ITEMS[id]);
      if (err) { r.blocked.push([id, err]); continue; }
      const n = take(pool, id, want); lacks(r, id, want - n);
      if (n) { r.equip[k] = id; if (k === 'ammo') r.ammoQty = n; }
    }
    lo.inv.forEach((x, i) => {
      if (!x) return;
      const id = G.unnote(x.id), n = take(kept, x.id, x.qty), got = n + take(pool, id, x.qty - n);
      if (got) r.inv[i] = { id: x.id, qty: got };
      if (!p.toolbelt.includes(id)) lacks(r, id, x.qty - got);   // a tool on the belt works as if carried
    });
    for (const id in kept) while (kept[id] > 0) {   // what banking never puts away still needs its place
      const s = G.ITEMS[id].stack ? r.inv.find(x => x && x.id === id) : null, i = r.inv.indexOf(null), q = G.ITEMS[id].stack ? kept[id] : 1;
      if (s) s.qty += q; else if (i >= 0) r.inv[i] = { id, qty: q };
      else return { why: `your ${G.ITEMS[id].name} always stays with you, and this loadout fills every inventory space` };
      kept[id] -= q;
    }
    return r;
  };

  const planCarried = lo => {
    const p = G.player, r = { equip: Object.assign({}, p.equip), ammoQty: p.ammoQty, inv: p.inv.map(x => x ? { id: x.id, qty: x.qty } : null), short: {}, blocked: [] }, off = [];
    const count = id => r.inv.reduce((a, x) => a + (x && x.id === id ? x.qty : 0), 0);
    const take = (id, n) => r.inv.forEach((x, i) => { if (!x || x.id !== id || n <= 0) return; const k = Math.min(n, x.qty); x.qty -= k; n -= k; if (!x.qty) r.inv[i] = null; });
    const strip = k => { if (r.equip[k]) off.push([r.equip[k], k === 'ammo' ? r.ammoQty : 1]); r.equip[k] = null; if (k === 'ammo') r.ammoQty = 0; };
    const savedInv = id => lo.inv.reduce((a, x) => a + (x && x.id === id ? x.qty : 0), 0);
    for (const k of SLOTS) {
      const id = lo.equip[k];
      if (!id) { strip(k); continue; }
      const on = r.equip[k] === id, err = on ? null : G.canEquip(G.ITEMS[id]);
      if (k === 'ammo') {
        const worn = on ? r.ammoQty : 0, all = worn + count(id);
        if (all && err) { r.blocked.push([id, err]); continue; }
        lacks(r, id, lo.ammoQty - all); if (!all) continue;
        const n = all <= lo.ammoQty ? all : Math.max(lo.ammoQty, all - savedInv(id));   // spare arrows stay where they shoot from
        if (!on) strip(k);
        if (n > worn) take(id, n - worn); else if (n < worn) off.push([id, worn - n]);
        r.equip[k] = id; r.ammoQty = n;
      } else if (!on) {   // what can't be swapped stays on
        if (!count(id)) lacks(r, id, 1);
        else if (err) r.blocked.push([id, err]);
        else { take(id, 1); strip(k); r.equip[k] = id; }
      }
    }
    if (two(r.equip.weapon) && r.equip.shield) strip(r.equip.weapon === lo.equip.weapon ? 'shield' : 'weapon');
    let over = 0;
    for (const [id, n] of off) {
      const s = G.ITEMS[id].stack ? r.inv.find(x => x && x.id === id) : null, i = r.inv.indexOf(null);
      if (s) s.qty += n; else if (i >= 0) r.inv[i] = { id, qty: n }; else over++;
    }
    if (over) return { why: `you need ${over} more free inventory space${over > 1 ? 's' : ''} for what you would take off` };
    const want = {}; for (const x of lo.inv) if (x) want[x.id] = (want[x.id] || 0) + x.qty;
    for (const id in want) if (!p.toolbelt.includes(id)) lacks(r, G.unnote(id), want[id] - count(id));   // a banknote is not the item: only a bank can change it back
    return r;
  };

  // ------------------------------------------------------------ loading one
  L.use = (id, atBank) => {
    const lo = L.get(id), p = G.player; if (!lo) return null;
    const r = (atBank ? planBank : planCarried)(lo), res = L.last = { ok: !r.why, name: lo.name, atBank: !!atBank, why: r.why || '', short: [], blocked: [], notes: [] };
    if (res.ok) {
      r.inv.forEach((x, i) => { p.inv[i] = x; });
      for (const k of SLOTS) p.equip[k] = r.equip[k];
      p.ammoQty = r.ammoQty;
      if (atBank) {
        for (const k of Object.keys(r.bank)) { if (r.bank[k] > 0) p.bank[k] = r.bank[k]; else delete p.bank[k]; }   // in place: the bank can be sorted by the order things went in
        p.boxes = { wood: {}, ore: {} };
      }
      res.short = Object.entries(r.short); res.blocked = r.blocked;
      p.style = lo.style;
      const sp = G.SPELL_BY_ID[lo.spell], low = sp && G.lvl('magic') < sp.lvl;
      p.spell = low ? 'auto' : lo.spell;
      if (low) res.notes.push(`${sp.name} needs Magic level ${sp.lvl}.`);
      p.prayers = [];
      for (const k of lo.prayers) {
        const pr = G.PRAYER_BY_ID[k];
        if (G.lvl('prayer') < pr.lvl) res.notes.push(`${pr.name} needs Prayer level ${pr.lvl}.`);
        else if (p.prayer >= 1) p.prayers.push(k);
      }
      if (lo.prayers.length && p.prayer < 1) res.notes.push('You have no prayer points, so your prayers are off.');
      for (const d of ['inv', 'gear', 'prayer', 'magic']) G.dirty[d] = true;
      if (atBank) G.dirty.bank = true;
    }
    G.msg(L.text(res), res.ok ? '' : 'bad');
    return res;
  };
  L.head = r => r.ok ? `Loadout “${r.name}” loaded${r.short.length || r.blocked.length ? ', but not all of it' : ''}.` : `“${r.name}” was not loaded: ${r.why}. Nothing was moved.`;
  L.itemText = ([id, n]) => `${n > 1 ? n.toLocaleString('en-US') + ' × ' : ''}${G.ITEMS[id].name}`;
  L.text = r => [L.head(r), r.short.length && `Short of: ${r.short.map(L.itemText).join(', ')}.`, r.blocked.length && `Not worn: ${r.blocked.map(([id, why]) => `${G.ITEMS[id].name} (${why.replace(/\.$/, '')})`).join(', ')}.`, ...r.notes].filter(Boolean).join(' ');

  // ------------------------------------------------------------ the autopilot: bot.js calls this while B.prep is set, before the task itself
  L.botTick = () => {
    const B = G.bot, lo = L.get(B.prep);
    if (!lo) { B.prep = 0; return B.stop('the loadout for this task was deleted'); }
    if (B._h.busy('bank')) return;
    B._h.goBank(() => {
      if (!B.prep) return;
      const r = L.use(B.prep, true); B.prep = 0;
      if (r && !r.ok) B.stop(`the loadout “${r.name}” can't be loaded: ${r.why}`);
    });
    if (B.status === 'Walking to the bank…') B.status = `Walking to the bank for “${lo.name}”…`;
  };
})();
