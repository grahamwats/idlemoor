'use strict';
// ---------------------------------------------------------------------------
// Skilling outfits: four-piece sets (head, body, legs, feet) for the gathering skills.
// Every piece worn adds to your success chance and XP in its skill; wearing all four
// adds a set bonus on top. Pieces turn up rarely while you train the skill (one you
// don't own yet each time) and can be bought at the trading post.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item;
  const PER_SPEED = 0.03, SET_SPEED = 0.03, PER_XP = 0.02, SET_XP = 0.02;   // full set: +15% success, +10% XP
  G.OUTFITS = {
    woodcutting: { name: 'Timberwright', verb: 'chopping', chance: 1 / 400, c: '#5a7a3a', c2: '#8a5a2e', pieces: [['cap', 'coif'], ['jerkin', 'body'], ['breeches', 'legs'], ['boots', 'boots']] },
    mining:      { name: 'Deepdelver',   verb: 'mining',   chance: 1 / 400, c: '#8a6a3a', c2: '#ffd040', pieces: [['lamp helm', 'helm'], ['vest', 'body'], ['trousers', 'legs'], ['boots', 'boots']] },
    fishing:     { name: 'Tidewalker',   verb: 'catching', chance: 1 / 400, c: '#3a6a8a', c2: '#e8d8b0', pieces: [['hat', 'hood'], ['smock', 'body'], ['waders', 'legs'], ['boots', 'boots']] },
    hunter:      { name: 'Trailwarden',  verb: 'trapping', chance: 1 / 150, c: '#6a5a3a', c2: '#a8c070', pieces: [['hood', 'hood'], ['coat', 'body'], ['leggings', 'legs'], ['boots', 'boots']] },
    thieving:    { name: 'Nightfinger',  verb: 'stealing', chance: 1 / 120, c: '#2a2a36', c2: '#9a9ab0', pieces: [['mask', 'hood'], ['tunic', 'body'], ['leggings', 'legs'], ['boots', 'boots']] },
  };
  const SLOT = { coif: 'head', helm: 'head', hood: 'head', body: 'body', legs: 'legs', boots: 'feet' };
  for (const [skill, o] of Object.entries(G.OUTFITS)) {
    o.ids = o.pieces.map(([nm, shape]) => {
      const id = `${o.name.toLowerCase()}_${nm.split(' ').pop()}`;
      item(id, { name: `${o.name} ${nm}`, slot: SLOT[shape], outfit: skill, value: 25000, icon: { shape, c: o.c, c2: o.c2 } });
      return id;
    });
  }
  G.outfitWorn = skill => { const o = G.OUTFITS[skill]; if (!o) return 0; const eq = G.player.equip; return o.ids.filter(id => eq[G.ITEMS[id].slot] === id).length; };
  G.outfitSpeed = skill => { const n = G.outfitWorn(skill); return 1 + n * PER_SPEED + (n === 4 ? SET_SPEED : 0); };
  G.outfitXp = skill => { const n = G.outfitWorn(skill); return 1 + n * PER_XP + (n === 4 ? SET_XP : 0); };
  G.outfitText = id => {
    const it = G.ITEMS[id], o = G.OUTFITS[it.outfit], n = G.outfitWorn(it.outfit), sk = G.SKILL_INFO[it.outfit].name;
    return `${o.name} outfit (${n}/4 worn): each piece +${PER_SPEED * 100}% ${o.verb} success and +${PER_XP * 100}% ${sk} XP; all four add +${SET_SPEED * 100}% / +${SET_XP * 100}% more. Now: <b>+${Math.round((G.outfitSpeed(it.outfit) - 1) * 100)}%</b> success, <b>+${Math.round((G.outfitXp(it.outfit) - 1) * 100)}%</b> XP`;
  };
  const owns = id => { const p = G.player; return (p.bank[id] || 0) > 0 || G.invCount(id) > 0 || Object.values(p.equip).includes(id); };
  // after a successful gather: a small chance of a piece you don't have yet
  G.outfitRoll = skill => {
    const o = G.OUTFITS[skill]; if (!o || Math.random() >= o.chance) return;
    G.outfitGive(skill);
  };
  G.outfitGive = skill => {
    const o = G.OUTFITS[skill];
    const missing = o.ids.filter(id => !owns(id)); if (!missing.length) return;
    const id = missing[Math.floor(Math.random() * missing.length)], p = G.player;
    const room = G.canAdd(id);
    if (room) G.invAdd(id, 1); else { p.bank[id] = (p.bank[id] || 0) + 1; G.dirty.bank = true; }
    G.msg(`While ${o.verb} you find a piece of the ${o.name} outfit: ${G.ITEMS[id].name}!${room ? '' : ' (sent to your bank)'}`, 'lvl');
    G.clog.find('skill:' + skill, id);
    if (G.bot.active) G.bot.stats.outfit = (G.bot.stats.outfit || 0) + 1;
  };
})();
