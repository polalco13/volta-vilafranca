export const TICKET = 3, LASTS = 180, FINE = 60, FEE = 150;
const WARDEN = 45;
export const TOW = { after: 45, far: 60, within: 3200 };

/** hour: 0 to 24 on the city's clock. */
export const paying = hour => hour >= 9 && hour < 20;
/** Is there a fine on the windscreen? blue: it stands in a blue bay. gone: seconds since she left it. paid: seconds her ticket lasts. */
export const fined = ({ blue, hour, gone, paid }) => blue && paying(hour) && gone >= WARDEN && gone > paid;

const ROOMY = 6.4, BAY = 2.1;
/** Does a car stand where others drive? across: metres from the middle of a street of this width to the middle of the car. */
export const inTheWay = (across, width) => Math.abs(across) < width / 2 - (width > ROOMY ? BAY : 0) - .3;

/** Is x, z in this bay? line: along the kerb, x and z by turns; side: 1 if the bay lies to its right, else -1. */
export function inBay([line, side], x, z) {
  for (let i = 2; i < line.length; i += 2) {
    const dx = line[i] - line[i - 2], dz = line[i + 1] - line[i - 1], length = Math.hypot(dx, dz) || 1e-6;
    const u = ((x - line[i - 2]) * dx + (z - line[i - 1]) * dz) / length, v = ((z - line[i - 1]) * dx - (x - line[i - 2]) * dz) / length * side;
    if (u > -.5 && u < length + .5 && v > -.5 && v < 1.75) return true;
  }
  return false;
}
