// Timeline of "We're Like A Family" (15 s): a job interview. The boss plays his best card ("we're like a family");
// the Gen Z candidate has met her family. Timed to the acted voice (family-short/voice/words.json, frame = word start x 30).
import type { Light } from "./lights";
export const FPS = 30;
export const TOTAL = 210;
export const BLACK_AT = TOTAL;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- the one set: the boss's office (pirate/sets/office.ts.txt) ----------------
export type SetName = "room";
export const ORIGIN: Record<SetName, V3> = { room: [0, 0, 0] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [ORIGIN[s][0] + x, ORIGIN[s][1] + y, ORIGIN[s][2] + z];

export const SEAT_Y = 0.46;
export const ROOM = { X0: -3.5, X1: 3.5, Z0: -3.2, Z1: 4, H: 3.0 };
export const DESK = { x0: -0.95, x1: 0.95, z0: -1.65, z1: -0.9, y: 0.76 };
/** the boss in his leather chair behind the desk, the candidate in the visitor chair in front of it */
export const BOSS_P: V3 = [0, SEAT_Y, -2.05];
export const GUY_P: V3 = [0.05, SEAT_Y, 0.15];
export const DOOR = { x: 1.3, w: 0.9, h: 2.15 };
export const WINDOW = { x: -1.35, y: 1.65, w: 1.7, h: 1.4 };
/** the "WE ARE FAMILY" poster on the back wall, over the boss's shoulder */
export const POSTER: V3 = [0.45, 2.0, ROOM.Z0 + 0.03];
/** the flashback panel hangs out of sight on the front wall; its own camera frames it full-screen */
export const PANEL: V3 = [0, 1.55, ROOM.Z1 - 0.05];
export const PANEL_W = 1.2, PANEL_H = 2.133;

// story beats (frames)
export const FAMILY = 82, OHNO = 118, WRONG = 160, MET = 193, FLASH = 234, SNACK = 323, PUSH = 330, IMIN = 377;
/** the candy bowl: by the boss, then pushed across the desk to the front edge */
export const BOWL0: V3 = [0.25, DESK.y + 0.06, -1.45];
export const BOWL1: V3 = [0.1, DESK.y + 0.06, -0.98];
export const bowlAt = (f: number): V3 => {
  const u = smooth((f - PUSH) / 14);
  return [BOWL0[0] + (BOWL1[0] - BOWL0[0]) * u, BOWL0[1], BOWL0[2] + (BOWL1[2] - BOWL0[2]) * u];
};

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; set: SetName; light: Light; cast: string; sunAz?: number; sunEl?: number };
const S: [number, number, SetName, Light, string, number?, number?][] = [
  [0, TOTAL, "room", "indoor", "rig", -40, 45],
];
export const SHOTS: ShotDef[] = S.map(([a, b, set, light, cast, sunAz, sunEl], i) => ({ id: i + 1, a, b, set, light, cast, sunAz, sunEl }));
export const XFADE: Record<number, number> = {};
/** a white flash into the flashback */
export const FLASH_AT = FLASH;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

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
const fix = (s: SetName, pos: V3, look: V3, f0: number, rate = 0.0022, rest: Partial<Cam> = {}, punch = 0, pn = 35) =>
  (f: number) => dolly(at(s, ...pos), at(s, ...look), pushK(f, f0, rate, punch, pn), rest);
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

const B = BOSS_P, G = GUY_P;
const guyCU = (f0: number, punch = 0.01) => rolled(fix("room", [G[0] - 0.25, 1.14, G[2] - 1.9], [G[0], 1.04, G[2]], f0, 0.0026, { fov: 46 }, punch, 14), 0.025);
const bossCU = (f0: number, punch = 0.01) => rolled(fix("room", [B[0] + 0.2, 1.32, B[2] + 1.6], [B[0] + 0.08, 1.3, B[2]], f0, 0.0026, { fov: 46 }, punch, 14), -0.025);
const CAMS: Record<string, Key[]> = {
  // rig test: a wide 3/4 that follows her walk, then a glide in over the boss's shoulder as she sits
  rig: [
    { f: 0, s: (f) => { const u = glide(f / 80); return { pos: [2.3 - 1.2 * u, 1.55, 2.6], look: [2.0 - 1.6 * u, 0.95, -0.5], fov: 50 }; } },
    { f: 95, dur: 50, s: rolled(fix("room", [0.7, 1.55, -1.75], [0.05, 1.15, 0.15], 145, 0.0018, { fov: 40 }), 0.015) },
  ],
  // the boss behind his desk, the poster over his shoulder, selling the job
  pitch: [
    { f: 0, s: rolled(fix("room", [0.85, 1.45, 0.25], [0.12, 1.36, -2.05], 0, 0.0025, { fov: 52 }, 0.01, 14), 0.02) },
    { f: 60, dur: 22, s: bossCU(60, 0.012) },
  ],
  ohno: [{ f: 112, s: guyCU(112, 0.014) }],
  wrong: [{ f: 155, s: bossCU(155) }],
  met: [{ f: 190, s: guyCU(190, 0.01) }],
  // the flashback: her family's dinner, full screen, a slow push and a little tilt
  flash: [{ f: FLASH, s: rolled(fix("room", [PANEL[0], PANEL[1], PANEL[2] - 2.75], [PANEL[0], PANEL[1], PANEL[2]], FLASH, 0.0018), 0.03) }],
  // "We're like a family... but with snacks?": the boss, then the bowl slides
  snacks: [
    { f: 278, s: bossCU(278, 0.008) },
    { f: PUSH - 6, dur: 18, s: rolled(fix("room", [B[0] + 0.15, 1.2, B[2] + 1.95], [B[0] + 0.1, 0.95, B[2] + 0.6], PUSH, 0.0026, { fov: 52 }), 0.02) },
  ],
  in: [{ f: 362, s: guyCU(362, 0.008) }],
};

// impact kicks: image offset flips sign every frame, decays over 7 f
const KICKS: [number, number][] = ([] as [number, number][]).map(([f, g]) => [f / FPS, g]);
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
const bossFace = (): V3 => [B[0], 1.45, B[2]];
const guyFace = (): V3 => [G[0], 1.08, G[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 5 }, { f: 95, dur: 50, cInf: 9, focus: () => [GUY_P[0], 1.0, GUY_P[2]] },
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
