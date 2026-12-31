const DAY = 0.42;
/**
 * Shapes behind shop glass, darkened as the eye finds them from a sunlit street: `light` is the share of their colour that is left at the glass, `deep` the share at the back,
 * both before the shade that every room has by day. After dark the lamps of the room light them. from, to: where the room begins and ends, in the shop's own z.
 */
export function dimmed(shapes, { light = 0.62, deep = 0.3, from = 0, to = -7 } = {}) {
  const list = [shapes].flat(9).filter(Boolean);
  for (const g of list) {
    g.userData.lit = true;
    const p = g.attributes.position,
      c = g.attributes.color;
    for (let i = 0; i < c.count; i++) {
      const t = Math.min(1, Math.max(0, (p.getZ(i) - from) / (to - from))),
        f = DAY * (light + (deep - light) * t);
      c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f);
    }
  }
  return list;
}

/**
 * n small folded leaves in a box [x0, x1, y0, y1, z0, z1]. They hang from their place and are thicker towards the top, or with `rise` stand up from it, evenly. wide: below 1 for narrow ones.
 * sides: 1 for the slot `leaf`, which is seen from both sides and costs half; 2 for any other. Returns one shape.
 */
export function foliage(k, n, [x0, x1, y0, y1, z0, z1], { size = 0.085, wide = 1, rise = false, sides = 2, colors = [0x2c4d26, 0x3c6430, 0x24421f, 0x4a7038], seed = 1 } = {}) {
  const order = [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2].slice(0, sides * 6),
    each = order.length,
    up = rise ? -1 : 1,
    P = new Float32Array(n * each * 3),
    C = new Float32Array(n * each * 3),
    tone = colors.map(hex => new k.THREE.Color(hex)),
    { hash } = k;
  for (let i = 0; i < n; i++) {
    const x = x0 + hash(i, seed) * (x1 - x0),
      y = y1 - hash(i, seed + 1) ** (rise ? 1 : 1.7) * (y1 - y0),
      z = z0 + hash(i, seed + 2) * (z1 - z0),
      a = hash(i, seed + 3) * 6.283,
      s = size * (0.6 + hash(i, seed + 4) * 0.8),
      tilt = 0.4 + hash(i, seed + 5) * 0.9,
      c = tone[i % tone.length],
      f = 0.7 + hash(i, seed + 6) * 0.5,
      ca = Math.cos(a),
      sa = Math.sin(a),
      at = (u, v, w) => [x + ca * u * wide * s + sa * v * s * Math.sin(tilt), y - up * v * s * Math.cos(tilt) + w * s, z - sa * u * wide * s + ca * v * s * Math.sin(tilt)],
      q = [at(0, 0, 0), at(-0.45, 0.5, 0.12), at(0, 1.15, 0), at(0.45, 0.5, 0.12)];
    order.forEach((v, j) => {
      const o = (i * each + j) * 3;
      P.set(q[v], o);
      C.set([c.r * f, c.g * f, c.b * f], o);
    });
  }
  const g = new k.THREE.BufferGeometry();
  g.setAttribute('position', new k.THREE.BufferAttribute(P, 3));
  g.setAttribute('color', new k.THREE.BufferAttribute(C, 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new k.THREE.BufferAttribute(new Float32Array(n * each * 2), 2));
  return g;
}
