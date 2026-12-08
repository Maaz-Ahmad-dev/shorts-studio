// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so workers in the same pose share canvases. Characters are yaw-only
// billboards shaded by cardShade() (scene tint, bright floor, side gradient toward the sun, painted crescent in the
// drawing); standing ones get a soft multiply contact blob. Effects are unlit cards. Cards, effects and blobs live on
// the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxStars, fxShadow, fxContact, fxPuff, fxShards, fxNote, fxSparkle, fxDrops, fxMoney, fxSplash, fxClock, fxSwirl,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import { fxBird, fxRain, fxQ, fxHeart, fxCheck, VIOLET, NURSE, WET, OLDV, OFFICER, MOTHER, PAX, fxBaby, fxToothbrush, fxCrack, fxBubbles, fxBreath, fxBang } from "./islefx";
import { FPS, V3, SHOTS, smooth, clamp01, camAt, W, VP, OFFP, DY, SEABOAT, seat, propBoat, rp } from "./story";
import { Light } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide, fog: false });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
  /** pitch the card toward a high lens (security-camera views); see-through card (0..1) */
  face?: boolean; alpha?: number;
  /** card brightness multiplier (stage: spotlit > 1, in the dark < 1) */
  dim?: number;
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean; upright?: boolean; yaw?: number; mirror?: boolean; always?: boolean; order?: number };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const q = (v: number, n = 120) => Math.round(v * n) / n;
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: Light = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const SWAPS: Record<number, number[]> = {};
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<Light, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], under: [0.2, 0.3, 0.42], indoor: [0.3, 0.27, 0.33], moon: [0.3, 0.32, 0.5], night: [0.3, 0.32, 0.5], evening: [0.3, 0.27, 0.36], storm: [0.28, 0.3, 0.4] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(1.1, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
// ---------------- staging helpers ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };
const after = (t: number, f: number) => t >= (f - 2) / FPS; // reactions land 2 f before the word
const FRONT = { side: false, mirror: false };
const stand = (cam: CamInfo, out: Stage, who: Who, p: V3, fo: FrontOpts, scale = 1, shadow = true, roll = 0) => {
  const pl = person(cam, who, p[0], p[1], p[2], FRONT, { mode: "stand", ...fo }, {}, scale);
  if (roll) pl.roll = roll;
  out.places.push(pl);
  if (shadow) blob(out, p[0], p[1], p[2], scale);
};
const sit = (cam: CamInfo, out: Stage, who: Who, p: V3, fo: FrontOpts, scale = 1) => {
  out.places.push(person(cam, who, p[0], p[1], p[2], FRONT, { mode: "sit", ...fo }, {}, scale));
};
const puffAt = (out: Stage, key: string, t: number, t0: number, dur: number, p: V3, s: number) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `${key}${q(u, 30)}`, cw: 300, ch: 300, draw: (pp) => fxPuff(pp, q(u, 30)), x: p[0], y: p[1], z: p[2], w: s * (1 + u), h: s * (1 + u), soft: true });
};
const burstAt = (out: Stage, t: number, t0: number, p: V3, s: number, dur = 0.3, col?: string) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `burst${col ?? ""}${q(u, 30)}`, cw: 500, ch: 500, draw: (pp) => fxBurst(pp, q(u, 30), col), x: p[0], y: p[1], z: p[2], w: s, h: s });
};
const shardsAt = (out: Stage, t: number, t0: number, p: V3, s: number, dur = 0.6) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `shards${q(u, 30)}`, cw: 500, ch: 500, draw: (pp) => fxShards(pp, q(u, 30)), x: p[0], y: p[1], z: p[2], w: s, h: s });
};
const starsAt = (out: Stage, t: number, p: V3, k: number, s = 0.6) => {
  const u = q((t * 0.9 + k) % 1, 30);
  out.fx.push({ key: `stars${u}`, cw: 420, ch: 210, draw: (pp) => fxStars(pp, u), x: p[0], y: p[1], z: p[2], w: s, h: s / 2 });
};
/** a music note that pops out of the keys at t0 and floats up for `dur` s */
const noteAt = (out: Stage, t: number, t0: number, p: V3, kind: number, col: string, s = 0.22, dur = 1.1, drift = 0.3) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const k = Math.min(1, u * 5) * (1 - smooth((u - 0.7) / 0.3));
  out.fx.push({ key: `note${kind}${col}`, cw: 220, ch: 260, draw: (pp) => fxNote(pp, kind, col), x: p[0] + drift * u, y: p[1] + 0.55 * u, z: p[2], w: Math.max(0.01, s * k), h: Math.max(0.01, s * 1.18 * k), rot: 0.3 * Math.sin(u * 6 + kind) });
};
/** the parts tray in front of a seated worker */

/** a person with extra card options (see-through etc.) */
const standX = (cam: CamInfo, out: Stage, who: Who, p: V3, fo: FrontOpts, extra: Partial<Place> = {}, shadow = true, scale = 1) => {
  const pl = person(cam, who, p[0], p[1], p[2], FRONT, { mode: "stand", ...fo }, {}, scale);
  out.places.push({ ...pl, ...extra });
  if (shadow) blob(out, p[0], p[1], p[2], scale);
};

/** someone walking along (dx, dz) (side view, stepping gait); optional held prop in the front view */
const walker = (cam: CamInfo, out: Stage, who: Who, t: number, p: V3, dx: number, dz: number, expr: Expr, speed = 1.6, prop: FrontOpts["prop"] = null) => {
  const v = viewOf(cam, p[0], p[2], dx, dz), ph = q((t * speed + hh(who.i, 5)) % 1, 16), bl = lidAt(t, who.i);
  out.places.push(person(cam, who, p[0], p[1], p[2], v, { mode: "stroll", phase: ph, expr, blink: bl, prop }, { mode: "march", phase: ph, expr, stride: 0.55 * v.fs, blink: bl }));
  blob(out, p[0], p[1], p[2]);
};
const sparkleAt = (out: Stage, t: number, p: V3, s = 0.9) => {
  const u = q((t * 0.8) % 1, 24);
  out.fx.push({ key: `sparkle${u}`, cw: 300, ch: 300, draw: (pp) => fxSparkle(pp, u), x: p[0], y: p[1], z: p[2], w: s, h: s });
};
const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, p: V3, w: number, h: number, extra: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x: p[0], y: p[1], z: p[2], w, h, ...extra });

// ---------------- the cast ----------------
/** a flat soft card lying on the ground (footprints, surf) */
const flat = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, p: V3, w: number, h: number, rot: number, extra: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x: p[0], y: p[1], z: p[2], w, h, flat: true, rot, soft: true, ...extra });
/** rain: soft streak cards hung in front of the lens */
const rain = (out: Stage, id: number, f: number) => {
  const c = camAt(id, f), fw = new THREE.Vector3(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]).normalize();
  for (const [d, s, sp] of [[2.2, 2.6, 1], [4.5, 5.4, 1.3], [8, 9.5, 0.8]]) {
    const k = q(((f * 0.09 * sp) + d) % 1, 8);
    out.fx.push({ key: `rain${k}`, cw: 512, ch: 512, draw: (pp) => fxRain(pp, k), x: c.pos[0] + fw.x * d, y: c.pos[1] + fw.y * d, z: c.pos[2] + fw.z * d, w: s, h: s, soft: true, always: true, order: 3 });
  }
};
const birds = (out: Stage, t: number, base: V3, n: number, span = 30, seed = 0) => {
  for (let k = 0; k < n; k++) {
    const u = (t * 0.06 + k / n + seed) % 1, fl = q((t * 2.2 + k * 0.37) % 1, 8);
    out.fx.push({ key: `bird${fl}`, cw: 220, ch: 140, draw: (pp) => fxBird(pp, fl), x: base[0] - span / 2 + span * u, y: base[1] + 3 * Math.sin(k * 2.1 + u * 3), z: base[2] + 4 * Math.cos(k * 1.7), w: 1.2, h: 0.76, mirror: true });
  }
};
/** a "?" that pops over someone's head at t0 */
const qAt = (out: Stage, t: number, t0: number, p: V3, col?: string) => {
  const u = (t - t0) / 0.25;
  if (u < 0) return;
  const s = 0.34 * Math.min(1, u) * (1 + 0.25 * Math.sin(Math.min(1, u) * Math.PI)), bob = 0.04 * Math.sin(t * 5 + p[0]);
  out.fx.push({ key: `q${col ?? ""}`, cw: 200, ch: 240, draw: (pp) => fxQ(pp, col), x: p[0], y: p[1] + 2.15 + bob, z: p[2], w: s, h: s * 1.2 });
};
const VW: Who = { i: 1, o: VIOLET, okey: "violet" };
const VNW: Who = { i: 1, o: NURSE, okey: "nurse" };
const VWW: Who = { i: 1, o: WET, okey: "wet" };
const VOW: Who = { i: 1, o: OLDV, okey: "oldv" };
const OFFW: Who = { i: 2, o: OFFICER, okey: "officer" };
const MOMW: Who = { i: 3, o: MOTHER, okey: "mother" };
const PAXW: Who[] = Array.from({ length: 8 }, (_, v) => ({ i: 20 + v, o: PAX(v), okey: `pax${v}` }));

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], f = t * FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const bl = (i: number, sw: number[] = []) => lidAt(t, i, sw.map((x) => x / FPS));
  /** a point d metres in front of someone at p (toward the lens), at height h */
  const front = (p: V3, h: number, d = 0.12, dx = 0): V3 => {
    const vx = cam.pos.x - p[0], vz = cam.pos.z - p[2], n = Math.hypot(vx, vz) || 1;
    return [p[0] + (vx / n) * d + cam.right.x * dx, p[1] + h, p[2] + (vz / n) * d + cam.right.z * dx];
  };
  const popAt = (key: string, cw: number, ch: number, draw: (pp: Pen) => void, p: V3, t0: number, w: number, h: number, hold = 9999, order = 2) => {
    const u = (f - t0) / 8;
    if (u < 0 || f > t0 + hold) return;
    const k = Math.min(1, u) * (1 + 0.2 * Math.sin(Math.min(1, u) * Math.PI)), bob = 0.01 * Math.sin(t * 4);
    out.fx.push({ key, cw, ch, draw, x: p[0], y: p[1] + bob, z: p[2], w: Math.max(0.01, w * k), h: Math.max(0.01, h * k), order });
  };
  const baby = (p: V3, s2 = 0.42, awake = 0) => out.fx.push({ key: `baby${awake}`, cw: 240, ch: 240, draw: (pp) => fxBaby(pp, awake), x: p[0], y: p[1], z: p[2], w: s2, h: s2, order: 2 });
  const brushC = (p: V3, s2 = 0.32, rot = 0) => out.fx.push({ key: "toothbrush", cw: 100, ch: 420, draw: (pp) => fxToothbrush(pp), x: p[0], y: p[1], z: p[2], w: s2 * 0.238, h: s2, rot, order: 2 });
  const splashAt = (p: V3, t0: number, sz: number, dur = 0.7) => {
    const u = (t - t0) / dur;
    if (u < 0 || u >= 1) return;
    const k = q(u, 20);
    out.fx.push({ key: `splash${k}`, cw: 800, ch: 800, draw: (pp) => fxSplash(pp, k), x: p[0], y: p[1] + sz * 0.35, z: p[2], w: sz, h: sz });
  };
  const breath = (p: V3, ph: number) => {
    const u = q(((t + ph) / 1.6) % 1, 12);
    if (u > 0.6) return;
    out.fx.push({ key: `breath${u}`, cw: 200, ch: 140, draw: (pp) => fxBreath(pp, u / 0.6), x: p[0], y: p[1], z: p[2], w: 0.32, h: 0.22, soft: true, order: 3 });
  };
  const sitIn = (b: V3, yaw: number, k: number, who: Who, expr: Expr, prop: FrontOpts["prop"] = null, extra: Partial<FrontOpts> = {}) => {
    const p = seat(b, yaw, k);
    sit(cam, out, who, p, { expr, prop, blink: bl(who.i), ...extra });
    return p;
  };
  const crowd = (b: V3, yaw: number, ks: number[], exprs: Expr[], from = 0) => ks.forEach((k, j) => sitIn(b, yaw, k, PAXW[from + j], exprs[j % exprs.length]));
  const deckWalkers = (n = 2) => {
    for (let k = 0; k < n; k++) {
      const x = 52 - ((t * 0.9 + k * 7) % 26);
      walker(cam, out, PAXW[k + 4], t, [x, DY, 8.3 - k * 0.6], -1, 0, "smile", 1.4);
    }
  };

  switch (s.cast) {
    case "hook": {
      stand(cam, out, VW, VP, { expr: f >= W.worst - 2 ? "nervous" : "smile", blink: bl(1, [W.worst]), headTilt: f >= W.worst - 2 ? 6 : 0 });
      if (f >= W.worst - 2) popAt("q", 200, 240, (pp) => fxQ(pp), [VP[0] + 0.15, DY + 2.05, VP[2] - 0.35], W.worst - 2, 0.22, 0.26);
      break;
    }
    case "olympic": birds(out, t, [40, 40, 60], 4, 60); break;
    case "stew": {
      stand(cam, out, VW, VP, { expr: "smile", prop: "teacup", blink: bl(1, [W.olympic]) });
      deckWalkers(2);
      break;
    }
    case "hawke": {
      const hit = (W.smashes - 1) / FPS, cp: V3 = [-72, 8, 15.5];
      burstAt(out, t, hit, cp, 26, 0.35, "#fff3b0");
      shardsAt(out, t, hit, cp, 22, 0.7);
      splashAt([-72, 0, 17], hit, 30, 0.9);
      puffAt(out, "puffH", t, hit + 0.05, 1.2, [-72, 12, 15], 16);
      break;
    }
    case "scratch": {
      const shock = f < W.scratch - 2;
      stand(cam, out, VW, VP, { expr: shock ? "shock" : "grin", prop: "teacup", blink: bl(1, [W.scratch]), headTilt: shock ? 3 * Math.sin(f * 0.9) * Math.max(0, 1 - (f - s.a) / 25) : 0 });
      if (!shock) { sparkleAt(out, t, [VP[0] + 0.1, DY + 1.95, VP[2] - 0.2], 0.4); popAt("tick", 200, 200, (pp) => fxCheck(pp, true), [VP[0] - 0.05, DY + 2.15, VP[2] - 0.3], W.scratch - 2, 0.2, 0.2); }
      break;
    }
    case "twin": birds(out, t, [30, 45, 40], 5, 70, 0.3); break;
    case "titanic": break;
    case "orders": {
      stand(cam, out, OFFW, OFFP, { expr: "stern", prop: f >= W.orders - 4 ? "point" : null, blink: bl(2, [W.officer]) });
      stand(cam, out, VW, VP, { expr: f >= W.lifeboat - 2 ? "shock" : "nervous", blink: bl(1, [W.orders]) });
      breath(front(OFFP, 1.45, 0.2, 0.15), 0.2); breath(front(VP, 1.45, 0.2, 0.12), 0.9);
      break;
    }
    case "baby": {
      const give = W.baby - 6, u = smooth((f - give) / 8);
      stand(cam, out, OFFW, OFFP, { expr: "stern", prop: f < give + 4 ? "pray" : null, blink: bl(2) });
      stand(cam, out, VW, VP, { expr: f >= W.baby - 2 ? "shock" : "nervous", prop: f >= give + 2 ? "pray" : null, blink: bl(1, [W.baby]) });
      const a = front(OFFP, 1.12, 0.15), b2 = front(VP, 1.12, 0.15);
      baby([a[0] + (b2[0] - a[0]) * u, a[1] + 0.25 * Math.sin(Math.PI * u), a[2] + (b2[2] - a[2]) * u], 0.36);
      breath(front(VP, 1.45, 0.2, 0.12), 0.4);
      break;
    }
    case "look": {
      stand(cam, out, OFFW, OFFP, { expr: "stern", prop: "point", blink: bl(2, [W.look]) });
      breath(front(OFFP, 1.45, 0.25, 0.12), 0.0);
      break;
    }
    case "dark": {
      const yaw = 0.4, p = sitIn(SEABOAT, yaw, 0, VW, f >= W.freezing - 2 ? "dazed" : "nervous", "pray");
      baby(front(p, 0.62, 0.16), 0.3);
      crowd(SEABOAT, yaw, [1, 2, 3, 4], ["nervous", "dazed", "sob", "nervous"]);
      breath(front(p, 0.95, 0.2, 0.1), 0.3);
      for (const k of [1, 2]) { const pp = seat(SEABOAT, yaw, k); breath(front(pp, 0.95, 0.2, 0.1), k * 0.7); }
      break;
    }
    case "morning": {
      const arrive = W.grabs - 4, leave = W.walks - 4, P0: V3 = [40.5, DY, 9.4], P1: V3 = [31.25, DY, 9.9];
      const holding = f < W.grabs - 1;
      stand(cam, out, VW, VP, { expr: holding ? (f >= W.woman ? "nervous" : "smile") : "shock", prop: holding ? "pray" : null, blink: bl(1, [W.woman, W.grabs]) });
      if (holding) baby(front(VP, 1.12, 0.15), 0.34);
      if (f < arrive) { const u = smooth((f - (W.runs - 18)) / (arrive - (W.runs - 18))); walker(cam, out, MOMW, t, [P0[0] + (P1[0] - P0[0]) * u, DY, P0[2] + (P1[2] - P0[2]) * u], -1, 0.05, "nervous", 2.4); }
      else if (f < leave) { stand(cam, out, MOMW, P1, { expr: "stern", prop: f >= W.grabs - 1 ? "pray" : null, blink: bl(3) }); if (f >= W.grabs - 1) baby(front(P1, 1.12, 0.15), 0.34); }
      else { const u = (f - leave) / 60, pm: V3 = [P1[0] + 4.5 * u, DY, P1[2] - 0.4 * u]; walker(cam, out, MOMW, t, pm, 1, -0.05, "stern", 1.5); baby(front(pm, 1.12, 0.18), 0.32); }
      break;
    }
    case "word": {
      stand(cam, out, VW, VP, { expr: f >= W.word - 2 ? "shock" : "dazed", blink: bl(1, [W.word]) });
      if (f >= W.word - 2) popAt("q", 200, 240, (pp) => fxQ(pp), [VP[0] + 0.12, DY + 2.0, VP[2] - 0.3], W.word - 2, 0.2, 0.24);
      break;
    }
    case "strange": {
      stand(cam, out, VW, VP, { expr: f >= W.strange - 2 ? "squint" : "neutral", blink: bl(1, [W.strange]), headTilt: f >= W.strange - 2 ? -6 : 0 });
      break;
    }
    case "brit": birds(out, t, [10, 40, 70], 4, 70, 0.6); break;
    case "nurse": {
      stand(cam, out, VNW, VP, { expr: "smile", blink: bl(1, [W.britannic]), wave: q(0.5 + 0.5 * Math.sin(t * 6), 6) });
      deckWalkers(1);
      break;
    }
    case "mine": {
      const hit = (W.mine - 1) / FPS, cp: V3 = [86, 3, 15];
      burstAt(out, t, hit, cp, 34, 0.4, "#ffe08a");
      splashAt([86, 0, 16], hit, 46, 1.1);
      puffAt(out, "puffM", t, hit + 0.1, 1.0, [86, 16, 15], 24);
      if (f >= W.mine - 1) popAt("bang", 200, 260, (pp) => fxBang(pp), [96, 26, 30], W.mine - 1, 16, 20.8, 26);
      break;
    }
    case "cabin": {
      const A: V3 = rp(0.85, 1.9), B: V3 = rp(1.0, -0.62), u = smooth((f - (W.runs2 - 8)) / (W.cabin + 6 - (W.runs2 - 8)));
      if (u < 1) walker(cam, out, VNW, t, [A[0] + (B[0] - A[0]) * u, 0, A[2] + (B[2] - A[2]) * u], 0.06, -1, "nervous", 2.6);
      else stand(cam, out, VNW, B, { expr: "nervous", blink: bl(1) });
      break;
    }
    case "brush": {
      const P: V3 = rp(1.0, -0.62);
      stand(cam, out, VNW, P, { expr: f >= W.toothbrush - 2 ? "grin" : "nervous", prop: f >= W.toothbrush - 6 ? "pray" : null, blink: bl(1, [W.toothbrush]) });
      if (f >= W.toothbrush - 6) { brushC(front(P, 1.13, 0.12), 0.3); sparkleAt(out, t, front(P, 1.2, 0.15, 0.08), 0.24); }
      break;
    }
    case "missed": {
      const P: V3 = rp(1.0, -0.62);
      stand(cam, out, VNW, P, { expr: f >= W.missed - 2 ? "relief" : "smile_closed", prop: "pray", blink: bl(1, [W.titanic2]), headTilt: -5 });
      brushC(front(P, 1.0, 0.12), 0.26, 0.5);
      if (f >= W.missed - 2) popAt("heart", 200, 200, (pp) => fxHeart(pp), front(P, 1.85, 0.1, 0.22), W.missed - 2, 0.16, 0.16);
      break;
    }
    case "props": {
      const b = propBoat(f), yaw = 0.9;
      sitIn(b, yaw, 0, VNW, f >= W.sucked - 2 ? "shock" : "nervous");
      crowd(b, yaw, [1, 2, 3, 4], ["scream", "shock", "scream", "nervous"]);
      break;
    }
    case "jump": {
      const b = propBoat(f), yaw = 0.9, jt = W.jumps - 3;
      crowd(b, yaw, [1, 2, 3], ["scream", "shock", "scream"]);
      if (f < jt) sitIn(b, yaw, 0, VNW, "scream");
      else {
        const u = clamp01((f - jt) / 16), s0 = seat(b, yaw, 0), land: V3 = [s0[0] + 2.4, 0, s0[2] + 2.0];
        const x = s0[0] + (land[0] - s0[0]) * u, z = s0[2] + (land[2] - s0[2]) * u, y = s0[1] + 1.6 * Math.sin(Math.PI * u) - (s0[1] + 1.2) * u * u;
        if (u < 1) standX(cam, out, VNW, [x, y, z], { expr: "scream", mode: "fall" } as FrontOpts, { roll: -0.6 * u }, false);
        splashAt(land, (jt + 16) / FPS, 3.2, 0.8);
      }
      break;
    }
    case "keel": {
      const hit = W.cracks - 1, u = smooth((f - s.a) / (hit - s.a));
      const p: V3 = [-40, -14.6 + 3.95 * u - (f > hit ? 0.5 * smooth((f - hit) / 10) : 0), 6.5];
      standX(cam, out, VNW, p, { expr: f >= hit ? "dazed" : "shock", blink: bl(1, [W.keel]), headTilt: f >= hit ? 8 : 0 }, {}, false);
      if (f >= hit) { burstAt(out, t, hit / FPS, [p[0], -8.4, p[2] + 0.1], 1.4, 0.3, "#fff3b0"); starsAt(out, t, [p[0], -8.5, p[2] + 0.2], 0, 0.8); }
      const bu = q((t * 0.6) % 1, 16);
      out.fx.push({ key: `bubbles${bu}`, cw: 200, ch: 300, draw: (pp) => fxBubbles(pp, bu), x: p[0] + 0.3, y: p[1] + 2.0, z: p[2] + 0.2, w: 0.8, h: 1.2, soft: true });
      break;
    }
    case "luckily": {
      const yaw = -0.3, p = sitIn(SEABOAT, yaw, 0, VWW, f >= W.survived - 2 ? "relief" : "dazed", null, { headTilt: 4 });
      crowd(SEABOAT, yaw, [1, 2, 3], ["smile", "relief", "neutral"], 2);
      if (f >= W.survived - 2) { sparkleAt(out, t, front(p, 1.2, 0.1, 0.25), 0.4); popAt("tick", 200, 200, (pp) => fxCheck(pp, true), front(p, 1.55, 0.1, -0.2), W.survived - 2, 0.22, 0.22); }
      break;
    }
    case "unluckily": {
      const yaw = -0.3, p = sitIn(SEABOAT, yaw, 0, VWW, f >= W.years - 2 ? "smile" : f >= W.nobody - 2 ? "dazed" : "relief", null, { headTilt: f >= W.years - 2 ? -4 : 0 });
      crowd(SEABOAT, yaw, [1, 2], ["smile", "relief"], 2);
      if (f >= W.crack - 3) popAt("crack", 220, 220, (pp) => fxCrack(pp), front(p, 1.02, 0.16, 0.03), W.crack - 3, 0.14, 0.14);
      if (f >= W.nobody - 2 && f < W.years - 2) { const u = q((t * 0.8) % 1, 16); out.fx.push({ key: `swirl${u}`, cw: 400, ch: 300, draw: (pp) => fxSwirl(pp, u), x: p[0], y: p[1] + 1.22, z: p[2], w: 0.3, h: 0.22, soft: true }); }
      break;
    }
    case "three": {
      const ships: [V3, number][] = [[[60, 42, 14], W.three1], [[-10, 42, -136], W.three1 + 9], [[-80, 42, -286], W.ships]];
      for (const [p, f0] of ships) sparkleAt(out, t + (f0 % 7) * 0.1, [p[0], p[1] + 8, p[2]], f >= f0 ? 22 : 0.01);
      if (f >= W.disasters - 2) ships.forEach(([p], k) => { burstAt(out, t, (W.disasters - 2 + k * 4) / FPS, [p[0] - 30, 10, p[2] + 15], 26, 0.35, "#ffd08a"); popAt(`bang${k}`, 200, 260, (pp) => fxBang(pp), [p[0], p[1] + 14, p[2]], W.disasters - 2 + k * 4, 12, 15.6); });
      break;
    }
    case "end": {
      stand(cam, out, VOW, VP, { expr: f >= W.toothbrush2 - 2 ? "wink" : "smile", prop: "pray", blink: bl(1, [W.always]) });
      brushC(front(VP, 1.13, 0.12), 0.3);
      if (f >= W.toothbrush2 - 2) sparkleAt(out, t, front(VP, 1.2, 0.15, 0.06), 0.3);
      break;
    }
  }
  return out;
};
export { FPS };
