'use strict';
// ---------------------------------------------------------------------------
// Trading post: an exchange where you place buy and sell offers that fill over
// time against the market. Every item has a guide price (its base value with a
// slow drift); offers priced generously fill fast, greedy ones slowly or never.
// Offers keep filling while the bot runs or the game is closed.
// ---------------------------------------------------------------------------
(function () {
  const M = G.market = { SLOTS: 8 };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

  M.tradable = id => { const it = G.ITEMS[id]; return !!it && id !== 'coins' && !it.noted && it.value > 0; };
  M.items = () => Object.keys(G.ITEMS).filter(M.tradable);
  // guide price: base value, drifting up to about ±20% over hours (real time, so it moves while you're away too)
  M.guide = id => {
    const v = G.ITEMS[id].value, h = hash(id) * 6.283, t = Date.now() / 3.6e6;
    return Math.max(1, Math.round(v * (1 + 0.13 * Math.sin(t * 0.37 + h) + 0.07 * Math.sin(t * 1.9 + h * 3))));
  };
  M.trend = id => {
    const v = G.ITEMS[id].value, h = hash(id) * 6.283, t = Date.now() / 3.6e6;
    const d = 0.13 * 0.37 * Math.cos(t * 0.37 + h) + 0.07 * 1.9 * Math.cos(t * 1.9 + h * 3);
    return d > 0.02 ? 'up' : d < -0.02 ? 'down' : 'flat';
  };
  // how many units the market will move in one fill: cheap items trade in bulk, rare ones a few at a time
  const liquidity = id => Math.max(1, Math.round(3000 / Math.max(1, G.ITEMS[id].value)));
  // chance an offer gets a fill on a check, from how attractive its price is (r <= 1 is at or better than market)
  const fillChance = r => Math.min(0.95, 0.5 * Math.exp(-(r - 1) * 14));

  // take coins from the pouch, then the bank
  const takeCoins = n => {
    const p = G.player, fromPouch = Math.min(p.coins, n); p.coins -= fromPouch; n -= fromPouch;
    if (n > 0) { p.bank.coins -= n; if (p.bank.coins <= 0) delete p.bank.coins; }
    G.dirty.inv = G.dirty.bank = true;
  };
  M.coinsAvail = () => G.player.coins + (G.player.bank.coins || 0);
  M.ownedQty = id => G.invCount(id) + (G.noteOf(id) ? G.invCount(G.noteOf(id)) : 0) + (G.player.bank[id] || 0);   // notes count as the item

  M.place = (type, id, qty, price) => {
    const p = G.player;
    qty = Math.floor(qty); price = Math.floor(price);
    if (!M.tradable(id)) return 'That item can\'t be traded.';
    if (!(qty > 0) || !(price > 0)) return 'Enter a quantity and a price.';
    if (p.offers.length >= M.SLOTS) return `All ${M.SLOTS} offer slots are in use. Collect or abort one first.`;
    if (type === 'buy') {
      if (M.coinsAvail() < qty * price) return `That costs ${qty * price} coins; you have ${M.coinsAvail()} (pouch + bank).`;
      takeCoins(qty * price);
    } else {
      if (M.ownedQty(id) < qty) return `You only have ${M.ownedQty(id)} of those (inventory + bank).`;
      let left = qty;
      left -= G.invRemove(id, left) || 0;
      if (left > 0 && G.noteOf(id)) left -= G.invRemove(G.noteOf(id), left) || 0;
      if (left > 0) { p.bank[id] -= left; if (p.bank[id] <= 0) delete p.bank[id]; }
      G.dirty.inv = G.dirty.bank = true;
    }
    p.offers.push({ type, id, qty, price, done: 0, coins: 0, items: 0, total: 0, state: 'active' });
    G.msg(`Trading post: offer placed to ${type} ${qty} × ${G.ITEMS[id].name} at ${price} gp each.`, 'bot');
    return null;
  };
  M.abort = o => {
    if (o.state !== 'active') return;
    const left = o.qty - o.done;
    if (o.type === 'buy') o.coins += left * o.price; else o.items += left;
    o.state = 'aborted';
    G.msg(`Trading post: offer aborted (${o.done} of ${o.qty} ${o.type === 'buy' ? 'bought' : 'sold'}).`, 'bot');
  };
  // coins go to your pouch, items straight to your bank
  M.collect = o => {
    const p = G.player;
    if (o.coins) { p.coins += o.coins; o.coins = 0; }
    if (o.items) { p.bank[o.id] = (p.bank[o.id] || 0) + o.items; o.items = 0; }
    G.dirty.inv = G.dirty.bank = true;
    if (o.state !== 'active') p.offers.splice(p.offers.indexOf(o), 1);
  };
  M.collectAll = () => { for (const o of G.player.offers.slice()) M.collect(o); };

  function fill(o) {
    const g = M.guide(o.id), r = o.type === 'sell' ? o.price / g : g / o.price;
    if (Math.random() > fillChance(r)) return;
    const left = o.qty - o.done;
    const n = Math.min(left, Math.max(1, Math.ceil(Math.min(liquidity(o.id), left) * (0.15 + Math.random() * 0.5))));
    if (o.type === 'buy') {
      // you never pay more than a little over market, even if you offered more
      const unit = Math.min(o.price, Math.max(1, Math.round(g * 1.02)));
      o.items += n; o.coins += (o.price - unit) * n; o.total += unit * n;
    } else {
      // underpricing still sells near the market price
      const unit = Math.max(o.price, Math.round(g * 0.98));
      o.coins += unit * n; o.total += unit * n;
    }
    o.done += n;
    if (o.done >= o.qty) {
      o.state = 'done';
      G.msg(`Trading post: your offer to ${o.type} ${o.qty} × ${G.ITEMS[o.id].name} has completed (avg ${Math.round(o.total / o.qty)} gp each). Collect it at any trading post.`, 'lvl');
    }
  }
  G.marketTick = () => {
    if (G.tickCount % 5) return;
    for (const o of G.player.offers) if (o.state === 'active') fill(o);
  };
  M.load = list => (Array.isArray(list) ? list : []).filter(o => o && G.ITEMS[o.id] && o.qty > 0).slice(0, M.SLOTS);
})();
