// Layout of the two places: San Nicolas Island (set "isle", origin 0) and Santa Barbara, 1853 (set "town", far away).
// Sea level is y = 0. On the island the sea lies toward -z; the beach runs along x near z = 0; land rises toward +z.
export type V3 = [number, number, number];

const sm = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** smooth value-ish noise from a few sines (deterministic, cheap) */
const nz = (x: number, z: number) =>
  0.5 * Math.sin(x * 0.071 + z * 0.043) * Math.cos(z * 0.067 - x * 0.021) + 0.3 * Math.sin(x * 0.17 + 1.7) * Math.sin(z * 0.13 + 0.4) + 0.2 * Math.sin(x * 0.31 - z * 0.27 + 2.1);

/** the island outline: an ellipse whose front (south-facing toward -z) edge is the beach at z ~ -1 */
export const ISLE = { cx: 0, cz: 72, rx: 175, rz: 73 };
/** metres inland from the coastline (negative = out at sea), roughly */
export const inland = (x: number, z: number) => {
  const e = Math.sqrt((x / ISLE.rx) ** 2 + ((z - ISLE.cz) / ISLE.rz) ** 2);
  return (1 - e) * ISLE.rz + 2.2 * nz(x * 0.6, z * 0.6) * sm(-8, 10, (1 - e) * ISLE.rz);
};
/** the headland: a flat-topped cliff west of the beach that drops straight into the sea */
export const CLIFF = { x: -70, z: 4, rx: 20, rz: 17, h: 17 };
export const ground = (x: number, z: number) => {
  const d = inland(x, z);
  let h: number;
  if (d < 0) h = Math.max(-7, d * 0.35);
  else h = Math.min(d, 9) * 0.1 + sm(8, 34, d) * (5 + 2.2 * nz(x, z)) + sm(32, 75, d) * (12 + 5 * nz(x * 0.5 + 9, z * 0.5));
  const c = 1 - Math.hypot((x - CLIFF.x) / CLIFF.rx, (z - CLIFF.z) / CLIFF.rz);
  if (c > 0) h = Math.max(h, CLIFF.h * sm(0, 0.22, c) + 0.6 * nz(x * 2, z * 2) * sm(0.2, 0.5, c));
  return h;
};
export const gp = (x: number, z: number, dy = 0): V3 => [x, ground(x, z) + dy, z];

// ---------------- island places ----------------
/** her camp: the whale-bone hut on the first dune, the fire in front of it */
export const HUT = gp(9, 16);
export const FIRE = gp(9.4, 12.6);
/** where she sits by the fire (skinning a seal), and stands to offer the bowl */
export const SEAT = gp(8.0, 12.2);
/** seal rocks at the east end of the beach */
export const ROCKS: [number, number, number][] = [[30, -3.5, 2.6], [35, -1.2, 2.0], [26, -0.4, 1.5], [40, -4.5, 3.0], [33, -6.5, 2.2], [22, -3.8, 1.2]];
export const SEALS: [number, number, number, number][] = [ // x, z, yaw, size
  [30, -3.5, 0.3, 1.0], [35.2, -1.4, -0.4, 0.9], [26.1, -0.5, 0.8, 0.85], [39.6, -4.6, 0.1, 1.1], [32.8, -6.6, -0.6, 0.9],
];
/** her lookout on the cliff top, facing the open sea (-z, a little west) */
export const WATCH = gp(-66, -4);
/** the footprints of the hook: from the waterline up the beach toward the dunes */
export const FOOTPRINTS: V3[] = Array.from({ length: 14 }, (_, i) => {
  const x = -2 + i * 0.32 + 0.16 * (i % 2 ? 1 : -1), z = -0.6 + i * 0.62;
  return [x, ground(x, z) + 0.012, z];
});

// ---------------- ships ----------------
/** schooner pose (x, z, yaw) at story frame f; the 1835 ship anchors, then flees the storm; the 1853 ship anchors */
export const SHIP35_A: V3 = [-14, 0, -62];
export const SHIP53: V3 = [-34, 0, -72];
/** the hunters' rowboat pulled up on the sand */
export const BOAT = gp(-3.5, -0.4);

// ---------------- Santa Barbara, 1853 ----------------
export const TOWN0: V3 = [4000, 0, 0];
export const tp = (x: number, z: number, dy = 0): V3 => [TOWN0[0] + x, dy, TOWN0[2] + z];
/** the plaza: she stands in the middle, the crowd around her; the mission closes the plaza to the north (-z) */
export const PLAZA = tp(0, 0);
export const MISSION = tp(0, -34);
export const HORSE = tp(3.2, 1.4);
/** the phone panel for the group-chat shot hangs far off in the town set, its own camera frames it full-screen */
export const PANEL = tp(300, 300, 1.6);
export const PANEL_W = 1.2, PANEL_H = 2.133;
