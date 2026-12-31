// What one earns and spends in Vilafranca. Game money, kept in the browser with the rest: { money, own: [ids of things bought], work: { <job>: { shifts, best } } }.
// G.vila.purse.earn(12, 'Tips')   spend(3.5, 'An ice cream') -> false (and says so) if there is not enough   has(id), get(id) for things one keeps.
import { emit } from '../play/bus.js'; import { useOwn } from '../play/wallet.js';
const START = 20, CSS = `
.purse { position: absolute; left: 22px; bottom: 246px; display: flex; align-items: baseline; gap: 8px; padding: 6px 12px 7px; border-radius: 10px; background: #14161ae6; color: #fff; font: 700 19px/1.1 var(--font-sans); font-variant-numeric: tabular-nums; transition: opacity .3s } .purse small { font: 600 14px/1 var(--font-sans); opacity: 0; transition: opacity .3s } .purse.up small { opacity: 1; color: #a9e8ba } .purse.down small { opacity: 1; color: #ffb3a0 }
:has(> .purse):has(.gps-next:not(.off)) > .purse { bottom: 348px } /* above the way to go, which stands on the small map */
.panel:not(.off) ~ .purse { visibility: hidden } @media (max-width: 640px), (max-height: 560px) { .purse { left: 12px; bottom: 208px; font-size: 16px } :has(> .purse):has(.gps-next:not(.off)) > .purse { bottom: 286px } }`;
/** 4.5 -> €4.50, 40 -> €40 */
export const euro = n => '€' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export class Purse {
  constructor(G) {
    this.G = G; G.ui.purse = this; /* the shops of the engine take their money from here: src/play/purse.js */ useOwn(this); /* and so do fines and the car pound; taxi fares and deliveries come in */ const S = this.saved = G.ui.saved.purse ||= { money: START, own: [], work: {} }; S.own ||= []; S.work ||= {}; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s);
    const e = this.el = document.createElement('div'); e.className = 'purse'; e.setAttribute('aria-live', 'polite'); e.innerHTML = '<span></span><small></small>'; G.ui.root.append(e); this.show();
  }
  get money() { return this.saved.money; }
  show(d = 0) { const e = this.el; e.firstChild.textContent = euro(this.money); if (!d) return; e.lastChild.textContent = (d > 0 ? '+' : '−') + euro(Math.abs(d)).slice(1); e.classList.toggle('up', d > 0); e.classList.toggle('down', d < 0); clearTimeout(this.wait); this.wait = setTimeout(() => e.classList.remove('up', 'down'), 2600); }
  change(d, what) { this.saved.money = Math.max(0, Math.round((this.money + d) * 100) / 100); this.G.ui.save(); this.show(d); emit('money', { d, what, money: this.money }); }
  earn(n, what = '') { if (n > 0) { this.change(n, what); this.G.sound.ping?.(1180, .1, .08, 'triangle'); this.G.sound.ping?.(1570, .22, .08, 'triangle', .09); } }
  /** Takes the money, or says that there is not enough. */
  spend(n, what = '') { if (this.money < n) { this.G.ui.toast('Not enough money', `${what ? what + ' costs' : 'That is'} ${euro(n)} and you have ${euro(this.money)}. There is work in town: ask at the Casino, at the market or among the vines.`, '', 5200); return false; } this.change(-n, what); this.G.sound.one?.('knock', .2, { rate: 2.8 }); return true; }
  has(id) { return this.saved.own.includes(id); }
  get(id) { if (!this.has(id)) { this.saved.own.push(id); this.G.ui.save(); } }
}
