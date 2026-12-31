import { metres } from '../../play/gps.js';
import { esc } from '../../play/hud.js';
import { clock, JobPanel, key } from '../taxi/job-panel.js';
import './delivery.css';

const SIGN = '<path d="M8 7h18v3H8zM9 11h16v13H9zM5 26h24v2H5z"/><path class="cut" d="m13 17 3 3 6-6" fill="none" stroke-width="2.4"/>';
const total = s => s.drops ? `${s.rounds} round${s.rounds === 1 ? '' : 's'} · €${s.money}` : 'Orders near by';

export class DeliveryPanel extends JobPanel {
  constructor(delivery) {
    super(delivery, { name: 'Express Delivery', title: 'Express Delivery', kind: 'delivery', sign: SIGN });
  }

  requests(offers) {
    this.title.textContent = total(this.job.stats);
    this.body.className = 'taxi-list';
    this.body.innerHTML = !offers ? '<p>Asking the kitchens…</p>' : !offers.length ? '<p>No kitchen wants you here. Try another street.</p>' + key(1, 'Ask again') :
      offers.map(({ place, way, drops, fee }, i) => key(i + 1,
        `<strong>${esc(place)}</strong><b>€${fee}</b><span>${metres(way)} · 3 deliveries</span><span>↳ ${esc(drops.map(p => p.name).join(', '))}</span>`)).join('');
  }

  start() {
    this.said = '';
    this.body.className = 'taxi-trip';
    this.body.innerHTML = '<div><b></b><time></time></div><strong></strong><p role="status"></p><ol></ol>';
    [this.food, this.time, this.place, this.line, this.stops] = ['b', 'time', 'strong', 'p', 'ol'].map(q => this.body.querySelector(q));
  }

  /** A new place to go to. */
  head() {
    const { job } = this, { round, stop, fetched } = job;
    this.seconds = this.last = null;
    this.title.textContent = fetched ? `${job.open.length} to go` : 'Pick up';
    this.place.textContent = fetched ? `${stop.name}${stop.by ? `, by ${stop.by}` : ''}` : round.place;
    this.stops.innerHTML = round.drops.map((p, i) => `<li>${p.done ? `<span>✓ ${esc(p.client.name)} <i>€${p.paid}</i></span>` : fetched ? key(i + 1, `${p.client.name} <i>${esc(p.name)}</i>`, p === stop) : `<span>${p.client.name} <i>${esc(p.name)}</i></span>`}</li>`).join('');
    this.update();
  }

  ouch() {
    const { OUCH } = this.words, { knocks } = this.job;
    this.said = OUCH[Math.min(knocks, OUCH.length) - 1];
    this.update();
  }

  update() {
    const { job } = this, { fetched, stop, load, near, hand, drive } = job, off = !drive.on;
    this.count(job.left, fetched ? 'Hot for' : 'Ready in', fetched ? 'Cold' : 'Waiting');
    const id = [fetched, load, near, !!hand, off, this.said].join('|');
    if (id === this.last) return;
    this.last = id;
    this.food.textContent = fetched ? this.words.STATE.find(([least]) => load >= least)[1] : `Orders: ${job.round.drops.length}`;
    this.food.classList.toggle('low', load < .75);
    this.line.textContent = off ? 'Get back on, or X drops the round.' : hand ? (fetched ? 'Here they come for it.' : 'Into the box it goes.') : near ? 'Stop in the blue ring.' :
      this.said || (fetched ? `${stop.client.name} is hungry. ${drive.gps().saved.line ? 'Follow the blue line' : 'Follow the map'}.` : `Follow the ${drive.gps().saved.line ? 'blue line' : 'map'} to ${stop.street}.`);
  }

  receipt(paid, record) {
    const { round, stats } = this.job;
    this.title.textContent = total(stats);
    this.body.className = 'taxi-receipt';
    this.body.innerHTML = `<div><b>${record ? 'Your best round' : 'Round done'}</b> <b>+€${paid}</b></div>${round.drops.map(p => `<p>${p.client.name} €${p.paid}: ${p.said}</p>`).join('')}${key(1, 'Next orders')}`;
  }
}
