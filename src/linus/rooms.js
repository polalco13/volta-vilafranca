import * as THREE from 'three';
import { U } from '../kit.js';
import { L } from '../light/chunks.js';
import { TIMES } from '../light/hours.js';
import { finishes, SHARED } from './finish.js';
import { Gauge } from './gauge.js';
import { Mirror } from './mirror.js';
import { pictures } from './pictures.js';
import { studioPlot, stand } from './plot.js';
import { NAME, ROOMS, toPlot } from './site.js';
import { KINDS } from './surface.js';
import { unpack } from './unpack.js';

const SMALL_THINGS_SEEN = 40, CLUSTER = { at: [2.75, 34.35], seen: 15 }, SHEET = new THREE.Color(1, 0.90, 0.66), HOURS = ['morning', 'noon', 'golden'];
const SUNS = HOURS.map(k => { const { az, el } = TIMES[k], a = az * Math.PI / 180, e = el * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); });

/** Hands the light of the hour to the materials of the studio. Works whether or not the rooms are loaded. */
export function hour() {
  const { uHour, uSheet, uLamps, uSky } = SHARED, sun = L.lSun.value, night = U.uNight.value; let sum = 0; const w = SUNS.map(d => { const k = Math.max(0, d.x * sun.x + d.y * sun.y + d.z * sun.z) ** 24; sum += k; return k; });
  uHour.value.set(...w).multiplyScalar(sum > 1e-4 ? (1 - night) / sum : 0); const { r: x, g: y, b: z } = uSky.value, s = L.lSunC.value, up = 0.22 * Math.max(0, Math.sin(Math.asin(Math.min(1, Math.max(-1, sun.y))) + 0.12)) * (1 - night) / Math.PI, sky = 0.36 / Math.PI;
  uSheet.value.setRGB((x * sky + s.x * up) * SHEET.r, (y * sky + s.y * up) * SHEET.g, (z * sky + s.z * up) * SHEET.b); uLamps.value.set(1.7 + 4.9 * night, 1.2 + 3.4 * night, 0.42 + 0.9 * night);
}

/** Loads patio, hall and office. rest() lets a picture of the game pass. Returns { root, update, dispose } for src/villa/house.js. */
export async function furnish(rest, G) {
  const [{ shapes }, light] = await Promise.all([unpack('./data/linus/workshop.bin', KINDS), pictures(G.renderer, G.finish.level > 1, rest)]), f = finishes(), root = stand(new THREE.Group()); root.name = NAME; await rest();
  const gauge = new Gauge(G.renderer), mirror = new Mirror(G.renderer, light.views), mesh = (k, m) => { const o = new THREE.Mesh(shapes[k], m); o.name = `${NAME} ${k}`; o.receiveShadow = true; o.castShadow = k === 'maps' || k === 'corners'; root.add(o); return o; };
  mesh('maps', f.solid); mesh('corners', f.solid); const cluster = mesh('cluster', f.solid), grass = mesh('turf', f.grass), glass = mesh('glass', f.glass); root.updateMatrixWorld(true); hour(); const tint = (v, c = new THREE.Color()) => c.setRGB(v.x, v.y, v.z); let lamp = null;
  /** After dark one of the six lamps of the street (src/props.js) comes in with her, or she would be a shadow in a bright patio. */
  const lit = own => {
    const { foot } = own, L6 = own.on ? G.props.pools.at(-1) : null;
    if (lamp && lamp !== L6) { lamp.distance = lamp.userData.reach; G.props.last = null; } if (L6 && lamp !== L6) L6.userData.reach = L6.distance; lamp = L6; if (!L6) return;
    const cam = G.camera.position, x = cam.x - foot.pos.x, z = cam.z - foot.pos.z, d = Math.hypot(x, z) || 1; L6.position.set(foot.pos.x + x / d * 1.1, foot.y + 2.4, foot.pos.z + z / d * 1.1); L6.distance = 3.4; L6.intensity = 4 * U.uNight.value;
  };
  return {
    root,
    update(dt, camera, own) {
      const [u, w] = toPlot(camera.position.x, camera.position.z), away = Math.hypot(Math.max(0, ROOMS[0] - u, u - ROOMS[1]), Math.max(0, -w, w - ROOMS[3])); gauge.read(G.scene.environment, SHARED.uSky.value, dt); hour(); SHARED.uIn.value = +(w > 22.2 && away === 0);
      mirror.update(SHARED.uSky.value, tint(L.lSunC.value), SHARED.uHour.value, SHARED.uLamps.value.x); grass.visible = away < SMALL_THINGS_SEEN; cluster.visible = Math.hypot(u - CLUSTER.at[0], w - CLUSTER.at[1]) < CLUSTER.seen; if (studioPlot.far) studioPlot.far.visible = false; lit(own);
    },
    dispose() { if (lamp) lamp.distance = lamp.userData.reach; if (studioPlot.far) studioPlot.far.visible = true; root.removeFromParent(); for (const g of Object.values(shapes)) g.dispose(); mirror.dispose(); gauge.dispose(); light.dispose(); },
  };
}
