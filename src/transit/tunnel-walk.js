import { angleTo } from '../data.js';
import { T, point } from './timetable.js';
import { Floors } from './floor.js';
import { BED, CLEARANCE } from './tunnel.js';
import { survey } from './kit/platform.js';
import { EDGE, SEA, HILL } from './special/urquinaona/plan.js';

const use = '<kbd class="tap">E</kbd>', name = id => T.stations.get(id).name, clean = s => s.replace(/[<&]/g, '');
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function platformEnds(S) {
  const ends = [];
  function add(q, dir, zone, at, half) {
    const t = T.tracks[q.i], line = t.lines.find(l => /^L\d/.test(l));
    if (!line) return;
    const i = t.stops.findIndex(s => s.stop === q.stop), next = t.stops[i + dir];
    if (!next?.stop.station) return;
    const m = q.m + dir * (half + 3);
    ends.push({ ...at, zone, line, station: S.id, to: next.stop.station, track: q.i, W: q.W, dir, m });
  }
  for (const P of (S.beside || S).parts || []) {
    const { V, way, half, zone } = P, mid = (V.B?.side || 0) / 2;
    for (const strip of P.strips) for (const r of strip.rims) {
      const rim = r < 0 ? strip.x0 : strip.x1, x = rim - r * Math.min(.85, (strip.x1 - strip.x0) / 2);
      const rail = V.B && Math.abs(rim - mid) < Math.abs(rim + mid) ? V.B : V.A;
      for (const q of V.all) {
        if (Math.abs(q.side - rail.side) > 1 || Math.abs(q.rail - rail.rail) > 2) continue;
        const shift = (q.x - V.A.x) * Math.sin(V.A.yaw) - (q.z - V.A.z) * Math.cos(V.A.yaw);
        const track = Math.abs(shift) > half ? V.A : q;
        const forward = Math.cos(track.yaw - V.A.yaw) > 0 ? 1 : -1;
        for (const end of [-1, 1]) {
          const s = end * (half - 3.5), [px, pz] = way.out(x, -s);
          const at = P.S.world(px, P.y, pz, way.at(s).yaw + (end > 0 ? Math.PI : 0));
          add(track, end * forward, zone, at, P.part.reach || half);
        }
      }
    }
  }
  if (S.id === 'urquinaona') {
    const V = survey(S.id, S.facts.parts.find(p => p.line === 'L4'));
    for (const q of V.all) {
      const side = Math.cos(q.yaw - S.frame.yaw) > 0 ? 1 : -1, zone = side > 0 ? 'p1' : 'p2';
      for (const z of [HILL, SEA]) {
        const end = Math.sign(z), at = S.world(side * (EDGE + .85), 0, z - end * 3, end < 0 ? Math.PI : 0);
        const mouth = T.tracks[q.i].stub.ends[end < 0 ? 0 : 1];
        add(q, -end * side, zone, at, distance(q, mouth));
      }
    }
  }
  return ends;
}

export function walkway(from, to) {
  const floor = new Floors(), length = (to.m - from.m) * from.dir, count = Math.ceil(length / 3), step = length / count;
  const side = from.line === 'L2' && [from.station, to.station].includes('paral-lel') ? -1 : 1;
  const inner = 1.65, outer = CLEARANCE - .08, middle = (inner + outer) / 2;
  const sample = s => {
    const m = from.m + s * from.dir, p = point(from.W, m), c = side * Math.cos(p.yaw), d = side * Math.sin(p.yaw);
    const at = offset => [p.x + c * offset, p.z + d * offset];
    return { at, y: p.y + BED, yaw: p.yaw + (from.dir < 0 ? Math.PI : 0) };
  };
  let a = sample(0);
  floor.wall(a.at(inner), a.at(outer));
  for (let i = 1; i <= count; i++) {
    const b = sample(i * step), start = sample((i - 1) * step - .15), end = sample(i * step + .15);
    floor.run(start.at(middle), end.at(middle), outer - inner, start.y, end.y, { s: (i - 1) * step - .15, top: 4 });
    for (const x of [inner, outer]) floor.wall(a.at(x), b.at(x));
    a = b;
  }
  floor.wall(a.at(inner), a.at(outer));
  const p = sample(4), [x, z] = p.at(middle);
  return { floor, length, side, start: { x, z, y: p.y, yaw: p.yaw } };
}

export class TunnelWalk {
  constructor(below) {
    this.below = below;
    this.foot = below.foot;
    this.foot.more.push(this);
    this.ends = new WeakMap();
  }
  exits(S) {
    if (!this.ends.has(S)) this.ends.set(S, platformEnds(S));
    return this.ends.get(S);
  }
  platform() {
    const F = this.foot;
    if (!F.floor?.now?.startsWith('p') || F.car || F.sat || F.air || !this.below.trains.ready) return null;
    return [...this.below.here].find(S => S.floors === F.floor);
  }
  choices(S) {
    const F = this.foot, choices = new Map();
    for (const e of this.exits(S)) {
      if (e.zone !== F.floor.now || Math.abs(e.y - F.y) > .6) continue;
      const d = distance(e, F.pos), prev = choices.get(e.to);
      if (d < 8 && (!prev || d < distance(prev, F.pos))) choices.set(e.to, e);
    }
    return [...choices.values()];
  }
  keeps(id) { return this.route?.station === id || this.route?.to === id; }
  get place() {
    const w = this.walk;
    if (!w || this.foot.floor !== w.floor) return null;
    return { street: `${w.from.line} · ${name(w.from.station)}`, hood: `${name(w.to.station)} · ${Math.round(w.length - w.s)} m`, cross: '', two: true };
  }
  hint() {
    if (this.walk) {
      const end = this.end();
      if (end) return `${use} Climb to ${clean(name(end.station))}`;
      return this.walk.passage.mesh ? `${use} Leave tunnel` : `${use} Leave track walk`;
    }
    if (this.route) return `Loading ${clean(name(this.route.to))}…`;
    const S = this.platform();
    if (!S) return '';
    const L = this.choices(S);
    if (L.length > 1) return `${use} Choose a tunnel`;
    if (L.length) return [`${use} Walk along ${L[0].line} to ${clean(name(L[0].to))}`, this.below.trains.driver?.hint()].filter(Boolean).join(' · ');
    if (!this.exits(S).some(e => e.zone === S.floors.now)) return '';
    const train = this.below.trains.ride?.hint();
    return [train, 'Tunnel walks at the platform ends'].filter(Boolean).join(' · ');
  }
  key(k) {
    if (k !== 'use') return false;
    const F = this.foot;
    if (this.walk) {
      const end = this.end();
      if (end) this.leave(end);
      else F.ask.show({ chat: true, title: 'Leave the walk?', options: [{ text: 'Keep walking' }, { text: `Return to ${name(this.route.station)}`, go: () => this.leave(this.walk?.from) }] });
      return true;
    }
    if (this.route) return true;
    const S = this.platform(), L = S && this.choices(S);
    if (!L?.length) return false;
    if (L.length === 1) this.enter(S, L[0]);
    else F.ask.show({ chat: true, title: 'Walk through the tunnel', options: [...L.map(e => ({ text: name(e.to), note: e.line, go: () => this.enter(S, e) })), { text: 'Stay on the platform' }] });
    return true;
  }
  async enter(S, from) {
    if (this.platform() !== S || this.route) return;
    this.route = from;
    try {
      const next = await this.below.need(from.to);
      if (this.route !== from || this.platform() !== S || !this.choices(S).includes(from)) return;
      const exits = this.exits(next).filter(e => e.to === S.id && e.line === from.line);
      const entries = this.exits(S).filter(e => e.to === next.id && e.line === from.line);
      const entry = [from, ...entries].find(a => exits.some(b => b.track === a.track));
      if (!entry) throw new Error(`Missing platform for ${from.line} at ${from.to}`);
      const to = exits.find(e => e.track === entry.track);
      const { floor, length, side, start } = walkway(entry, to);
      const tunnels = this.below.trains.tunnels;
      const passage = await tunnels.passage(entry.W, entry.m - 3 * entry.dir, to.m + 3 * entry.dir, side);
      if (this.route !== from || this.platform() !== S || !this.choices(S).includes(from)) {
        this.dispose(passage);
        return;
      }
      for (const other of this.below.here) if (!this.keeps(other.id)) this.below.drop(other.id);
      this.walk = { floor, length, from, to, entry, s: 4, yaw: start.yaw, S, next, passage };
      tunnels.home.visible = false;
      if (passage.mesh) this.below.add(passage.mesh);
      this.foot.land(floor, start.x, start.z, start.y, start.yaw);
    } catch (e) {
      console.error('tunnel', e);
      if (this.route === from) this.foot.ui.toast('Tunnel unavailable', `Could not load ${name(from.to)}. Try again.`, '', 3500);
    } finally {
      if (!this.walk && this.route === from) this.route = null;
    }
  }
  end() {
    const w = this.walk;
    return w.s < 6 ? w.from : w.length - w.s < 6 ? w.to : null;
  }
  dispose({ mesh }) {
    if (!mesh) return;
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  stop() {
    this.dispose(this.walk.passage);
    this.below.trains.tunnels.home.visible = true;
    this.walk = this.route = null;
  }
  leave(end) {
    const w = this.walk;
    if (!w || !end || this.foot.floor !== w.floor) return;
    const S = end === w.to ? w.next : w.S;
    this.stop();
    const landing = { x: end.x, z: end.z };
    S.floors.now = end.zone;
    S.floors.resolve(landing, .32, end.y);
    this.foot.land(S.floors, landing.x, landing.z, end.y, end.yaw);
    S.floors.now = end.zone;
    this.below.drop(end === w.to ? w.S.id : w.next.id);
  }
  frame() {
    if (this.walk && this.foot.floor !== this.walk.floor) this.stop();
  }
  update() {
    const w = this.walk, F = this.foot;
    if (!w) return;
    if (F.floor !== w.floor || F.car) { this.stop(); return; }
    const p = F.pos, q = w.floor.piece(p.x, p.z, F.y);
    if (!q) return;
    w.s = Math.max(0, Math.min(w.length, q.s + (p.x - q.ax) * q.ux + (p.z - q.az) * q.uz));
    const { W, m, dir } = w.entry;
    const yaw = point(W, m + w.s * dir).yaw + (dir < 0 ? Math.PI : 0);
    F.yaw += angleTo(w.yaw, yaw);
    w.yaw = yaw;
  }
}
