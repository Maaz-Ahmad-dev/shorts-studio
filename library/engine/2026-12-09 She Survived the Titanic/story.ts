// Timeline of "She Survived the Titanic" (~70 s): Violet Jessop on the three Olympic-class sisters (1911-1916).
// Timed to the acted voice (titanic-short/voice/words.json, frame = word start x 30). Reactions land 0-3 f before their word.
import type { Light } from "./lights";
import type { V3 } from "./isle";
export type { V3 } from "./isle";
export const FPS = 30;
// TIMING_BEGIN
export const TOTAL = 2122;
export const BLACK_AT = 2107;
// TIMING_END

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

export type SetName = "sea" | "cabin";
export const ORIGIN: Record<SetName, V3> = { sea: [0, 0, 0], cabin: [8000, 0, 0] };
export const at = (_s: SetName, x: number, y: number, z: number): V3 => [x, y, z];
/** a point in the cabin (origin 8000, 0, 0): porthole wall at z = -1.8, door side at +z */
export const rp = (x: number, z: number, dy = 0): V3 => [8000 + x, dy, z];
export const ROOM = { X0: -2, X1: 2, Z0: -1.8, Z1: 2.2, H: 2.6 };
export const WASH = rp(1.55, -1.25);
export const PORT = rp(-0.3, -1.8, 1.55);

// ---------------- the liners (local: bow toward +x, waterline y = 0, boat deck at DY) ----------------
export const LINER = { L: 240, DY: 24, RAIL: 12.6, PROM: 7.2 };
export const DY = LINER.DY;
/** Violet's spot on the starboard promenade of the boat deck (ship at the origin), the officer, the deck lifeboat */
export const VP: V3 = [30, DY, 10.2];
export const OFFP: V3 = [33.0, DY, 9.5];
export const DECKBOAT = 41;
/** the sea lifeboat (night, morning-after, Britannic) */
export const SEABOAT: V3 = [0, 0, 320];

// ---------------- word beats (frames) ----------------
// W_BEGIN
export const W = {
  this: 15, titanic0: 51, and1: 82, worst: 99, on1: 126, y1911: 156, violet: 192, stewardess: 237, olympic: 274, oneday: 299, warship: 330, smashes: 343, side: 374, violet2: 397, scratch: 440, year: 475, job: 529, twin: 574, sister: 581, the7: 606, titanic1: 608, night: 656, officer: 682, orders: 701, lifeboat: 726, drops: 753, baby: 764, look: 807, this2: 819, holds: 851, freezing: 881, dark: 894, morning: 924, woman: 943, runs: 952, grabs: 974, walks: 1011, without: 1039, word: 1057, but: 1087, strange: 1101, four: 1138, third: 1189, sister3: 1199, britannic: 1222, mine: 1260, before: 1290, life: 1316, runs2: 1339, cabin: 1358, toothbrush: 1395, because: 1432, titanic2: 1448, missed: 1485, lifeboat2: 1528, sucked: 1548, propellers: 1581, so: 1608, jumps: 1617, keel: 1656, cracks: 1669, skull: 1683, luckily: 1713, survived: 1737, unluckily: 1765, nobody: 1788, crack: 1808, years: 1825, three1: 1863, ships: 1882, three2: 1905, disasters: 1912, kept: 1953, ships2: 1969, more: 2006, always: 2040, toothbrush2: 2054,
};
// W_END

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; set: SetName; light: Light; cast: string; sunAz?: number; sunEl?: number; noSun?: boolean };
const cuts = (): [number, string, Light, SetName?][] => [
  [0, "hook", "golden"], [W.y1911 - 3, "olympic", "day"], [W.stewardess - 8, "stew", "day"], [W.oneday - 6, "hawke", "day"],
  [W.violet2 - 6, "scratch", "day"], [W.year - 6, "twin", "golden"], [W.the7 - 4, "titanic", "night"], [W.night - 4, "orders", "night"],
  [W.drops - 4, "baby", "night"], [W.look - 8, "look", "night"], [W.holds - 6, "dark", "night"], [W.morning - 6, "morning", "golden"],
  [W.without - 6, "word", "golden"], [W.but - 4, "strange", "golden"], [W.four - 6, "brit", "day"], [W.britannic - 6, "nurse", "day"],
  [W.mine - 8, "mine", "day"], [W.before - 6, "cabin", "indoor", "cabin"], [W.toothbrush - 10, "brush", "indoor", "cabin"],
  [W.because - 6, "missed", "indoor", "cabin"], [W.lifeboat2 - 6, "props", "day"], [W.so - 6, "jump", "day"], [W.keel - 10, "keel", "under"],
  [W.luckily - 6, "luckily", "day"], [W.unluckily - 6, "unluckily", "day"], [W.three1 - 6, "three", "golden"], [W.kept - 8, "end", "golden"],
];
const SUNS: Record<string, [number, number]> = { titanic: [-28, 16], dark: [-22, 22], orders: [-30, 25], baby: [-35, 25], look: [40, 25], three: [-10, 9], hook: [-25, 10], end: [-20, 9], morning: [-35, 10] };
export const SHOTS: ShotDef[] = cuts().map(([a, cast, light, set], i, all) => ({
  id: i + 1, a, b: i + 1 < all.length ? all[i + 1][0] : TOTAL, set: set ?? "sea", light, cast,
  ...(SUNS[cast] ? { sunAz: SUNS[cast][0], sunEl: SUNS[cast][1] } : {}),
}));
export const XFADE: Record<number, number> = {};
/** white flash after the hook */
export const FLASH_AT = W.y1911 - 5;
/** extra flashes: the mine, the keel */
export const FLASHES = [W.mine - 1, W.cracks - 1];
export const LIGHTNING: number[] = [];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
const sa = (name: string) => SHOTS.find((s) => s.cast === name)!.a;
const sb = (name: string) => SHOTS.find((s) => s.cast === name)!.b;

// ---------------- the fleet per shot ----------------
export type Pose = { p: V3; yaw: number; pitch?: number; roll?: number; bob?: number };
export type Fleet = Partial<Record<"A" | "B" | "BR" | "HAWKE" | "BOAT" | "BOAT2", Pose>>;
const O: Pose = { p: [0, 0, 0], yaw: 0 };
/** the Britannic sinking bow first: stern up, a list to starboard */
const BR_SINK: Pose = { p: [0, 0, 0], yaw: 0, pitch: -0.08, roll: 0.05 };
/** the props shot: the lifeboat drifts from beside the hull toward the turning propellers under the raised stern */
export const propBoat = (f: number): V3 => {
  const u = smooth((f - sa("props")) / (sb("jump") - sa("props") + 10));
  return [-108 - 6 * u, 0, 21 - 9 * u];
};
export const fleetAt = (id: number, f: number): Fleet => {
  const c = SHOTS[id - 1].cast;
  switch (c) {
    case "hook": case "stew": case "scratch": case "orders": case "baby": case "look": case "morning": case "word": case "strange": case "end": case "olympic": case "titanic":
      return { A: O };
    case "hawke": {
      // the cruiser's ram comes in from starboard and hits the Olympic's quarter on "smashes"
      const hit = W.smashes - 1, u = clamp01((f - sa("hawke")) / (hit - sa("hawke"))), back = f > hit ? 5 * smooth((f - hit) / 40) : 0;
      return { A: { ...O, roll: f > hit ? 0.035 * Math.exp(-(f - hit) / 25) * Math.cos((f - hit) * 0.25) : 0 }, HAWKE: { p: [-72, 0, 14.5 + 56 + 46 * (1 - u) + back], yaw: Math.PI / 2 } };
    }
    case "twin": return { A: O, B: { p: [-110, 0, -100], yaw: 0 } };
    case "dark": return { BOAT: { p: SEABOAT, yaw: 0.4, bob: 1 } };
    case "brit": case "nurse": return { BR: O };
    case "mine": return { BR: { ...O, roll: f > W.mine ? 0.03 * smooth((f - W.mine) / 30) : 0 } };
    case "props": case "jump": return { BR: BR_SINK, BOAT: { p: propBoat(f), yaw: 0.9, bob: 1 } };
    case "keel": return { BR: O };
    case "luckily": case "unluckily": return { BOAT2: { p: SEABOAT, yaw: -0.3, bob: 1 } };
    case "three": {
      const rise = (f0: number) => -40 * (1 - easeOut((f - (f0 - 4)) / 14));
      return { A: { p: [0, rise(W.three1), 0], yaw: 0 }, B: { p: [-70, rise(W.three1 + 9), -150], yaw: 0 }, BR: { p: [-140, rise(W.ships), -300], yaw: 0 } };
    }
  }
  return {};
};

// island-engine hooks kept for world.ts (no schooner, hut or fire in this short)
export const shipAt = (_id: number, _f: number) => ({ show: false, p: [0, 0, 0] as V3, yaw: 0, sails: false, heel: 0 });
export const boatOn = (_id: number, _f: number) => false;
export const hutOn = (_id: number, _f: number) => false;
export const fireOn = (_id: number, _f: number) => false;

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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const fix = (pos: V3, look: V3, f0: number, rate = 0.0022, rest: Partial<Cam> = {}, punch = 0, pn = 35) =>
  (f: number) => dolly(pos, look, pushK(f, f0, rate, punch, pn), rest);
/** slide the lens AND its target by d over [a, b] (glide), with a slow push */
const truck = (pos: V3, look: V3, a: number, b: number, d: V3, rate = 0.0012, rest: Partial<Cam> = {}) => (f: number) => {
  const u = smooth((f - a) / (b - a)), p: V3 = [pos[0] + d[0] * u, pos[1] + d[1] * u, pos[2] + d[2] * u], l: V3 = [look[0] + d[0] * u, look[1] + d[1] * u, look[2] + d[2] * u];
  return dolly(p, l, pushK(f, a, rate), rest);
};
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
const add = (p: V3, d: V3): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
/** a face on the promenade (standing adult, eyes ~1.6 m) */
const face = (p: V3, dy = 1.55): V3 => [p[0], p[1] + dy, p[2]];
/** close-up of someone at p from a lens offset d (metres) */
const cu = (p: V3, d: V3, f0: number, rate = 0.003, punch = 0, roll = 0.03, fov = 40) =>
  rolled(fix(add(face(p), d), face(p, 1.48), f0, rate, { fov }, punch, 14), roll);
const boatAt = (b: V3, lx: number, ly: number, lz: number, yaw: number): V3 =>
  [b[0] + lx * Math.cos(yaw) + lz * Math.sin(yaw), b[1] + ly, b[2] - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
export const BOATSEATS: [number, number][] = [[0.7, -0.55], [0.7, 0.6], [-1.5, -0.6], [-1.5, 0.55], [-3.0, 0.0], [2.2, 0.0]];
/** world position of seat k of a lifeboat posed at b (yaw) */
export const seat = (b: V3, yaw: number, k: number): V3 => boatAt(b, BOATSEATS[k][0], 0.95, BOATSEATS[k][1], yaw);
const VCU = face(VP);

const CAMS: Record<string, Key[]> = {
  hook: [{ f: 0, s: cu(VP, [-2.7, 0.05, -1.2], 0, 0.0018, 0.008, 0.03, 40) }],
  olympic: [{ f: sa("olympic"), s: truck([95, 30, 170], [10, 16, 0], sa("olympic"), sb("olympic") + 20, [35, 0, 0], 0.0011, { fov: 46 }) }],
  stew: [{ f: sa("stew"), s: rolled(fix([24.8, DY + 1.6, 8.6], [31, DY + 1.25, 10.4], sa("stew"), 0.0024, { fov: 44 }), -0.025) }],
  hawke: [{ f: sa("hawke"), s: rolled(fix([10, 48, 135], [-62, 10, 40], sa("hawke"), 0.0015, { fov: 50 }), 0.02) }],
  scratch: [{ f: sa("scratch"), s: cu(VP, [-2.5, 0.0, -1.45], sa("scratch"), 0.003, 0.012, -0.035) }],
  twin: [{ f: sa("twin"), s: truck([150, 75, 205], [-20, 8, -40], sa("twin"), sb("twin"), [-60, 0, 0], 0.0012, { fov: 46 }) }],
  titanic: [{ f: sa("titanic"), s: rolled(fix([185, 4, 62], [70, 22, 0], sa("titanic"), 0.0025, { fov: 46 }, 0.012, 16), -0.04) }],
  orders: [{ f: sa("orders"), s: rolled(fix([24.6, DY + 1.75, 8.4], [33, DY + 1.3, 10.6], sa("orders"), 0.0024, { fov: 46 }), 0.025) }],
  baby: [{ f: sa("baby"), s: rolled(fix([22.8, DY + 1.7, 8.4], [31.6, DY + 1.25, 9.9], sa("baby"), 0.003, { fov: 42 }, 0.01, 12), -0.03) }],
  look: [{ f: sa("look"), s: cu(OFFP, [-2.6, 0.05, -1.25], sa("look"), 0.0035, 0.012, 0.035) }],
  dark: [{ f: sa("dark"), s: rolled(fix(add(SEABOAT, [5.5, 2.6, 4.6]), add(SEABOAT, [0.2, 1.4, 0]), sa("dark"), 0.0025, { fov: 42 }), -0.03) }],
  morning: [{ f: sa("morning"), s: rolled(fix([24.2, DY + 1.7, 8.2], [33, DY + 1.25, 10.2], sa("morning"), 0.0022, { fov: 46 }), 0.025) }],
  word: [{ f: sa("word"), s: cu(VP, [-2.4, 0.0, -1.5], sa("word"), 0.0035, 0.012, -0.03) }],
  strange: [{ f: sa("strange"), s: rolled(fix([VP[0] + 2.4, DY + 1.6, 12.2], face(VP, 1.45), sa("strange"), 0.004, { fov: 40 }, 0.014, 14), 0.04) }],
  brit: [{ f: sa("brit"), s: truck([-40, 34, 175], [20, 13, 0], sa("brit"), sb("brit") + 10, [45, 0, 0], 0.0012, { fov: 46 }) }],
  nurse: [{ f: sa("nurse"), s: rolled(fix([25.6, DY + 1.65, 8.7], [30, DY + 1.35, 10.2], sa("nurse"), 0.003, { fov: 42 }, 0.012, 12), -0.03) }],
  mine: [{ f: sa("mine"), s: rolled(fix([175, 7, 95], [75, 9, 8], sa("mine"), 0.002, { fov: 48 }, 0.02, 10), 0.03) }],
  cabin: [{ f: sa("cabin"), s: rolled(fix(rp(-1.55, 1.95, 1.62), rp(0.75, -0.7, 1.05), sa("cabin"), 0.0022, { fov: 52 }), 0.02) }],
  brush: [{ f: sa("brush"), s: rolled(fix(rp(-0.3, 0.5, 1.48), rp(1.0, -0.8, 1.38), sa("brush"), 0.0035, { fov: 40 }, 0.014, 14), -0.03) }],
  missed: [{ f: sa("missed"), s: rolled(fix(rp(-0.55, 0.95, 1.5), rp(1.0, -0.8, 1.3), sa("missed"), 0.0028, { fov: 42 }), 0.03) }],
  props: [{ f: sa("props"), s: rolled(fix([-84, 4.5, 46], [-117, 5, 6], sa("props"), 0.0022, { fov: 48 }, 0.01, 12), -0.03) }],
  jump: [{ f: sa("jump"), s: (f) => { const b = propBoat(f); return { pos: add(b, [9, 3.2, 5]), look: add(b, [0, 1.8, 0]), fov: 42, roll: 0.04 }; } }],
  keel: [{ f: sa("keel"), s: rolled(fix([-37.5, -12.6, 13.2], [-40, -9.9, 6.0], sa("keel"), 0.003, { fov: 46 }, 0.012, 12), 0.03) }],
  luckily: [{ f: sa("luckily"), s: rolled(fix(add(SEABOAT, [5, 2.4, 3.8]), add(SEABOAT, [0.4, 1.5, 0]), sa("luckily"), 0.0024, { fov: 42 }), -0.025) }],
  unluckily: [{ f: sa("unluckily"), s: (f) => { const s0 = seat(SEABOAT, -0.3, 0), fc: V3 = [s0[0], s0[1] + 0.9, s0[2]]; return rolled(fix(add(fc, [2.4, 0.15, 1.5]), fc, sa("unluckily"), 0.0035, { fov: 40 }, 0.012, 14), 0.03)(f); } }],
  three: [{ f: sa("three"), s: rolled(fix([190, 95, 210], [-50, 5, -140], sa("three"), 0.0012, { fov: 40 }), -0.02) }],
  end: [{ f: sa("end"), s: rolled(fix([VP[0] - 4.2, DY + 1.6, VP[2] - 1.9], face(VP, 1.25), sa("end"), 0.003, { fov: 42 }, 0.008, 30), 0.03) }],
};

// impact kicks: image offset flips sign every frame, decays over 7 f
const KICKS: [number, number][] = [
  [W.titanic0, 0.4], [W.y1911, 0.4], [W.smashes, 1.2], [W.scratch, 0.3], [W.titanic1, 0.6], [W.baby, 0.3], [W.look, 0.3], [W.grabs, 0.5],
  [W.word, 0.3], [W.strange, 0.4], [W.britannic, 0.4], [W.mine, 1.4], [W.toothbrush, 0.4], [W.propellers, 0.5], [W.jumps, 0.6],
  [W.cracks, 1.0], [W.unluckily, 0.3], [W.crack, 0.4], [W.three1, 0.3], [W.three2, 0.3], [W.disasters, 0.6], [W.toothbrush2, 0.5],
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
const VF = () => VCU;
export const DOF: Dof[] = [
  { f: 0, cInf: 14, focus: VF }, { f: sa("olympic"), cInf: 0 }, { f: sa("stew"), cInf: 10, focus: VF }, { f: sa("hawke"), cInf: 0 },
  { f: sa("scratch"), cInf: 13, focus: VF }, { f: sa("twin"), cInf: 0 }, { f: sa("titanic"), cInf: 0 }, { f: sa("orders"), cInf: 10, focus: () => face(OFFP) },
  { f: sa("baby"), cInf: 11, focus: VF }, { f: sa("look"), cInf: 14, focus: () => face(OFFP) }, { f: sa("dark"), cInf: 9, focus: () => add(seat(SEABOAT, 0.4, 0), [0, 1.2, 0]) },
  { f: sa("morning"), cInf: 10, focus: VF }, { f: sa("word"), cInf: 14, focus: VF }, { f: sa("strange"), cInf: 14, focus: VF }, { f: sa("brit"), cInf: 0 },
  { f: sa("nurse"), cInf: 12, focus: VF }, { f: sa("mine"), cInf: 0 }, { f: sa("cabin"), cInf: 6, focus: () => rp(0.9, -0.6, 1.4) },
  { f: sa("brush"), cInf: 13, focus: () => rp(1.0, -1.0, 1.45) }, { f: sa("missed"), cInf: 11, focus: () => rp(1.0, -1.0, 1.4) }, { f: sa("props"), cInf: 0 },
  { f: sa("jump"), cInf: 8, focus: () => add(propBoat(sa("jump")), [0, 1.6, 0]) }, { f: sa("keel"), cInf: 6, focus: () => [-40, -10, 6.5] },
  { f: sa("luckily"), cInf: 9, focus: () => add(seat(SEABOAT, -0.3, 0), [0, 1.2, 0]) }, { f: sa("unluckily"), cInf: 14, focus: () => add(seat(SEABOAT, -0.3, 0), [0, 1.25, 0]) },
  { f: sa("three"), cInf: 0 }, { f: sa("end"), cInf: 12, focus: VF },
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
export const D0 = 0;
