import { TOP, LOW, EMERGENCY } from './motion.js';
import { lateness } from './screens.js';

const CSS = `#ui.attrain::after{content:'';position:absolute;inset:auto 0 0;height:170px;background:linear-gradient(#0000,#000a);pointer-events:none}
#ui.attrain :is(.quick-keys,.meter,.points,.spec,.where,.speed,.wind,.swap,.hint,.missions,.tut){display:none}
.tdrive{position:fixed;inset:0;pointer-events:none;color:#fff;font:500 14px/1.3 var(--font-sans);z-index:5;text-shadow:0 1px 6px #000a}
.tdrive .td-go{position:absolute;left:max(22px,env(safe-area-inset-left));bottom:22px;width:min(330px,44vw)}
.tdrive .td-go b{display:block;font-size:26px;line-height:1.1;margin:5px 0 8px}
.tdrive .td-go i{font-style:normal;font-weight:700;border-radius:5px;padding:2px 8px;margin-right:7px}
.tdrive .td-bar{height:4px;border-radius:2px;background:#ffffff38;overflow:hidden}.tdrive .td-bar span{display:block;height:100%}
.tdrive .td-row{display:flex;justify-content:space-between;margin-top:6px;font-variant-numeric:tabular-nums}
.tdrive .td-hand{position:absolute;right:max(22px,env(safe-area-inset-right));bottom:22px;display:grid;gap:8px;justify-items:end;text-align:right}
.tdrive .td-say{font-weight:600;min-height:19px}.tdrive .td-say.td-bad{color:#ff8a76}
.tdrive .td-notch{display:flex;align-items:center;gap:9px;background:#101418c7;border-radius:12px;padding:6px 8px}
.tdrive .td-cells{display:flex;gap:3px}.tdrive .td-cells span{width:9px;height:17px;border-radius:2px;background:#ffffff2e}
.tdrive button{pointer-events:auto;font:600 14px/1 var(--font-sans);color:#fff;background:#101418c7;border:1px solid #ffffff2b;border-radius:10px;padding:11px 13px;min-height:42px;cursor:pointer}
.tdrive button:hover{background:#2a3138}.tdrive button.td-stop{background:#b3261e;border-color:#b3261e}.tdrive button.td-on{border-color:#4fd08a}
.tdrive .td-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.tdrive kbd{font:600 11px/1 var(--font-sans);opacity:.72;margin-left:6px}
@media(max-width:760px){.tdrive kbd{display:none}.tdrive .td-go b{font-size:20px}.tdrive .td-go,.tdrive .td-hand{bottom:14px}}`;
const NAME = n => n === EMERGENCY ? 'Emergency' : n > 0 ? `Power ${n}` : n < 0 ? `Brake ${-n}` : 'Neutral';
const clock = s => [s / 3600 % 24, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');

/** What a driver reads and touches on the screen. `act(name)` hears power, brake, doors, stop, assist, view and leave. */
export class Hud {
  constructor(root, act) {
    const box = this.box = document.createElement('div'); box.className = 'tdrive'; box.hidden = true;
    const cells = Array.from({ length: TOP - LOW + 1 }, () => '<span></span>').join('');
    box.innerHTML = `<style>${CSS}</style><div class="td-go"><i></i><span class="td-to"></span><b></b><div class="td-bar"><span></span></div><div class="td-row"><span class="td-far"></span><span class="td-speed"></span></div><div class="td-row"><span class="td-late"></span><span class="td-limit"></span></div></div>
<div class="td-hand"><div class="td-say" role="status"></div><div class="td-notch"><button data-act="brake" aria-label="Brake one step (S)">−</button><div class="td-cells">${cells}</div><button data-act="power" aria-label="Power one step (W)">+</button></div><div class="td-acts"><button data-act="doors">Doors<kbd>E</kbd></button><button data-act="stop" class="td-stop">Emergency brake<kbd>Space</kbd></button></div><div class="td-acts"><button data-act="assist" class="td-assist">Stop assist<kbd>C</kbd></button><button data-act="view">View<kbd>V</kbd></button><button data-act="leave">Leave the cab<kbd>B</kbd></button></div></div>`;
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); act(b.dataset.act); });
    this.root = root; root.append(box); const at = q => box.querySelector(q);
    this.part = { line: at('.td-go i'), to: at('.td-to'), name: at('.td-go b'), bar: at('.td-bar span'), far: at('.td-far'), speed: at('.td-speed'), late: at('.td-late'), limit: at('.td-limit'), say: at('.td-say'), cells: [...box.querySelectorAll('.td-cells span')], assist: at('.td-assist') }; this.was = {};
  }
  show(on) { this.box.hidden = !on; this.root.classList.toggle('attrain', on); }
  put(k, v) { if (this.was[k] === v) return; this.was[k] = v; this.part[k].textContent = v; }
  update(q, say, bad) {
    const P = this.part; this.put('line', q.line); this.put('to', `${q.standing ? 'At the platform' : 'Next stop'} · ${q.to}`); this.put('name', q.name);
    this.put('far', q.standing ? q.due === null ? 'End of the line' : `Leave at ${clock(q.due)}` : q.gap > 995 ? `${(q.gap / 1000).toFixed(1)} km` : `${q.gap < 25 ? q.gap.toFixed(1) : Math.round(q.gap)} m`);
    this.put('speed', `${Math.round(q.speed)} km/h`); this.put('limit', `Limit ${Math.round(q.standing ? q.limit : q.permitted)}`); this.put('late', Math.abs(q.lag) < 10 ? 'On time' : `${lateness(q.lag).slice(1)}${q.lag > 0 ? ' late' : ' early'}`); this.put('say', say || NAME(q.notch));
    P.say.classList.toggle('td-bad', !!bad); P.assist.classList.toggle('td-on', q.assist); P.line.style.background = P.bar.style.background = q.color; P.line.style.color = q.text; P.bar.style.width = `${(q.share * 100).toFixed(1)}%`;
    P.cells.forEach((e, i) => { const v = LOW + i, on = v === 0 || v > 0 && q.notch >= v || v < 0 && q.notch <= v; e.style.background = q.notch === EMERGENCY ? '#ff5a48' : on ? v > 0 ? '#4fd08a' : v < 0 ? '#f2b632' : '#fff' : ''; });
  }
}
