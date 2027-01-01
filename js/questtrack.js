'use strict';
// ---------------------------------------------------------------------------
// Quest tracker: a small panel at the top of the game view showing the quest
// you're working on, its current and remaining steps, where to go next, a
// picker to change the tracked quest and a toggle for a minimap arrow.
// ---------------------------------------------------------------------------
(function () {
  const U = G.ui, P = () => G.player;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const qt = () => P().qtrack || (P().qtrack = { id: null, arrow: true, min: false, none: false });

  // the tracked quest: the one you picked, or (until you pick "none") the first quest you've started
  G.trackedQuest = () => {
    const t = qt();
    let q = t.id && G.QUEST_BY_ID[t.id];
    if (q && G.questState(q.id) === 'done') { q = null; t.id = null; }
    if (!q && !t.none) { q = G.QUESTS.find(x => G.questState(x.id) === 'active') || null; if (q) t.id = q.id; }
    return q || null;
  };
  G.trackQuest = id => {
    const t = qt();
    t.id = id && G.QUEST_BY_ID[id] ? id : null; t.none = !t.id;
    if (t.id) t.min = false;
    U._qtHead = null; G.dirty.quests = true;
  };

  // where the next objective is: { x, y, label, verb }
  const npcAt = (gid, verb) => {
    const g = G.QUEST_GIVERS[gid], o = g.obj;
    return o ? { x: o.x, y: o.y, label: `${g.name}, ${g.town}`, verb } : null;
  };
  G.questTarget = q => {
    const p = P(), st = G.questState(q.id);
    if (st === 'done') return null;
    if (st === 'new') return npcAt(q.giver, 'Start the quest with');
    const step = G.questStep(q);
    if (!step) return npcAt(q.giver, 'Claim your reward from');
    if (step.type === 'visit') {
      const tw = G.TOWNS.find(t => t.name === step.town);
      return tw ? { x: tw.spawn.x, y: tw.spawn.y, label: tw.name, verb: 'Travel to' } : null;
    }
    if (step.type === 'kill') {
      const md = G.MONSTERS[step.mon];
      let best = null, bd = Infinity;
      for (const m of G.monsters) {
        if (m.dead || m.type !== step.mon) continue;
        const d = Math.hypot(m.x - p.x, m.y - p.y); if (d < bd) { bd = d; best = { x: m.x, y: m.y }; }
      }
      if (!best) for (const z of G.SPAWNS) {   // all dead right now: point at the nearest place they live
        if (z.type !== step.mon) continue;
        const x = (z.box[0] + z.box[2]) >> 1, y = (z.box[1] + z.box[3]) >> 1, d = Math.hypot(x - p.x, y - p.y);
        if (d < bd) { bd = d; best = { x, y }; }
      }
      const tw = best && G.townAt ? G.TOWNS.slice().sort((a, b) => Math.hypot(a.cx - best.x, a.cy - best.y) - Math.hypot(b.cx - best.x, b.cy - best.y))[0] : null;
      return best ? Object.assign(best, { label: `${md.boss ? md.name : md.name + 's'}${tw ? ' near ' + tw.name : ''}`, verb: 'Hunt' }) : null;
    }
    const who = step.npc || q.giver;
    if (step.type === 'give') {
      const ready = Object.entries(step.items).every(([id, n]) => G.invCount(id) >= n);
      return npcAt(who, ready ? 'Hand the items to' : 'Then bring them to');
    }
    return npcAt(who, 'Speak to');
  };

  const DIRS = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
  const dirTo = (x, y) => {
    const p = P(), dx = x - p.x, dy = y - p.y, d = Math.round(Math.hypot(dx, dy));
    if (d <= 2) return 'right here';
    return `${d} tiles ${DIRS[((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8]}`;
  };
  const progress = (q, step) => {
    if (step.type === 'kill') return ` <b>(${(P().quests[q.id].n || 0)}/${step.n})</b>`;
    if (step.type === 'give') return ' ' + Object.entries(step.items).map(([id, n]) => { const h = Math.min(n, G.invCount(id) + (P().bank[id] || 0)); return `<b class="${h >= n ? 'ok' : ''}">${h}/${n}</b>`; }).join(' ');
    return '';
  };

  // ------------------------------------------------------------ the panel
  const build = () => {
    const el = document.createElement('div'); el.id = 'qtrack';
    el.innerHTML = `<div class="qt-head"><span class="qt-ic">📜</span><select id="qt-sel" title="Choose the quest to track"></select>
      <label class="qt-arrow" title="Show an arrow on the minimap pointing to your next objective"><input type="checkbox" id="qt-arrow">🧭</label>
      <button id="qt-min" title="Hide the steps">–</button></div><div class="qt-body"></div>`;
    $('#viewport').appendChild(el);
    $('#qt-sel').onchange = e => G.trackQuest(e.target.value);
    $('#qt-arrow').onchange = e => { qt().arrow = e.target.checked; };
    $('#qt-min').onclick = () => { qt().min = !qt().min; U._qtBody = null; };
    el.addEventListener('mousedown', e => e.stopPropagation());
    el.addEventListener('keydown', e => e.stopPropagation());
  };

  U.renderQTrack = () => {
    if (!$('#qtrack')) build();
    const t = qt(), q = G.trackedQuest();
    // header: the picker (only rebuilt when the list changes, so an open dropdown isn't disturbed)
    const opts = G.QUESTS.filter(x => G.questState(x.id) === 'active' || G.canStartQuest(x));
    const head = `<option value="">${opts.length ? '— No quest tracked —' : '— No quests available —'}</option>` +
      opts.map(x => `<option value="${x.id}" ${q === x ? 'selected' : ''}>${G.questState(x.id) === 'active' ? '▶ ' : '! '}${esc(x.name)}</option>`).join('');
    if (U._qtHead !== head) { U._qtHead = head; $('#qt-sel').innerHTML = head; $('#qt-sel').value = q ? q.id : ''; }
    const ar = $('#qt-arrow'); if (ar.checked !== !!t.arrow) ar.checked = !!t.arrow;
    $('#qtrack').classList.toggle('none', !q);
    $('#qt-min').textContent = t.min ? '+' : '–'; $('#qt-min').title = t.min ? 'Show the steps' : 'Hide the steps';

    let body = '';
    if (q) {
      const st = G.questState(q.id), tg = G.questTarget(q);
      const where = tg ? `<div class="qt-where">📍 ${esc(tg.verb)} <b>${esc(tg.label)}</b> <span>· ${dirTo(tg.x, tg.y)}</span></div>` : '';
      if (t.min) body = where;
      else if (st === 'new') {
        const g = G.QUEST_GIVERS[q.giver];
        body = `<div class="qt-now">▶ Talk to ${esc(g.name)} in ${esc(g.town)} to start this quest.</div>` +
          q.steps.map(s => `<div class="qt-next">${esc(s.text)}</div>`).join('') + where;
      } else {
        const at = P().quests[q.id].s, step = G.questStep(q);
        body = q.steps.map((s, i) => i < at ? `<div class="qt-did">✔ ${esc(s.text)}</div>`
          : i === at ? `<div class="qt-now">▶ ${esc(s.text)}${progress(q, s)}</div>` : `<div class="qt-next">${esc(s.text)}</div>`).join('');
        const g = G.QUEST_GIVERS[q.giver];
        body += `<div class="${step ? 'qt-next' : 'qt-now'}">${step ? '' : '▶ '}Return to ${esc(g.name)} for your reward.</div>` + where;
      }
    }
    if (U._qtBody !== body) { U._qtBody = body; $('#qtrack .qt-body').innerHTML = body; }
  };

  // refresh a few times a second (distance and kill counts change as you play)
  let last = 0;
  const loop = now => {
    if (G.player && now - last > 200) { last = now; try { U.renderQTrack(); } catch (e) { console.error(e); } }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // ------------------------------------------------------------ minimap arrow (called by the renderer)
  G.drawQuestArrow = (c, ox, oy, vw, vh, S) => {
    let tg = G.tutorialTarget && G.tutorialTarget();   // the tutorial comes first while it runs
    if (!tg) {
      const t = G.player && G.player.qtrack; if (!t || !t.arrow) return;
      const q = G.trackedQuest(); if (!q) return;
      tg = G.questTarget(q); if (!tg) return;
    }
    const W = vw * S, H = vh * S, pulse = (Math.sin(performance.now() / 180) + 1) / 2;
    const tx = (tg.x - ox + 0.5) * S, ty = (tg.y - oy + 0.5) * S;
    c.save();
    c.lineJoin = 'round';
    if (tx >= 4 && ty >= 4 && tx <= W - 4 && ty <= H - 4) {
      // on the minimap: a pulsing ring with a little arrow bobbing above it
      c.strokeStyle = '#000'; c.lineWidth = 4; c.beginPath(); c.arc(tx, ty, 4 + pulse * 3, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#ffd23a'; c.lineWidth = 2; c.stroke();
      const by = ty - 9 - pulse * 3;
      c.beginPath(); c.moveTo(tx, by + 6); c.lineTo(tx - 5, by - 2); c.lineTo(tx + 5, by - 2); c.closePath();
      c.fillStyle = '#ffd23a'; c.strokeStyle = '#000'; c.lineWidth = 2; c.stroke(); c.fill();
    } else {
      // off the minimap: an arrow on the edge, pointing the way
      const px = (G.player.x - ox + 0.5) * S, py = (G.player.y - oy + 0.5) * S, a = Math.atan2(ty - py, tx - px);
      const m = 10, k = Math.min(Math.abs((Math.cos(a) > 0 ? W - m - px : px - m) / (Math.cos(a) || 1e-9)), Math.abs((Math.sin(a) > 0 ? H - m - py : py - m) / (Math.sin(a) || 1e-9)));
      const ex = px + Math.cos(a) * k, ey = py + Math.sin(a) * k;
      c.translate(ex, ey); c.rotate(a);
      const s = 1 + pulse * 0.15;
      c.beginPath(); c.moveTo(9 * s, 0); c.lineTo(-6 * s, -7 * s); c.lineTo(-2 * s, 0); c.lineTo(-6 * s, 7 * s); c.closePath();
      c.fillStyle = '#ffd23a'; c.strokeStyle = '#000'; c.lineWidth = 2; c.stroke(); c.fill();
    }
    c.restore();
  };
})();
