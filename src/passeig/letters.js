/** Outlines of whatever draw(c, w, h) fills on a canvas of w by h dots: closed loops [[x, y], ...] in dots, y down, the filled side on the left. */
function trace(draw, w, h) {
  const W = Math.ceil(w) + 2,
    H = Math.ceil(h) + 2,
    canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.translate(1, 1);
  c.fillStyle = '#fff';
  draw(c, w, h);
  const data = c.getImageData(0, 0, W, H).data,
    at = (x, y) => data[(y * W + x) * 4 + 3] / 255 - 0.5,
    next = new Map(),
    cross = (a, b) => a / (a - b);
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < W - 1; x++) {
      const a = at(x, y),
        b = at(x + 1, y),
        d = at(x, y + 1),
        e = at(x + 1, y + 1),
        kind = (a > 0) | ((b > 0) << 1) | ((e > 0) << 2) | ((d > 0) << 3);
      if (kind === 0 || kind === 15) continue;
      const top = [`${x},${y},0`, x + cross(a, b), y],
        right = [`${x + 1},${y},1`, x + 1, y + cross(b, e)],
        bottom = [`${x},${y + 1},0`, x + cross(d, e), y + 1],
        left = [`${x},${y},1`, x, y + cross(a, d)],
        link = (p, q) => next.set(p[0], { x: p[1], y: p[2], to: q[0] });
      const ways = {
        1: [[left, top]], 2: [[top, right]], 3: [[left, right]], 4: [[right, bottom]], 5: [[left, top], [right, bottom]], 6: [[top, bottom]], 7: [[left, bottom]],
        8: [[bottom, left]], 9: [[bottom, top]], 10: [[top, right], [bottom, left]], 11: [[bottom, right]], 12: [[right, left]], 13: [[right, top]], 14: [[top, left]],
      }[kind];
      for (const [p, q] of ways) link(p, q);
    }
  const loops = [];
  while (next.size) {
    const loop = [];
    let key = next.keys().next().value;
    while (next.has(key)) {
      const p = next.get(key);
      next.delete(key);
      loop.push([p.x - 1, p.y - 1]);
      key = p.to;
    }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}

/** Leaves out points that lie within `slack` of the line between their neighbours. */
function simple(loop, slack) {
  const keep = new Uint8Array(loop.length),
    n = loop.length;
  let far = 0,
    best = -1;
  for (let i = 1; i < n; i++) {
    const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1]);
    if (d > best) [best, far] = [d, i];
  }
  keep[0] = keep[far] = 1;
  const stack = [[0, far], [far, n]];
  while (stack.length) {
    const [a, b] = stack.pop(),
      p = loop[a],
      q = loop[b % n],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-9;
    let worst = slack,
      k = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((loop[i][0] - p[0]) * (q[1] - p[1]) - (loop[i][1] - p[1]) * (q[0] - p[0])) / l;
      if (d > worst) [worst, k] = [d, i];
    }
    if (k > 0) {
      keep[k] = 1;
      stack.push([a, k], [k, b]);
    }
  }
  return loop.filter((_, i) => keep[i]);
}

const area = P => P.reduce((t, p, i) => t + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2,
  inside = (P, [x, y]) => P.reduce((c, a, i) => (a[1] > y !== P[(i + 1) % P.length][1] > y && x < ((P[(i + 1) % P.length][0] - a[0]) * (y - a[1])) / (P[(i + 1) % P.length][1] - a[1]) + a[0] ? !c : c), false);

/**
 * Solid shapes cut out of a sheet d thick, their back on z = 0, from what draw(c, w, h) fills. w, h: size of the drawing in metres, its lower left corner at 0, 0.
 * px: dots per metre for the tracing. Returns shapes of src/kit.js in one colour.
 */
export function cutout(k, draw, { w, h, d, hex, px = 260, bevel = 0 }) {
  const loops = trace(c => { c.scale(px, px); draw(c, w, h); }, w * px, h * px).map(l => simple(l, 0.32).map(([x, y]) => [x / px, h - y / px])).filter(l => l.length > 2 && Math.abs(area(l)) > 2 / (px * px)),
    solid = loops.filter(l => !loops.some(o => o !== l && inside(o, l[0]) && !loops.some(m => m !== l && m !== o && inside(o, m[0]) && inside(m, l[0])))),
    holes = loops.filter(l => !solid.includes(l));
  return solid.map(outline => k.put(k.plate(outline, d, hex, holes.filter(l => inside(outline, l[0])), bevel), { at: [0, 0, d / 2] }));
}

const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

/** One line of solid letters, capitals h high, standing on y = 0. align: 0 from the left, 0.5 from the middle. Returns { shapes, width }. */
export function letters(k, text, { h, d = 0.03, hex, font = SANS, weight = 700, track = 0, align = 0.5, px, bevel = 0 }) {
  const S = 100,
    set = c => {
      c.font = `${weight} ${S}px ${font}`;
      c.letterSpacing = `${track * S}px`;
      c.textBaseline = 'alphabetic';
    },
    ruler = document.createElement('canvas').getContext('2d');
  set(ruler);
  const m = ruler.measureText(text),
    cap = ruler.measureText('H').actualBoundingBoxAscent || S * 0.72,
    q = h / cap,
    width = (m.width - track * S) * q,
    over = h * 0.4,
    shapes = cutout(k, c => { c.scale(q, q); set(c); c.fillText(text, S * 0.1, cap + over / q); }, { w: width + S * 0.2 * q, h: h + over * 2, d, hex, px: px ?? Math.min(420, 42 / h), bevel });
  return { width, shapes: k.put(shapes, { at: [-width * align - S * 0.1 * q, -over, 0] }) };
}
