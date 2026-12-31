import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { gzipSync } from 'node:zlib';
import { expressions } from '../../../src/people/head/expressions.js';
import { SHAPES } from '../../../src/people/head/shapes.js';

const here = import.meta.dirname;
const root = resolve(here, '../../..');
const scene = resolve(root, 'work/characters/Studio.blend');
const script = resolve(root, 'tools/blender/studio.py');
const styles = ['Tied back', 'Side part', 'Crop'];
const pigments = JSON.parse(readFileSync(resolve(here, 'pigments.json'), 'utf8'));
const presets = {
  Neutral: {},
  Smile: { mood: [[0, 'smile', .9]] },
  Skeptical: { mood: [[0, 'oneBrow']], shapes: [[0, { eyeLookOut_L: .65, eyeLookIn_R: .65 }]] },
  Surprise: { mood: [[0, 'surprise']], shapes: [[0, { jawOpen: .34 }]] },
  Frown: { mood: [[0, 'annoyed']], shapes: [[0, { mouthFrown: .42 }]] },
  Pout: { mood: [[0, 'thinking']], shapes: [[0, { mouthPucker: 1, mouthPress: 0, mouthFrown: .42, jawOpen: .035 }]] },
  Wink: { mood: [[0, 'politeSmile']], shapes: [[0, { eyeBlink_L: 1, eyeSquint: [0, .1], mouthSmile: [.86, .35] }]] },
  'Eyes shut': { shapes: [[0, { eyeBlink: 1 }]] },
};
const poses = Object.keys(presets);
const samples = Object.values(presets).map(score => expressions(score).at(.5));
const channels = Object.fromEntries(SHAPES.map(key => [key, samples.map(face => face[key])]));
const version = createHash('sha256').update(JSON.stringify([statSync(scene).mtimeMs, channels, pigments]))
  .update(readFileSync(script)).update(readFileSync(resolve(root, 'tools/blender/expressions.py'))).digest('hex').slice(0, 12);
const out = resolve(root, 'work/characters/studio', version);
mkdirSync(out, { recursive: true });

const host = process.argv[2] || '127.0.0.1';
const port = Number(process.argv[3] || 4782);
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream' };
const files = new Map();
for (const name of ['studio.js', 'preview.js', 'mannequin.js', 'studio.css']) files.set('/' + name, resolve(here, name));
files.set('/', resolve(here, 'index.html'));
for (const name of ['three.module.js', 'three.core.js']) files.set('/' + name, resolve(root, 'node_modules/three/build', name));
for (const asset of ['mesh.json', 'face.bin', 'features.bin', 'eyes.png', 'hairRoots.bin', ...styles.map((_, i) => `hair${i}.bin`),
  'skin0.jpg', 'skin1.jpg', 'lids0.png', 'lids1.png']) files.set('/' + asset, resolve(out, asset));

const worker = spawn(process.env.BLENDER || 'blender', ['-b', '--disable-autoexec', scene, '--python-exit-code', '1', '-P', script, '--', out],
  { stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
worker.stdin.write(JSON.stringify(channels) + '\n');
const cache = new Map();
const waiting = new Map();
const front = [];
const thumbnails = new Set();
for (const color of pigments.keys()) {
  for (const wet of [0, 1]) {
    for (const pose of color ? [0] : poses.keys()) {
      for (const style of styles.keys()) {
        const key = [style, wet, pose, 100, 0, 0, 0, color].join('_');
        front.push(key);
        thumbnails.add(key);
      }
    }
  }
  if (!color) {
    for (const wet of [0, 1]) for (const style of styles.keys()) front.push([style, wet, 0, 100, 0, 0, 1, color].join('_'));
  }
}
for (const key of front) {
  const path = resolve(out, `${key}.png`);
  const thumb = resolve(out, `${key}-thumb.png`);
  if (existsSync(path) && (!thumbnails.has(key) || existsSync(thumb))) {
    cache.set(key, { full: readFileSync(path), thumb: thumbnails.has(key) && readFileSync(thumb) });
  }
}
let current;
let ready = false;

function next() {
  if (!ready || current) return;
  current = waiting.keys().next().value ?? front.find(key => !cache.has(key));
  if (current) worker.stdin.write(JSON.stringify(current.split('_').map(Number)) + '\n');
}

function image(res, data) {
  res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=86400', 'Content-Length': data.length });
  res.end(data);
}

createInterface({ input: worker.stdout }).on('line', line => {
  if (line === 'studio:ready') {
    ready = true;
    console.log(`Studio ready: http://${host}:${port}/`);
  } else if (line === 'studio:frame') {
    const full = readFileSync(resolve(out, 'current.png'));
    const thumb = thumbnails.has(current) && readFileSync(resolve(out, 'thumb.png'));
    if (thumb) writeFileSync(resolve(out, `${current}-thumb.png`), thumb);
    if (front.includes(current)) writeFileSync(resolve(out, `${current}.png`), full);
    if (cache.size >= front.length + 20) cache.delete([...cache.keys()].find(key => !front.includes(key)));
    const result = { full, thumb };
    cache.set(current, result);
    for (const [res, size] of waiting.get(current) || []) image(res, result[size]);
    waiting.delete(current);
    console.log(`Cycles: ${current} (${full.length} bytes)`);
    current = null;
  } else {
    if (!ready || /error|exception/i.test(line)) console.log(line);
    return;
  }
  next();
});

function frame(res, path, query) {
  const values = path.split('_').map(Number);
  const [style, wet, pose, strength, yaw, pitch] = values;
  const color = query.get('color') ?? '0';
  if (values.length !== 6 || values.join('_') !== path || !values.every(Number.isInteger) || !styles[style] ||
      !poses[pose] || ![0, 1].includes(wet) || strength < 0 || strength > 100 || Math.abs(yaw) > 40 || Math.abs(pitch) > 12 ||
      !/^\d$/.test(color) || !pigments[color]) {
    return res.writeHead(400).end();
  }
  const key = `${path}_${query.get('detail') === '1' ? 1 : 0}_${color}`;
  const size = query.get('thumb') === '1' && thumbnails.has(key) ? 'thumb' : 'full';
  if (cache.has(key)) return image(res, cache.get(key)[size]);
  if (!waiting.has(key) && waiting.size >= 12) return res.writeHead(503).end();
  if (!waiting.has(key)) waiting.set(key, new Map());
  const clients = waiting.get(key);
  clients.set(res, size);
  res.on('close', () => {
    clients.delete(res);
    if (!clients.size) waiting.delete(key);
  });
  next();
}

const server = createServer((req, res) => {
  const [path, query] = req.url.split('?');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
  if (req.headers['sec-fetch-site'] === 'cross-site' && req.headers['sec-fetch-mode'] !== 'navigate') return res.writeHead(403).end();
  if (path === '/studio.json') return res.writeHead(200, { 'Content-Type': types['.json'] }).end(JSON.stringify({ version, styles, poses, pigments }));
  if (path.startsWith('/frame/')) return frame(res, path.slice(7), new URLSearchParams(query));
  const file = files.get(path);
  if (!file || !existsSync(file)) return res.writeHead(404).end();
  const ext = extname(file);
  const data = readFileSync(file);
  const gzip = /gzip/.test(req.headers['accept-encoding']) && ['.html', '.js', '.bin', '.css'].includes(ext);
  if (gzip) res.setHeader('Content-Encoding', 'gzip');
  if (file.startsWith(out + '/')) res.setHeader('Cache-Control', 'private, max-age=86400');
  res.setHeader('Content-Type', types[ext]);
  res.end(gzip ? gzipSync(data, { level: 2 }) : data);
});
worker.on('exit', code => {
  console.error(`Blender stopped (${code}). Restart the studio.`);
  process.exit(code || 1);
});
process.on('exit', () => worker.kill());
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit());
server.listen(port, host);
