import { Mesh } from 'three';
import { GATE, GONE, NAME, ORIGIN, RISE, TURN, toWorld } from './site.js';

const FILE = './data/linus/outside.bin';

/** Moves an object to the studio and returns it. Its height counts from the land at the gate. */
export function stand(o) { o.position.set(ORIGIN[0], RISE, ORIGIN[1]); o.rotation.y = TURN; o.updateMatrixWorld(true); return o; }

/** Draws the studio instead of three low buildings of the land register. The walls one bumps into in the street stay those of the register, and the open gate is one more: only who is on foot goes through (index.js). Neither shape hides what is behind it from src/seen.js, for one may stand inside. */
export function studioPlot(streets, city) {
  for (const id of GONE) city.gone.add(id);
  return {
    *add(cell) {
      const { own } = cell.pack.head; if (!own || !cell.pack.get('gid').subarray(0, own).includes(GONE[0])) return;
      streets.wall(...toWorld(GATE.left, 0.1), ...toWorld(GATE.right, 0.1));
      let parts; Promise.all([Promise.all([import('./unpack.js'), import('./surface.js')]).then(([{ unpack }, { KINDS }]) => unpack(FILE, KINDS)).then(({ shapes }) => shapes), import('./finish.js')]).then(p => (parts = p), e => { console.error(NAME, e); parts = []; });
      while (!parts) { yield 'wait'; if (cell.over) return; }
      const [shapes, finish] = parts; if (!shapes) return; const { solid } = finish.finishes();
      for (const k of ['skin', 'far']) { const m = stand(new Mesh(shapes[k], solid)); m.name = `${NAME} ${k}`; m.castShadow = m.receiveShadow = true; m.seenId = -1; cell.put(m); if (k === 'far') cell.studio = studioPlot.far = m; yield; }
    },
    *remove(cell) { if (studioPlot.far === cell.studio) studioPlot.far = null; cell.studio = null; },
  };
}
