'use strict';
// Loadout windows: the strip in the bank (load, save, edit), the list in the equipment panel (loads from
// what you carry), and the dropdown in the automation panel. The rules are in loadouts.js.
(function () {
  const G = window.G, U = G.ui, L = G.loadouts, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const icon = id => `<img src="${G.R.icon(id).url}" alt="">`;
  let ed = null;   // the open editor: { id (0 = a new one), name, icon, icons, ask }

  const button = (act, label, v = '', more = '') => `<button data-ld="${act}" data-v="${v}" ${more}>${label}</button>`;
  const atBank = () => U.mode === 'bank';
  const about = lo => {
    const worn = Object.values(lo.equip).map(id => G.ITEMS[id].name), n = lo.inv.filter(Boolean).length;
    return `${lo.name}: ${worn.length ? worn.join(', ') : 'nothing worn'}. ${n} of 28 inventory spaces used.`;
  };
  const note = () => {
    const r = L.last; if (!r) return '';
    const link = (id, label) => button('wiki', icon(id) + esc(label), id, `class="ld-link" title="Open the wiki page"`);
    return `<div class="ld-note ${!r.ok ? 'bad' : r.short.length || r.blocked.length || r.notes.length ? 'part' : ''}"><div class="ld-say"><span>${esc(L.head(r))}</span>${button('shut', '✕', '', 'aria-label="Close this message"')}</div>
      ${r.short.length ? `<div class="ld-row"><b>Short of</b>${r.short.map(x => link(x[0], L.itemText(x))).join('')}</div>` : ''}
      ${r.blocked.length ? `<div class="ld-row"><b>Not worn</b>${r.blocked.map(([id, why]) => `${link(id, G.ITEMS[id].name)}<small>${esc(why)}</small>`).join('')}</div>` : ''}
      ${r.notes.map(t => `<small>${esc(t)}</small>`).join('')}</div>`;
  };
  const cards = edit => L.list().map(lo => `<div class="ld">${button('use', `${icon(lo.icon)}<span>${esc(lo.name)}</span>`, lo.id, `class="ld-use" title="${esc(about(lo))}"`)}${edit ? button('edit', '✎', lo.id, `aria-label="Edit ${esc(lo.name)}"`) : ''}</div>`).join('');

  // ------------------------------------------------------------ the editor
  const iconsFor = lo => {   // what you wear and carry first, then what the loadout holds, then the bank
    const p = G.player, ids = [lo && lo.icon, ...Object.values(p.equip), ...p.inv.map(x => x && x.id)];
    if (lo) ids.push(...Object.values(lo.equip), ...lo.inv.map(x => x && x.id));
    ids.push(...Object.keys(p.bank), 'bronze_sword');
    return [...new Set(ids.filter(id => id && id !== 'coins' && G.ITEMS[id]).map(G.unnote))];
  };
  const open = lo => { const icons = iconsFor(lo); ed = { id: lo ? lo.id : 0, name: lo ? lo.name : `Loadout ${L.list().length + 1}`, icon: icons[0], icons, ask: false }; };
  const editor = () => {
    const i = L.list().findIndex(x => x.id === ed.id), uses = ed.id ? L.queued(ed.id) : 0;
    return `<div class="ld-edit"><div class="ld-row"><label for="ld-name">Name</label><input id="ld-name" maxlength="${L.NAME}" autocomplete="off">${button('done', ed.id ? 'Save changes' : 'Save loadout', '', 'class="go"')}${button('cancel', 'Cancel')}</div>
      <div class="ld-icons" role="group" aria-label="Icon">${ed.icons.map(id => button('icon', icon(id), id, `title="${esc(G.ITEMS[id].name)}" aria-label="${esc(G.ITEMS[id].name)}"`)).join('')}</div>
      ${!ed.id ? '<small>Keeps what you wear, your arrows, your inventory, combat style, spell and active prayers.</small>'
        : ed.ask ? `<div class="ld-row ld-ask"><span>Delete “${esc(L.get(ed.id).name)}”?${uses ? ` ${uses} autopilot task${uses > 1 ? 's' : ''} would lose it.` : ''} Your items are not touched.</span>${button('delete', 'Delete', '', 'class="stop"')}${button('keep', 'Keep it')}</div>`
        : `<div class="ld-row">${button('over', 'Overwrite with current setup')}${button('left', '◀ Move', '', i > 0 ? '' : 'disabled')}${button('right', 'Move ▶', '', i < L.list().length - 1 ? '' : 'disabled')}${button('ask', 'Delete…', '', 'class="stop"')}<small>Place ${i + 1} of ${L.list().length}</small></div>`}</div>`;
  };
  const dress = el => {   // the name being typed and the chosen icon are kept out of the HTML, so neither redraws the box
    const box = el.querySelector('#ld-name'); if (!box) return;
    box.value = ed.name; box.oninput = () => { ed.name = box.value; };
    box.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') act('done'); };
    mark(el);
  };
  const mark = el => el.querySelectorAll('[data-ld="icon"]').forEach(b => b.classList.toggle('on', b.dataset.v === ed.icon));

  // ------------------------------------------------------------ the bank strip and the equipment panel
  const draw = () => {
    const el = $('#modal-body .loadstrip'); if (!el) return;
    if (ed && ed.id && !L.get(ed.id)) ed = null;
    const n = L.list().length;
    const html = `<div class="ld-head"><b>🎒 Loadouts</b><small>${n} of ${L.MAX}</small><span class="sp"></span>${ed ? '' : button('new', '＋ Save current', '', n >= L.MAX ? 'disabled title="All slots are in use: overwrite or delete one"' : '')}</div>${ed ? editor()
      : n ? `<div class="ld-list">${cards(true)}</div>` : '<small class="ld-none">Save what you wear and carry as a loadout, then tap it here to bank everything and get that setup back.</small>'}${ed ? '' : note()}`;
    if (el._html !== html) { el._html = html; el.innerHTML = html; if (ed) dress(el); }   // only on a change, so taps aren't lost
  };
  const bank = U.renderBank;
  U.renderBank = () => { bank(); draw(); };
  const openBank = U.openBank;
  U.openBank = obj => { ed = null; openBank(obj); };

  U.loadoutPanel = () => {
    const n = L.list().length;
    return `<div class="sect">Loadouts <small>(${n})</small></div><div class="loadstrip">${n ? `${note()}<div class="ld-list">${cards(false)}</div>` : ''}</div>
      <div class="hint">${!n ? 'Save a loadout in the bank window to see it here.' : atBank() ? 'Tap one to bank what you carry and load it.' : 'Away from a bank, tapping one only swaps in gear you already carry. Save and edit them at a bank.'}</div>`;
  };

  // ------------------------------------------------------------ the automation panel
  const fillPick = () => {
    const sel = $('#a-load'); if (!sel) return;
    const html = `<option value="">None</option>${L.list().map(lo => `<option value="${lo.id}">${esc(lo.name)}</option>`).join('')}`;
    if (sel._html === html) return;
    const v = sel.value; sel._html = html; sel.innerHTML = html; sel.value = L.get(+v) ? v : '';
  };
  const refresh = U.refreshAuto;
  U.refreshAuto = () => { fillPick(); refresh(); };

  // ------------------------------------------------------------ taps
  const act = (a, v) => {
    if (a === 'wiki') return G.wiki.open(v);
    if (a === 'use') L.use(+v, atBank());
    else if (a === 'shut') L.last = null;
    else if (!atBank()) return;
    else if (a === 'new') { L.last = null; open(null); }
    else if (a === 'edit') { L.last = null; open(L.get(+v)); }
    else if (!ed) return;
    else if (a === 'icon') { ed.icon = v; return mark($('#modal-body .loadstrip')); }
    else if (a === 'done') { if (ed.id) L.edit(ed.id, ed.name, ed.icon); else L.add(ed.name, ed.icon); ed = null; }
    else if (a === 'cancel') ed = null;
    else if (a === 'over') { L.overwrite(ed.id); ed = null; }
    else if (a === 'left' || a === 'right') L.move(ed.id, a === 'left' ? -1 : 1);
    else if (a === 'ask' || a === 'keep') ed.ask = a === 'ask';
    else if (a === 'delete') { L.remove(ed.id); ed = null; }
    G.dirty.gear = true; draw(); U.refreshAuto();
  };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ld]'); if (b && !b.disabled) act(b.dataset.ld, b.dataset.v); });
})();
