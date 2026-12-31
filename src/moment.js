import { text } from './transit/clock.js'; import { on } from './play/bus.js';
const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, RAYS = '<path d="M12 2.6v2.200M12 19.200v2.200M2.600 12h2.200M19.200 12h2.200M5.400 5.400l1.500 1.500M17.100 17.100l1.500 1.500M18.600 5.400l-1.500 1.500M6.900 17.100l-1.500 1.500"/>', CLOUD = 'M7 15.500a4 4 0 0 1 .300-8 5.500 5.500 0 0 1 10.500 1.400 3.400 3.400 0 0 1-.300 6.600z';
export const TIMES = [
  ['now', 'Now', icon('<circle cx="12" cy="12" r="8.600"/><path d="M12 7v5l3.400 2"/>')],
  ['morning', 'Morning', icon('<path d="M2.600 18.500h18.800M6 18.500a6 6 0 0 1 12 0M12 3v5M9.700 5.200 12 3l2.300 2.200M3.600 11.500l1.600 1M20.400 11.500l-1.600 1"/>')],
  ['noon', 'Midday', icon('<circle cx="12" cy="12" r="4.200"/>' + RAYS)],
  ['golden', 'Golden hour', icon('<path d="M2.600 18.500h18.800M6 18.500a6 6 0 0 1 12 0M12 8V3M9.700 5.800 12 8l2.300-2.200M3.600 11.500l1.600 1M20.400 11.500l-1.600 1"/>')],
  ['night', 'Night', icon('<path d="M19.800 14.600A8.400 8.400 0 0 1 9.400 4.200a8.400 8.400 0 1 0 10.400 10.400z"/>')],
  ['late', 'Late night', icon('<path d="M17.800 16.600A7.400 7.400 0 0 1 8.600 7.400a7.400 7.400 0 1 0 9.200 9.200z"/><path d="M14.500 4h5l-5 6h5"/>')],
];
export const SKIES = [[0, 'Dry', icon(`<path d="${CLOUD}"/>`)], [1, 'Rain', icon(`<path d="${CLOUD}"/><path d="M8.500 18.500l-.800 2.300M12.500 18.500l-.800 2.300M16.500 18.500l-.800 2.300"/>`)]];
export const GRAPHICS = [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']];
const CSS = `.top { position: absolute; right: 20px; top: 20px; display: flex; align-items: center; gap: 8px }
.top .pick { pointer-events: auto; display: flex; padding: 4px; border-radius: 22px; background: #14161ac9 } .top .pick button { height: 36px; min-width: 36px; padding: 0 13px; border-radius: 18px; color: #fff; font-weight: 600; font-size: 15px; white-space: nowrap; display: flex; align-items: center; justify-content: center; gap: 6px } .top .pick button:hover { background: #ffffff24 } .top .pick button[aria-pressed=true] { background: #fff; color: #14161a } .top .pick svg { width: 21px; height: 21px; display: none } .top .pick i { font-style: normal; font-weight: 500; font-variant-numeric: tabular-nums } .top .pick button:not([aria-pressed=true]) i { display: none }
.top .conditions { display: flex; gap: inherit }
.top .settings { pointer-events: auto; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; color: #fff; background: #14161ac9 }
.top .settings svg { width: 23px; height: 23px }
.top .settings:hover { background: #14161a }
.top .quality { position: relative; align-items: center; cursor: pointer; font-size: 15px; font-weight: 600 }
.top .quality b { margin: 0 11px; font-weight: inherit }
.top .quality select { appearance: none; align-self: stretch; padding: 0 28px 0 12px; border: 0; border-radius: 20px; font: inherit; text-align: center; color-scheme: light; color: #14161a; background: #fff; cursor: pointer }
.top .quality:after { content: ''; position: absolute; right: 17px; width: 6px; height: 6px; border: solid #14161a; border-width: 0 2px 2px 0; transform: translateY(-2px) rotate(45deg); pointer-events: none }
@media (max-width: 1240px) { .top .pick button { padding: 0 9px } }
@media (max-width: 1160px) {
  .taxi .top > .pick svg { display: block }
  .taxi .top > .pick span, .taxi .top > .pick i { display: none }
}
@media (max-width: 1023px) {
  .top .pick button { padding: 0 6px }
  .top .pick svg { display: block }
  .top .pick span, .top .pick i { display: none }
  .top .quality b { margin: 0 8px }
}
@media (max-width: 720px) { .top .quality b { display: none } }
@media (max-width: 680px) { .top { right: 12px; top: 12px; gap: 6px } .top .settings { width: 40px; height: 40px } .top .pick { padding: 3px } .top .pick button { height: 34px; min-width: 34px; padding: 0 6px } }
@media (max-width: 600px) { .top { flex-direction: column; align-items: flex-end } }
@media (max-width: 380px) { .top .quality select { padding: 0 23px 0 8px; font-size: 14px } .top .quality:after { right: 13px } }
.top.under .pick { display: none }`;

export class Moment {
  /** Reads the saved choices, not the detail level Auto currently draws. */
  constructor(root, saved, { when, sky, quality, pause }) {
    this.saved = saved; const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
    const row = (parent, name, list, press) => { const e = document.createElement('div'); e.className = 'pick'; e.setAttribute('role', 'group'); e.setAttribute('aria-label', name); e.innerHTML = list.map(([, label, svg]) => `<button title="${label}" aria-label="${label}">${svg}<span>${label}</span></button>`).join(''); [...e.children].forEach((b, i) => { b.onclick = () => { press(list[i][0]); b.blur(); }; }); parent.append(e); return list.map(([key], i) => [key, e.children[i]]); };
    this.times = row(root, 'Time of day', TIMES, when);
    const conditions = document.createElement('div'); conditions.className = 'conditions'; root.append(conditions);
    this.skies = row(conditions, 'Weather', SKIES, sky);
    const label = document.createElement('label'); label.className = 'pick quality'; label.title = 'Graphics quality';
    label.innerHTML = `<b>${icon('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3M8 20h8"/>')}<span>Graphics</span></b><select aria-label="Graphics quality"></select>`;
    const select = this.quality = label.querySelector('select');
    for (const [key, name] of GRAPHICS) select.add(new Option(name, key));
    select.onkeydown = e => e.stopPropagation();
    select.onchange = () => { quality(select.value); select.blur(); };
    const settings = document.createElement('button');
    settings.className = 'settings';
    settings.title = 'Menu and settings (Esc)';
    settings.setAttribute('aria-label', settings.title);
    settings.innerHTML = icon('<path d="M3 7h8m6 0h4M3 17h4m6 0h8"/><circle cx="14" cy="7" r="3"/><circle cx="10" cy="17" r="3"/>');
    settings.onclick = () => { settings.blur(); pause(); };
    conditions.append(label, settings);
    this.clock = document.createElement('i'); this.times[0][1].append(this.clock); on('below', d => root.classList.toggle('under', !!d.on)); this.show();
  }
  /** Marks what is chosen; the hour stands beside "Now". */
  show() {
    for (const [list, chosen] of [[this.times, this.saved.clock ?? 'now'], [this.skies, +this.saved.rain]]) for (const [key, b] of list) b.setAttribute('aria-pressed', key === chosen);
    if (this.quality.value !== this.saved.quality) this.quality.value = this.saved.quality;
    const t = text(); if (t !== this.t) this.clock.textContent = this.t = t;
  }
}
