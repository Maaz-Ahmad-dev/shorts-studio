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
import { HER0, HER, islander, CAPTAIN, CREW, TOWN, PADRE, fxSeal, fxHorse, fxDolphin, fxBird, fxFire, fxFoot, fxRain, fxQ, fxBowl, fxHide, fxSpear, fxChat, fxFoam, fxHeart, VOLUNTEER, SCI_A, SCI_B, VENTRO, AMPUTEE, fxHandTop, fxHandUp, fxBrush, fxHammer, fxBrain, fxEye, fxPuppet, fxTalk, fxTouch, fxCheck } from "./islefx";
import { FPS, V3, SHOTS, smooth, clamp01, camAt, W, shipAt, SEAT, REAL, RUBBER, SCIA, SCIB, VENT, PUPPET, SURF } from "./story";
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

const VOLW: Who = { i: 1, o: VOLUNTEER, okey: "vol" };
const SCAW: Who = { i: 2, o: SCI_A, okey: "scia" };
const SCBW: Who = { i: 3, o: SCI_B, okey: "scib" };
const VENW: Who = { i: 4, o: VENTRO, okey: "vent" };
const AMPW: Who = { i: 5, o: AMPUTEE, okey: "amp" };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], f = t * FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const bl = (i: number, sw: number[] = []) => lidAt(t, i, sw.map((x) => x / FPS));
  const behind = cam.pos.z > SEAT[2] + 0.05;
  /** the volunteer in her chair (seen from behind when the lens is over her shoulder) */
  const vol = (expr: Expr, blinkAt: number[] = [], tilt = 0, who: Who = VOLW) =>
    sit(cam, out, who, [SEAT[0], 0.44, SEAT[2]], { expr, blink: bl(who.i, blinkAt), back: behind, headTilt: tilt });
  const sciA = (expr: Expr, prop: FrontOpts["prop"], blinkAt: number[] = []) => stand(cam, out, SCAW, SCIA, { expr, prop, blink: bl(2, blinkAt) });
  const sciB = (expr: Expr, prop: FrontOpts["prop"], blinkAt: number[] = []) => stand(cam, out, SCBW, SCIB, { expr, prop, blink: bl(3, blinkAt) });
  /** a hand lying on the table; kind skin / rubber / pros; dz slides it along the table */
  const hand = (kind: "skin" | "rubber" | "pros", p: V3, squash = 0, dz = 0, col?: string) => {
    const sq = q(squash, 8);
    out.fx.push({ key: `hand${kind}${sq}${col ?? ""}`, cw: 300, ch: 420, draw: (pp) => fxHandTop(pp, kind, sq, col), x: p[0], y: SURF + 0.004, z: p[2] + dz, w: 0.19 * (1 + 0.35 * sq), h: 0.266, flat: true, rot: 0 });
  };
  /** a paintbrush stroking from the wrist toward the knuckles; ph = stroke phase (s) */
  const brush = (p: V3, ph: number, side = 1) => {
    const u = 0.5 - 0.5 * Math.cos(((t - ph) / 1.1) * Math.PI * 2), z = p[2] + 0.06 - 0.12 * u, lift = 0.006 + 0.03 * (u > 0.97 ? (u - 0.97) * 30 : 0);
    out.fx.push({ key: "brush", cw: 80, ch: 400, draw: (pp) => fxBrush(pp), x: p[0] + 0.035 * side, y: SURF + 0.1 + lift, z, w: 0.04, h: 0.2, rot: -0.35 * side });
    return z;
  };
  const touch = (p: V3, z: number, col?: string, s2 = 0.09) => {
    const u = q((t * 2.4) % 1, 10);
    out.fx.push({ key: `touch${u}${col ?? ""}`, cw: 240, ch: 240, draw: (pp) => fxTouch(pp, u, col), x: p[0], y: SURF + 0.03, z, w: s2, h: s2, order: 2 });
  };
  const popAt = (key: string, cw: number, ch: number, draw: (pp: Pen) => void, p: V3, t0: number, w: number, h: number, hold = 9999) => {
    const u = (f - t0) / 8;
    if (u < 0 || f > t0 + hold) return;
    const k = Math.min(1, u) * (1 + 0.2 * Math.sin(Math.min(1, u) * Math.PI)), bob = 0.01 * Math.sin(t * 4);
    out.fx.push({ key, cw, ch, draw, x: p[0], y: p[1] + bob, z: p[2], w: Math.max(0.01, w * k), h: Math.max(0.01, h * k), order: 2 });
  };
  /** a clock card hung toward the lens, second hand at `sec` */
  const clock = (p: V3, sec: number, t0: number, sz = 0.16) => popAt(`clock${Math.round(sec)}`, 256, 256, (pp) => fxClock(pp, Math.round(sec)), p, t0, sz, sz);
  const strokeBoth = (ex = true) => {
    hand("skin", REAL); hand("rubber", RUBBER);
    const z1 = brush(REAL, 0), z2 = brush(RUBBER, 0);
    if (ex) { touch(REAL, z1 - 0.02); touch(RUBBER, z2 - 0.02); }
  };
  const head = (dy = 1.3): V3 => [SEAT[0], dy, SEAT[2] - 0.05];

  switch (s.cast) {
    case "hook": {
      // the scientist behind the table: brush up, the rubber hand on its plinth beside him
      sciA(f >= W.convince - 2 ? "smug" : "grin", "brush", [W.paintbrush]);
      out.fx.push({ key: "handUp", cw: 300, ch: 460, draw: (pp) => fxHandUp(pp), x: RUBBER[0] + 0.12, y: SURF + 0.15, z: -0.1, w: 0.2, h: 0.307, upright: true });
      if (f >= W.paintbrush - 2) sparkleAt(out, t, [SCIA[0] + 0.32, 1.72, SCIA[2] + 0.1], 0.3);
      if (f >= W.fake - 2) popAt("q", 200, 240, (pp) => fxQ(pp), [RUBBER[0] + 0.12, SURF + 0.4, -0.1], W.fake - 2, 0.12, 0.144);
      break;
    }
    case "lab": {
      vol(f >= W.volunteer - 2 ? "nervous" : "neutral", [W.volunteer]);
      sciA("smile", null, [W.y1998]); sciB(f >= W.table - 2 ? "grin" : "neutral", "clipboard", [W.sit]);
      hand("rubber", RUBBER, 0, 0); // waiting under the cloth edge
      break;
    }
    case "hide": {
      vol("neutral");
      // her real hand slides in behind the divider; the rubber hand drops into view on "rubber"
      const slide = smooth((f - (W.real - 4)) / 22);
      hand("skin", REAL, 0, 0.32 * (1 - slide));
      if (f >= W.rubber - 6) {
        const u = clamp01((f - (W.rubber - 6)) / 6);
        out.fx.push({ key: "handRub", cw: 300, ch: 420, draw: (pp) => fxHandTop(pp, "rubber"), x: RUBBER[0], y: SURF + 0.004 + 0.25 * (1 - u) ** 2, z: RUBBER[2], w: 0.19, h: 0.266, flat: true, rot: 0 });
        puffAt(out, "puffR", t, (W.rubber - 1) / FPS, 0.35, [RUBBER[0], SURF + 0.04, RUBBER[2]], 0.16);
      }
      if (f >= W.sight - 2) popAt("xmark", 200, 200, (pp) => fxCheck(pp, false), [REAL[0], SURF + 0.2, REAL[2]], W.sight - 2, 0.09, 0.09, 30);
      break;
    }
    case "stroke": {
      vol("neutral", [W.same1]);
      hand("skin", REAL); hand("rubber", RUBBER);
      if (f >= W.stroke - 4) {
        const z1 = brush(REAL, (W.stroke - 4) / FPS), z2 = brush(RUBBER, (W.stroke - 4) / FPS);
        if (f >= W.same1 - 2) { touch(REAL, z1 - 0.02); touch(RUBBER, z2 - 0.02); }
      }
      break;
    }
    case "ten": {
      vol(f >= W.weird - 2 ? "squint" : "neutral", [W.ten, W.weird], f >= W.weird - 2 ? 5 : 0);
      clock([SEAT[0] + 0.3, 1.62, SEAT[2] - 0.2], 10, W.ten - 3, 0.22);
      break;
    }
    case "thirty": {
      strokeBoth(false);
      const z2 = RUBBER[2] + 0.06 - 0.12 * (0.5 - 0.5 * Math.cos((t / 1.1) * Math.PI * 2));
      if (f >= W.touch - 2) touch(RUBBER, z2 - 0.02, "#ffd23a", 0.14);
      clock([RUBBER[0] + 0.12, SURF + 0.22, RUBBER[2] - 0.12], 30, W.thirty - 3, 0.1);
      break;
    }
    case "minute": {
      vol(f >= W.hers - 2 ? "smile" : f >= W.swear - 2 ? "relief" : "dazed", [W.minute, W.hers], f >= W.hers - 2 ? -4 : 0);
      clock([SEAT[0] - 0.32, 1.62, SEAT[2] - 0.2], 0, W.minute - 3, 0.22);
      if (f >= W.hers - 2) popAt("heart", 200, 200, (pp) => fxHeart(pp), [SEAT[0] + 0.25, 1.55, SEAT[2] - 0.15], W.hers - 2, 0.13, 0.13);
      break;
    }
    case "hammer": {
      // scientist A lifts a hammer; the volunteer, still dreamy
      const k = 1 - smooth((f - (W.hammer - 6)) / 10);
      sciA(f >= W.hammer - 2 ? "evil" : "neutral", f >= W.hammer - 6 ? ["hammer", 0.15 * k] : "brushLow", [W.grabs]);
      vol("smile", [], -3);
      hand("rubber", RUBBER);
      break;
    }
    case "smash": {
      hand("skin", REAL);
      const hit = W.smashes - 1, sq = f >= hit ? 1 : 0;
      hand("rubber", RUBBER, sq);
      const u = clamp01((f - (hit - 5)) / 5);
      const y = SURF + 0.22 + 0.5 * (1 - u * u);
      out.fx.push({ key: "hammer", cw: 220, ch: 420, draw: (pp) => fxHammer(pp), x: RUBBER[0] + 0.03, y: f >= hit ? SURF + 0.21 + 0.06 * smooth((f - hit) / 12) : y, z: RUBBER[2], w: 0.22, h: 0.42, rot: -0.15 });
      burstAt(out, t, hit / FPS, [RUBBER[0], SURF + 0.06, RUBBER[2]], 0.5, 0.3, "#fff3b0");
      shardsAt(out, t, hit / FPS, [RUBBER[0], SURF + 0.08, RUBBER[2]], 0.45, 0.6);
      break;
    }
    case "flinch": {
      vol(f >= W.palms - 2 ? "nervous" : "scream", [W.palms], f < W.palms - 2 ? 8 * Math.sin(f * 1.7) * Math.max(0, 1 - (f - s.a) / 20) : 0);
      if (f >= W.sweating - 4) for (const dx of [-0.2, 0.22]) {
        const u = q(((f - W.sweating) / 22) % 1, 12);
        out.fx.push({ key: `drops${u}`, cw: 200, ch: 300, draw: (pp) => fxDrops(pp, u, "#9fd8ff"), x: SEAT[0] + dx, y: 1.35, z: SEAT[2] - 0.12, w: 0.14, h: 0.21, order: 2 });
      }
      break;
    }
    case "luckily": {
      // behind the divider: her real hand, perfectly fine, wiggles; a green tick
      hand("skin", REAL, 0, 0.005 * Math.sin(t * 9));
      hand("rubber", RUBBER, 1);
      if (f >= W.fine - 2) popAt("tick", 200, 200, (pp) => fxCheck(pp, true), [REAL[0] - 0.02, SURF + 0.16, REAL[2] - 0.05], W.fine - 2, 0.1, 0.1);
      break;
    }
    case "unluckily": {
      vol(f >= W.sure - 2 ? "dazed" : "nervous", [W.unluckily], 6);
      const u = q((t * 0.8) % 1, 16);
      if (f >= W.sure - 4) out.fx.push({ key: `swirl${u}`, cw: 400, ch: 300, draw: (pp) => fxSwirl(pp, u), x: SEAT[0], y: 1.72, z: SEAT[2] - 0.05, w: 0.3, h: 0.22, soft: true });
      break;
    }
    case "brain": {
      vol(f >= W.guesses - 2 ? "squint" : "neutral", [W.directly, W.guesses], f >= W.guesses - 2 ? -6 : 0);
      const th = q((t * 0.7) % 1, 16);
      popAt(`brain${th}`, 320, 260, (pp) => fxBrain(pp, th), [SEAT[0], 1.78, SEAT[2] - 0.05], W.brain1 - 4, 0.34, 0.276);
      if (f >= W.guesses - 2) popAt("q", 200, 240, (pp) => fxQ(pp), [SEAT[0] + 0.26, 1.95, SEAT[2] - 0.05], W.guesses - 2, 0.13, 0.156);
      break;
    }
    case "eyes": {
      strokeBoth(true);
      popAt("eye", 320, 200, (pp) => fxEye(pp, 0.6), [RUBBER[0] + 0.02, SURF + 0.3, RUBBER[2] - 0.05], W.eyes - 2, 0.2, 0.125);
      if (f >= W.trusts - 2) popAt("tickE", 200, 200, (pp) => fxCheck(pp, true), [RUBBER[0] + 0.02, SURF + 0.42, RUBBER[2] - 0.08], W.trusts - 2, 0.09, 0.09);
      if (f >= W.trusts - 2) popAt("brainS", 320, 260, (pp) => fxBrain(pp, 0.3), [RUBBER[0] - 0.16, SURF + 0.32, RUBBER[2] - 0.05], W.trusts - 4, 0.14, 0.114);
      break;
    }
    case "ventro": {
      // the ventriloquist keeps a tight smile; the puppet "talks"
      const talking = (f >= W.puppet - 2 && f < W.puppet + 40) || (f >= W.voice - 2 && f < s.b);
      stand(cam, out, VENW, VENT, { expr: "smile_closed", prop: "point", blink: bl(4, [W.ventriloquist]) }, 1, true);
      const jaw = talking ? q(0.5 + 0.5 * Math.sin(f * 1.3), 4) : 0;
      out.fx.push({ key: `puppet${jaw}`, cw: 280, ch: 400, draw: (pp) => fxPuppet(pp, jaw), x: PUPPET[0], y: PUPPET[1], z: PUPPET[2], w: 0.42, h: 0.6, upright: true });
      if (f >= W.voice - 2) popAt(`talk${q((t * 2) % 1, 8)}`, 300, 220, (pp) => fxTalk(pp, q((t * 2) % 1, 8)), [PUPPET[0] + 0.4, PUPPET[1] + 0.52, PUPPET[2] - 0.05], W.voice - 2, 0.42, 0.31);
      break;
    }
    case "amputee": {
      // a man who lost his left hand feels a rubber hand as his own (the brushes stroke it and his arm)
      vol("smile", [W.amputees], 0, AMPW);
      const PH: V3 = [RUBBER[0] + 0.05, RUBBER[1], RUBBER[2] - 0.14];
      hand("pros", PH);
      const z2 = brush(PH, 0);
      touch(PH, z2 - 0.02);
      if (f >= W.own - 2) { sparkleAt(out, t, [SEAT[0] + 0.25, 1.6, SEAT[2] - 0.1], 0.35); popAt("heartA", 200, 200, (pp) => fxHeart(pp), [SEAT[0] - 0.28, 1.55, SEAT[2] - 0.1], W.own - 2, 0.13, 0.13); }
      break;
    }
    case "end": {
      // she looks at her hands... then at us
      vol(f >= W.yours - 2 ? "shock" : f >= W.are - 2 ? "squint" : "nervous", [W.guessing, W.are], f >= W.are - 2 ? 0 : 7);
      hand("skin", REAL); hand("rubber", RUBBER);
      break;
    }
  }
  return out;
};
export { FPS };
