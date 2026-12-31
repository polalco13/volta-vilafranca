// Doors to the metro on the level of the street, without stairs or a lift: kind 3 in the wall of a building, kind 4 with a small house of its own.
/** Half the width of such a door and its height, in metres; src/models/_metro_door.js has the same measures. */
export const GATE = { half: 1.3, tall: 2.4 };
/** Is this way down (src/transit/doors.js) a door on the level? */
export const level = d => d.kind >= 3;
/** How far a place lies beside the middle of a mouth. */
export const aside = (m, x, z) => Math.abs((x - m.x) * Math.cos(m.yaw) + (z - m.z) * Math.sin(m.yaw));
/** How far a place lies beyond the opening of a mouth, in the direction one goes in. */
export const beyond = (m, x, z) => (x - m.x) * Math.sin(m.yaw) - (z - m.z) * Math.cos(m.yaw);
