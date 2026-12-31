'use strict';
// ---------------------------------------------------------------------------
// The goal planner's window (🎯 button or the G key) and the small tracker that
// stays on screen. The planning itself is in goals.js. Goals can also be pinned
// from the quest journal, a skill's guide and any item's wiki page.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, GL = G.goals, B = G.bot, U = G.ui;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Math.floor(n).toLocaleString();
  const img = id => `<img src="${G.R.icon(id).url}" alt="">`;
  const el = () => document.getElementById('goals');
  const icon = g => g.kind === 'skill' ? `<i>${G.SKILL_INFO[g.id].icon}</i>` : g.kind === 'quest' ? '<i>📜</i>' : img(g.id);
  const s1 = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const working = g => B.active && B.task && B.task.kind === 'goal' && GL.key(B.task.goal) === GL.key(g);
  const pin = (at, big) => at ? `<button class="gl-map" data-x="${Math.round(at.x)}" data-y="${Math.round(at.y)}" title="Show on the map: ${esc(at.label)}">📍${big ? ` ${esc(at.label)}` : ''}</button>` : '';
  const V = { key: null, add: null };   // key: the goal whose plan is shown; add: { kind, q, id, n } while choosing a new goal

  GL.work = g => {
    if (working(g) && !B.paused) { B.stop(); return; }
    if (working(g)) B.resume(); else B.start({ kind: 'goal', goal: { kind: g.kind, id: g.id, n: g.n }, amount: 0, untilLvl: 0 });
    if (U.refreshAuto) U.refreshAuto();
  };
  const botBtn = g => working(g) ? (B.paused ? '▶ Resume the bot' : '■ Stop the bot') : '🤖 Let the bot work on it';
  const showMap = (x, y) => { GL.close(); if (G.wiki) G.wiki.close(); G.map.showAt(+x, +y); };

  // ------------------------------------------------------------ one goal's plan
  const how = r => {
    const s = r.src; if (!s) return 'No known way to get this';
    if (s.type === 'buy') return `Buy at a general store, ${fmt(G.ITEMS[r.id].value)} gp each`;
    if (s.type === 'recipe') return `Make it: ${G.SKILL_INFO[s.r.skill].name} ${s.r.lvl}`;
    if (s.type === 'gather') return `${G.SKILL_INFO[s.skill].name} ${s.lvl}`;
    if (s.type === 'kill') return `Dropped by ${esc(G.plural(G.MONSTERS[s.mon].name))}${s.chance < 1 ? `, about 1 in ${fmt(Math.max(1, Math.round(1 / s.chance)))}` : ''}`;
    if (s.type === 'farm') return `Grow it: Farming ${G.CROPS[s.seed].lvl}`;
    if (s.type === 'quest') return `Reward from ${esc(G.QUEST_BY_ID[s.quest].name)}`;
    if (s.type === 'gem') return 'Found now and then while mining any rock';
    if (s.type === 'outfit') return `Turns up now and then while training ${G.SKILL_INFO[s.skill].name}`;
    if (s.type === 'cape') return 'Finish every quest';
    return `Buy at a trading post, about ${fmt(G.market.guide(r.id))} gp each`;
  };
  const whyText = r => r.why.length ? `for ${esc(r.why.slice(0, 2).join(', '))}${r.why.length > 2 ? ` and ${r.why.length - 2} more` : ''}` : '';
  const row = (ic, title, sub, right, btns, ok) => `<div class="gl-row ${ok ? 'ok' : ''}"><span class="gl-ic">${ic}</span><div class="gl-t"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right ? `<span class="gl-n">${right}</span>` : ''}${btns || ''}</div>`;
  const summary = c => {
    const m = [...c.items.values()].filter(r => r.have < r.need).length;
    return [c.skills.size && s1(c.skills.size, 'level'), c.quests.length && s1(c.quests.length, 'quest'), c.fights.size && s1(c.fights.size, 'fight'), m && s1(m, 'item')].filter(Boolean).join(' · ');
  };
  const planHtml = g => {
    const c = GL.plan(g), pr = GL.progress(g), nx = GL.next(c), cur = GL.current() === g;
    let h = `<div class="gl-top">${icon(g)}<div><h3>${esc(GL.name(g))}</h3><small>${g.done ? '✔ Goal reached' : `${pr.text}${summary(c) ? ` · still needed: ${summary(c)}` : ''}`}</small></div></div>
      <div class="gl-bar"><u style="width:${(g.done ? 100 : pr.f * 100).toFixed(1)}%"></u></div>
      <div class="gl-btns">${g.done ? '' : `<button class="${working(g) && !B.paused ? 'stop' : 'go'}" data-act="bot">${botBtn(g)}</button><button data-act="track" class="${cur ? 'on' : ''}">${cur ? '📌 On the tracker' : '📌 Track this'}</button>`}
        ${g.kind === 'item' ? `<button data-w="${g.id}">📖 Wiki</button>` : ''}<button data-act="del">🗑 Remove</button></div>`;
    if (g.done) return h;
    if (working(g)) h += `<div class="gl-note">🤖 ${esc(B.status)}</div>`;
    else if (B.task && B.task.kind === 'goal' && GL.key(B.task.goal) === GL.key(g) && /^Stopped: /.test(B.status)) h += `<div class="gl-note bad">The bot stopped: ${esc(B.status.slice(9))}</div>`;
    if (nx) h += `<div class="gl-next"><small>Next</small><b>${esc(nx.text)}</b>${pin(nx.at, true)}</div>`;
    if (c.skills.size) h += '<div class="gl-sec">Levels</div>' + [...c.skills.values()].map(r => {
      const i = G.SKILL_INFO[r.skill], left = G.XP_TABLE[r.lvl] - G.player.skills[r.skill], m = GL.advice(r.skill);
      const uses = m && m.recipe ? ` (uses ${Object.entries(m.recipe.inputs).map(([id, q]) => `${fmt(Math.ceil(left / m.xp) * q)} × ${G.ITEMS[id].name}`).join(', ')})` : '';
      return row(i.icon, `${i.name} ${G.lvl(r.skill)} → ${r.lvl}`, [`${fmt(left)} XP to go`, whyText(r), m ? `Try now: ${esc(m.name)}, ${m.mon === 'slayer' ? 'any amount helps' : `about ${fmt(Math.ceil(left / m.xp))} times`}${esc(uses)}` : ''].filter(Boolean).join('<br>'), '', `<button data-guide="${r.skill}" title="Skill guide">📊</button>` + pin(m && m.at));
    }).join('');
    if (c.quests.length || c.qp) h += '<div class="gl-sec">Quests</div>' + (c.qp ? row('⭐', `Quest points ${G.questPoints()} / ${c.qp}`, c.qpShort ? `Any quests count. ${c.qpIdeas.length ? 'You could do: ' + c.qpIdeas.map(id => `<a data-quest="${id}">${esc(G.QUEST_BY_ID[id].name)}</a>`).join(', ') : ''}` : 'The quests below cover this') : '') + c.quests.map(x => {
      const q = G.QUEST_BY_ID[x.id], st = G.questState(x.id), gv = G.QUEST_GIVERS[q.giver], cs = G.questStep(q);
      return row('📜', esc(q.name), `${st === 'new' ? `${q.diff} · start with ${esc(gv.name)} in ${esc(gv.town)}` : cs ? esc(cs.text) : `Return to ${esc(gv.name)} for your reward`}${x.why ? `<br>for ${esc(x.why)}` : ''}`, '', pin(GL.questAt(x.id)));
    }).join('');
    if (c.fights.size) h += '<div class="gl-sec">Fights</div>' + [...c.fights.values()].map(r => {
      const m = G.MONSTERS[r.mon], win = G.fightOdds(m).win;
      return row(m.boss ? '👑' : '⚔️', `${r.est ? 'About ' : ''}${fmt(r.n)} × ${esc(m.name)}`, `Level ${m.lvl} (you are ${G.combatLevel()}) · ${win ? 'you should win' : '<em>looks too strong for your gear and food</em>'}<br>${whyText(r)}`, '', pin(GL.monAt(r.mon)));
    }).join('');
    const items = [...c.items.values()].sort((a, b) => (a.have >= a.need) - (b.have >= b.need) || a.depth - b.depth);
    if (items.length) h += '<div class="gl-sec">Items and materials</div>' + items.map(r => {
      const ok = r.have >= r.need;
      return row(`<a data-w="${r.id}">${img(r.id)}</a>`, `<a data-w="${r.id}">${esc(G.ITEMS[r.id].name)}</a>`, [ok ? '' : how(r), whyText(r)].filter(Boolean).join('<br>'), `${fmt(r.have)}/${fmt(r.need)}`, ok ? '' : pin(GL.sourceAt(r.src)), ok);
    }).join('') + (c.coins ? row('🪙', 'Coins for shopping', 'Pouch and bank together', `${fmt(Math.min(c.coins, c.coinsHave))}/${fmt(c.coins)}`, '', c.coinsHave >= c.coins) : '');
    if (g.kind === 'item') {
      const it = G.ITEMS[g.id], req = Object.entries(it.req || {}).filter(([k, v]) => G.lvl(k) < v).map(([k, v]) => `${G.SKILL_INFO[k].name} ${v} (you have ${G.lvl(k)})`);
      if (req.length) h += `<div class="gl-note">To wear it you also need ${esc(req.join(', '))}.</div>`;
      if (G.market.tradable(g.id) && !it.noTrade) h += `<div class="gl-note">Or buy it at a trading post, for about ${fmt(G.market.guide(g.id))} gp each.</div>`;
    }
    return h + '<div class="gl-foot">The plan follows your levels, bank and quests as you play. When the bot trains a skill it can use up materials from your bank, but never gear or quest items.</div>';
  };

  // ------------------------------------------------------------ choosing a new goal
  const addList = () => {
    const a = V.add, q = a.q.trim().toLowerCase(), hit = n => !q || n.toLowerCase().includes(q);
    if (a.kind === 'skill') return G.SKILLS.filter(s => hit(G.SKILL_INFO[s].name)).map(s => { const L = G.lvl(s); return `<button data-pick="${s}" class="${a.id === s ? 'on' : ''}" ${L >= 99 ? 'disabled' : ''}><i>${G.SKILL_INFO[s].icon}</i><span>${G.SKILL_INFO[s].name}<small>Level ${L}</small></span></button>`; }).join('');
    if (a.kind === 'quest') return G.QUESTS.filter(x => G.questState(x.id) !== 'done' && hit(x.name)).map(x => `<button data-pick="${x.id}" class="${a.id === x.id ? 'on' : ''}"><i>📜</i><span>${esc(x.name)}<small>${x.diff}${G.questState(x.id) === 'active' ? ' · started' : G.canStartQuest(x) ? ' · ready to start' : ''}</small></span></button>`).join('') || '<p>No quests match.</p>';
    const ids = Object.keys(G.ITEMS).filter(id => GL.canGet(id) && hit(G.ITEMS[id].name)).sort((x, y) => (y === a.id) - (x === a.id) || G.ITEMS[x].name.localeCompare(G.ITEMS[y].name));
    return (ids.slice(0, 80).map(id => `<button data-pick="${id}" class="${a.id === id ? 'on' : ''}">${img(id)}<span>${esc(G.ITEMS[id].name)}<small>You own ${fmt(GL.owned(id))}</small></span></button>`).join('') || '<p>No items match.</p>') + (ids.length > 80 ? `<p>${ids.length - 80} more. Type to narrow it down.</p>` : '');
  };
  const addFoot = () => {
    const a = V.add; if (!a.id) return `<span>Pick ${a.kind === 'item' ? 'an' : 'a'} ${a.kind} above.</span>`;
    const nm = a.kind === 'skill' ? G.SKILL_INFO[a.id].name : a.kind === 'quest' ? G.QUEST_BY_ID[a.id].name : G.ITEMS[a.id].name;
    return `<b>${esc(nm)}</b>${a.kind === 'quest' ? '' : `<label>${a.kind === 'skill' ? 'Level' : 'How many'} <button data-step="-1" title="Less">−</button><input type="number" inputmode="numeric" class="gl-num" value="${a.n}" min="1" max="${a.kind === 'skill' ? 99 : 1000000}"><button data-step="1" title="More">＋</button></label>`}<button class="go" data-act="pin">🎯 Pin goal</button>`;
  };
  const limit = () => { const a = V.add, lo = a.kind === 'skill' ? Math.min(99, G.lvl(a.id) + 1) : 1; a.n = Math.max(lo, Math.min(a.kind === 'skill' ? 99 : 1e6, Math.floor(+a.n) || lo)); };
  const choose = id => { const a = V.add; a.id = id; a.n = a.kind === 'skill' ? Math.min(99, (Math.floor(G.lvl(id) / 10) + 1) * 10) : a.kind === 'item' ? GL.owned(id) + 1 : 1; if (a.kind !== 'quest') limit(); };
  const addHtml = () => `<div class="gl-kinds">${[['skill', '📊 Skill level'], ['quest', '📜 Quest'], ['item', '🎒 Item']].map(([k, n]) => `<button data-kind="${k}" class="${V.add.kind === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <input class="gl-q" placeholder="Search…" value="${esc(V.add.q)}"><div class="gl-pick">${addList()}</div><div class="gl-add">${addFoot()}</div>`;

  // ------------------------------------------------------------ the window
  const goalOf = () => GL.state().list.find(g => GL.key(g) === V.key) || null;
  const put = (node, html) => { if (node._h !== html) { node._h = html; node.innerHTML = html; return true; } return false; };   // only redraw what changed, so taps aren't lost
  const draw = keep => {
    const w = el(); if (!w) return;
    const s = GL.state(); s.list.forEach(GL.done);
    const wide = innerWidth > 700, g = goalOf() || (wide && !V.add ? GL.current() : null);
    if (g) V.key = GL.key(g); else if (!V.add && wide) V.add = { kind: 'skill', q: '', id: null, n: 1 };
    w.classList.toggle('paged', !!(g || V.add));
    w.classList.toggle('adding', !!V.add);
    w.querySelector('.gl-back').disabled = !(g || V.add);
    put(w.querySelector('.gl-list'), `<button class="gl-new ${V.add ? 'cur' : ''}" data-act="new">＋ New goal</button>` + (s.list.map(x => `<button data-goal="${esc(GL.key(x))}" class="${!V.add && x === g ? 'cur' : ''} ${x.done ? 'done' : ''}">${icon(x)}<span>${esc(GL.name(x))}<small>${x.done ? '✔ Reached' : GL.progress(x).text}${working(x) ? ' · 🤖' : ''}</small></span></button>`).join('') || '<p>No goals yet. Pin a skill level, a quest or an item, and the planner works out what you still need.</p>') +
      `<label class="gl-tog"><input type="checkbox" ${s.hide ? '' : 'checked'}> Show the tracker on screen</label>`);
    const pp = w.querySelector('.gl-page'), top = pp.scrollTop;
    if (put(pp, V.add ? addHtml() : g ? planHtml(g) : '')) pp.scrollTop = keep ? top : 0;
  };
  GL.isOpen = () => !!el();
  GL.open = key => {
    if (G.wiki) G.wiki.close(); if (G.clog && G.clog.isOpen()) G.clog.close();
    U.hideMenu && U.hideMenu();
    V.add = null; V.key = key || null;
    if (!el()) {
      const w = document.createElement('div'); w.id = 'goals';
      w.innerHTML = `<div class="gl-box" role="dialog" aria-label="Goal planner"><div class="gl-head"><button class="gl-back" title="Back to your goals">◀</button><b>🎯 Goal planner</b><button class="gl-x" title="Close (Esc)">✕</button></div>
        <div class="gl-main"><div class="gl-list"></div><div class="gl-page"></div></div></div>`;
      document.body.appendChild(w);
      w.addEventListener('pointerdown', () => { V.down = true; });
      w.addEventListener('scroll', () => { V.touched = performance.now(); }, true);
      w.addEventListener('input', e => {
        if (e.target.classList.contains('gl-q')) { V.add.q = e.target.value; w.querySelector('.gl-pick').innerHTML = addList(); }
        else if (e.target.classList.contains('gl-num')) V.add.n = e.target.value;
      });
      w.addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') return; if (e.key === 'Enter' && V.add && V.add.id) { e.preventDefault(); pinNow(); } if (e.key !== 'Escape') e.stopPropagation(); });
      w.onchange = e => { if (e.target.closest('.gl-tog')) { GL.state().hide = !e.target.checked; tracker(true); } };
      w.onclick = e => {
        if (e.target === w || e.target.closest('.gl-x')) { GL.close(); return; }
        const b = e.target.closest('button, a'); if (!b) return;
        const d = b.dataset, g = goalOf();
        if (b.classList.contains('gl-back')) { V.add = null; V.key = null; draw(); }
        else if (d.x) showMap(d.x, d.y);
        else if (d.w) G.wiki.open(d.w);
        else if (d.goal) { V.add = null; V.key = d.goal; draw(); }
        else if (d.guide) { GL.close(); U.openSkillGuide(d.guide); }
        else if (d.quest) { if (GL.add({ kind: 'quest', id: d.quest })) { V.key = 'quest:' + d.quest; draw(); } }
        else if (d.kind) { V.add = { kind: d.kind, q: '', id: null, n: 1 }; draw(); }
        else if (d.pick) { choose(d.pick); w.querySelector('.gl-add').innerHTML = addFoot(); w.querySelectorAll('.gl-pick button').forEach(x => x.classList.toggle('on', x === b)); }
        else if (d.step) { V.add.n = (+V.add.n || 0) + +d.step; limit(); w.querySelector('.gl-num').value = V.add.n; }
        else if (d.act === 'new') { V.add = { kind: 'skill', q: '', id: null, n: 1 }; draw(); }
        else if (d.act === 'pin') pinNow();
        else if (d.act === 'bot') { GL.track(GL.key(g)); GL.work(g); draw(true); }
        else if (d.act === 'track') { GL.track(GL.key(g)); draw(true); }
        else if (d.act === 'del') { if (working(g)) B.stop(); GL.remove(GL.key(g)); V.key = null; draw(); }
        tracker(true);
      };
    }
    draw();
  };
  const pinNow = () => { const a = V.add; if (a.kind !== 'quest') limit(); const g = GL.add({ kind: a.kind, id: a.id, n: a.n }); if (!g) return; V.add = null; V.key = GL.key(g); draw(); tracker(true); };
  GL.openNew = (kind, id) => { GL.open(); V.key = null; V.add = { kind, q: '', id: null, n: 1 }; if (id) { choose(id); if (kind !== 'quest') V.add.q = kind === 'skill' ? G.SKILL_INFO[id].name : G.ITEMS[id].name; } draw(); };
  GL.close = () => { const w = el(); if (w) w.remove(); V.down = false; };
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { V.down = false; V.touched = performance.now(); });

  // ------------------------------------------------------------ pinning from the quest journal, the skill guide and the wiki
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-goalquest],[data-goalskill],[data-goalitem]'); if (!b) return;
    e.stopPropagation();
    const d = b.dataset;
    if (d.goalquest) { if (GL.add({ kind: 'quest', id: d.goalquest })) GL.open('quest:' + d.goalquest); }
    else if (d.goalskill) { U.closeModal(); GL.openNew('skill', d.goalskill); }
    else GL.openNew('item', d.goalitem);
    tracker(true);
  }, true);

  // ------------------------------------------------------------ the tracker: over the game view, or in the side panel on a phone
  const box = document.createElement('div'); box.id = 'gtrack';
  const small = window.matchMedia('(max-width: 700px)');
  const place = () => { if (small.matches) document.getElementById('hpbar').after(box); else document.getElementById('viewport').appendChild(box); };
  place(); small.addEventListener('change', place);
  let plan = null, planKey = '', planAt = 0;
  const tracker = now => {
    if (!G.player) return;
    const s = GL.state(), g = GL.current();
    let h = '';
    if (g && s.hide) h = '<button class="gt-show" data-gt="show" title="Show the goal tracker">🎯 Goal</button>';
    else if (g) {
      const t = performance.now(), k = GL.key(g) + g.n;
      if (!g.done && (now || !plan || k !== planKey || t - planAt > 3000)) { const c = GL.plan(g); plan = { nx: GL.next(c), sum: summary(c) }; planKey = k; planAt = t; }
      const pr = GL.progress(g), w = working(g), nx = g.done ? null : plan.nx;
      h = `<div class="gt-head"><button class="gt-name" data-gt="open" title="Open the goal planner">🎯 <b>${esc(GL.name(g))}</b></button>${g.done ? '' : `<button data-gt="bot" class="${w && !B.paused ? 'on' : ''}" title="${botBtn(g)}">${w && !B.paused ? '■' : '🤖'}</button>`}<button data-gt="hide" title="Hide the tracker">–</button></div>
        <div class="gl-bar"><u style="width:${(g.done ? 100 : pr.f * 100).toFixed(1)}%"></u></div>
        <div class="gt-sub">${g.done ? '✔ Goal reached' : esc(pr.text) + (plan.sum ? ` · ${plan.sum} to go` : '')}</div>
        ${nx ? `<div class="gt-next"><span>▶ ${esc(nx.text)}</span>${pin(nx.at)}</div>` : ''}`;
    }
    box.className = !g ? 'none' : s.hide ? 'mini' : '';
    put(box, h);
  };
  box.addEventListener('mousedown', e => e.stopPropagation());
  box.addEventListener('click', e => {
    const b = e.target.closest('button'), g = GL.current(); if (!b || !g) return;
    if (b.dataset.x) showMap(b.dataset.x, b.dataset.y);
    else if (b.dataset.gt === 'open') GL.open(GL.key(g));
    else if (b.dataset.gt === 'bot') GL.work(g);
    else if (b.dataset.gt) GL.state().hide = b.dataset.gt === 'hide';
    tracker(true);
  });

  // once a second: notice reached goals, refresh the tracker and (unless you're tapping, typing or scrolling) the open plan
  setInterval(() => {
    if (!G.player || G.backlog > G.TICK_MS * 20) return;
    for (const g of GL.state().list) if (!g.done && GL.done(g)) G.msg(`Goal reached: ${GL.name(g)}! 🎯`, 'lvl');
    if (document.hidden) return;
    tracker();
    if (GL.isOpen() && !V.add && !V.down && performance.now() - (V.touched || 0) > 1500 && performance.now() - (V.drawn || 0) > 2500) { V.drawn = performance.now(); draw(true); }
  }, 1000);

  // the 🎯 button beside the log, wiki and map buttons, and the G key
  const btn = document.createElement('button');
  btn.id = 'opengoals'; btn.title = 'Goal planner (G)'; btn.textContent = '🎯';
  btn.onclick = () => GL.isOpen() ? GL.close() : GL.open();
  const mw = document.getElementById('miniwrap'); if (mw) mw.appendChild(btn);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && GL.isOpen() && !(G.wiki && G.wiki.isOpen())) { GL.close(); return; }   // with the wiki on top, Esc closes that first
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if ((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.metaKey && !(G.map && G.map.open)) GL.isOpen() ? GL.close() : GL.open();
  }, true);
})();
