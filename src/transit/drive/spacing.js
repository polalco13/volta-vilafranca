import { runs, delay, delayed, secondAt, path, point } from '../timetable.js';

const A = {}, B = {}, APART = 40, SECONDS = 40, FAR = 5000, EASE = .06;

/** Whether two trains at these metres are on one and the same track, going the same way. */
function sameTrack(mine, m, r) {
  point(path(mine.pattern), m, A); point(path(r.pattern), r.m, B);
  return Math.hypot(A.x - B.x, A.z - B.z) < 2 && Math.cos(A.yaw - B.yaw) > .5;
}

/** The metre of `r` counted along the track of `mine`, by a stop both of them serve; NaN where they are not on the same track. */
export function along(mine, r) {
  if (r.pattern.way === mine.pattern.way) return r.m;
  for (const j of [r.i, r.i + 1, r.i - 1]) {
    const k = mine.pattern.stops.indexOf(r.pattern.stops[j]);
    if (k < 0) continue;
    const m = r.m - r.pattern.at[j] + mine.pattern.at[k];
    return sameTrack(mine, m, r) ? m : NaN;
  }
  return NaN;
}

/** The trains on the same track as `mine`, nearest first on each side: { run, m } with m in its metres. */
export function neighbours(mine, clock) {
  const front = [], rear = [];
  for (const run of runs(clock, r => r !== mine && r.line.kind === mine.line.kind && r.line.op === mine.line.op)) {
    const m = along(mine, run); if (!(Math.abs(m - mine.m) < FAR)) continue;
    (m > mine.m ? front : rear).push({ run, m });
  }
  return { front: front.sort((a, b) => a.m - b.m), rear: rear.sort((a, b) => b.m - a.m) };
}

/** The metre before which a train must stand so as not to come too near the one ahead. */
export const authority = (front, lengthOf) => front.length ? front[0].m - lengthOf(front[0].run) - APART : Infinity;

/** Holds back every train that would run into the one before it, beginning behind `mine`. */
export function holdBack(mine, rear, clock, lengthOf) {
  let lead = { run: mine, m: mine.m };
  for (const q of rear) {
    const tail = lead.m - lengthOf(lead.run) - APART, r = q.run, there = r.m + tail - q.m;
    if (there >= r.pattern.at.at(-1)) continue;
    const reaches = r.off + r.start + r.late + secondAt(r.R, Math.max(r.m, there)), lack = clock.s + SECONDS - reaches;
    if (lack > 0) delay(r, r.late + lack); else if (!r.late) return;
    lead = q;
  }
}

/** Trains that are late win back a few seconds a minute until they keep their times again. */
export function recover(dt) { for (const r of [...delayed()]) if (!r.hand) delay(r, Math.max(0, r.late - dt * EASE)); }
