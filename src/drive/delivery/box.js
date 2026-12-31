import { damp } from '../../data.js';
import { compile, single } from '../../kit.js';

/** The delivery box: plain, nobody's name on it. It goes over the top case of the scooters; the naked one gets a small rack. */
const GREY = 0x39424a, PALE = 0xdfe6e8, DARK = 0x1a1b1d, W = .47, H = .37, D = .45, LID = .055;
/** Where its bottom sits, in the frame of the machine, front edge first: behind her backpack. */
const ON = {
  scooter: { at: [0, .815, .47] },
  maxi: { at: [0, .872, .515], scale: 1.09 },
  naked: { at: [0, .945, .47], rack: true },
};

const model = rack => ({
  meta: { id: 'delivery-box' },
  build(k) {
    const y = H / 2, z = D / 2;
    const corners = [-1, 1].flatMap(a => [-1, 1].map(b => k.box(.022, H - .02, .022, DARK, a * (W / 2 - .008), y, z + b * (D / 2 - .008))));
    return {
      parts: {
        matte: [k.box(W, H, D, GREY, 0, y, z), corners, k.box(W + .012, .03, D + .012, DARK, 0, .015, z), k.box(W - .05, .006, D - .05, 0x0d0b0b, 0, H, z), k.box(W + .006, .035, D + .006, PALE, 0, H * .3, z)],
        metal: rack ? [k.box(.2, .012, .3, 0x55585c, 0, -.007, z - .03), ...[-1, 1].map(s => k.rod([s * .08, -.012, z - .12], [s * .07, -.07, .06], .009, 0x55585c, .009, 6))] : [],
      },
      joints: { lid: { at: [0, H, 0], parts: {
        matte: [k.box(W + .024, LID, D + .024, GREY, 0, LID / 2, z), k.box(W + .028, .014, D + .028, PALE, 0, .012, z)],
        rubber: [k.box(.1, .02, .016, DARK, 0, .01, D + .02)],
      } } },
    };
  },
});
const made = new Map();

export class Box {
  /** look: the motorbike as it is drawn (src/drive/moto/look.js). */
  constructor(look, drive) {
    this.open = this.angle = 0;
    const on = ON[look.kind], id = !!on.rack;
    if (!made.has(id)) made.set(id, compile(model(id), 0));
    made.get(id).then(async c => {
      const root = single(c);
      root.name = 'delivery-box';
      root.position.set(...on.at);
      root.scale.setScalar(on.scale ?? 1);
      await drive.prepare(root);
      if (this.gone) return;
      this.root = root;
      look.model.add(root);
    }).catch(e => console.error('delivery box', e));
  }
  /** open: 0 or 1, the lid. It leans against her back, no further. */
  step(dt) {
    const target = this.open * 1.2;
    if (!this.root || this.angle === target) return;
    this.angle = Math.abs(this.angle - target) < .001 ? target : damp(this.angle, target, 7, dt);
    this.root.J.lid.rotation.x = -this.angle;
  }
  dispose() {
    this.gone = true;
    this.root?.removeFromParent();
  }
}
