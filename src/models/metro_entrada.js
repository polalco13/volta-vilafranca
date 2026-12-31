// Stairs down to the metro: low granite kerb, glass panels between steel posts, round steel rails, the name of the station and a tall red sign with a white diamond.
// Steps lead down from -z towards +z. The stairwell is one flat card whose shader follows each line of sight down to the steps and lit passage.
import { project, BCN } from '../city.js'; import { Vector4 } from 'three';
/** x, z, radius, on: the well whose real steps are shown instead of the painted card (src/transit/entrance.js). */
export const GONE = { value: new Vector4() };
export const meta = {
  id: 'metro_entrada', name: 'Metro entrance', kind: 'street',
  about: 'The first line of the Barcelona metro opened on 30 December 1924, from Plaça de Catalunya to Lesseps.',
};
const RED = BCN ? 0xc3141b : 0x1c3f7c, INK = BCN ? '#c3141b' : '#1c3f7c', STEEL = 0xa7acae, DARK = 0x3a3f41, GRANITE = 0xa19c93, GLASS = 0xcfe0dc;
const X = 1.16, IN = .96, PZ = 1.83;
const W = { z0: -1.66, z1: 3.14, g: .3, r: .165, n: 22 };     // the flight: first edge, back wall, going, rise, steps
// Name and place of every station near the ride (OpenStreetMap). Each copy finds the nearest and shows its name.
const STATIONS = !BCN ? Array(40).fill(['Vilafranca del Penedès', 41.34439, 1.7031]) : [['Hostafrancs', 41.3752, 2.1434], ['Camp de l’Arpa', 41.4147, 2.1810], ['Drassanes', 41.3767, 2.1758], ['Fontana', 41.4021, 2.1530], ['Hospital Clínic', 41.3882, 2.1505], ['Plaça del Centre', 41.3818, 2.1356], ['Tarragona', 41.3784, 2.1454], ['Vallcarca', 41.4119, 2.1445], ['Girona', 41.3950, 2.1710], ['Universitat', 41.3852, 2.1641], ['Sant Antoni', 41.3798, 2.1633], ['Arc de Triomf', 41.3921, 2.1809], ['Verdaguer', 41.3995, 2.1677], ['Diagonal', 41.3952, 2.1594], ['Provença', 41.3929, 2.1580], ['Plaça de Sants', 41.3755, 2.1366], ['Espanya', 41.3753, 2.1505], ['Rocafort', 41.3792, 2.1546], ['Gràcia', 41.3992, 2.1525], ['Sagrada Família', 41.4040, 2.1745], ['Catalunya', 41.3871, 2.1696], ['Liceu', 41.3814, 2.1731], ['Sants Estació', 41.3807, 2.1407], ['Poble Sec', 41.3750, 2.1606], ['Lesseps', 41.4062, 2.1500], ['Monumental', 41.4005, 2.1795], ['Encants', 41.4071, 2.1825], ['Bac de Roda', 41.4149, 2.1951], ['Urquinaona', 41.3889, 2.1739], ['Jaume I', 41.3840, 2.1787], ['Barceloneta', 41.3821, 2.1855], ['Ciutadella | Vila Olímpica', 41.3879, 2.1936], ['Bogatell', 41.3951, 2.1920], ['Llacuna', 41.3994, 2.1976], ['Poblenou', 41.4036, 2.2033], ['Clot', 41.4102, 2.1868], ['Tetuan', 41.3948, 2.1755], ['Sant Pau | Dos de Maig', 41.4107, 2.1760], ['Sant Gervasi', 41.4011, 2.1471], ['Muntaner', 41.3987, 2.1428], ['Joanic', 41.4063, 2.1632], ['Alfons X', 41.4121, 2.1655], ['Urgell', 41.3825, 2.1589], ['Marina', 41.3950, 2.1863], ['Glòries', 41.4022, 2.1875], ['Paral·lel', 41.3749, 2.1693], ['Passeig de Gràcia', 41.3903, 2.1672], ['Entença', 41.3844, 2.1455]];

const wells = new Map();                                    // one shared material for every copy
/**
 * The painted steps for a flat card in the pavement: x across, steps down along +z, 0 where the model stands.
 * flight: measures as W, half: half the width. walls: [height, colour below, colour above] in linear light instead of white tiles. lit: hand rails that shine. Other measures need a name of their own.
 */
export const wellMaterial = (k, { name = 'metro-stairwell', flight = W, half = IN, walls, lit } = {}) => paintedWell(k, name, flight, half, walls, lit);
function paintedWell(k, name, W, half, walls, lit) {
  if (wells.has(name)) return wells.get(name); const f = v => v.toFixed(4), rgb = c => `vec3(${c.map(f)})`, tiled = 'line < .2 ? vec3(.09) : line > 1.5 && line < 1.62 ? g : vec3(.66, .66, .63); c = tiles(H.zy, c, v)';
  const well = new k.THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); well.userData.noShadow = true; well.name = 'stairwell';
  well.onBeforeCompile = s => {
    s.uniforms.uNight = k.U.uNight; s.uniforms.uGone = GONE;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vEye; varying vec2 vMid;').replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 mm = modelMatrix;
      #ifdef USE_INSTANCING
      mm = mm * instanceMatrix;
      #endif
      vMid = mm[3].xz; vQ = position; vEye = (inverse(mm) * vec4(cameraPosition, 1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vQ, vEye; uniform float uNight; vec3 lampLit;
      const float HW = ${f(half)}, Z0 = ${f(W.z0)}, Z1 = ${f(W.z1)}, G = ${f(W.g)}, R = ${f(W.r)}, DEEP = ${f(W.r * W.n)}, LINT = .36, END = ${f(W.z1 + 4.66)}, SIDE = ${f(half - .11)}; uniform vec4 uGone; varying vec2 vMid;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 tiles(vec2 q, vec3 c, float v) { float row = floor(q.y / .076); vec2 u = vec2(q.x / .152 + mod(row, 2.) * .5, q.y / .076), e = fract(u); float j = min(min(e.x, 1. - e.x) * 2., min(e.y, 1. - e.y)); c *= 1. + (h2(floor(u)) - .5) * .22 * v; return mix(c, c * .45 + .02, (1. - smoothstep(.03, .09, j)) * .5 * v); }
      vec3 look(vec3 P, vec3 D, float away) {
        float t = 1e4, kind = 0., id = 0.; D.y = min(D.y, -1e-4); if (abs(D.x) < 1e-5) D.x = 1e-5; if (abs(D.z) < 1e-5) D.z = 1e-5;
        t = ((D.x > 0. ? HW : -HW) - P.x) / D.x; kind = 1.;                                              // side wall
        float a = -DEEP / D.y; if (a < t) { t = a; kind = 2.; id = 99.; }                                // passage floor
        if (D.z > 0.) { a = (Z1 - P.z) / D.z; if (P.y + D.y * a > -LINT) { if (a < t) { t = a; kind = 4.; } } else { a = (END - P.z) / D.z; if (a < t) { t = a; kind = 5.; } } }
        for (float i = 0.; i < ${W.n}.; i++) {
          a = -(i + 1.) * R / D.y; float z = P.z + D.z * a - Z0; if (a < t && z >= i * G && z <= (i + 1.) * G) { t = a; kind = 2.; id = i; }
          if (D.z < 0.) { a = (Z0 + i * G - P.z) / D.z; float y = D.y * a; if (a < t && a > 0. && y <= -i * R && y >= -(i + 1.) * R) { t = a; kind = 3.; id = i; } }
        }
        vec3 rn = vec3(0.); float bend = Z0 + G * ${W.n}.;                                              // handrails, carried on from the real ones
        for (float i = 0.; i < 4.; i++) { float s = mod(i, 2.) * 2. - 1.; bool flat_ = i > 1.; vec3 ax = flat_ ? vec3(0., 0., 1.) : normalize(vec3(0., -R, G)), o = P - (flat_ ? vec3(s * SIDE, .9 - DEEP, bend) : vec3(s * SIDE, .9, Z0)); vec3 d = D - ax * dot(D, ax), m = o - ax * dot(o, ax); float A = dot(d, d), B = dot(d, m), C = dot(m, m) - .024 * .024, q = B * B - A * C; if (q > 0.) { a = (-B - sqrt(q)) / A; float z = P.z + D.z * a; if (a > 0. && a < t && (flat_ ? z >= bend && z < bend + 3. : z < bend)) { t = a; kind = 6.; rn = normalize(m + d * a); } } }
        vec3 H = P + D * t, c, n; float line = H.y + max(0., min(H.z, Z0 + G * ${W.n}.) - Z0) * R / G, v = 1. - smoothstep(7., 20., away + t), inside = smoothstep(Z1 - .3, Z1 + .5, H.z);
        if (kind == 1.) { n = vec3(-sign(D.x), 0., 0.); vec3 g = vec3(.42, .02, .03); c = ${walls ? `line < ${f(walls[0])} ? ${rgb(walls[1])} : ${rgb(walls[2])}` : tiled}; }
        else if (kind == 2.) { n = vec3(0., 1., 0.); c = vec3(.21, .208, .2) * (.8 + .4 * h2(floor(H.xz * 60.)) * v); if (id > 90.) { vec2 u = H.xz / .3, w = abs(fract(u) - .5); c = (mod(floor(u.x) + floor(u.y), 2.) < .5 ? vec3(.3, .295, .28) : vec3(.27, .265, .25)) * (1. - .4 * smoothstep(.47, .5, max(w.x, w.y)) * v); } else { float e = (id + 1.) * G - (H.z - Z0); c = mix(c, vec3(.5, .4, .06), smoothstep(.045, .035, e)); c *= .55 + .45 * smoothstep(0., .1, H.z - Z0 - id * G); } c *= .6 + .4 * smoothstep(0., .22, HW - abs(H.x)); }
        else if (kind == 3.) { n = vec3(0., 0., 1.); c = vec3(.1, .098, .092) * (.7 + .3 * smoothstep(0., .1, H.y + (id + 1.) * R)); }
        else if (kind == 6.) { n = rn; c = vec3(.5, .52, .53); }
        else { n = vec3(0., 0., -1.); c = tiles(H.xy, kind == 5. && abs(H.y + DEEP - 1.56) < .06 ? vec3(.42, .02, .03) : vec3(.66, .66, .63), v); if (kind == 4. && H.y < -LINT + .05) c = vec3(.05); }
        float open = exp(H.y * .62) * (1. - inside) * (kind == 2. ? 1. : .72); open *= .72 + .28 * smoothstep(0., .5, HW + .12 - abs(H.x)) ;
        vec3 l = vec3(0.); for (float i = 0.; i < 3.; i++) { vec3 q = vec3(0., -LINT - .12, ${f(W.z1 + .61)} + i * 1.5) - H; float d = dot(q, q); l += max(dot(n, q) / sqrt(d), .12) / (d + .35); }
        if (kind == 4.) l *= .15;
        lampLit = c * l * vec3(1., .93, .8) * mix(1.5, .5, uNight) + c * vec3(1., .92, .78) * .16 * uNight * exp(H.y * .2);
${lit ? '        if (kind == 6. && n.y < .2) lampLit += vec3(1.5, .72, .16);\n' : ''}        return c * open;
      }`).replace('#include <color_fragment>', '#include <color_fragment>\nif (uGone.w > .5 && distance(vMid, uGone.xy) < uGone.z) discard; diffuseColor.rgb = look(vec3(vQ.x, 0., vQ.z), normalize(vQ - vEye), distance(vQ, vEye));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = lampLit;')
      .replace('#include <opaque_fragment>', 'outgoingLight = reflectedLight.indirectDiffuse * 1.5 + totalEmissiveRadiance;\n#include <opaque_fragment>');  // no sun or railing shadows on the card: they would give it away
  };
  well.customProgramCacheKey = () => name; wells.set(name, well); return well;
}


let names;                                                  // white names on dark enamel, two columns; the vertex shader picks the cell
function nameMaterial(k) {
  if (names) return names; const n = STATIONS.length, rows = Math.ceil(n / 2), c = document.createElement('canvas'), h = 1536 / rows, w = 512; c.width = 1024; c.height = 1536; const g = c.getContext('2d'); g.fillStyle = '#202426'; g.fillRect(0, 0, 1024, 1536); g.textBaseline = 'middle';
  STATIONS.forEach(([s], i) => { const x = i % 2 * w, y = Math.floor(i / 2) * h; g.fillStyle = INK; g.fillRect(x, y, h, h); g.save(); g.translate(x + h / 2, y + h / 2); g.rotate(Math.PI / 4); g.strokeStyle = '#fff'; g.lineWidth = 3.5; const q = h * .27; g.strokeRect(-q, -q, q * 2, q * 2); g.restore(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${h * .44}px ${k.FONT}`; g.fillText(BCN ? 'M' : 'R4', x + h / 2, y + h * .54); g.textAlign = 'left'; g.font = `600 ${h * .62}px ${k.FONT}`; g.fillText(s, x + h + 16, y + h * .54, w - h - 30); });
  const t = new k.THREE.CanvasTexture(c); t.colorSpace = k.THREE.SRGBColorSpace; t.anisotropy = 8; names = new k.THREE.MeshStandardMaterial({ map: t, roughness: .35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); names.userData.noShadow = true; names.name = 'metro-names';
  const at = STATIONS.map(q => new k.THREE.Vector2(...project(q[1], q[2])));
  names.onBeforeCompile = s => {
    s.uniforms.uStation = { value: at }; s.uniforms.uNight = k.U.uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec2 uStation[${n}];`).replace('#include <uv_vertex>', `#include <uv_vertex>
      mat4 sm = modelMatrix;
      #ifdef USE_INSTANCING
      sm = sm * instanceMatrix;
      #endif
      float far2 = 1e12; int best = 0; for (int i = 0; i < ${n}; i++) { vec2 d = sm[3].xz - uStation[i]; float q = dot(d, d); if (q < far2) { far2 = q; best = i; } }
      vMapUv = vec2((float(best % 2) + clamp(uv.x, .002, .998)) / 2., 1. - (float(best / 2) + 1. - uv.y) / ${rows}.);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(.04, .9, uNight);');
  };
  names.customProgramCacheKey = () => 'metro-names'; return names;
}

export function build(k, detail) {
  const far = !!detail, { box, rod, put, card, cyl } = k, Q = Math.PI / 2, plain = [], metal = [], clear = [], paint = [], matte = [], signs = [], names = [], H = 1.06, L = 5, mid = .74;
  const slab = (w, h, d, bev, hex, x, y, z) => put(k.plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, hex, [], bev), { at: [x, y, z] }); // a bevelled box for 60 triangles
  const stone = (w, h, d, x, y, z, i) => { const v = 1 + (k.hash(i, 7) - .5) * .12, c = new k.THREE.Color(GRANITE).multiplyScalar(v); plain.push(far ? box(w, h, d, c, x, y, z) : slab(w, h, d, .01, c, x, y, z)); };
  // ---- granite kerb on three sides, in lengths; threshold with a ribbed strip before the first step
  const n = far ? 1 : 3; for (const s of [-1, 1]) for (let i = 0; i < n; i++) stone(.2, .2, L / n - .004, s * (IN + .1), .1, mid - L / 2 + (i + .5) * L / n, i + s * 5); for (let i = 0; i < n; i++) stone(2.32 / n - .004, .2, .2, -1.16 + (i + .5) * 2.32 / n, .1, mid + L / 2 - .06, i + 20);
  plain.push(box(1.92, .034, .2, 0x8b867d, 0, .017, -1.76), box(1.92, .012, .5, 0xb5ae9b, 0, .006, -2.1)); if (!far) for (let i = 0; i < 8; i++) plain.push(box(1.88, .008, .026, 0xc3bca8, 0, .016, -2.31 + i * .06));
  // ---- posts with caps, glass clamped between them, rail on top
  const side = (len, at, ry, m) => {
    const M = [], C = [], T = []; for (let i = 0; i <= m; i++) { const x = (i / m - .5) * len; M.push(far ? box(.04, H - .2, .04, STEEL, x, .2 + (H - .2) / 2, 0) : slab(.05, H - .2, .018, .003, STEEL, x, .2 + (H - .2) / 2, 0)); if (!far) M.push(box(.12, .012, .09, 0x868b8d, x, .206, 0), cyl(.008, .008, .012, 0xc3c7c8, 6, x - .042, .217, 0), cyl(.008, .008, .012, 0xc3c7c8, 6, x + .042, .217, 0)); }
    for (let i = 0; i < m; i++) { const w = len / m - .11, x = ((i + .5) / m - .5) * len; C.push(box(w, .7, .012, GLASS, x, .62, 0)); if (!far) { for (const s of [-1, 1]) for (const y of [.4, .84]) M.push(box(.05, .045, .034, STEEL, x + s * (w / 2 + .012), y, 0)); T.push(box(w, .006, .013, 0x8db3a6, x, .973, 0)); } }
    M.push(rod([-len / 2 - .02, H, 0], [len / 2 + .02, H, 0], .024, 0xb7bcbe, .024, far ? 4 : 12)); metal.push(...put([...M, ...T], { at, rot: [0, ry, 0] })); clear.push(...put(C, { at, rot: [0, ry, 0] }));
  };
  for (const s of [-1, 1]) side(L - .12, [s * (IN + .1), 0, mid], Q, 5); side(2.1, [0, 0, mid + L / 2 - .06], 0, 2);
  for (const s of [-1, 1]) metal.push(rod([s * .85, .9, W.z0], [s * .85, .02, W.z0 + .88 * W.g / W.r], .024, 0xb7bcbe, .024, far ? 4 : 9), rod([s * .85, .9, -1.8], [s * .85, .9, W.z0 + .01], .024, 0xb7bcbe, .024, far ? 4 : 9), rod([s * .85, .9, -1.79], [s * .85, .03, -1.79], .024, 0xb7bcbe, .024, far ? 4 : 9)); // these run into the card and the shader carries them on down
  // ---- the station's name, outside on both sides and across the back
  const plate = (at, ry, w = 1.9) => { matte.push(put(box(w + .03, .215, .024, 0x202426), { at, rot: [0, ry, 0] })); for (const q of far ? [0] : [0, Math.PI]) names.push(put(card(w, .19, 0, 0, .0135), { rot: [0, q, 0] })); for (const g of names.slice(far ? -1 : -2)) put(g, { at, rot: [0, ry, 0] }); };
  plate([X - .06, .7, 1], Q); plate([-X + .06, .7, 1], -Q); plate([0, .7, mid + L / 2 - .02], 0, 1.8);
  // ---- the tall red sign beside the first step: its broad sides look along the street
  const sx = X + .02, sz = -1.98, SH = 3.3, cut = (g, x, w) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (x + u.getX(i) * w) / 512, u.getY(i)); return g; }; paint.push(far ? box(.16, SH, .58, RED, sx, SH / 2, sz) : k.rbox(.16, SH - .1, .58, .02, RED, sx, (SH + .1) / 2, sz)); metal.push(box(.19, .1, .62, 0x7d8284, sx, .05, sz)); if (!far) { metal.push(box(.17, .02, .59, 0xb0b5b6, sx, SH + .008, sz)); for (const s of [-1, 1]) for (const z of [-.24, .24]) metal.push(cyl(.011, .011, .006, 0xc5c9ca, 8, sx + s * .081, .24, sz + z, 0, 0, Q)); }
  for (const s of [-1, 1]) signs.push(put(cut(card(.55, SH - .16), 0, 256), { at: [sx + s * .0815, SH / 2 + .05, sz], rot: [0, s * Q, 0] }), put(cut(card(.13, SH - .16), 256, 62), { at: [sx, SH / 2 + .05, sz + s * .2915], rot: [0, s > 0 ? 0 : Math.PI, 0] }));
  const sign = k.decal(k.merge(signs), 512, 1462, (c, w, h) => {
    c.fillStyle = INK; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = c.fillStyle = '#fff'; const F = k.FONT;
    if (!BCN) { c.fillStyle = '#f6a30d'; c.beginPath(); c.arc(128, 150, 104, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `800 112px ${F}`; c.fillText('R4', 128, 157); } else { c.save(); c.translate(128, 150); c.beginPath(); c.moveTo(0, -112); c.lineTo(112, 0); c.lineTo(0, 112); c.lineTo(-112, 0); c.fill(); c.restore(); c.fillStyle = '#c3141b'; c.font = `700 116px ${F}`; c.fillText('M', 128, 157); }
    c.fillStyle = '#fff'; c.font = `700 62px ${F}`; c.fillText(BCN ? 'METRO' : 'ESTACIÓ', 128, 318, 208); c.fillRect(26, 366, 204, 5); c.font = `600 27px ${F}`; c.fillText('Entrada', 128, 398); c.save(); c.translate(128, 480); c.fillRect(-7, -46, 14, 62); c.beginPath(); c.moveTo(-34, 4); c.lineTo(34, 4); c.lineTo(0, 48); c.fill(); c.restore();
    c.font = `500 21px ${F}`; c.fillText('Obert', 128, 572); c.fillText('de 5 a 24 h', 128, 600); if (BCN) c.fillText('Dissabte, tota la nit', 128, 628, 228);
    c.save(); c.translate(287, 380); c.rotate(-Math.PI / 2); c.font = `700 46px ${F}`; c.fillText(BCN ? 'METRO' : 'ESTACIÓ', 0, 3); c.restore();
    const g = c.createLinearGradient(0, h - 230, 0, h); g.addColorStop(0, 'rgba(60,50,40,0)'); g.addColorStop(1, 'rgba(60,50,40,.55)'); c.fillStyle = g; c.fillRect(0, h - 230, w, 230); const st = (x, y, a, bw, bh, col, t, tc, px) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.fillRect(-bw / 2, -bh / 2, bw, bh); c.fillStyle = tc; c.font = `700 ${px}px sans-serif`; c.fillText(t, 0, 2, bw * .88); c.restore(); }; st(70, 900, -.1, 74, 50, '#e6e2d4', 'VEÏNS', '#1f2326', 20); st(170, 968, .14, 66, 44, '#24282c', 'RITME', '#e2b52d', 18); st(100, 1030, .04, 58, 58, '#3d7d57', 'HORT', '#fff', 19);
  }, { key: 'metro-sign', rough: .35, glow: .7 });
  const mud = new k.THREE.Color(0x5b5447); for (const g of [...plain, ...paint]) k.shade(g, (x, y, z, c) => { if (y < .5) c.lerp(mud, .4 * (1 - y / .5)); });
  const pit = new k.THREE.PlaneGeometry(IN * 2, W.z1 - W.z0); pit.rotateX(-Q); pit.translate(0, .03, (W.z0 + W.z1) / 2);
  return { parts: { plain, metal, clear, paint, matte }, extra: [{ geo: pit, mat: wellMaterial(k) }, { geo: k.merge(names), mat: nameMaterial(k) }, sign] };
}
