// The nightclub at Carrer dels Almogàvers 122: the door, the music in the street, and one night inside with a floor to dance on and a bar. Made like src/poblenou/index.js: a small part that waits, and loads the rest when she comes near. docs/NIGHTCLUB.md.
import { Color, Mesh, MeshStandardMaterial, CylinderGeometry } from 'three';
import { U, clamp } from '../data.js';
import { LOOK } from '../light/finish.js';
import { Stage } from '../inside/stage.js';
import { ADDRESS, NAME, clubHouse, ground, toWall, toWorld, wall } from './site.js';

/** From how far the club is heard, and how the picture is developed inside: without this the eye would open until the black walls are grey. */
const HEAR = 85, DARK = { key: .06, con: 1.14, sat: 1.2, bloom: .14, open: .1 };
const DRINKS = [['Aigua amb gas', 'Sparkling water, very cold', 0xd8ecf2], ['Llimonada', 'Lemons, mint, no hurry', 0xe9dc6a], ['Tònica amb llimona', 'It glows a little under the blue lamps', 0xa9c8ff], ['Taronja i gingebre', 'Orange and ginger', 0xf08a2a]];
const ease = (a, b, t) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

export class Nightclub {
  constructor(below) {
    this.b = below; this.G = below.G; this.foot = below.foot; this.foot.more.push(this); const [x, z] = toWorld(0, 2.4);
    const pin = this.G.gps?.add({ id: 'nightclub', x, z, icon: 'door', label: NAME, data: { text: 'Walk up to the door and press E. Open at any hour.', address: ADDRESS, search: ['razzmatazz', 'nightclub', 'discoteca', 'club', 'dance'] } });
    if (pin?.data) pin.data.visit = inside => this.visit(inside);
  }
  get on() { return !!this.room && this.foot.floor === this.room.floors; }
  get place() { return { street: NAME, hood: this.foot.y > this.room.floors.fy + 3 ? 'Balcony' : 'Poblenou', cross: '', two: true }; }
  get plan2d() {
    const F = this.room.floors; return this.map ??= {
      names: [[0, -12, 'DJ'], [16.5, 1.5, 'Bar'], [0, 14, 'Way out']].map(([a, b, text]) => { const [x, z] = F.out(a, b); return { x, z, text, turn: F.fa }; }),
      draw(g, x, z, k, cx, cy, w, h, night) {
        const area = (a, b, c, d, fill) => { g.beginPath(); for (const p of [[a, b], [c, b], [c, d], [a, d]]) g.lineTo(...F.out(...p)); g.closePath(); g.fillStyle = fill; g.fill(); };
        g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = night ? '#16141d' : '#cfcad8'; g.fillRect(0, 0, w, h); g.setTransform(k, 0, 0, k, cx - x * k, cy - z * k);
        area(-20, -15, 20, 15, night ? '#393348' : '#f6f2ff'); area(-9, -15, 9, -9, night ? '#6a4fb0' : '#b9a2f0'); area(17, -5, 20, 8, night ? '#a03a34' : '#f0a49a');
        g.strokeStyle = night ? '#b5accb' : '#6d6580'; g.lineWidth = .3; g.beginPath(); for (const l of F.walls) if (l.y0 < F.fy + 1) { g.moveTo(l.ax, l.az); g.lineTo(l.bx, l.bz); } g.stroke();
      },
    };
  }

  // ---------- in the street
  load() { return this.loading ??= Promise.all([import('./music.js'), import('./crowd.js'), import('./hall.js'), import('./dances.js')]).then(L => this.parts = L).catch(e => { setTimeout(() => this.loading = null, 5000); throw e; }); }
  frame() {
    if (this.room && !this.on) this.end();
    const f = this.foot, eye = this.G.camera.position, d = this.on ? 0 : Math.hypot(eye.x - wall.x, eye.z - wall.z), near = d < HEAR && (this.on || !f.away), mixer = this.G.sound.m;
    if (near && !this.parts && !this.loading) this.load().catch(e => console.error(NAME, e));
    const M = this.parts?.[0], now = this.now = near && M ? M.moment() : null; clubHouse.now?.glow(U.uNight.value, now?.pulse ?? .4);
    if (this.music && this.music.m !== mixer) { this.music.stop(); this.music = null; } // tools listen on a tape of their own
    if (now && mixer) { this.music ??= new M.Music(mixer); this.listen(d, eye); this.music.tick(); } else if (this.music?.level) { this.music.hear(0, 0); this.music.tick(); }
    const people = this.G.traffic.people, late = U.uNight.value > .4, close = !this.on && !f.away && d < 55;
    if (this.outside && (!close || this.outside.gone || this.outside.queue !== late)) { this.outside.leave(); this.outside = null; }
    if (close && !this.outside && this.parts && clubHouse.now) this.outside = this.parts[1].street(people, ground(this.G.streets), late);
  }
  /** What reaches her ears: all of it inside; through the wall a thud that grows towards the door and fades with height. */
  listen(d, eye) { if (this.on) return this.music.hear(1, 1); const [x, z] = toWall(eye.x, eye.z), door = Math.hypot(x, Math.max(0, z)), k = clamp(1 - Math.min(d, door + 6) / HEAR, 0, 1); this.music.hear(.4 * k * k * clamp(1 - (eye.y - 8) / 32, 0, 1), clamp(1 - door / 9, 0, 1) * .5); }
  near() { const f = this.foot; if (!f.on || f.away || f.act || this.busy) return false; const [x, z] = toWall(f.pos.x, f.pos.z); return Math.abs(x) < 2.2 && z > -.5 && z < 2.6; }
  async visit(inside) {
    const { walk, drive, ui } = this.G; if (this.busy || this.foot.tied()) return; if (this.foot.away || drive?.races.on) return ui.toast(NAME, 'Return to the street first.', '', 2600);
    if (drive?.on) drive.leave(false); await walk.set(...toWorld(0, 1.9), wall.yaw); walk.glide(0); if (inside) await this.enter();
  }
  async enter() {
    if (this.busy || !this.near()) return; this.busy = true; const f = this.foot;
    try {
      await this.load(); this.dances = await this.parts[3].dances(); this.busy = false; if (!this.near()) return; this.busy = true;
      if (!this.stage) { const { scene: s, sky, sun } = this.stage = new Stage(this.b); s.name = NAME; s.background = new Color(0x020203); s.fog.color.setHex(0x120c1c); s.fog.density = .003; s.environmentIntensity = .015; sky.color.setHex(0x8a86c8); sky.groundColor.setHex(0x2a2040); sky.intensity = .1; sun.color.setHex(0xb9b4ff); sun.intensity = .14; }
      this.outside?.leave(); this.outside = null; const room = this.room = this.parts[2].hall(ground(this.G.streets) + .02, this.stage), [x, z] = room.floors.out(0, 12.7); this.stage.scene.add(room.root);
      this.saw = f.view; f.view = 0; f.land(room.floors, x, z, room.floors.fy, wall.yaw); f.blend = null; f.last = [x, z, f.y]; this.G.walk.head = f.yaw; this.G.bike.look = this.G.bike.camPitch = 0; this.b.mode = 'below'; f.loss.stop();
      this.crowd = new this.parts[1].Crowd(this, this.dances); this.G.ui.toast(NAME, 'The floor is straight ahead, the bar on the right.', 'Press E on the floor to dance.', 4200);
    } catch (e) { console.error(NAME, e); if (this.on) this.leave(); else if (this.room) this.end(); this.G.ui.toast(NAME, 'The door is stuck. Press E to try again.', '', 3200); } finally { this.busy = false; }
  }
  leave() { const f = this.foot, [x, z] = toWorld(0, 1.9); f.land(null, x, z, undefined, wall.yaw + Math.PI); f.last = null; this.G.walk.head = f.yaw; if (f.left && !f.left.away && !f.left.dock) f.loss.start(); this.end(); }
  end() {
    this.foot.view = this.saw; this.foot.shot = null; this.crowd?.leave(); const { root } = this.room;
    root.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); const m = o.material; m.map?.dispose(); m.alphaMap?.dispose(); m.dispose(); });
    root.removeFromParent(); this.glass?.removeFromParent(); this.room = this.map = this.dance = this.crowd = null;
  }

  // ---------- on the floor
  /** A dance goes on until she walks off. E on the beat changes the move and counts; the longer the run, the more. */
  start() { const f = this.foot; f.glide(); f.view = 1; f.sat = this.dance = { i: 0, from: null, t: 1, run: 0, best: 0, at: -9, points: 0 }; f.start('dance', Infinity, { pose: t => this.pose(t) }); this.say(); }
  pose(t) {
    const D = this.dance, beat = this.now?.beat ?? 0, P = this.dances.rider(D.i, beat, t); if (D.from === null || (D.t += t - (D.was ?? t), D.was = t, D.t >= .45)) return P;
    const k = ease(0, .45, D.t), Q = this.dances.rider(D.from, beat, t); P.hip.lerpVectors(Q.hip, P.hip, k); for (const n of ['hips', 'chest', 'head']) P[n].copy(Q[n].slerp(P[n], k));
    for (const n of ['handL', 'handR', 'footL', 'footR']) { P[n].p.lerpVectors(Q[n].p, P[n].p, k); P[n].pole.lerpVectors(Q[n].pole, P[n].pole, k); if (P[n].q) P[n].q.copy(Q[n].q.slerp(P[n].q, k)); } return P;
  }
  say() { const { run } = this.dance; this.G.ui.hint(`<kbd class="tap">E</kbd> on the beat: next move${run > 1 ? ` · ${run} in a row` : ''}. Walk to stop`); this.foot.h = ''; }
  move() {
    const D = this.dance, beat = this.now?.beat ?? 0, off = Math.abs((beat + .5) % 1 - .5) * 60 / this.parts[0].BPM; if ((beat - D.at + 256) % 256 < 1.4) return; // once every two beats at most
    Object.assign(D, { at: beat, from: D.i, t: 0, was: undefined, i: (D.i + 1) % this.dances.n }); const hud = this.G.play?.hud, name = this.parts[3].NAMES[D.i];
    if (off < .11) { D.run++; const pts = 10 * Math.min(8, D.run) + (off < .05 ? 10 : 0); D.points += pts; hud?.pop(name, pts, { note: off < .05 ? 'Right on the beat' : 'On the beat' }); this.G.sound.ping(520 + 40 * Math.min(8, D.run), .12, .03); } else { D.run = 0; hud?.pop(name, 0, { note: beat % 1 < .5 ? 'A little late' : 'A little early' }); }
    D.best = Math.max(D.best, D.run); this.say();
  }
  stop() { const D = this.dance, f = this.foot; this.dance = null; f.glide(); f.sat = f.act = null; f.view = 0; f.feet.reset(); f.stand(0); this.G.ui.hint(''); f.h = null; if (D.points) this.G.play?.score?.city('Danced at ' + NAME, D.points, `Best run ${D.best}`); }

  // ---------- at the bar
  order() { this.foot.ask.show({ title: 'La Barra', who: 'What can I get you?', options: [...DRINKS.map(([text, note, color]) => ({ text, note, go: () => this.drink(text, color) })), { text: 'Nothing, thanks', quit: true }] }); }
  async drink(name, color) {
    const { handling } = await import('../play/moves.js'), f = this.foot, len = 4, a = wall.yaw + Math.PI / 2; if (!this.on || f.act) return;
    const glass = this.glass ??= new Mesh(new CylinderGeometry(.032, .026, .12, 16), new MeshStandardMaterial({ roughness: .1, emissiveIntensity: .12, transparent: true, opacity: .8 })); glass.material.color.setHex(color); glass.material.emissive.setHex(color); glass.visible = false; f.bike.hero.root.add(glass);
    this.G.walk.head = f.yaw = a; f.glide(); const { x, z } = f.pos, y = f.y - f.lift, c = Math.cos(a), s = Math.sin(a), shot = f.shot = { from: [x - 1.5 * c + s, y + 1.75, z - 1.5 * s - c], at: [x + s * .2, y + 1.3, z - c * .2], fov: 44 };
    f.start('drink', len, {
      pose: t => { const k = ease(0, .7, t) * (1 - ease(len - .7, len, t)), up = ease(.8, 1.5, t) * (1 - ease(2.6, 3.3, t)), P = handling(t, 0, null, [.2 - .15 * up, 1.06 + .45 * up, -.38 + .17 * up], k); glass.position.copy(P.handR.p).add({ x: -.02, y: .03, z: -.06 }); glass.rotation.x = up * .9; glass.visible = t > .35 && t < len - .3; return P; },
      end: () => { glass.removeFromParent(); if (f.shot === shot) { f.glide(); f.shot = null; } f.wind = 1; },
    });
    this.G.ui.toast(name, 'On the house tonight.', '', 2600);
  }

  // ---------- keys and picture
  action() {
    if (!this.on) return this.near() && ['Enter ' + NAME, () => this.enter()];
    const f = this.foot, F = this.room.floors, dx = f.pos.x - F.fx, dz = f.pos.z - F.fz, x = dx * F.c + dz * F.s, z = dz * F.c - dx * F.s; if (f.act || f.shot || f.ask.open || f.y > F.fy + 1) return;
    if (z > 12.2 && Math.abs(x) < 2.6) return ['Leave · ' + NAME, () => this.leave()];
    if (x > 15.2 && z > -5.4 && z < 8.4) return ['Order at the bar', () => this.order()];
    if (Math.abs(x) < 14.6 && z < 10.6) return ['Dance', () => this.start()];
  }
  hint() { const a = this.action(); return a ? '<kbd class="tap">E</kbd> ' + a[0] : ''; }
  key(k) { if (this.dance) { if (k === 'use') this.move(); return true; } if (k !== 'use') return false; if (this.busy) return true; const a = this.action(); if (!a) return false; a[1](); return true; }
  update() { const { I } = this.G; if (this.dance && (I.go || I.brake || I.hop || I.steer)) this.stop(); }
  render(finish, camera, dt) {
    const b = this.b, f = this.foot, { scene } = this.stage; b.mode = 'below'; b.depth = 1; b.open(null); b.above.tick(); if (b.hero.parent !== scene) scene.add(b.hero); if (camera.parent && camera.parent !== scene) scene.add(camera);
    this.frame(); b.echo?.frame(); /* the street fades behind the door */ const { now } = this; this.stage.follow(f.pos.x, f.y, f.pos.z); this.room.update(dt, now); this.crowd?.draw(camera, dt, now);
    const night = U.uNight.value, wet = U.uWet.value, saved = {}; for (const q in DARK) { saved[q] = LOOK[q]; LOOK[q] = DARK[q]; } finish.paint = (r, s, c) => { b.swap(); try { r.render(s, c); } finally { b.swap(); } U.uNight.value = U.uWet.value = 0; };
    try { finish.render(scene, camera, 1.1); } finally { finish.paint = null; Object.assign(LOOK, saved); U.uNight.value = night; U.uWet.value = wet; }
  }
}
