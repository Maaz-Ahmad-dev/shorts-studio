// Timeline of "The Rubber Hand Illusion" (~60 s): a 1998 perception lab. Timed to the acted voice
// (rubberhand-short/voice/words.json, frame = word start x 30). Reactions land 0-3 f before their word.
import type { Light } from "./lights";
import type { V3 } from "./isle";
export type { V3 } from "./isle";
export const FPS = 30;
// TIMING_BEGIN
export const TOTAL = 2062;
export const BLACK_AT = 2047;
// TIMING_END

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

export type SetName = "isle" | "town" | "room";
export const ORIGIN: Record<SetName, V3> = { isle: [0, 0, 0], town: [4000, 0, 0], room: [8000, 0, 0] };
export const at = (_s: SetName, x: number, y: number, z: number): V3 => [x, y, z];
/** a point in the room (origin 8000, 0, 0); the board wall is at z = -4, the little theatre at z = +6 */
export const rp = (x: number, z: number, dy = 0): V3 => [8000 + x, dy, z];
export const ROOM = { X0: -5, X1: 5, Z0: -4, Z1: 6, H: 3.3 };
export const BOARD = { x: 0, y: 1.75, w: 3.6, h: 1.2 };
/** the experiment table (top at SURF), the divider, her chair; she faces -z, so her LEFT hand is at -x */
export const TABLE = rp(0, 0);
export const SURF = 0.78;
export const DIVIDER = rp(-0.3, 0.02);
export const CHAIR = rp(0, 0.72);
export const SEAT = CHAIR;
export const REAL = rp(-0.55, 0.1, SURF);
export const RUBBER = rp(-0.08, 0.1, SURF);
export const SCIA = rp(-0.15, -0.8);
export const SCIB = rp(0.75, -0.9);
export const STAGE = rp(0, 5.4);
export const VENT = rp(-0.3, 5.2, 0.3);
export const PUPPET: V3 = [8000 + 0.18, 0.3 + 1.0, 5.05];

// ---------------- word beats (frames) ----------------
// W_BEGIN
export const W = {
  give: 15, paintbrush: 60, convince: 100, fake: 130, body: 179, y1998: 209, scientists: 254, sit: 273, volunteer: 282, table: 301, real: 331, wall: 373, sight: 399, front: 425, rubber: 449, stroke: 489, paintbrushes: 525, same1: 556, same2: 583, speed: 591, ten: 620, weird: 662, thirty: 688, touch: 723, rubber2: 753, minute: 791, swear: 812, hers: 852, grabs: 904, hammer: 919, smashes: 947, flinches: 991, palms: 1018, sweating: 1037, luckily: 1107, fine: 1147, unluckily: 1170, sure: 1223, brain1: 1260, directly: 1306, guesses: 1332, eyes: 1370, exact: 1407, skin: 1437, trusts: 1489, ventriloquist: 1537, puppet: 1580, voice: 1624, mouth: 1658, today: 1688, amputees: 1765, prosthetic: 1792, own: 1835, which: 1862, guessing: 1925, hands: 1945, are: 1983, yours: 2002,
};
// W_END

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; set: SetName; light: Light; cast: string; sunAz?: number; sunEl?: number; noSun?: boolean };
// shot boundaries come from word beats; each shot starts a few frames before its first word
const cuts = (): [number, string][] => [
  [0, "hook"], [W.y1998 - 3, "lab"], [W.real - 6, "hide"], [W.stroke - 8, "stroke"], [W.ten - 6, "ten"], [W.thirty - 6, "thirty"],
  [W.minute - 6, "minute"], [W.grabs - 10, "hammer"], [W.smashes - 8, "smash"], [W.flinches - 4, "flinch"], [W.luckily - 4, "luckily"],
  [W.unluckily - 4, "unluckily"], [W.brain1 - 8, "brain"], [W.eyes - 10, "eyes"], [W.ventriloquist - 10, "ventro"], [W.today - 6, "amputee"],
  [W.which - 6, "end"],
];
export const SHOTS: ShotDef[] = cuts().map(([a, cast], i, all) => ({ id: i + 1, a, b: i + 1 < all.length ? all[i + 1][0] : TOTAL, set: "room", light: "indoor", cast }));
export const XFADE: Record<number, number> = {};
/** white flash after the hook */
export const FLASH_AT = W.y1998 - 5;
export const LIGHTNING: number[] = [];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// island-engine hooks (no ships, hut or fire in this short)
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
const truck = (pos: V3, look: V3, a: number, b: number, d: V3, rate = 0.0018, rest: Partial<Cam> = {}) => (f: number) => {
  const u = smooth((f - a) / (b - a)), p: V3 = [pos[0] + d[0] * u, pos[1] + d[1] * u, pos[2] + d[2] * u], l: V3 = [look[0] + d[0] * u, look[1] + d[1] * u, look[2] + d[2] * u];
  return dolly(p, l, pushK(f, a, rate), rest);
};
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
const FACE: V3 = [SEAT[0], 1.3, SEAT[2]];
const HANDS: V3 = [(REAL[0] + RUBBER[0]) / 2, SURF, REAL[2] + 0.03];
const sa = (name: string) => SHOTS.find((s) => s.cast === name)!.a;
/** the table from above, from the scientists' side: both hands, the divider, her face at the top of frame */
const tableCam = (f0: number, k = 1, dx = 0, rate = 0.0022, punch = 0) =>
  fix([HANDS[0] + dx, SURF + 1.5 * k, HANDS[2] - 0.72 * k], [HANDS[0] + dx, SURF, HANDS[2] + 0.1], f0, rate, { fov: 56 }, punch, 14);
const faceCam = (f0: number, side = 0.12, rate = 0.0028, punch = 0, roll = 0.03) =>
  rolled(fix([FACE[0] + side * 1.6, 1.36, FACE[2] - 1.75], [FACE[0], 1.2, FACE[2]], f0, rate, { fov: 40 }, punch, 14), roll);

const CAMS: Record<string, Key[]> = {
  hook: [{ f: 0, s: rolled(fix(rp(0.25, 1.25, 1.45), up(SCIA, 1.15), 0, 0.0011, { fov: 42 }, 0.006, 14), 0.03) }],
  lab: [{ f: sa("lab"), s: rolled(fix(rp(2.5, 2.4, 2.3), rp(0, 0.0, 0.95), sa("lab"), 0.0022, { fov: 48 }), -0.025) }],
  hide: [{ f: sa("hide"), s: rolled(tableCam(sa("hide"), 1.15), 0.02) }],
  stroke: [{ f: sa("stroke"), s: rolled(tableCam(sa("stroke"), 1.1, 0, 0.0026, 0.012), -0.025) }],
  ten: [{ f: sa("ten"), s: faceCam(sa("ten"), 0.15, 0.003, 0.012) }],
  thirty: [{ f: sa("thirty"), s: rolled(fix(rp(-0.02, -0.38, 1.38), [RUBBER[0], SURF, RUBBER[2] + 0.04], sa("thirty"), 0.0035, { fov: 44 }, 0.012, 14), 0.03) }],
  minute: [{ f: sa("minute"), s: faceCam(sa("minute"), -0.12, 0.0035, 0.012, -0.03) }],
  hammer: [{ f: sa("hammer"), s: rolled(fix(rp(0.95, 1.05, 1.5), rp(-0.15, -0.7, 1.35), sa("hammer"), 0.003, { fov: 44 }, 0.012, 12), 0.03) }],
  smash: [{ f: sa("smash"), s: rolled(fix(rp(0.06, -0.42, 1.3), [RUBBER[0], SURF + 0.05, RUBBER[2] + 0.02], sa("smash"), 0.004, { fov: 46 }), -0.04) }],
  flinch: [{ f: sa("flinch"), s: faceCam(sa("flinch"), 0.1, 0.004, 0.016, 0.04) }],
  luckily: [{ f: sa("luckily"), s: rolled(fix(rp(-0.95, 0.5, 1.4), [REAL[0], SURF, REAL[2]], sa("luckily"), 0.003, { fov: 44 }), -0.03) }],
  unluckily: [{ f: sa("unluckily"), s: faceCam(sa("unluckily"), -0.08, 0.003, 0.012, -0.035) }],
  brain: [{ f: sa("brain"), s: rolled(fix([FACE[0] + 0.2, 1.5, FACE[2] - 2.0], [FACE[0], 1.42, FACE[2]], sa("brain"), 0.0024, { fov: 42 }, 0.012, 12), 0.025) }],
  eyes: [{ f: sa("eyes"), s: rolled(tableCam(sa("eyes"), 0.95, 0.17, 0.0026), 0.025) }],
  ventro: [{ f: sa("ventro"), s: rolled(fix(rp(0.35, 3.0, 1.45), rp(0, 5.15, 1.3), sa("ventro"), 0.0028, { fov: 42 }, 0.012, 14), -0.03) }],
  amputee: [{ f: sa("amputee"), s: rolled(fix(rp(0.2, -1.25, 1.72), rp(-0.04, 0.3, 1.0), sa("amputee"), 0.0026, { fov: 46 }), 0.025) }],
  end: [{ f: sa("end"), s: rolled(fix([FACE[0] + 0.08, 1.38, FACE[2] - 1.9], [FACE[0], 1.22, FACE[2]], sa("end"), 0.004, { fov: 40 }, 0.01, 30), 0.03) }],
};

// impact kicks: image offset flips sign every frame, decays over 7 f
const KICKS: [number, number][] = [
  [W.paintbrush, 0.4], [W.y1998, 0.4], [W.rubber, 0.5], [W.ten, 0.3], [W.thirty, 0.3], [W.minute, 0.3], [W.smashes, 1.0], [W.flinches, 0.6],
  [W.unluckily, 0.3], [W.guesses, 0.4], [W.trusts, 0.4], [W.ventriloquist, 0.3], [W.yours, 0.5],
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
const HF = (): V3 => [HANDS[0], SURF, HANDS[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 13, focus: () => up(SCIA, 1.3) }, { f: sa("lab"), cInf: 3, focus: () => rp(0, 0.4, 1.0) },
  { f: sa("hide"), cInf: 8, focus: HF }, { f: sa("stroke"), cInf: 9, focus: HF }, { f: sa("ten"), cInf: 14, focus: () => FACE },
  { f: sa("thirty"), cInf: 13, focus: () => RUBBER }, { f: sa("minute"), cInf: 14, focus: () => FACE }, { f: sa("hammer"), cInf: 10, focus: () => up(SCIA, 1.3) },
  { f: sa("smash"), cInf: 12, focus: () => RUBBER }, { f: sa("flinch"), cInf: 14, focus: () => FACE }, { f: sa("luckily"), cInf: 12, focus: () => REAL },
  { f: sa("unluckily"), cInf: 14, focus: () => FACE }, { f: sa("brain"), cInf: 12, focus: () => FACE }, { f: sa("eyes"), cInf: 9, focus: HF },
  { f: sa("ventro"), cInf: 10, focus: () => rp(-0.1, 5.15, 1.4) }, { f: sa("amputee"), cInf: 10, focus: () => FACE }, { f: sa("end"), cInf: 14, focus: () => FACE },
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
