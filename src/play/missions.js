import { project } from '../data.js';
import { BCN } from '../city.js';
import { MISSIONS as TOWN, STRAIGHT } from '../cities/vilafranca-missions.js';
import { ELSEWHERE } from '../cities/vilafranca-places.js';
import { contacts, dispatches } from '../pigeon/dispatches.js';
import { STARTS } from '../places.js';
import { on } from './bus.js';
import { RUNS } from './spots.js';
import { onRambla } from './thieves.js';
import './missions.css';

const MACBA = BCN ? RUNS.find(r => r.id === 'macba').at : RUNS.find(r => r.id === 'jaume').at;
const ESPANYA = BCN ? project(...STARTS.find(([name]) => name === 'Plaça d’Espanya').slice(1, 3)) : [1e6, 1e6];
const near = (p, [x, z], radius) => Math.hypot(p.x - x, p.z - z) < radius;
/** Within so many metres of the line from a to b? */
const along = (p, [[ax, az], [bx, bz]], radius) => { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * u - p.x, az + dz * u - p.z) < radius; };

const TITLES = { ride: 'Bike missions', foot: 'Walking missions', pigeon: 'Pigeon missions', drive: 'Car missions' };
const MISSIONS = {
  ride: [
    ['hop', 'Land a bunny hop', 'Tap Space and land on both wheels.'],
    ['wheelie', 'Wheelie for 10 m', 'Hold K while riding. Balance with W and S.'],
    ['macba', 'Land a trick at MACBA', 'Find MACBA on the map. Try a hop off the steps in the square.'],
    ['phone', 'Steal a phone', 'Turn on the mask. Press E near a marked phone.'],
    ['thief', 'Catch a thief', 'On La Rambla, catch the marked thief with your phone. Dodge the others or press E to shove them aside.'],
  ],
  foot: [
    ['seat', 'Grab a seat', 'Press E beside an empty bench or café chair.'],
    ['sprint', BCN ? 'Sprint down La Rambla' : 'Sprint down a rambla', BCN ? 'Hold Shift and W on La Rambla, south of Plaça de Catalunya.' : 'Hold Shift and W on Rambla de Nostra Senyora or Rambla de Sant Francesc.'],
    ['transit', 'Catch a bus or train', 'Press E at metro stairs to go down. Walk through an open train or bus door.'],
    ['basilica', 'Visit Sagrada Família', 'Join the queue at the Nativity or Passion entrance and walk inside.'],
    ['zoo', 'Visit Zoo Barcelona', 'Walk into the zoo and press E at an enclosure to watch an animal.'],
    ['row', 'Row on the Ciutadella lake', 'Press E at the west jetty in Parc de la Ciutadella, then W to row.'],
    ['jump', 'Jump off a tower', 'Press E at the lift of Torre Glòries, go to the end of the board and press Space. Space again opens the parachute.'],
    ['interview', 'Finish a job interview', 'Press E at a company door. Stay for the verdict, hired or not.'],
  ],
  pigeon: [
    ['climb', 'Fly 60 m above ground', 'Hold W to climb. Try over a wide square.'],
    ['drop', BCN ? 'Leave a gift on La Rambla' : 'Leave a gift on a rambla', `Fly over ${BCN ? 'La Rambla' : 'Rambla de Nostra Senyora'} and press Space. Eat with E to refill.`],
    ['snack', 'Steal a snack', 'Fly close to someone holding food and press E.'],
    ['perch', 'Perch on a stranger', 'Brake with S just above someone’s head or shoulder.'],
    ['hat', 'Hit a hat', 'Press C to aim. Move the sight with WASD or drag. Press Space when it turns gold.'],
    ['claws', 'Claw dive a lookout · F', 'Start a secret delivery with J. Within 42 m of a lookout, Q locks on and F dives with claws.'],
    ['dispatch', 'Secret missions · J', ''],
  ],
  drive: [
    ['speed', 'Hit 100 km/h', 'Hold W and Shift on a long straight.'],
    ['slide', 'Slide round a bend', 'At speed, steer and hold Space for the handbrake.'],
    ['boost', 'Boost at Plaça d’Espanya', 'Use Shift with W at the roundabout by Montjuïc.'],
    ['race', 'Finish a street race', 'Press Enter at a gold ring and cross the finish line.'],
    ['escape', 'Lose the police', 'Take a car with a driver. Break line of sight and hide in a side street.'],
  ],
};

/** The list of a city: another one has its own in place of those that need Barcelona. */
const LISTS = BCN ? MISSIONS : Object.fromEntries(Object.entries(MISSIONS).map(([mode, rows]) => [mode, [...rows.filter(([id]) => !ELSEWHERE.has(id)), ...(TOWN[mode] || [])]]));

const EASY = new Set(['hop', 'wheelie', 'seat', 'sprint', 'transit', 'climb', 'drop', 'speed', 'slide', 'train', 'crypt', 'beasts', 'straight']);
const HARD = new Set(['thief', 'interview', 'hat', 'claws', 'dispatch', 'escape']);

export class Missions {
  constructor(play) {
    this.play = play;
    this.done = play.saved.missions ||= {};
    this.tracked = play.saved.trackedMissions ||= {};
    this.panel = document.createElement('section');
    this.panel.className = 'missions off';
    this.panel.innerHTML = '<button aria-expanded="false"><b></b><span aria-live="polite"></span></button><div class="segments"></div><ol></ol>';
    play.ui.root.append(this.panel);
    const [heading, , list] = this.panel.children;
    heading.onclick = () => {
      this.open = !this.open;
      this.hint = false;
      this.update();
    };
    list.onclick = e => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.dataset.track) return play.walk.pigeon.courier.start();
      if (button.dataset.locate) return play.walk.pigeon.courier.post.beacon.locate();
      if (button.dataset.way) {
        const { name, at } = LISTS[this.mode].find(([id]) => id === button.dataset.way)[3], [x, z] = project(...at);
        play.walk.gps()?.set({ x, z, name });
        return play.ui.toast(name, 'Follow the line on the map.', '', 2600);
      }
      if (this.open) {
        this.tracked[this.mode] = button.dataset.id;
        play.ui.save();
        this.open = false;
        this.hint = true;
      } else this.hint = !this.hint;
      this.update();
    };
    this.panel.addEventListener('click', e => { if (e.detail) play.walk.canvas.focus(); });
    on('combo', ({ ids }) => {
      if (ids.includes('hop') || ids.includes('high')) this.complete('ride', 'hop');
      if (near(play.bike.pos, MACBA, 42)) this.complete('ride', BCN ? 'macba' : 'square');
    });
    on('wheeling', ({ dist }) => { if (dist >= 10) this.complete('ride', 'wheelie'); });
    on('snatch', e => { if (e.value != null) this.complete('ride', 'phone'); });
    on('thiefdown', () => this.complete('ride', 'thief'));
    on('board', e => this.complete('foot', BCN ? 'transit' : e.car?.train ? 'train' : ''));
    on('vila', ({ id }) => this.complete('foot', id)); // what only Vilafranca has: src/vila
    on('inside', e => { if (e.on && !e.bird) this.complete('foot', 'basilica'); });
    on('rowed', () => this.complete('foot', 'row'));
    on('watchedanimal', () => this.complete('foot', 'zoo'));
    on('parachuted', () => this.complete('foot', 'jump'));
    for (const result of ['hired', 'rejected']) on(result, () => this.complete('foot', 'interview'));
    on('drop', ({ x, z }) => { if (onRambla(play.streets, x, z)) this.complete('pigeon', 'drop'); });
    on('eat', e => { if (e.from === 'hand' && !e.contact) this.complete('pigeon', 'snack'); });
    on('clawDive', () => this.complete('pigeon', 'claws'));
    on('dispatchDelivered', ({ index }) => {
      if (index + 1 === dispatches.length) this.complete('pigeon', 'dispatch');
      this.changed = true;
    });
    on('landed', e => { if (e.what === 'head' || e.what === 'shoulder') this.complete('pigeon', 'perch'); });
    on('splat', e => { if (e.own && e.on === 'hat') this.complete('pigeon', 'hat'); });
    on('race', e => { if (e.state === 'done' && !e.solo) this.complete('drive', 'race'); });
    on('gotaway', () => this.complete('drive', 'escape'));
  }
  complete(mode, id) {
    if (!id || this.done[id] || !this.play.day.on || this.play.mode() !== mode) return;
    this.done[id] = true;
    if (this.tracked[mode] === id) delete this.tracked[mode];
    this.play.ui.save();
    this.changed = true;
  }
  check(mode) {
    const { walk, drive, streets, I } = this.play;
    if (mode === 'foot') {
      const { foot } = walk;
      if (walk.seat) this.complete(mode, 'seat');
      if (!this.done.sprint && !foot.away && I.sprint && foot.v > 4 && onRambla(streets, foot.pos.x, foot.pos.z)) this.complete(mode, 'sprint');
    } else if (mode === 'pigeon') {
      const { bird } = walk.pigeon;
      if (bird.mode === 'air' && bird.over >= 60) this.complete(mode, 'climb');
    } else if (mode === 'drive') {
      const c = drive.body;
      if (c.speed * 3.6 >= 100) this.complete(mode, 'speed');
      if (c.held && Math.abs(c.slide) > 2 && Math.abs(c.spin) > .3) this.complete(mode, 'slide');
      if (drive.boost.on && near(c, ESPANYA, 100)) this.complete(mode, 'boost');
      if (!BCN && drive.boost.on && along(c, STRAIGHT, 14)) this.complete(mode, 'straight');
    }
  }
  show(mode) {
    const rows = LISTS[mode];
    this.play.hud.show(this.panel, !!rows);
    if (!rows || this.mode === mode && !this.changed) return;
    if (mode !== this.mode) {
      this.mode = mode;
      this.open = this.hint = false;
    }
    this.update();
  }
  update() {
    const [heading, progress, list] = this.panel.children, rows = LISTS[this.mode];
    const remaining = rows.filter(([id]) => !this.done[id]);
    const goal = remaining.find(([id]) => id === this.tracked[this.mode]) ?? remaining[0];
    const n = rows.length - remaining.length;
    heading.firstChild.textContent = TITLES[this.mode];
    heading.lastChild.textContent = `${n}/${rows.length}`;
    heading.setAttribute('aria-expanded', String(this.open));
    this.panel.classList.toggle('complete', !goal);
    progress.innerHTML = rows.map((_, i) => i < n ? '<i class="filled"></i>' : '<i></i>').join('');
    list.innerHTML = rows.map(row => {
      if (!this.open && row !== goal) return '';
      const [id, title, hint, place] = row;
      const level = EASY.has(id) ? 'Easy' : HARD.has(id) ? 'Hard' : 'Medium';
      const state = this.done[id] ? 'disabled' : this.open ? `aria-pressed="${row === goal}"` : `aria-expanded="${this.hint}"`;
      const detail = this.open ? `<i class="difficulty" role="img" aria-label="${level}" title="${level}"></i>` : '';
      return `<li><button data-id="${id}" ${state}>${title}${detail}</button><p>${hint}${place ? `<span><button data-way="${id}">Show me the way</button></span>` : ''}</p></li>`;
    }).join('');
    if (!goal && !this.open) list.innerHTML = '<li>All missions complete</li>';
    if (!this.open && this.hint && goal?.[0] === 'dispatch') {
      const index = this.play.walk.pigeon.courier.checkpoint;
      const from = contacts[index];
      list.querySelector('p').innerHTML = `<b>${dispatches[index].title} · ${index + 1}/${dispatches.length}</b><br>Fly into the gold rings at ${from.place} to meet ${from.name}. ${from.why}<span><button data-track="start">${index ? 'Resume' : 'Start'}</button><button data-locate="map">Show on map</button></span>`;
    }
    list.scrollTop = 0;
    this.changed = false;
  }
}
