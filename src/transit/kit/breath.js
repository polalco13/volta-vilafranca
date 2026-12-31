// Building goes on beside the game. Stations, tunnels and trains share one slot of a few milliseconds after each picture: `await breath()` between two pieces of work goes straight on while there is time left in it, and else waits for its turn in the next.
const LONG = 9, turns = [], line = new MessageChannel(); const CALM = 4.5, WAITED = 11, COVERED = 40; let slot = CALM, until = 0, asked = false, since = 0;
/** One piece of work after the other, as long as the slot lasts. */
const pump = () => { if (!turns.length) return; if (performance.now() < until) { since = performance.now(); turns.shift()(); line.port2.postMessage(0); } else ask(); };
line.port1.onmessage = pump;
const open = () => { asked = false; since = 0; until = performance.now() + slot; pump(); };
/** Behind a picture, when nobody plays, nearly the whole time belongs to the building; 'waited': the street is in sight, but somebody stands and waits. */
export const hurry = on => { slot = on === 'waited' ? WAITED : on ? COVERED : CALM; };
/** After the next picture; a page nobody looks at has no pictures, so a timer stands by. */
function ask() { if (asked) return; asked = true; let on = true; const go = () => { if (on) { on = false; open(); } }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 60); }
/** Null while the slot lasts, or a promise for the next one. window.SLOW = [] gathers the pieces that took too long, with the place they ended. */
export const breath = () => { const t = performance.now(); if (window.SLOW && since && t - since > LONG) window.SLOW.push(Math.round(t - since) + ' ' + new Error().stack.split('\n').slice(2, 5).map(q => q.trim().replace(/^at (async )?/, '').replace(/\(?http\S*\/([^/]+)\)?$/, '$1')).join(' < ')); since = 0; if (t < until) { since = t; return null; } return new Promise(ok => { turns.push(ok); ask(); }); };
