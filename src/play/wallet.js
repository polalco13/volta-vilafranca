const earned = s => (s.bank?.cash || 0) + (s.taxi?.money || 0) + (s.delivery?.money || 0) + (s.races?.money || 0);
const spent = s => (s.homes?.spent || 0) + (s.fees || 0);

/** What is left for a home, a parking ticket or a fine. saved: `ui.saved.play`. */
export const balance = saved => Math.max(0, earned(saved) - spent(saved));

/** Takes up to this many euros and says how many it took. */
export function charge(saved, euros) {
  const taken = Math.min(euros, balance(saved));
  if (taken) saved.fees = (saved.fees || 0) + taken;
  return taken;
}
