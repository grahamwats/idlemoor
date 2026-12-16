'use strict';
// Name tags: every NPC shows its name above its head. Quest givers are gold, slayer
// masters red, people you can pickpocket and townsfolk a softer white. Drawn in the
// overlay pass so trees and roofs never cover them; a townsperson who is speaking
// shows their speech bubble instead.
(() => {
  const R = G.R, T = G.TILE;
  const SLAYER = [['west', 'Huntswoman Bryony'], ['east', 'Sabre-Captain Idra'], ['north', 'Warden Skarde'], ['deep', 'Huntress Vey'],
    ['realm', 'Marshal Brigid'], ['isle', 'Warden Kestrel']];
  G.slayerName = o => (SLAYER.find(([k]) => o[k]) || [, 'Slayer master Hardwick'])[1];
  G.npcName = o => o.kind === 'npc' ? (o.type === 'quest' ? G.QUEST_GIVERS[o.giver].name : G.slayerName(o))
    : o.kind === 'stall' && G.STALLS[o.type] && G.STALLS[o.type].pick ? G.STALLS[o.type].name : null;

  const tag = (ctx, text, x, y, fill, size) => {
    ctx.font = `bold ${size}px sans-serif`;
    ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y);
  };
  const base = R.drawOverlays;
  R.drawOverlays = ctx => {
    const z = R.zoom, cx0 = R.cam.x, cy0 = R.cam.y;
    const x0 = Math.floor(cx0 / T) - 1, y0 = Math.floor(cy0 / T) - 1, x1 = Math.ceil((cx0 + R.vw / z) / T) + 1, y1 = Math.ceil((cy0 + R.vh / z) / T) + 2;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    R.eachObj(x0, y0, x1, y1, o => {
      const name = G.npcName(o); if (!name) return;
      const sx = o.x * T + 16, sy = o.y * T;
      if (o.kind === 'npc' && o.type === 'quest') tag(ctx, name, sx, sy - (G.questMarker(o.giver) ? 20 : 7), '#ffd84a', 9);
      else if (o.kind === 'npc') tag(ctx, name, sx, sy - 7, '#ff8a70', 9);
      else if (!o.depleted) tag(ctx, name, sx, sy - 7, '#e8e4dc', 8);   // a robbed mark shows its "!" there instead
    });
    for (const f of G.TOWNSFOLK || []) {
      if (f.say || f.fx === undefined || f.fx < x0 || f.fx > x1 || f.fy < y0 || f.fy > y1) continue;
      tag(ctx, f.name, f.fx * T + 16, f.fy * T + 29 - 35 * f.scale, '#e8e4dc', 8);
    }
    ctx.restore();
    if (base) base(ctx);
  };
})();
