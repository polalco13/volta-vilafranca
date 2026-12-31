let own = null;
/** Vilafranca has one purse for everything (src/vila/purse.js): from then on all is paid from it and into it. */
export const useOwn = purse => own = purse;
/** Money for work done, which a town with a purse of its own puts there. In Barcelona each job keeps its own account. */
export const earn = (euros, what) => own?.earn(euros, what);
const earned = s => (s.bank?.cash || 0) + (s.taxi?.money || 0) + (s.delivery?.money || 0) + (s.races?.money || 0);
const spent = s => (s.homes?.spent || 0) + (s.fees || 0);

/** What is left for a home, a parking ticket or a fine. saved: `ui.saved.play`. */
export const balance = saved => own ? own.money : Math.max(0, earned(saved) - spent(saved));

/** Takes up to this many euros and says how many it took. */
export function charge(saved, euros) {
  const taken = Math.min(euros, balance(saved));
  if (own) { if (taken) own.change(-taken); return taken; }
  if (taken) saved.fees = (saved.fees || 0) + taken;
  return taken;
}
