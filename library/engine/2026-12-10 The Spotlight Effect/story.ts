// Timeline of "The Spotlight Effect" (~40 s): a bedroom at 3 am, and a 2000 seminar room at Cornell (Gilovich's
// embarrassing T-shirt study). Timed to the acted voice (spotlight-short/voice/words.json, frame = word start x 30).
// Reactions land 0-3 f before their word.
import type { Light } from "./lights";
import type { V3 } from "./isle";
export type { V3 } from "./isle";
export const FPS = 30;
// TIMING_BEGIN
export const TOTAL = 1192;
export const BLACK_AT = 1177;
// TIMING_END

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

export type SetName = "isle" | "town" | "room" | "bed";
export const ORIGIN: Record<SetName, V3> = { isle: [0, 0, 0], town: [4000, 0, 0], room: [8000, 0, 0], bed: [12000, 0, 0] };
export const at = (_s: SetName, x: number, y: number, z: number): V3 => [x, y, z];
/** a point in the seminar room (origin 8000): whiteboard wall at z = -4, the stage at the back (z = +6) */
export const rp = (x: number, z: number, dy = 0): V3 => [8000 + x, dy, z];
/** a point in the bedroom (origin 12000): bed along x against the back wall z = -1.8 */
export const bp = (x: number, z: number, dy = 0): V3 => [12000 + x, dy, z];
export const ROOM = { X0: -5, X1: 5, Z0: -4, Z1: 6, H: 3.3 };
export const BOARD = { x: -0.6, y: 1.65, w: 3.4, h: 1.2 };
export const DOOR = { x: 3.7, w: 1.0, h: 2.15 };
export const BEDR = { X0: -1.9, X1: 1.9, Z0: -1.8, Z1: 1.8, H: 2.7 };
export const MATTRESS = 0.55;
export const BLANKET = { x0: -0.3, x1: 1.05, z0: -1.72, z1: -0.78, top: 1.06 };
/** where the lying hero's card sits: feet end (card origin), body centre line height */
export const LIE: V3 = bp(0.8, -1.25, 0.8);
export const HEADB: V3 = bp(-0.66, -1.25, 0.82);

// seats: two rows of five facing the whiteboard (-z); desk in front of each
export const SEATS: V3[] = [];
for (const z of [-0.7, 0.9]) for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) SEATS.push(rp(x, z));
export const SEAT_Y = 0.44;
export const GFRONT = rp(1.2, -2.6);
export const PSY1P = rp(-1.1, -3.3);
export const PSY2P = rp(-0.35, -3.2);
export const STAGE = rp(0, 5.2);
export const STAGE_Y = 0.3;
/** the spotlight finale: classmates standing in their own pools of light, the hero on the stage */
export const SPOTS: V3[] = [rp(-2.7, 0.2), rp(-1.5, 1.2), rp(1.4, 0.3), rp(2.6, 1.6), rp(-2.4, 2.8), rp(1.6, 3.1), rp(-1.1, 3.4), rp(3.4, -0.5)];
export const HERO_SPOT: V3 = [STAGE[0], STAGE_Y, STAGE[2]];

// ---------------- word beats (frames) ----------------
// W_BEGIN
export const W = {
  that: 15, embarrassing: 18, replaying: 62, years: 89, almost: 112, nobody: 119, room0: 134, noticed0: 155, in2: 182, y2000: 201, psychologists: 229, cornell: 251, cruel: 284, test: 300, they: 322, students: 329, tshirt: 344, cheesy: 365, singer: 386, giant: 399, face: 408, then: 430, walk: 432, room4: 444, classmates: 470, afterwards: 502, asked: 529, how: 555, noticed5: 569, shirt5: 580, guessed: 611, half: 631, room7: 638, real: 662, number: 667, fewer: 686, four: 702, because: 727, everyone: 735, busy: 769, worrying: 777, hair: 807, voice: 832, shirt12: 864, called: 890, spotlight: 898, effect: 912, feel: 936, stage: 953, but: 975, nobodys: 977, watching: 988, you15: 1000, and16: 1021, awkward: 1042, moment: 1053, only: 1075, person: 1081, replaying2: 1105, is: 1134, you: 1138,
};
// W_END

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; set: SetName; light: Light; cast: string; sunAz?: number; sunEl?: number; noSun?: boolean };
const cuts = (): [number, string, SetName, Light][] => [
  [0, "hook", "bed", "night"], [W.almost - 6, "trip", "room", "indoor"], [W.in2 - 4, "cornell", "room", "indoor"],
  [W.they - 6, "shirt", "room", "indoor"], [W.then - 4, "walk", "room", "indoor"], [W.afterwards - 6, "asked", "room", "indoor"],
  [W.guessed - 12, "guess", "room", "indoor"], [W.real - 6, "real", "room", "indoor"], [W.because - 6, "hair", "room", "indoor"],
  [W.voice - 10, "voice", "room", "indoor"], [W.shirt12 - 10, "stain", "room", "indoor"], [W.called - 6, "spot", "room", "stage"],
  [W.and16 - 6, "end", "bed", "night"],
];
export const SHOTS: ShotDef[] = cuts().map(([a, cast, set, light], i, all) => ({ id: i + 1, a, b: i + 1 < all.length ? all[i + 1][0] : TOTAL, set, light, cast }));
export const XFADE: Record<number, number> = {};
/** white flash after the hook (into the study) */
export const FLASH_AT = W.in2 - 6;
export const FLASHES: number[] = [];
export const LIGHTNING: number[] = [];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
/** the spotlight shot: room dark, desks away, light cones on */
export const spotOn = (id: number) => SHOTS[id - 1].cast === "spot";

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
/** push in with a punch on a later word (f1) */
const fix2 = (pos: V3, look: V3, f0: number, f1: number, rate: number, punch: number, rest: Partial<Cam> = {}) =>
  (f: number) => dolly(pos, look, pushK(f, f0, rate) * (f > f1 ? pushK(f, f1, 0, punch, 14) : 1), rest);
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
const sa = (name: string) => SHOTS.find((s) => s.cast === name)!.a;
const seatHead = (i: number, dy = 1.22): V3 => [SEATS[i][0], dy, SEATS[i][2]];

const CAMS: Record<string, Key[]> = {
  hook: [{ f: 0, s: rolled(fix2(bp(-0.62, 1.6, 1.75), [HEADB[0] - 0.04, 1.15, HEADB[2]], 0, W.replaying, 0.0012, 0.006, { fov: 50 }), 0.03) }],
  trip: [{ f: sa("trip"), s: rolled(fix(rp(-2.6, -3.75, 1.9), rp(0.6, -0.6, 0.8), sa("trip"), 0.0022, { fov: 50 }, 0.006, 14), -0.03) }],
  cornell: [{ f: sa("cornell"), s: rolled(fix2(rp(-0.7, -0.55, 1.55), rp(-0.72, -3.25, 1.4), sa("cornell"), W.cruel, 0.0022, 0.012, { fov: 46 }), 0.025) }],
  shirt: [{ f: sa("shirt"), s: rolled(fix2(rp(2.7, -1.0, 1.4), up(rp(3.2, -3.0), 1.3), sa("shirt"), W.giant, 0.0018, 0.01, { fov: 42 }), -0.03) }],
  walk: [{ f: sa("walk"), s: rolled(fix(rp(-0.6, 2.7, 2.1), rp(1.6, -2.8, 1.15), sa("walk"), 0.0026, { fov: 44 }), 0.025) }],
  asked: [{ f: sa("asked"), s: rolled(fix2(rp(1.85, 1.3, 1.6), rp(1.75, -2.9, 1.3), sa("asked"), W.how, 0.0024, 0.012, { fov: 44 }), -0.025) }],
  guess: [{ f: sa("guess"), s: rolled(fix2(rp(2.6, -3.85, 1.9), rp(-0.4, 0.1, 1.0), sa("guess"), W.half, 0.0018, 0.008, { fov: 50 }), 0.03) }],
  real: [{ f: sa("real"), s: rolled(fix2(rp(-1.7, -3.55, 1.7), rp(-0.1, 0.0, 1.0), sa("real"), W.fewer, 0.0018, 0.01, { fov: 50 }), -0.035) }],
  hair: [{ f: sa("hair"), s: rolled(fix(up(seatHead(1), 0.15).map((v, i) => v + [0.1, 0.1, -1.95][i]) as V3, [SEATS[1][0] - 0.14, 1.22 + 0.28, SEATS[1][2]] as V3, sa("hair"), 0.003, { fov: 42 }, 0.012, 14), 0.03) }],
  voice: [{ f: sa("voice"), s: rolled(fix(up(seatHead(8), 0.15).map((v, i) => v + [0.1, 0.1, -1.9][i]) as V3, [SEATS[8][0] - 0.14, 1.22 + 0.28, SEATS[8][2]] as V3, sa("voice"), 0.004, { fov: 42 }, 0.014, 12), -0.03) }],
  stain: [{ f: sa("stain"), s: rolled(fix(up(seatHead(7), 0.1).map((v, i) => v + [0.1, 0.1, -1.95][i]) as V3, [SEATS[7][0] - 0.14, 1.22 + 0.2, SEATS[7][2]] as V3, sa("stain"), 0.004, { fov: 42 }, 0.014, 12), 0.03) }],
  spot: [
    { f: sa("spot"), s: rolled(fix2(rp(0.15, 3.55, 1.55), [HERO_SPOT[0], STAGE_Y + 1.2, HERO_SPOT[2]], sa("spot"), W.stage, 0.002, 0.012, { fov: 42 }), 0.025) },
    { f: W.but - 4, dur: 34, s: rolled(fix(rp(0.0, -3.2, 2.7), rp(0.2, 2.2, 0.9), W.but - 4, 0.0016, { fov: 54 }), -0.02) },
  ],
  end: [{ f: sa("end"), s: rolled(fix2(bp(-0.62, 1.6, 1.75), [HEADB[0] - 0.04, 1.12, HEADB[2]], sa("end"), W.is, 0.0016, 0.01, { fov: 50 }), -0.03) }],
};

// impact kicks: image offset flips sign every frame, decays over 7 f
const KICKS: [number, number][] = [
  [W.embarrassing, 0.3], [W.nobody, 0.4], [W.y2000, 0.4], [W.cruel, 0.4], [W.face, 0.5], [W.classmates, 0.3], [W.how, 0.3],
  [W.half, 0.4], [W.real, 0.9], [W.four, 0.4], [W.hair, 0.3], [W.voice, 0.3], [W.shirt12, 0.3], [W.spotlight, 0.5], [W.but, 0.3], [W.you, 0.5],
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
export const DOF: Dof[] = [
  { f: 0, cInf: 13, focus: () => HEADB }, { f: sa("trip"), cInf: 4, focus: () => rp(-0.6, -2.2, 0.8) },
  { f: sa("cornell"), cInf: 10, focus: () => up(PSY1P, 1.45) }, { f: sa("shirt"), cInf: 13, focus: () => up(rp(3.2, -3.0), 1.2) },
  { f: sa("walk"), cInf: 6, focus: () => up(GFRONT, 1.3) }, { f: sa("asked"), cInf: 11, focus: () => up(GFRONT, 1.4) },
  { f: sa("guess"), cInf: 5, focus: () => seatHead(2) }, { f: sa("real"), cInf: 5, focus: () => seatHead(2) },
  { f: sa("hair"), cInf: 14, focus: () => seatHead(1) }, { f: sa("voice"), cInf: 14, focus: () => seatHead(8) }, { f: sa("stain"), cInf: 14, focus: () => seatHead(7) },
  { f: sa("spot"), cInf: 11, focus: () => [HERO_SPOT[0], STAGE_Y + 1.4, HERO_SPOT[2]] }, { f: W.but - 4, dur: 30, cInf: 0, focus: () => rp(0, 1.5, 1.2) },
  { f: sa("end"), cInf: 13, focus: () => HEADB },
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
