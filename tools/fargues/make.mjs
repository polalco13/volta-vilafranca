import fs from 'node:fs'; import zlib from 'node:zlib';
import { project } from '../../src/city.js'; import { CELL, cellOf } from '../../src/pack.js';
import { read } from './read.mjs'; import { town, fit, open, settle, trees, pockets } from './fit.mjs';

const [pack, report] = process.argv.slice(2), D = JSON.parse(zlib.gunzipSync(fs.readFileSync(pack)));
const E2 = 6.69437999014e-3, R = Math.PI / 180, LAT = 41.38702, LON = 2.17005, k = 1 - E2 * Math.sin(LAT * R) ** 2, N = 6378137 / Math.sqrt(k), perLat = N * (1 - E2) / k * R, perLon = N * Math.cos(LAT * R) * R, here = (x, z) => project(LAT - z / perLat, LON + x / perLon);
const W0 = [], T0 = []; for (let i = 0; i < D.walls.length; i += 6) { const q = D.walls.slice(i, i + 6); W0.push([...here(q[0], q[1]), ...here(q[2], q[3]), q[4], q[5]]); } for (let i = 0; i < D.trees.length; i += 4) { const q = D.trees.slice(i, i + 4); T0.push([...here(q[0], q[1]), q[2], q[3]]); }

const T = await read([-1040, -4600, 270, -3680]), W = town(T), a = fit(W0, W), b0 = open(W, a.walls), t = trees(W, T0, b0.walls), b = settle(W, b0.walls, t.trees), trunks = b.trees.map(q => [q[0], q[1], .15 + q[2] * .028]), M = CELL / 2 + 60, cells = {};
const into = (x, z) => cells[cellOf(x) + '_' + cellOf(z)] ??= { x: (cellOf(x) + .5) * CELL, z: (cellOf(z) + .5) * CELL, w: [], t: [] }, u16 = v => { const q = Math.round((v + M) * 100); if (q < 0 || q > 65535) throw new Error('a wall reaches too far out of its cell'); return [q & 255, q >> 8]; };
for (const w of b.walls) { const c = into((w[0] + w[2]) / 2, (w[1] + w[3]) / 2); c.w.push(...u16(w[0] - c.x), ...u16(w[1] - c.z), ...u16(w[2] - c.x), ...u16(w[3] - c.z), w[4] << 5 | w[5]); }
for (const q of b.trees) { const c = into(q[0], q[1]); c.t.push(...u16(q[0] - c.x), ...u16(q[1] - c.z), Math.round(q[2] * 10), q[3]); }
fs.writeFileSync('public/data/fargues.json', JSON.stringify({ made: 'tools/fargues/make.mjs', source: 'plots: Dirección General del Catastro; trees and heights: Institut Cartogràfic i Geològic de Catalunya; both CC BY 4.0', cells: Object.fromEntries(Object.entries(cells).map(([k, c]) => [k, [Buffer.from(c.w).toString('base64'), Buffer.from(c.t).toString('base64')]])) }));

const sum = L => ['railing', 'high wall', 'hedge', 'low wall', 'gate'].map((n, i) => { const q = L.filter(w => w[4] === i); return `${n} ${q.length} (${Math.round(q.reduce((s, w) => s + Math.hypot(w[2] - w[0], w[3] - w[1]), 0))} m)`; }).join(', ');
const P = pockets(W, b.walls, trunks), shut = T.doors.filter(d => { const x = d.x + d.nx * .6, z = d.z + d.nz * .6; return P.before(x, z) && !P.at(x, z); }).length;
console.log('source:', sum(W0) + ';', T0.length, 'trees\nVolta: ', sum(b.walls) + ';', b.trees.length, 'trees\ngaps opened for places without a gate:', b0.opened + b.opened, '\nplaces and doors that can no longer be reached:', P.pockets.length, shut, '\nwhat gave way:', a.why, t.why, 'trees that shut something off:', b.felled, '\nbytes:', fs.statSync('public/data/fargues.json').size);
if (report) fs.writeFileSync(report, JSON.stringify({ T, walls: b.walls, trees: b.trees }));
