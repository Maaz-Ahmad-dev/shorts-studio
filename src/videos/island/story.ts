// Timeline of "The Woman Who Waited 18 Years" (~76 s): San Nicolas Island, 1835-1853. Timed to the acted voice
// (island-short/voice/words.json, frame = word start x 30). Reactions land 0-3 f before their word.
import type { Light } from "./lights";
import { V3, gp, tp, FOOTPRINTS, SHIP35_A, SHIP53, WATCH, HUT, FIRE, SEAT, PLAZA, HORSE, MISSION, PANEL, ground } from "./isle";
export type { V3 } from "./isle";
export const FPS = 30;
export const TOTAL = 2310;
export const BLACK_AT = 2290;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

export type SetName = "isle" | "town";
export const ORIGIN: Record<SetName, V3> = { isle: [0, 0, 0], town: [4000, 0, 0] };
export const at = (_s: SetName, x: number, y: number, z: number): V3 => [x, y, z];

// ---------------- word beats (frames) ----------------
export const W = {
  footprints: 87, island: 122, wind: 305, seals: 315, nothing: 343, ship35: 422, storm: 496, hurry: 537, woman: 564, child: 651,
  never: 692, built: 732, hut: 738, hunted: 785, sewed: 821, shimmering: 847, feathers: 872, watched: 935, one: 969, five: 991, ten: 1011, eighteen: 1029,
  landed: 1079, found: 1103, fire: 1122, skinning: 1143, looked: 1182, up: 1187, smiled: 1209, offered: 1242, dinner: 1253,
  luckily: 1283, rescued: 1324, unluckily: 1351, nobody: 1381, understand: 1406, said: 1431, people: 1465, died: 1492, language: 1529, one2: 1563, head: 1567, hers: 1584,
  home: 1623, trip: 1646, group: 1674, deleted: 1700, forever: 1723, amazed: 1762, horses: 1777, danced: 1806, sang: 1836, song: 1852, named: 1900, juana: 1910,
  survived: 1958, alone: 1997, island2: 2022, only: 2050, seven: 2057, weeks: 2068, saved: 2102, story: 2143, book: 2164, school: 2199, blue: 2233, dolphins: 2242,
};

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; set: SetName; light: Light; cast: string; sunAz?: number; sunEl?: number; noSun?: boolean };
const S: [number, number, SetName, Light, string, number?, number?][] = [
  [0, 118, "isle", "day", "hook", 150, 40],
  [118, 300, "isle", "day", "aerial", 120, 45],
  [300, 338, "isle", "day", "seals", 140, 45],
  [338, 372, "isle", "day", "empty", 120, 40],
  [372, 490, "isle", "day", "leave35", 130, 42],
  [490, 516, "isle", "storm", "storm"],
  [516, 555, "isle", "storm", "flee"],
  [555, 620, "isle", "storm", "alone"],
  [620, 676, "isle", "storm", "run"],
  [676, 720, "isle", "day", "neverback", 150, 38],
  [720, 778, "isle", "day", "hut", 130, 42],
  [778, 812, "isle", "day", "hunt", 140, 45],
  [812, 896, "isle", "day", "dress", 140, 40],
  [896, 962, "isle", "day", "watch", 140, 30],
  [962, 990, "isle", "day", "watch1", 140, 30],
  [990, 1009, "isle", "golden", "watch5"],
  [1009, 1028, "isle", "storm", "watch10"],
  [1028, 1056, "isle", "moon", "watch18"],
  [1056, 1100, "isle", "day", "land", 140, 42],
  [1100, 1172, "isle", "day", "fire", 150, 38],
  [1172, 1232, "isle", "day", "cu", 150, 38],
  [1232, 1278, "isle", "day", "offer", 150, 38],
  [1278, 1346, "isle", "golden", "rescue"],
  [1346, 1460, "town", "day", "crowd", 140, 45],
  [1460, 1608, "town", "day", "cuTown", 140, 40],
  [1608, 1745, "town", "day", "chat", 140, 40],
  [1745, 1800, "town", "day", "horse", 140, 42],
  [1800, 1886, "town", "day", "dance", 140, 42],
  [1886, 1945, "town", "golden", "named"],
  [1945, 2045, "isle", "golden", "empty18"],
  [2045, 2135, "isle", "golden", "wash"],
  [2135, TOTAL, "isle", "golden", "dolphins"],
];
export const SHOTS: ShotDef[] = S.map(([a, b, set, light, cast, sunAz, sunEl], i) => ({ id: i + 1, a, b, set, light, cast, sunAz, sunEl }));
const byCast = (c: string) => SHOTS.find((s) => s.cast === c)!;
// golden shots with the sun out of frame: no disc
for (const c of ["rescue", "named"]) byCast(c).noSun = true;
export const XFADE: Record<number, number> = {};
// crossfades at the big time jumps: into the town, back to the island at the end
XFADE[byCast("empty18").id] = 12;
XFADE[byCast("neverback").id] = 10;
/** white flash after the hook; lightning flashes in the storm */
export const FLASH_AT = 118;
export const LIGHTNING = [W.storm - 1, 530, 600];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- places of the cast ----------------
/** her spots on the island */
export const HER_RUN0 = gp(0.5, 1.2), HER_RUN1 = gp(9, 8.5);
export const HER_SHORE = gp(-1.2, 0.3);
export const HER_HUT = gp(6.2, 13.6);
export const HER_HUNT0 = gp(21.5, 0.6), HER_HUNT1 = gp(24.5, -0.6);
export const HER_DRESS = gp(6, 6);
export const HER_OFFER = gp(7.4, 11.0);
export const HUNTERS0: V3[] = [gp(-2.6, 0.6), gp(-3.6, 1.0), gp(-2.0, -0.2)];
export const HUNTERS_FIRE: V3[] = [gp(5.4, 8.6), gp(6.6, 8.0), gp(4.4, 8.9)];

// ---------------- ships, hut, fire ----------------
export const shipAt = (id: number, f: number): { show: boolean; p: V3; yaw: number; sails: boolean; heel: number } => {
  const s = SHOTS[id - 1], u = clamp01((f - s.a) / (s.b - s.a));
  const off = { show: false, p: [0, 0, 0] as V3, yaw: 0, sails: false, heel: 0 };
  const moving = (a: V3, b: V3, k: number, heel = 0) => ({ show: true, p: [a[0] + (b[0] - a[0]) * k, 0, a[2] + (b[2] - a[2]) * k] as V3, yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]), sails: true, heel });
  switch (s.cast) {
    case "leave35": return { show: true, p: SHIP35_A, yaw: 0.5, sails: false, heel: 0 };
    case "storm": return { show: true, p: SHIP35_A, yaw: 0.5, sails: true, heel: 0.06 };
    case "flee": return moving(SHIP35_A, [-60, 0, -150], smooth(u) * 0.6, 0.12);
    case "alone": return moving([-60, 0, -150], [-110, 0, -240], u, 0.12);
    case "land": case "fire": return { show: true, p: SHIP53, yaw: 0.3, sails: false, heel: 0 };
    case "rescue": return moving([-70, 0, -90], [20, 0, -96], u * 0.55 + 0.2, -0.05);
    default: return off;
  }
};
export const boatOn = (id: number, _f: number) => ["leave35", "land", "fire", "offer"].includes(SHOTS[id - 1].cast);
export const hutOn = (id: number, f: number) => SHOTS[id - 1].set === "isle" && f >= 720;
export const fireOn = (id: number, _f: number) => ["fire", "cu", "offer"].includes(SHOTS[id - 1].cast);

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
/** push-in factor: creeps at `rate` per frame, extra `punch` for n frames */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** a creeping push-in from pos toward look, starting at f0 */
const fix = (pos: V3, look: V3, f0: number, rate = 0.0022, rest: Partial<Cam> = {}, punch = 0, pn = 35) =>
  (f: number) => dolly(pos, look, pushK(f, f0, rate, punch, pn), rest);
/** a slow lateral drift (truck) of the whole camera by (dx, dz) over the shot, plus the creep */
const truck = (pos: V3, look: V3, a: number, b: number, d: V3, rate = 0.0018, rest: Partial<Cam> = {}) => (f: number) => {
  const u = smooth((f - a) / (b - a)), p: V3 = [pos[0] + d[0] * u, pos[1] + d[1] * u, pos[2] + d[2] * u], l: V3 = [look[0] + d[0] * u, look[1] + d[1] * u, look[2] + d[2] * u];
  return dolly(p, l, pushK(f, a, rate), rest);
};
/** like fix, but the push moves the lens only `near` m along the view line in total (for far look targets) */
const creep = (pos: V3, look: V3, f0: number, rate = 0.0022, near = 6, rest: Partial<Cam> = {}, punch = 0, pn = 35) => (f: number): Shot => {
  const dx = look[0] - pos[0], dy = look[1] - pos[1], dz = look[2] - pos[2], L = Math.hypot(dx, dy, dz) || 1, m = (1 - pushK(f, f0, rate, punch, pn)) * near / L;
  return { pos: [pos[0] + dx * m, pos[1] + dy * m, pos[2] + dz * m], look, ...rest };
};
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];

const FP0 = FOOTPRINTS[0], FPN = FOOTPRINTS[FOOTPRINTS.length - 1];
const SEATF = up(SEAT, 0.4 + 1.02); // her face, seated on the log
const herRun = (f: number): V3 => { const s = byCast("run"), u = clamp01((f - s.a) / (s.b - s.a)); return gp(HER_RUN0[0] + (HER_RUN1[0] - HER_RUN0[0]) * u, HER_RUN0[2] + (HER_RUN1[2] - HER_RUN0[2]) * u); };
export const herRunAt = herRun;
const watchCam = (f0: number, k = 1) => rolled(creep([WATCH[0] + 2.4 * k, WATCH[1] + 2.4, WATCH[2] + 5.2 * k], [WATCH[0] - 5, WATCH[1] + 0.2, WATCH[2] - 14], f0, 0.004, 5, { fov: 46 }, 0.012, 12), 0.02);

const CAMS: Record<string, Key[]> = {
  // hook: lens just above the wet sand, looking up the trail of footprints; a push on "footprints"
  hook: [
    { f: 0, s: rolled(fix([FP0[0] - 0.9, FP0[1] + 0.95, FP0[2] - 1.4], [FP0[0] + 1.3, FP0[1] + 0.05, FP0[2] + 3.4], 0, 0.0028, { fov: 50 }, 0.016, 16), 0.03) },
    { f: W.footprints - 4, dur: 26, s: rolled(fix([FP0[0] - 0.6, FP0[1] + 0.9, FP0[2] - 1.2], [FPN[0], FPN[1] + 0.3, FPN[2]], W.footprints - 4, 0.003, { fov: 48 }), 0.02) },
  ],
  // the island from the air: high over the sea, gliding round to the cliff
  aerial: [
    { f: 118, s: truck([60, 85, -150], [0, 6, 45], 118, 216, [-30, -10, 10], 0.0012, { fov: 44 }) },
    { f: 216, dur: 40, s: truck([-10, 38, -105], [-50, 8, 20], 216, 300, [-14, -6, 8], 0.0014, { fov: 46 }) },
  ],
  seals: [{ f: 300, s: rolled(fix([23.5, 3.0, 7.5], [32, 1.4, -3.5], 300, 0.003, { fov: 40 }, 0.01, 12), -0.025) }],
  empty: [{ f: 338, s: fix([-16, 3.4, 11], [8, 0.6, -10], 338, 0.0035, { fov: 52 }, 0.008, 12) }],
  // 1835: the islanders walk down to the boat, the schooner waits offshore
  leave35: [
    { f: 372, s: truck([5, 2.6, 13], [-7, 1.2, -18], 372, 490, [-3, 0, -1.5], 0.0015, { fov: 46 }) },
  ],
  storm: [{ f: 490, s: rolled(creep([-4, 2.6, 6], [-14, 4, -62], 490, 0.004, 4, { fov: 30 }, 0.015, 10), 0.04) }],
  flee: [{ f: 516, s: rolled(creep([-6, 2.4, 4], [-30, 4, -100], 516, 0.003, 4, { fov: 36 }), -0.03) }],
  // one woman left on the shore, seen from behind; the ship a speck
  alone: [
    { f: 555, s: rolled(creep([HER_SHORE[0] + 1.3, HER_SHORE[1] + 1.45, HER_SHORE[2] + 3.8], [HER_SHORE[0] - 3, HER_SHORE[1] + 0.1, HER_SHORE[2] - 12], 555, 0.0035, 5, { fov: 44 }, 0.01, 12), 0.02) },
    { f: W.woman - 6, dur: 30, s: rolled(creep([HER_SHORE[0] + 1.6, HER_SHORE[1] + 1.8, HER_SHORE[2] + 5.4], [HER_SHORE[0] - 1.6, HER_SHORE[1] + 0.3, HER_SHORE[2] - 10], W.woman, 0.004, 3, { fov: 42 }), 0.025) },
  ],
  // she runs back up the beach: a side-on tracking shot
  run: [{ f: 620, s: (f) => { const p = herRun(f); return { pos: [p[0] + 3.6, p[1] + 1.4, p[2] - 4.6], look: [p[0] - 0.2, p[1] + 1.1, p[2] + 0.4], fov: 46, roll: -0.03 }; } }],
  neverback: [{ f: 676, s: creep([HER_SHORE[0] + 3.5, HER_SHORE[1] + 2.6, HER_SHORE[2] + 8], [HER_SHORE[0] - 3, HER_SHORE[1] + 0.3, HER_SHORE[2] - 10], 676, 0.0025, 5, { fov: 50 }) }],
  hut: [{ f: 720, s: rolled(fix([HER_HUT[0] + 3.0, HER_HUT[1] + 1.6, HER_HUT[2] - 7.5], [HER_HUT[0] + 1.0, HER_HUT[1] + 1.2, HER_HUT[2] + 1.0], 720, 0.003, { fov: 50 }, 0.012, 14), -0.02) }],
  hunt: [{ f: 778, s: rolled(fix([18, 2.0, 9], [24.5, 0.9, -2], 778, 0.003, { fov: 42 }), 0.025) }],
  dress: [
    { f: 812, s: rolled(fix([HER_DRESS[0] + 0.6, HER_DRESS[1] + 1.35, HER_DRESS[2] + 4.4], [HER_DRESS[0], HER_DRESS[1] + 1.1, HER_DRESS[2]], 812, 0.003, { fov: 42 }), -0.025) },
    { f: W.shimmering - 8, dur: 30, s: rolled(fix([HER_DRESS[0] + 0.35, HER_DRESS[1] + 1.5, HER_DRESS[2] + 2.6], [HER_DRESS[0], HER_DRESS[1] + 1.38, HER_DRESS[2]], W.shimmering, 0.003, { fov: 40 }), -0.03) },
  ],
  watch: [
    { f: 896, s: rolled(creep([WATCH[0] + 7, WATCH[1] + 5.5, WATCH[2] + 14], [WATCH[0] - 3, WATCH[1] - 0.5, WATCH[2] - 14], 896, 0.003, 6, { fov: 50 }), 0.015) },
    { f: W.watched - 6, dur: 30, s: watchCam(W.watched) },
  ],
  watch1: [{ f: 962, s: watchCam(962, 0.95) }],
  watch5: [{ f: 990, s: watchCam(990, 0.9) }],
  watch10: [{ f: 1009, s: watchCam(1009, 0.85) }],
  watch18: [{ f: 1028, s: watchCam(1028, 0.8) }],
  // 1853: the hunters' boat on the sand, the schooner at anchor
  land: [{ f: 1056, s: truck([6.5, 2.3, 9], [-5, 0.9, -6], 1056, 1100, [1.2, 0, 1.0], 0.002, { fov: 44 }) }],
  // over the hunters' shoulders: her by the fire, skinning a seal, the hut behind
  fire: [
    { f: 1100, s: rolled(fix([3.4, SEAT[1] + 2.4, 5.6], [SEAT[0] + 0.4, SEAT[1] + 0.9, SEAT[2] + 0.4], 1100, 0.0025, { fov: 46 }), 0.02) },
    { f: W.skinning - 6, dur: 26, s: rolled(fix([6.8, SEAT[1] + 1.7, 10.6], [SEAT[0] + 0.2, SEAT[1] + 0.8, SEAT[2]], W.skinning, 0.003, { fov: 44 }), 0.02) },
  ],
  cu: [
    { f: 1172, s: rolled(fix([SEATF[0] + 0.55, SEATF[1] - 0.1, SEATF[2] - 1.75], [SEATF[0], SEATF[1] - 0.12, SEATF[2]], 1172, 0.0028, { fov: 42 }), -0.025) },
    { f: W.smiled - 3, cut: true, s: rolled(fix([SEATF[0] + 0.4, SEATF[1] - 0.05, SEATF[2] - 1.25], [SEATF[0], SEATF[1] - 0.06, SEATF[2]], W.smiled - 3, 0.003, { fov: 40 }, 0.012, 12), -0.03) },
  ],
  offer: [{ f: 1232, s: rolled(fix([5.2, HER_OFFER[1] + 1.7, 8.0], [HER_OFFER[0] + 0.2, HER_OFFER[1] + 1.25, HER_OFFER[2]], 1232, 0.003, { fov: 46 }, 0.012, 12), 0.02) }],
  // rescued: the schooner under full sail in the evening light, her at the rail
  rescue: [{ f: 1278, s: (f) => { const p = shipAt(byCast("rescue").id, f).p; return dolly([p[0] - 3.5, 3.4, p[2] + 11], [p[0] - 1.5, 2.6, p[2] + 1.9], pushK(f, 1278, 0.002), { fov: 44 }); } }],
  // Santa Barbara: the crowd round her in the plaza, the mission behind
  crowd: [
    { f: 1346, s: truck(tp(4.5, 9.5, 2.4), tp(0, -2, 1.5), 1346, 1460, [-2, 0, 0], 0.0018, { fov: 48 }) },
    { f: W.understand - 10, dur: 30, s: rolled(fix(tp(1.2, 4.6, 1.6), tp(0, 0, 1.45), W.understand, 0.003, { fov: 44 }), 0.02) },
  ],
  cuTown: [
    { f: 1460, s: rolled(fix(tp(0.5, 2.6, 1.55), tp(0, 0, 1.48), 1460, 0.0022, { fov: 40 }), -0.02) },
    { f: W.hers - 4, dur: 18, s: rolled(fix(tp(0.25, 1.35, 1.5), tp(0, 0, 1.48), W.hers, 0.003, { fov: 38 }), -0.025) },
  ],
  chat: [{ f: 1608, s: rolled(fix([PANEL[0], PANEL[1], PANEL[2] + 2.75], [PANEL[0], PANEL[1], PANEL[2]], 1608, 0.0016, {}, 0.01, 12), 0.025) }],
  horse: [{ f: 1745, s: rolled(fix(tp(2.0, 7.6, 1.55), tp(2.4, 1.3, 1.3), 1745, 0.003, { fov: 46 }, 0.012, 12), -0.02) }],
  dance: [{ f: 1800, s: truck(tp(-2.5, 6.2, 1.5), tp(0, 0, 1.2), 1800, 1886, [3.2, 0, -0.6], 0.0018, { fov: 50 }) }],
  named: [{ f: 1886, s: rolled(fix(tp(3.5, 15, 2.6), tp(0, -14, 5), 1886, 0.0028, { fov: 52 }), 0.015) }],
  // back on the island: the empty lookout in the evening, then the footprints washing away, then the dolphins
  empty18: [{ f: 1945, s: truck([-36, 26, -46], [-66, 17.5, -4], 1945, 2045, [-6, -2, 4], 0.0022, { fov: 44 }) }],
  wash: [{ f: 2045, s: rolled(fix([FP0[0] + 2.6, FP0[1] + 1.7, FP0[2] + 6.2], [FP0[0] - 0.4, FP0[1] + 0.2, FP0[2] - 1.8], 2045, 0.0025, { fov: 50 }), 0.03) }],
  dolphins: [{ f: 2135, s: truck([1, 2.0, 2.5], [-2, 3.2, -80], 2135, TOTAL, [0, 0.3, -1.5], 0.0012, { fov: 50 }) }],
};

// impact kicks: image offset flips sign every frame, decays over 7 f
const KICKS: [number, number][] = [
  [W.footprints, 0.6], [W.storm, 0.9], [W.hurry, 0.5], [W.woman, 0.4], [W.hut, 0.5], [W.one, 0.5], [W.five, 0.5], [W.ten, 0.6], [W.eighteen, 0.8],
  [W.smiled, 0.5], [W.dinner, 0.5], [W.unluckily, 0.6], [W.hers, 0.6], [W.deleted, 0.6], [W.forever, 0.5], [W.horses, 0.5], [W.seven, 0.4],
].map(([f, g]) => [f / FPS, g]);
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[SHOTS[id - 1].cast], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const herFace = (p: V3) => () => up(p, 1.45) as V3;
export const DOF: Dof[] = [
  { f: 0, cInf: 14, focus: () => FOOTPRINTS[2] }, { f: W.footprints - 4, dur: 20, cInf: 6, focus: () => FOOTPRINTS[6] },
  { f: 118, cInf: 0 }, { f: 300, cInf: 11, focus: () => gp(31, -3.2, 0.8) }, { f: 338, cInf: 0 },
  { f: 555, cInf: 8, focus: herFace(HER_SHORE) }, { f: 620, cInf: 6, focus: (f) => up(herRun(f), 1.3) }, { f: 676, cInf: 0 },
  { f: 720, cInf: 5, focus: () => up(HER_HUT, 1.4) }, { f: 778, cInf: 6, focus: () => gp(25, -1, 1.2) }, { f: 812, cInf: 12, focus: herFace(HER_DRESS) },
  { f: 896, cInf: 0 }, { f: 1056, cInf: 4, focus: () => HUNTERS0[0] }, { f: 1100, cInf: 9, focus: () => SEATF },
  { f: 1172, cInf: 13, focus: () => SEATF }, { f: 1232, cInf: 10, focus: herFace(HER_OFFER) }, { f: 1278, cInf: 0 },
  { f: 1346, cInf: 6, focus: () => tp(0, 0, 1.45) }, { f: W.understand - 10, dur: 20, cInf: 11, focus: () => tp(0, 0, 1.45) },
  { f: 1460, cInf: 14, focus: () => tp(0, 0, 1.48) }, { f: 1608, cInf: 0 }, { f: 1745, cInf: 10, focus: () => tp(1.6, 1.6, 1.45) },
  { f: 1800, cInf: 8, focus: () => tp(0, 0, 1.4) }, { f: 1886, cInf: 0 }, { f: 2045, cInf: 14, focus: () => FOOTPRINTS[2] }, { f: 2135, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[SHOTS[id - 1].cast]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export { HUT, FIRE, SEAT, PLAZA, HORSE, MISSION, PANEL, WATCH, FOOTPRINTS, ground, gp, tp };
export const D0 = 0;
