// Townsfolk: villagers who wander the streets, chat now and then, and pop into houses.
// Purely for atmosphere: they never block anyone, and nothing about them is saved.
(() => {
  const R = G.R, T = G.TILE, PI = Math.PI;
  const FIRST = ['Alda', 'Bram', 'Cora', 'Dell', 'Edda', 'Finn', 'Gwen', 'Hob', 'Isla', 'Jory', 'Kit', 'Lena', 'Milo', 'Nell', 'Orrin', 'Pip', 'Rosa', 'Sim',
    'Tamsin', 'Ula', 'Vane', 'Wynn', 'Yara', 'Zeb', 'Ansel', 'Brisa', 'Corin', 'Dory', 'Elric', 'Fen', 'Greta', 'Hollis', 'Ivo', 'Jessa', 'Lorne', 'Maeve'];
  const SKIN = ['#f0d0b0', '#e0b48a', '#c99a76', '#a87050', '#8a5a3a', '#6a4028'];
  const HAIR = ['#2a1a10', '#5a3a1a', '#8a5a2a', '#c8903a', '#e0c070', '#1a1a1a', '#7a2a1a'];
  const CLOTH = ['#6a8a4a', '#8a4a3a', '#4a6a9a', '#9a7a4a', '#7a5a8a', '#3a7a7a', '#a86a3a', '#5a5a6a', '#c8b890', '#8a3a5a'];
  const ROLES = {
    villager: { w: 5, name: 'Villager', lines: ['Lovely day for it.', 'Have you tried the bank? Safest place in town.', 'My cousin swears the fishing is better upriver.', 'Mind the wolves past the fields.', 'They say a lodestone can take you home in a blink.'] },
    merchant: { w: 2, name: 'Merchant', lines: ['Fine goods, fair prices!', 'The trading post is buzzing today.', 'Buy low, sell high — that is the whole secret.', 'Coin makes the kingdom turn.'] },
    guard: { w: 2, name: 'Town guard', lines: ['Move along.', 'Keep your hands off the stalls, now.', 'All quiet on my watch.', 'Bandits on the roads again. Stay sharp.'] },
    farmhand: { w: 2, name: 'Farmhand', lines: ['Turnips won\'t plant themselves.', 'Rain soon, I can feel it in my knees.', 'Compost is the secret. Don\'t ask what is in it.'] },
    smith: { w: 1, name: 'Smith\'s apprentice', lines: ['The forge is hot today!', 'Bronze, iron, steel… one day I\'ll hammer something shiny.', 'Bring your own bars, mind.'] },
    elder: { w: 1, name: 'Elder', lines: ['In my day the trees were taller.', 'I remember when this was all fields.', 'Patience, youngster. Skills take time.'] },
    child: { w: 2, name: 'Child', lines: ['Tag, you\'re it!', 'I\'m gonna be an adventurer when I grow up!', 'Have you seen a dragon? A real one?', 'Mum says I can\'t go past the gate.'] },
  };
  const ROLE_LIST = Object.entries(ROLES).flatMap(([k, r]) => Array(r.w).fill(k));
  const TOWN_LINES = t => [`Welcome to ${t.name}!`, `${t.name}'s the finest town in the kingdom, if you ask me.`, `Not much happens in ${t.name}. I like it that way.`];

  const folk = G.TOWNSFOLK = [];
  let built = false;
  function build() {
    built = true; folk.length = 0;
    G.TOWNS.forEach((tw, ti) => {
      const pl = (G.TOWN_PLAN && G.TOWN_PLAN[tw.name]) || { w: 26, h: 22 };
      const n = Math.max(3, Math.round(pl.w * pl.h / 110)), rnd = G.mulberry(9001 + ti * 131);
      const pick = a => a[(rnd() * a.length) | 0];
      for (let i = 0; i < n; i++) {
        let x = 0, y = 0;
        for (let tries = 0; tries < 60; tries++) {
          x = tw.box[0] + 1 + ((rnd() * (tw.box[2] - tw.box[0] - 1)) | 0); y = tw.box[1] + 1 + ((rnd() * (tw.box[3] - tw.box[1] - 1)) | 0);
          if (G.walkable(x, y) && G.tiles[y * G.W + x] !== G.T.FLOOR) break;
        }
        const role = pick(ROLE_LIST), elder = role === 'elder', child = role === 'child';
        const f = {
          town: tw, role, name: pick(FIRST), x, y, fx: x, fy: y, path: [], wait: rnd() * 4, dir: pick(['down', 'left', 'right', 'up']),
          speed: child ? 3 : elder ? 1.3 : 1.9 + rnd() * 0.5, scale: child ? 0.72 : 1, say: null, sayUntil: 0, nextSay: 8 + rnd() * 40, seed: rnd(),
          look: {
            skin: pick(SKIN), hair: elder ? pick(['#d8d8d8', '#b8b8b8', '#e8e8e8']) : pick(HAIR), body: pick(CLOTH), legs: pick(['#4a3a2a', '#3a3a4a', '#5a4a3a', '#2a2a30', '#6a5a4a']),
            belt: pick(['#5a3d22', '#3a2a1a', '#7a5530', null]), boots: pick(['#2a1f18', '#4a3020', '#3a3030']),
            helm: role === 'guard' ? '#8d9196' : null, shield: role === 'guard' && rnd() < 0.5 ? '#6a5a4a' : null,
            weapon: role === 'guard' ? { shape: 'sword', c: '#cfd6dd' } : role === 'smith' ? { shape: 'hammer', c: '#8d9196' } : role === 'farmhand' && rnd() < 0.5 ? { shape: 'axe', c: '#8d9196' } : null,
            bandana: role === 'farmhand' && rnd() < 0.5 ? '#c8a860' : null, cape: role === 'merchant' && rnd() < 0.6 ? pick(['#7a2a4a', '#2a4a7a', '#4a2a6a']) : null,
            amulet: role === 'merchant' ? '#e8c14a' : null,
          },
        };
        folk.push(f);
      }
    });
  }

  // pick somewhere to go: a random walkable tile in town (sometimes inside a house), routed with a small BFS
  function plan(f) {
    const [x0, y0, x1, y1] = f.town.box, W = G.W, w = x1 - x0 + 1, h = y1 - y0 + 1;
    const prev = new Int32Array(w * h).fill(-1), q = [((f.y - y0) * w + (f.x - x0))], seen = new Uint8Array(w * h);
    if (f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) { f.x = f.town.cx; f.y = f.town.cy + 2; f.fx = f.x; f.fy = f.y; return; }
    seen[q[0]] = 1; const reach = [];
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi], cx = c % w, cy = (c / w) | 0;
      reach.push(c);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const ni = ny * w + nx; if (seen[ni] || !G.walkable(x0 + nx, y0 + ny)) continue;
        seen[ni] = 1; prev[ni] = c; q.push(ni);
      }
    }
    // prefer a nearby-ish spot; one walk in five may be anywhere in town
    const near = reach.filter(c => Math.abs(c % w + x0 - f.x) + Math.abs(((c / w) | 0) + y0 - f.y) < 12);
    const pool = Math.random() < 0.2 || near.length < 4 ? reach : near;
    let goal = pool[(Math.random() * pool.length) | 0];
    const path = [];
    while (goal >= 0 && goal !== q[0]) { path.push([goal % w + x0, ((goal / w) | 0) + y0]); goal = prev[goal]; }
    f.path = path.reverse().slice(0, 40);
  }

  // pickpocketing a passer-by: they stop while you walk up, then you try your luck once
  const MARK_OF = { villager: 'p_citizen', elder: 'p_citizen', smith: 'p_citizen', farmhand: 'p_farmer', guard: 'p_guard', merchant: 'p_merchant' };
  let mark = null;   // { f, until }
  function pickpocket(f) {
    const d = G.STALLS[MARK_OF[f.role]], p = G.player;
    if (G.lvl('thieving') < d.lvl) return G.msg(`You need a Thieving level of ${d.lvl} to pickpocket a ${d.who}.`);
    if (f.waryUntil > performance.now()) return G.msg(`${f.name} is keeping a close eye on you. Give it a moment.`);
    mark = { f, until: performance.now() + 15000 };
    f.path = []; f.wait = 15;
    G.walkTo(Math.round(f.fx), Math.round(f.fy));
  }
  function markTick(now) {
    if (!mark) return;
    const p = G.player, f = mark.f;
    if (now > mark.until || G.afloat() || G.player.action) { mark = null; return; }
    if (Math.hypot(p.x - f.fx, p.y - f.fy) > 1.6 || (p.path && p.path.length)) return;
    if (p.stunUntil > G.tickCount) return;
    mark = null;
    const ok = G.thieve(G.STALLS[MARK_OF[f.role]], null);
    f.waryUntil = now + 8000; f.wait = ok ? 1 + Math.random() * 2 : 4;
    f.dir = Math.abs(p.x - f.fx) > Math.abs(p.y - f.fy) ? (p.x > f.fx ? 'right' : 'left') : (p.y > f.fy ? 'down' : 'up');
    if (!ok) { f.say = ['Hey! Thief!', 'Hands off!', 'Oi! Get away!'][(Math.random() * 3) | 0]; f.sayUntil = now + 3000; }
  }

  let last = 0;
  function update(now) {
    const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    const p = G.player;
    markTick(now);
    for (const f of folk) {
      if (Math.abs(f.town.cx - p.x) > 70 || Math.abs(f.town.cy - p.y) > 55) continue;   // only towns near you come alive
      if (now / 1000 > f.nextSay && !f.say) {
        f.nextSay = now / 1000 + 25 + Math.random() * 50;
        if (Math.hypot(f.fx - p.x, f.fy - p.y) < 14) talk(f, false);
      }
      if (f.say && now > f.sayUntil) f.say = null;
      if (f.talkingTo && now < f.sayUntil) { f.dir = Math.abs(p.x - f.fx) > Math.abs(p.y - f.fy) ? (p.x > f.fx ? 'right' : 'left') : (p.y > f.fy ? 'down' : 'up'); continue; }
      f.talkingTo = false;
      if (f.wait > 0) { f.wait -= dt; continue; }
      if (!f.path.length) { plan(f); f.wait = f.path.length ? 0 : 1; if (!f.path.length) continue; }
      const [tx, ty] = f.path[0];
      if (!G.walkable(tx, ty)) { f.path = []; f.wait = 0.5; continue; }
      const dx = tx - f.fx, dy = ty - f.fy, d = Math.hypot(dx, dy), step = f.speed * dt;
      f.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (d <= step) {
        f.fx = tx; f.fy = ty; f.x = tx; f.y = ty; f.path.shift();
        if (!f.path.length) f.wait = 1.5 + Math.random() * 6;
      } else { f.fx += dx / d * step; f.fy += dy / d * step; }
    }
  }

  function talk(f, toPlayer) {
    const r = ROLES[f.role], lines = r.lines.concat(TOWN_LINES(f.town));
    f.say = lines[(Math.random() * lines.length) | 0];
    f.sayUntil = performance.now() + 4200;
    if (toPlayer) { f.talkingTo = true; f.wait = 0; G.msg(`${f.name} the ${r.name.toLowerCase()}: "${f.say}"`); }
  }

  function bubble(ctx, x, y, text, max = 160) {
    ctx.save();
    ctx.font = '10px Georgia, serif';
    const w = Math.min(170, ctx.measureText(text).width + 10), lines = [];
    let cur = '';
    for (const word of text.split(' ')) { const t2 = cur ? cur + ' ' + word : word; if (ctx.measureText(t2).width > max && cur) { lines.push(cur); cur = word; } else cur = t2; }
    lines.push(cur);
    const bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 10, bh = lines.length * 12 + 6, bx = x - bw / 2, by = y - bh - 6;
    ctx.fillStyle = 'rgba(255,252,240,0.95)'; ctx.strokeStyle = 'rgba(40,30,20,0.85)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 4, by + bh); ctx.lineTo(x, by + bh + 5); ctx.lineTo(x + 4, by + bh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a2018'; ctx.textAlign = 'center';
    lines.forEach((l, i) => ctx.fillText(l, x, by + 13 + i * 12));
    ctx.restore();
    return w;
  }

  R.bubble = bubble;   // companions speak with the same one

  // hook into the renderer's y-sorted list
  R.addDrawables = (list, x0, y0, x1, y1, now) => {
    if (!built && G.TOWNS) build();
    update(now);
    for (const f of folk) {
      if (f.fx < x0 - 2 || f.fx > x1 + 2 || f.fy < y0 - 2 || f.fy > y1 + 3) continue;
      const moving = f.path.length > 0 && f.wait <= 0;
      list.push({ y: f.fy + 0.15, fn: ctx => {
        const x = f.fx * T + 16, y = f.fy * T + 29;
        ctx.save();
        if (f.scale !== 1) { ctx.translate(x, y); ctx.scale(f.scale, f.scale); ctx.translate(-x, -y); }
        R.drawHuman(ctx, x, y, Object.assign({ dir: f.dir, walking: moving, now: now + f.seed * 1000, swing: 0 }, f.look));
        ctx.restore();
      } });
    }
  };
  R.drawOverlays = (ctx) => {
    for (const f of folk) if (f.say && f.fx !== undefined) {
      const x = f.fx * T + 16, y = f.fy * T + 29 - 34 * f.scale;
      if (x < R.cam.x - 100 || x > R.cam.x + R.vw / R.zoom + 100 || y < R.cam.y - 60 || y > R.cam.y + R.vh / R.zoom + 60) continue;
      bubble(ctx, x, y, f.say);
    }
  };

  // right-click: talk to / examine anyone standing under the cursor
  const U = G.ui, base = U.optionsAt;
  U.optionsAt = (mx, my) => {
    const out = base(mx, my), wx = mx / R.zoom + R.cam.x, wy = my / R.zoom + R.cam.y;
    const here = folk.filter(f => wx >= f.fx * T + 4 && wx < f.fx * T + 28 && wy >= f.fy * T - 16 * f.scale && wy < f.fy * T + T);
    if (!here.length) return out;
    const walkAt = out.findIndex(o => o.label === 'Walk here');
    const extra = [];
    for (const f of here) {
      const r = ROLES[f.role];
      extra.push({ label: `Talk-to ${f.name} (${r.name})`, html: `Talk-to <span class="obj">${f.name}</span> <span class="lv">(${r.name})</span>`, manual: false, fn: () => talk(f, true) });
      if (MARK_OF[f.role]) { const d = G.STALLS[MARK_OF[f.role]];
        extra.push({ label: `Pickpocket ${f.name} (${r.name})`, html: `Pickpocket <span class="obj">${f.name}</span> <span class="lv">(Thieving ${d.lvl})</span>`, manual: false, fn: () => pickpocket(f) }); }
      extra.push({ label: `Examine ${f.name}`, html: `Examine <span class="obj">${f.name}</span>`, manual: false,
        fn: () => G.msg(`${f.name}, ${r.name.toLowerCase()} of ${f.town.name}. ${f.role === 'child' ? 'Full of energy.' : f.role === 'guard' ? 'Keeps a close eye on the stalls.' : f.role === 'elder' ? 'Has seen a thing or two.' : 'Going about their day.'}`) });
    }
    // talking goes after "Walk here" so a left-click on a busy street still walks you there
    out.splice(walkAt >= 0 ? walkAt + 1 : out.length, 0, ...extra);
    return out;
  };
})();
