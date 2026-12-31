import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expressions } from '../../src/people/head/expressions.js';
import { SHAPES } from '../../src/people/head/shapes.js';

function sample({ seconds, fps = 30, ...score }) {
  const count = Math.round(seconds * fps);
  if (!Number.isInteger(fps) || fps < 1 || fps > 240 || !Number.isFinite(seconds) || !Number.isSafeInteger(count) || count < 1) {
    throw new Error('Expected positive seconds and an integer fps from 1 to 240');
  }
  for (const key of Object.keys(score)) {
    if (!['mood', 'shapes', 'blink', 'seed'].includes(key)) throw new Error(`Unknown score field: ${key}`);
  }
  const track = expressions(score);
  for (const cue of [...(score.mood ?? []), ...(score.shapes ?? []), ...(score.blink ?? [])]) {
    const t = Array.isArray(cue) ? cue[0] : cue;
    if (t >= seconds) throw new Error(`Cue at ${t}s is outside the take`);
  }
  const channels = Object.fromEntries(SHAPES.map(key => [key, []]));
  for (let frame = 0; frame < count; frame++) {
    const weights = track.at(frame / fps);
    for (const name of SHAPES) channels[name].push(+weights[name].toFixed(6));
  }
  return JSON.stringify({ fps, channels });
}

const [file, input, output, ...options] = process.argv.slice(2);
if (!file || file === '--help' || (input && !output)) {
  console.error('node tools/people/expressions.mjs score.json [source.blend new.blend [--mesh NAME] [--profile FILE]]');
  process.exitCode = file === '--help' ? 0 : 1;
} else {
  const clip = sample(JSON.parse(readFileSync(file, 'utf8')));
  if (!input) process.stdout.write(clip + '\n');
  else {
    const baker = fileURLToPath(new URL('../blender/expressions.py', import.meta.url));
    const job = spawnSync(process.env.BLENDER || 'blender', ['-b', resolve(input), '--python-exit-code', '1', '-P', baker, '--', '-', resolve(output), ...options], {
      input: clip, stdio: ['pipe', 'inherit', 'inherit'],
    });
    if (job.error) throw job.error;
    process.exitCode = job.status ?? 1;
  }
}
