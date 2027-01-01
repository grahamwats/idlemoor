'use strict';
// ---------------------------------------------------------------------------
// Bank extras:
//  - Banknotes: every non-stackable, tradeable item has a noted twin (`<id>_noted`) that stacks
//    in one inventory slot. You can withdraw items as notes, and high-level monsters drop
//    multi-item stacks as notes. Notes can't be eaten, worn or used in recipes; banking turns
//    them back into the real thing. They sell at shops and the trading post like the item.
//  - Equip best: swap your worn gear for the best you own (bank + inventory) for a skill.
// Loaded after every file that defines items.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G;
  const SUF = '_noted';
  G.noteable = id => { const it = G.ITEMS[id]; return !!it && id !== 'coins' && !it.stack && !it.noted && !it.questItem && !it.noTrade && !it.box && it.value > 0; };
  G.noteOf = id => G.noteable(id) ? id + SUF : null;
  G.unnote = id => (G.ITEMS[id] && G.ITEMS[id].noted ? G.ITEMS[id].base : id);
  for (const id of Object.keys(G.ITEMS)) {
    if (!G.noteable(id)) continue;
    const b = G.ITEMS[id];
    G.ITEMS[id + SUF] = { id: id + SUF, name: b.name, noted: true, base: id, stack: true, value: b.value, icon: b.icon };
  }

  // ------------------------------------------------------------ equip the best gear you own for a skill
  // what a worn item is worth for each choice (weapons are scored separately)
  const W = {
    attack:   it => (it.acc || 0) * 1.5 + (it.str || 0) + (it.def || 0) * 0.4,
    strength: it => (it.str || 0) * 1.5 + (it.acc || 0) + (it.def || 0) * 0.4,
    defence:  it => (it.def || 0) * 1.5 + ((it.acc || 0) + (it.str || 0)) * 0.3,
    ranged:   it => (it.racc || 0) + (it.rstr || 0) * 2 + (it.def || 0) * 0.4,
    magic:    it => (it.macc || 0) + (it.mdmg || 0) * 3 + (it.def || 0) * 0.4,
  };
  const STYLE = { attack: 'melee', strength: 'melee', defence: 'melee', ranged: 'ranged', magic: 'magic' };
  const FIGHT = { attack: 'accurate', strength: 'aggressive', defence: 'defensive' };
  const wType = it => it.ranged ? 'ranged' : it.magic ? 'magic' : 'melee';
  const weaponScore = (it, skill) => {
    const per = W[skill](it) - (it.def || 0) * 0.4;   // a weapon is for hitting
    return it.magic ? per : per * 8 / Math.max(3, it.speed || 8);
  };
  G.EQUIP_FOR = [['attack', '⚔️ Attack'], ['strength', '💪 Strength'], ['defence', '🛡️ Defence'], ['ranged', '🏹 Ranged'], ['magic', '🔮 Magic'], ['woodcutting', '🪓 Woodcutting'], ['mining', '⛏️ Mining'], ['fishing', '🎣 Fishing'], ['hunter', '🪤 Hunter'], ['thieving', '🧤 Thieving']];

  G.equipBest = skill => {
    const p = G.player, bank = p.bank, changed = [];
    // every candidate you own: worn, in the bank, or in the inventory
    const owned = new Set(Object.keys(bank).filter(id => bank[id] > 0));
    p.inv.forEach(x => { if (x) owned.add(x.id); });
    for (const k in p.equip) if (p.equip[k]) owned.add(p.equip[k]);
    const usable = id => { const it = G.ITEMS[id]; return it && it.slot && !it.noted && !G.canEquip(it); };
    const take = id => {   // from the bank, else the inventory (the worn copy is already "taken")
      if (bank[id] > 0) { if (--bank[id] <= 0) delete bank[id]; return true; }
      const i = p.inv.findIndex(x => x && x.id === id); if (i >= 0) { if (--p.inv[i].qty <= 0) p.inv[i] = null; return true; }
      return false;
    };
    const put = (slot, id) => {
      const old = p.equip[slot]; if (old === id) return;
      if (id && !take(id)) return;
      if (old) { if (slot === 'ammo') { bank[old] = (bank[old] || 0) + p.ammoQty; p.ammoQty = 0; } else bank[old] = (bank[old] || 0) + 1; }
      p.equip[slot] = id;
      if (id) changed.push(G.ITEMS[id].name);
    };

    if (G.OUTFITS[skill]) {   // skilling: the outfit pieces you own, plus your best axe / pickaxe in hand
      const o = G.OUTFITS[skill], got = [];
      for (const id of o.ids) if (owned.has(id) && usable(id)) { const before = changed.length; put(G.ITEMS[id].slot, id); if (changed.length > before) got.push(id); }
      let tool = null;
      if (skill === 'woodcutting' || skill === 'mining') {
        const kind = skill === 'woodcutting' ? 'axe' : 'pickaxe';
        for (const id of owned) { const it = G.ITEMS[id]; if (it.tool === kind && !it.noted && G.lvl(skill) >= (it.toolReq || 1) && !G.canEquip(it) && (!tool || it.toolTier > tool.toolTier)) tool = it; }
        const cur = p.equip.weapon && G.ITEMS[p.equip.weapon];
        if (tool && !(cur && cur.tool === kind && cur.toolTier >= tool.toolTier)) { if (tool.twoHanded && p.equip.shield) put('shield', null); put('weapon', tool.id); }
      }
      G.dirty.inv = G.dirty.gear = G.dirty.bank = true;
      const n = G.outfitWorn(skill), nm = G.SKILL_INFO[skill].name;
      const bonus = n ? ` ${o.name} outfit ${n}/4: +${Math.round((G.outfitSpeed(skill) - 1) * 100)}% success, +${Math.round((G.outfitXp(skill) - 1) * 100)}% XP.` : ` You don't own any ${o.name} outfit pieces yet (they turn up while training ${nm}).`;
      return { changed: changed.length, msg: (changed.length ? `Best ${nm} gear on: ${changed.join(', ')}.` : `You're already wearing your best ${nm} gear.`) + bonus };
    }
    if (skill === 'woodcutting' || skill === 'mining') {
      const kind = skill === 'woodcutting' ? 'axe' : 'pickaxe';
      let best = null;
      for (const id of owned) { const it = G.ITEMS[id]; if (it.tool === kind && !it.noted && G.lvl(skill) >= (it.toolReq || 1) && !G.canEquip(it) && (!best || it.toolTier > best.toolTier)) best = it; }
      if (!best) return { msg: `You don't own a ${kind} you can use.` };
      const cur = p.equip.weapon && G.ITEMS[p.equip.weapon];
      if (cur && cur.tool === kind && cur.toolTier >= best.toolTier) return { msg: `You're already wielding your best ${kind}: ${cur.name}.` };
      if (best.twoHanded && p.equip.shield) put('shield', null);
      put('weapon', best.id);
      G.dirty.inv = G.dirty.gear = G.dirty.bank = true;
      return { msg: `You wield your ${best.name} (a better ${kind} ${kind === 'axe' ? 'chops' : 'mines'} faster). Other ${skill === 'woodcutting' ? 'Woodcutting' : 'Mining'} gear works from your inventory.` };
    }

    const score = W[skill], style = STYLE[skill];
    if (!score) return { msg: 'Nothing to equip for that skill.' };
    const bestFor = (slot, ok = () => true) => {
      let best = null, bs = -Infinity;
      for (const id of owned) { const it = G.ITEMS[id]; if (!usable(id) || it.slot !== slot || !ok(it)) continue; const s = slot === 'weapon' ? weaponScore(it, skill) : score(it); if (s > bs || (s === bs && id === p.equip[slot])) { bs = s; best = id; } }   // no better than what you wear: keep it on
      return { id: best, s: best ? bs : 0 };
    };
    // weapon: the best one-hander plus your best shield, or the best two-hander, whichever adds up to more
    const one = bestFor('weapon', it => wType(it) === style && !it.twoHanded), two = bestFor('weapon', it => wType(it) === style && it.twoHanded);
    const shield = bestFor('shield');
    const oneTotal = one.id ? one.s + shield.s : -Infinity, twoTotal = two.id ? two.s : -Infinity;
    const weapon = twoTotal > oneTotal ? two.id : one.id;
    if (!weapon) return { msg: `You don't own a ${style} weapon you can use.` };
    if (G.ITEMS[weapon].twoHanded) put('shield', null);
    put('weapon', weapon);
    for (const slot of ['head', 'body', 'legs', 'hands', 'feet', 'cape', 'neck', 'ring']) { const b = bestFor(slot); if (b.id) put(slot, b.id); }
    if (!G.ITEMS[weapon].twoHanded && shield.id) put('shield', shield.id);
    if (style === 'ranged') {   // the strongest arrows you can use, the whole stack
      let best = null;
      for (const id of owned) { const it = G.ITEMS[id]; if (it.slot === 'ammo' && !G.canEquip(it) && (!best || (it.rstr || 0) > (G.ITEMS[best].rstr || 0))) best = id; }
      if (best && best !== p.equip.ammo) {
        const n = (bank[best] || 0) + G.invCount(best);
        const old = p.equip.ammo; if (old) { bank[old] = (bank[old] || 0) + p.ammoQty; }
        delete bank[best]; G.invRemove(best, Infinity);
        p.equip.ammo = best; p.ammoQty = n; changed.push(`${n} ${G.ITEMS[best].name.toLowerCase()}`);
      }
    }
    if (FIGHT[skill]) p.style = FIGHT[skill];
    G.dirty.inv = G.dirty.gear = G.dirty.bank = G.dirty.skills = true;
    const nm = G.SKILL_INFO[skill].name;
    return { msg: changed.length ? `Best ${nm} gear on: ${changed.join(', ')}.${FIGHT[skill] ? ` Combat style set to ${FIGHT[skill]} (trains ${nm}).` : ''}`
      : `You're already wearing your best ${nm} gear.${FIGHT[skill] ? ` Combat style set to ${FIGHT[skill]}.` : ''}` };
  };
})();
