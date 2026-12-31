import { metres } from '../../play/gps.js';
import { esc } from '../../play/hud.js';
import { playingMusic } from './passengers.js';
import { JobPanel, key } from './job-panel.js';

const stars = n => `<span class="taxi-stars" aria-label="${n} out of 5 stars">${'★'.repeat(n)}<span>${'★'.repeat(5 - n)}</span></span>`;
const total = stats => stats.trips ? `${stats.trips} trip${stats.trips === 1 ? '' : 's'} · ★ ${(stats.stars / stats.trips).toFixed(1)} · €${stats.money}` : 'Ride requests';
const SIGN = '<path d="M9 8h16l4 15H5zM4 25h26v2H4z"/><text x="17" y="20" text-anchor="middle" font-size="8" font-weight="900">TAXI</text>';

export class TaxiPanel extends JobPanel {
  constructor(taxi) {
    super(taxi, { name: 'Taxi', title: 'Taxi mode', sign: SIGN });
    this.taxi = taxi;
  }

  requests(offers) {
    this.title.textContent = total(this.taxi.stats);
    this.body.innerHTML = !offers ? '<p>Finding passengers…</p>' : !offers.length ? '<p>No rides here. Try another street.</p>' + key(1, 'Check again') :
      offers.map(({ passenger, pickup, drop, distance, fare }, i) => key(i + 1,
        `<strong>${passenger.name} <small>${passenger.note}</small></strong><b>€${fare}</b><span>${metres(distance)} · ${esc(pickup.name)}</span><span>↳ ${esc(drop.name)}</span>`)).join('');
    this.body.className = 'taxi-list';
  }

  start() {
    const { passenger, pickup } = this.taxi.trip;
    this.title.textContent = `Pick up ${passenger.name}`;
    this.body.className = 'taxi-trip';
    this.body.innerHTML = `<div><b></b><time></time></div><strong>${esc(pickup.name)}</strong><p role="status"></p><footer></footer>`;
    this.time = this.body.querySelector('time');
    this.score = this.body.querySelector('b');
    this.line = this.body.querySelector('p');
    this.actions = this.body.querySelector('footer');
    this.seconds = null;
    this.last = '';
    this.update();
  }

  board() {
    const { passenger, drop } = this.taxi.trip;
    this.title.textContent = `Drop off ${passenger.name}`;
    this.body.querySelector('strong').textContent = drop.name;
  }

  update() {
    const { left, cabin, reason, rating, near, drive: { radio, gps } } = this.taxi;
    this.count(left, 'Drop-off in', 'Overdue');
    const music = playingMusic(radio), prompt = cabin?.prompt;
    const id = [rating, reason, near, cabin?.line, cabin?.air, cabin?.pace, music, radio.on, prompt].join('|');
    if (this.last === id) return;
    this.last = id;
    this.score.innerHTML = rating ? stars(rating) : 'To pickup';
    const directions = gps().saved.line ? 'Follow the blue line' : 'Follow the map';
    this.line.textContent = near ? 'Stop in the blue ring' : cabin ? cabin.line : `${directions} and stop in the ring.`;
    const warning = reason || (cabin?.pace === 1 ? 'Great pace!' : cabin?.pace === -1 ? 'Slow down!' : '');
    if (warning) this.score.append(` · ${warning}`);
    this.actions.innerHTML = cabin ? key(1, radio.on && !music ? 'Radio off' : 'Music', radio.on) + key(2, 'A/C', cabin.air) + (prompt ? key(3, esc(prompt)) : '') : '';
  }

  receipt(starsEarned, paid, review) {
    this.title.textContent = total(this.taxi.stats);
    this.body.className = 'taxi-receipt';
    this.body.innerHTML = `<div>${stars(starsEarned)} <b>+€${paid}</b></div><p>${this.taxi.trip.passenger.name}: ${esc(review)}</p>${key(1, 'Next requests')}`;
  }
}
