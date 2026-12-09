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
import { HER0, HER, islander, CAPTAIN, CREW, TOWN, PADRE, fxSeal, fxHorse, fxDolphin, fxBird, fxFire, fxFoot, fxRain, fxQ, fxBowl, fxHide, fxSpear, fxChat, fxFoam, fxHeart, fxEye, fxStain, GUY, GUY_PJ, PSY1, PSY2, CLASSMATE, fxThought, fxZzz } from "./islefx";
import { FPS, V3, SHOTS, smooth, clamp01, camAt, W, shipAt, rp, LIE, HEADB, SEATS, SEAT_Y, GFRONT, PSY1P, PSY2P, DOOR, SPOTS, HERO_SPOT, STAGE_Y } from "./story";
import { FOOTPRINTS, SEALS, ROCKS, FIRE, WATCH, PLAZA, HORSE, PANEL, PANEL_W, PANEL_H, gp, tp, ground } from "./isle";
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
const CONTACT: Record<Light, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], under: [0.2, 0.3, 0.42], indoor: [0.3, 0.27, 0.33], moon: [0.3, 0.32, 0.5], night: [0.3, 0.32, 0.5], evening: [0.3, 0.27, 0.36], storm: [0.28, 0.3, 0.4], stage: [0.4, 0.38, 0.45] };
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
const HERW0: Who = { i: 1, o: HER0, okey: "her0" };
const HERW: Who = { i: 1, o: HER, okey: "her" };
const ISLW: Who[] = Array.from({ length: 8 }, (_, v) => ({ i: 20 + v, o: islander(v), okey: `isl${v}` }));
const HUNTW: Who[] = [{ i: 40, o: CAPTAIN, okey: "capt" }, { i: 41, o: CREW(0), okey: "crew0" }, { i: 42, o: CREW(1), okey: "crew1" }];
const TOWNW: Who[] = Array.from({ length: 14 }, (_, v) => ({ i: 60 + v, o: TOWN(v), okey: `town${v}` }));
const PADREW: Who = { i: 80, o: PADRE, okey: "padre" };

/** a flat soft card lying on the ground (footprints, surf) */
const flat = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, p: V3, w: number, h: number, rot: number, extra: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x: p[0], y: p[1], z: p[2], w, h, flat: true, rot, soft: true, ...extra });
/** the trail of footprints; wet(i) 0..1 per print */
const prints = (out: Stage, wet: (i: number) => number) => {
  FOOTPRINTS.forEach((p, i) => {
    const k = q(clamp01(wet(i)), 12);
    if (k <= 0.02) return;
    flat(out, `foot${k}`, 120, 220, (pp) => fxFoot(pp, k), p, 0.27, 0.5, Math.atan2(-0.32, -0.62), { mirror: i % 2 === 1 });
  });
};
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
const sealsAt = (out: Stage, t: number, alarm = -1) => {
  SEALS.forEach(([x, z, , sz], i) => {
    const r = ROCKS[i][2], y = ground(x, z) + r * 0.95;
    const al = alarm >= 0 && t >= alarm + i * 0.08;
    const look = al ? 1 : q(0.5 + 0.5 * Math.sin(t * 1.3 + i * 1.9), 4), flop = al ? q(0.5 + 0.5 * Math.sin(t * 9 + i), 4) : 0;
    out.fx.push({ key: `seal${look}|${flop}`, cw: 420, ch: 240, draw: (pp) => fxSeal(pp, look, flop), x, y: y + 0.55 * sz, z, w: 2.0 * sz, h: 1.15 * sz, upright: true, mirror: i % 2 === 0 });
  });
};
/** a "?" that pops over someone's head at t0 */
const qAt = (out: Stage, t: number, t0: number, p: V3, col?: string) => {
  const u = (t - t0) / 0.25;
  if (u < 0) return;
  const s = 0.34 * Math.min(1, u) * (1 + 0.25 * Math.sin(Math.min(1, u) * Math.PI)), bob = 0.04 * Math.sin(t * 5 + p[0]);
  out.fx.push({ key: `q${col ?? ""}`, cw: 200, ch: 240, draw: (pp) => fxQ(pp, col), x: p[0], y: p[1] + 2.15 + bob, z: p[2], w: s, h: s * 1.2 });
};
/** a leaping dolphin: an arc from the water and back in `dur` s */
const dolphinAt = (out: Stage, t: number, t0: number, x0: number, z: number, dir: number, dur = 1.4, len = 7, hgt = 2.4) => {
  const u = (t - t0) / dur;
  if (u < -0.15 || u > 1.25) return;
  const uc = clamp01(u), x = x0 + dir * len * uc, y = -0.3 + hgt * Math.sin(uc * Math.PI), slope = Math.atan2(hgt * Math.PI * Math.cos(uc * Math.PI), len);
  if (u >= 0 && u <= 1) out.fx.push({ key: "dolphin", cw: 420, ch: 220, draw: (pp) => fxDolphin(pp), x, y: Math.max(0.2, y), z, w: 2.6, h: 1.36, rot: dir * slope, mirror: dir < 0 });
  for (const [ts, xs] of [[0, x0], [1, x0 + dir * len]]) {
    const k = (u - ts) / 0.3 + 0.0;
    if (k >= 0 && k < 1) { const kk = q(k, 20); out.fx.push({ key: `splash${kk}`, cw: 800, ch: 800, draw: (pp) => fxSplash(pp, kk), x: xs, y: 0.6, z, w: 2.2, h: 2.2 }); }
  }
};
const shipDeck = (id: number, f: number, lx: number, lz: number): V3 => {
  const sp = shipAt(id, f), c = Math.cos(sp.yaw), s = Math.sin(sp.yaw), yb = -0.35 + 0.18 * Math.sin((f / FPS) * 1.3);
  return [sp.p[0] + lx * c + lz * s, 1.55 + yb, sp.p[2] - lx * s + lz * c];
};

const GUYW: Who = { i: 1, o: GUY, okey: "guy" };
const GUYPJW: Who = { i: 1, o: GUY_PJ, okey: "guypj" };
const PSY1W: Who = { i: 2, o: PSY1, okey: "psy1" };
const PSY2W: Who = { i: 3, o: PSY2, okey: "psy2" };
const CLW: Who[] = Array.from({ length: 10 }, (_, v) => ({ i: 10 + v, o: CLASSMATE(v), okey: `cl${v}` }));
type TK = "trip" | "hair" | "voice" | "shirt" | "pop";

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], f = t * FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const bl = (i: number, sw: number[] = []) => lidAt(t, i, sw.map((x) => x / FPS));
  const popAt = (key: string, cw: number, ch: number, draw: (pp: Pen) => void, p: V3, t0: number, w: number, h: number, hold = 9999, order = 2) => {
    const u = (f - t0) / 8;
    if (u < 0 || f > t0 + hold) return;
    const k = Math.min(1, u) * (1 + 0.2 * Math.sin(Math.min(1, u) * Math.PI)), bob = 0.012 * Math.sin(t * 4 + p[0]);
    out.fx.push({ key, cw, ch, draw, x: p[0], y: p[1] + bob, z: p[2], w: Math.max(0.01, w * k), h: Math.max(0.01, h * k), order });
  };
  /** a thought cloud: kind, where, when it pops, size (w), animation phase */
  const thought = (kind: TK, p: V3, t0: number, w: number, ph: number, hold = 9999) => {
    const u = q(ph % 1, 24);
    popAt(`th${kind}${u}`, 600, 440, (pp) => fxThought(pp, kind, u), p, t0, w, w * 0.733, hold, 3);
  };
  /** the hero lying in bed: a standing card rolled onto its side, head on the pillow, the quilt in front */
  const lie = (expr: Expr, blinkAt: number[] = []) => {
    const pl = person(cam, GUYPJW, LIE[0], LIE[1], LIE[2], FRONT, { mode: "stand", expr, blink: bl(1, blinkAt) }, {}, 1);
    pl.roll = Math.PI / 2; pl.yaw = 0;
    out.places.push(pl);
  };
  const seated = (i: number, expr: Expr, prop: FrontOpts["prop"] = null, blinkAt: number[] = [], back = false, tilt = 0) =>
    sit(cam, out, CLW[i], [SEATS[i][0], SEAT_Y, SEATS[i][2]], { expr, prop, blink: bl(CLW[i].i, blinkAt), back, headTilt: tilt });
  const head = (i: number, dy = 1.3): V3 => [SEATS[i][0], dy, SEATS[i][2]];
  const sweat = (p: V3, t0: number) => {
    if (f < t0) return;
    for (const dx of [-0.2, 0.22]) {
      const u = q(((f - t0) / 22) % 1, 12);
      out.fx.push({ key: `drops${u}`, cw: 200, ch: 300, draw: (pp) => fxDrops(pp, u, "#9fd8ff"), x: p[0] + dx, y: p[1], z: p[2], w: 0.14, h: 0.21, order: 2 });
    }
  };
  const eye = (i: number, t0: number, hold = 9999, look = 0) => popAt(`eye${look}`, 320, 200, (pp) => fxEye(pp, look), head(i, 1.78), t0, 0.32, 0.2, hold);
  const BOREDP: FrontOpts["prop"][] = ["mobile", null, "book", null, "mobile", null, "teacupLow", null, "mobile", null];
  const BOREDE: Expr[] = ["bored", "neutral", "bored", "squint", "neutral", "bored", "neutral", "squint", "bored", "neutral"];
  const KINDS: TK[] = ["hair", "voice", "shirt", "pop", "voice", "hair", "shirt", "pop"];

  switch (s.cast) {
    case "hook": {
      // 3 am, wide awake; the thought cloud keeps replaying the trip
      const replay = f >= W.replaying - 4, ph = replay ? ((f - (W.replaying - 4)) / 40) % 1 : 0.2;
      lie(replay && ph > 0.45 && ph < 0.8 ? "pained" : f >= W.embarrassing - 2 ? "nervous" : "neutral", [W.embarrassing, W.years]);
      thought("trip", [HEADB[0] + 0.2, 1.6, HEADB[2] + 0.15], W.embarrassing - 6, 0.75, ph);
      break;
    }
    case "trip": {
      // the memory: he trips at the front of the class... and nobody looks up
      const tf = W.nobody - 6, P0 = rp(-1.05, -2.25), P1 = rp(-0.7, -2.25);
      if (f < tf) {
        const u = clamp01((f - s.a) / (tf - s.a));
        walker(cam, out, GUYPJW, t, [P0[0] + (P1[0] - P0[0]) * u, 0, P0[2]], 1, 0, "smile", 1.8);
      } else {
        stand(cam, out, GUYPJW, P1, { mode: "fall", expr: f >= W.room0 - 2 ? "pained" : "scream", blink: bl(1, [W.room0]) } as FrontOpts);
        burstAt(out, t, (tf + 1) / FPS, [P1[0], 0.35, P1[2] + 0.1], 0.6, 0.3, "#fff3b0");
        if (f >= tf + 4) starsAt(out, t, [P1[0], 0.95, P1[2] + 0.05], 0, 0.45);
      }
      for (let i = 0; i < 10; i++) {
        const glance = i === 4 && f >= W.nobody - 2 && f < W.noticed0 - 8;
        seated(i, glance ? "shock" : BOREDE[i], glance ? null : BOREDP[i], [W.almost + i * 3]);
      }
      break;
    }
    case "cornell": {
      stand(cam, out, PSY1W, PSY1P, { expr: f >= W.cruel - 2 ? "evil" : f >= W.psychologists - 2 ? "grin" : "smile", prop: "clipboard", blink: bl(2, [W.psychologists, W.cruel]) });
      stand(cam, out, PSY2W, PSY2P, { expr: f >= W.cruel - 2 ? "smug" : "smile", prop: f >= W.test - 2 ? "raise" : "point", blink: bl(3, [W.cornell]) });
      if (f >= W.cruel - 2) sparkleAt(out, t, [PSY1P[0] + 0.3, 1.85, PSY1P[2] + 0.1], 0.3);
      break;
    }
    case "shirt": {
      const P = rp(3.2, -3.0);
      stand(cam, out, GUYW, P, { expr: f >= W.face - 2 ? "shock" : f >= W.tshirt - 2 ? "nervous" : "neutral", blink: bl(1, [W.tshirt, W.face]) });
      if (f >= W.cheesy - 2) sparkleAt(out, t, [P[0] + 0.16, 0.98, P[2] + 0.08], 0.22);
      break;
    }
    case "walk": {
      const P0 = rp(DOOR.x, -3.55), P1 = GFRONT, a = W.walk - 2, b = W.walk + 30;
      if (f < b) {
        const u = smooth((f - a) / (b - a)), x = P0[0] + (P1[0] - P0[0]) * u, z = P0[2] + (P1[2] - P0[2]) * u;
        walker(cam, out, GUYW, t, [x, 0, z], P1[0] - P0[0], P1[2] - P0[2], "nervous", 1.6);
      } else stand(cam, out, GUYW, P1, { expr: f >= W.classmates - 2 ? "nervous" : "neutral", blink: bl(1, [W.classmates]) });
      for (let i = 0; i < 10; i++) seated(i, "neutral", null, [], true);
      break;
    }
    case "asked": {
      stand(cam, out, GUYW, GFRONT, { expr: f >= W.how - 2 ? "nervous" : "neutral", blink: bl(1, [W.asked, W.how]) });
      stand(cam, out, PSY1W, rp(2.35, -3.25), { expr: "grin", prop: "clipboard", blink: bl(2, [W.afterwards]) });
      if (f >= W.how - 2) qAt(out, t, (W.how - 2) / FPS, [GFRONT[0] + 0.05, 0, GFRONT[2]]);
      sweat([GFRONT[0], 1.45, GFRONT[2] + 0.05], W.noticed5 - 2);
      break;
    }
    case "guess":
    case "real": {
      const real = s.cast === "real", STARE = [0, 2, 4, 6, 8], KEEP = [4, 7];
      stand(cam, out, GUYW, GFRONT, { expr: "nervous", back: true, blink: false });
      for (let i = 0; i < 10; i++) {
        let e: Expr = "neutral", pr: FrontOpts["prop"] = null;
        if (!real) { if (STARE.includes(i) && f >= W.half - 2 + (i % 3) * 2) e = i % 4 ? "smug" : "shock"; }
        else if (KEEP.includes(i)) e = "smile";
        else { e = BOREDE[i]; pr = BOREDP[i]; }
        seated(i, e, pr, [real ? W.real : W.half]);
        if (!real && STARE.includes(i)) eye(i, W.half - 2 + (i % 3) * 2);
        if (real) {
          if (STARE.includes(i)) { eye(i, s.a - 8, W.fewer - 2 - (s.a - 8)); puffAt(out, `puffE${i}`, t, (W.fewer - 2) / FPS, 0.35, head(i, 1.78), 0.32); }
          if (KEEP.includes(i)) eye(i, W.four - 4, 9999, i === 4 ? -0.6 : 0.6);
        }
      }
      break;
    }
    case "hair": {
      seated(1, f >= W.hair - 2 ? "nervous" : "squint", "mobile", [W.busy, W.hair], false, f >= W.hair - 2 ? -5 : 0);
      thought("hair", [SEATS[1][0] - 0.3, 1.74, SEATS[1][2]], W.worrying - 4, 0.5, t * 0.8);
      break;
    }
    case "voice": {
      seated(8, f >= W.voice - 2 && (Math.floor(f / 5) % 2) ? "whistle" : "nervous", null, [W.voice]);
      thought("voice", [SEATS[8][0] - 0.3, 1.74, SEATS[8][2]], W.voice - 6, 0.5, t * 0.8);
      break;
    }
    case "stain": {
      seated(7, f >= W.shirt12 - 2 ? "shock" : "neutral", null, [W.shirt12], false, 6);
      out.fx.push({ key: "stain", cw: 200, ch: 200, draw: (pp) => fxStain(pp), x: SEATS[7][0] + 0.04, y: 0.82, z: SEATS[7][2] - 0.05, w: 0.15, h: 0.15, order: 2 });
      thought("shirt", [SEATS[7][0] - 0.3, 1.74, SEATS[7][2]], W.shirt12 - 6, 0.5, t * 0.8);
      break;
    }
    case "spot": {
      const hero = [HERO_SPOT[0], STAGE_Y, HERO_SPOT[2]] as V3;
      standX(cam, out, GUYW, hero, { expr: f >= W.watching - 2 ? "squint" : f >= W.stage - 2 ? "shock" : "nervous", blink: bl(1, [W.stage, W.watching]) }, { dim: 3.0 });
      if (f >= W.watching - 2) qAt(out, t, (W.watching - 2) / FPS, hero);
      SPOTS.forEach((p, k) => {
        standX(cam, out, CLW[(k + 3) % 10], p, { expr: (["nervous", "squint", "nervous", "pained"] as Expr[])[k % 4], prop: k % 3 === 0 ? "mobile" : null, blink: bl(CLW[(k + 3) % 10].i, []) }, { dim: 2.6 });
        thought(KINDS[k], [p[0] + 0.45, 2.25, p[2]], W.but + k * 3, 0.62, t * 0.8 + k * 0.13);
      });
      break;
    }
    case "end": {
      const pop = W.is - 2, ph = f < pop ? ((f - s.a) / 40) % 1 : 0;
      lie(f >= W.you + 16 ? "smile_closed" : f >= W.you - 2 ? "relief" : f >= W.replaying2 - 2 && ph > 0.45 && ph < 0.8 ? "pained" : "nervous", [W.awkward, W.only]);
      const BP: V3 = [HEADB[0] + 0.2, 1.6, HEADB[2] + 0.15];
      if (f < pop) thought("trip", BP, s.a - 20, 0.75, ph);
      puffAt(out, "puffT", t, pop / FPS, 0.45, BP, 1.0);
      burstAt(out, t, pop / FPS, BP, 0.8, 0.25, "#ffffff");
      if (f >= W.you + 26) { const u = q(((f - W.you - 26) / 60) % 1, 20); out.fx.push({ key: `zzz${u}`, cw: 260, ch: 300, draw: (pp) => fxZzz(pp, u), x: HEADB[0] + 0.3, y: 1.32, z: HEADB[2] + 0.2, w: 0.42, h: 0.48, order: 2 }); }
      break;
    }
  }
  return out;
};
export { FPS };
