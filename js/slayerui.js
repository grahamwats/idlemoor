'use strict';
// The slayer master's window: a Task tab (choose one of three, or see the one in hand) and a
// Rewards tab (spend points), plus the slayer lines in the combat panel. The rules are in slayer.js.
(function () {
  const G = window.G, U = G.ui, S = G.slayer, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const fmt = n => Math.floor(n).toLocaleString('en-US');
  const mon = k => G.MONSTERS[k], many = (k, n) => n === 1 ? mon(k).name : G.plural(mon(k).name);
  const V = { at: null, tab: 'task', note: '', bad: false, sure: false, pick: '', html: '' };   // sure: "give up" was tapped once

  const score = () => {
    const s = G.player.slay, left = S.ROW - s.row % S.ROW;
    return `<div class="sl-score"><span>💀 <b>${fmt(s.pts)}</b> slayer points</span><span>🔥 <b>${fmt(s.row)}</b> in a row</span><small>${left === 1 ? 'The next task pays a bonus' : `Bonus in ${left} tasks`}</small></div>`;
  };
  const row = (title, text, btn, off) => `<div class="route ${off ? 'locked' : ''}"><div class="rd"><b>${title}</b><small>${text}</small></div>${btn}</div>`;
  const button = (act, label, off, v = '') => `<button data-sl="${act}" data-v="${v}" ${off ? 'disabled' : ''}>${label}</button>`;
  const progress = t => `Kill ${t.left} more ${esc(many(t.type, t.left))} (${t.total - t.left}/${t.total})`;

  // ------------------------------------------------------------ the combat panel
  U.slayerPanel = () => {
    const t = S.task();
    return `<div class="sect">Slayer task</div>${score()}<div class="hint">${t ? `${progress(t)}. Pays ${S.pay(t.type, t.size)} points.` : 'No task. Visit a slayer master to choose one.'}</div>`;
  };

  // ------------------------------------------------------------ the window
  const taskTab = () => {
    const t = S.task(), no = S.refusal(V.at), list = S.LISTS[S.listFor(V.at)];
    if (t) return `<div class="routes">${row(progress(t), `Level ${mon(t.type).lvl} · pays ${S.pay(t.type, t.size)} points${t.isle ? ' · double Slayer XP' : ''}`, '')}</div>
      <div class="hint">Finish it, then come back for another. The Rewards tab can extend or cancel it.</div>
      <div class="sl-foot">${button('giveup', V.sure ? 'Tap again to give up' : 'Give up task')}<small>Free, but your row goes back to 0.</small></div>`;
    return `${no ? `<div class="hint">${esc(no)}</div>` : ''}<div class="routes">${S.offers(V.at).map(o => row(`${S.SIZES[o.size].name}: ${o.n} ${esc(many(o.type, o.n))}`,
      `Level ${mon(o.type).lvl} · ${S.pay(o.type, o.size)} points${list.xp2 ? ' · double Slayer XP' : ''}`, button('take', 'Take', false, o.size))).join('')}</div>
      <div class="hint">Every tenth task in a row also pays half of what the last ten paid. Masters in harder lands pay more.</div>
      ${S.has('boss') && G.player.slay.bossOn && !S.offers(V.at).some(o => o.size === 'boss') ? '<div class="hint">No boss in this land suits your combat level yet.</div>' : ''}`;
  };
  const rewardsTab = () => {
    const s = G.player.slay, t = S.task(), C = S.COST, can = c => s.pts >= c, full = s.block.length >= S.MAX_BLOCK;
    const list = S.blockable(S.listFor(V.at)); if (!list.includes(V.pick)) V.pick = t && list.includes(t.type) ? t.type : list[0] || '';
    const perk = (k, title, text, on) => row(title, text, !S.has(k) ? button('unlock', `${C[k]} pts`, !can(C[k]), k) : on === undefined ? '<em>Unlocked</em>' : button('toggle', on ? 'On' : 'Off', false, k), !S.has(k) && !can(C[k]));
    return `<div class="sect">Your task</div><div class="routes">
      ${row('Cancel task', t ? 'Your row of finished tasks keeps going.' : 'You have no task.', button('cancel', `${C.cancel} pts`, !t || !can(C.cancel)), !t || !can(C.cancel))}
      ${row('Extend task', !t ? 'You have no task.' : t.ext ? 'This task has been extended already.' : `${S.more(t)} more kills for more Slayer XP. It pays the same points. Once per task.`, button('extend', `${C.extend} pts`, !t || t.ext || !can(C.extend)), !t || t.ext || !can(C.extend))}</div>
      <div class="sect">Blocked monsters (${s.block.length}/${S.MAX_BLOCK})</div><div class="routes">
      ${s.block.map(k => row(esc(mon(k).name), `Level ${mon(k).lvl} · never offered`, button('unblock', 'Unblock', false, k))).join('')}
      ${full ? '' : `<div class="route"><select id="sl-pick" aria-label="Monster to block">${list.map(k => `<option value="${k}" ${k === V.pick ? 'selected' : ''}>${esc(mon(k).name)} (level ${mon(k).lvl})</option>`).join('')}</select>${button('block', `Block: ${C.block} pts`, !can(C.block) || list.length <= 3)}</div>`}</div>
      <div class="hint">${list.length <= 3 && !full ? 'Nothing to block yet: this master has only three monsters for your level. ' : ''}Lists what this master can offer you now. Unblocking is free, but the points are not returned.</div>
      <div class="sect">Permanent unlocks</div><div class="routes">
      ${perk('drops', 'Keen eye', 'The monster you are assigned drops its uncertain loot 10% more often.')}
      ${perk('boss', 'Boss tasks', 'Masters may offer a boss as a fourth choice: a few kills for triple points. The autopilot never picks one.', s.bossOn)}
      ${perk('hood', 'Duskwatch hood', 'A hunter\'s hood shown over your headgear. Looks only.', s.hoodOn)}</div>
      <canvas id="sl-hood" width="96" height="104" aria-label="The Duskwatch hood"></canvas>`;
  };
  const drawHood = () => {
    const c = $('#sl-hood'), ctx = c && c.getContext && c.getContext('2d'); if (!ctx || !G.R.drawHuman) return;
    ctx.scale(2.4, 2.4);
    G.R.drawHuman(ctx, 20, 40, { dir: 'down', now: 0, skin: '#e0b48c', hair: '#5a3418', body: '#3f6fa8', legs: '#5a4632', belt: '#4a3420', cowl: S.COWL, swing: 0 });
  };
  U.renderSlayer = () => {
    const b = $('#modal-body');
    const html = `<div class="banktabs">${[['task', '💀 Task'], ['rewards', '🏅 Rewards']].map(([k, n]) => `<button data-sl="tab" data-v="${k}" class="${V.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${score()}${V.note ? `<div class="sl-note ${V.bad ? 'bad' : ''}" role="status">${esc(V.note)}</div>` : ''}${V.tab === 'task' ? taskTab() : rewardsTab()}`;
    if (html === V.html) return;
    const top = b.scrollTop; V.html = b.innerHTML = html; b.scrollTop = top;
    b.onclick = click; b.onchange = e => { if (e.target.id === 'sl-pick') V.pick = e.target.value; };
    drawHood();
  };
  const click = e => {
    if (U.mode !== 'slayer') return;
    const b = e.target.closest('button[data-sl]'); if (!b) return;
    const act = b.dataset.sl, v = b.dataset.v, s = G.player.slay, sure = V.sure;
    V.note = ''; V.bad = V.sure = false;
    const did = (why, done) => { V.note = why || done; V.bad = !!why; if (why) $('#modal-body').scrollTop = 0; };   // the reason is at the top
    if (act === 'tab') { V.tab = v; $('#modal-body').scrollTop = 0; }
    else if (act === 'take') { if (S.take(V.at, v)) V.note = 'Task taken. Good hunting!'; }
    else if (act === 'giveup') { if (sure) did(S.giveUp(), 'Task given up. Your row starts again.'); else V.sure = true; }
    else if (act === 'cancel') did(S.cancel(), 'Task cancelled. Your row keeps going.');
    else if (act === 'extend') did(S.extend(), 'Task extended.');
    else if (act === 'block') { const k = V.pick; did(S.block(k), k && `${mon(k).name} will not be offered again.`); }
    else if (act === 'unblock') { S.unblock(v); V.note = `${mon(v).name} can be offered again.`; }
    else if (act === 'unlock') did(S.unlock(v), 'Unlocked for good.');
    else if (act === 'toggle') s[v + 'On'] = !s[v + 'On'];
    G.dirty.gear = true; U.renderSlayer();
  };
  U.openSlayer = obj => {
    U.mode = 'slayer'; Object.assign(V, { at: obj, tab: 'task', note: '', bad: false, sure: false, html: '' });
    U.openModal(G.slayerName(obj), obj); U.renderSlayer();
  };
  // kills while the window is open show up in it too
  const gear = U.renderGear;
  U.renderGear = () => { gear(); if (U.mode === 'slayer') U.renderSlayer(); };
})();
