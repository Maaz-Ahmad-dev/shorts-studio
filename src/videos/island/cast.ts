// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so workers in the same pose share canvases. Characters are yaw-only
// billboards shaded by cardShade() (scene tint, bright floor, side gradient toward the sun, painted crescent in the
// drawing); standing ones get a soft multiply contact blob. Effects are unlit cards. Cards, effects and blobs live on
// the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxStars, fxShadow, fxContact, fxPuff, fxShards, fxNote, fxSparkle, fxDrops, fxMoney, fxSplash,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import { HER0, HER, islander, CAPTAIN, CREW, TOWN, PADRE, fxSeal, fxHorse, fxDolphin, fxBird, fxFire, fxFoot, fxRain, fxQ, fxBowl, fxHide, fxSpear, fxChat, fxFoam } from "./islefx";
import { FPS, V3, SHOTS, smooth, clamp01, camAt, W, herRunAt, shipAt, HER_RUN0, HER_RUN1, HER_SHORE, HER_HUT, HER_HUNT0, HER_HUNT1, HER_DRESS, HER_OFFER, HUNTERS0, HUNTERS_FIRE } from "./story";
import { FOOTPRINTS, SEALS, ROCKS, SEAT, FIRE, WATCH, PLAZA, HORSE, PANEL, PANEL_W, PANEL_H, gp, tp, ground } from "./isle";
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

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], f = t * FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const bl = (i: number, sw: number[] = []) => lidAt(t, i, sw.map((x) => x / FPS));
  const her = f >= W.sewed - 2 ? HERW : HERW0;
  const jit = (k: number) => (Math.floor(f) % 2 ? k : -k);
  const back = (who: Who, p: V3, extra: FrontOpts = {}) => stand(cam, out, who, p, { back: true, blink: 0, ...extra });

  switch (s.cast) {
    case "hook": prints(out, () => 1); break;
    case "aerial": birds(out, t, [-10, 30, -40], 4, 60); break;
    case "seals": sealsAt(out, t); birds(out, t, [30, 9, -14], 3, 24, 0.3); break;
    case "empty": birds(out, t, [0, 7, -12], 2, 26); break;
    case "leave35": {
      // the last islanders walk down to the boat; she is at the very back
      ISLW.forEach((w, k) => {
        const x0 = -1 + (k % 4) * 1.1 - (k >> 2) * 0.6, z0 = 5.5 + (k >> 2) * 1.6 + (k % 3) * 0.35, d = 0.9 * (t - 372 / FPS);
        const p = gp(x0 - 0.3 * d, z0 - d);
        walker(cam, out, w, t, p, -0.3, -1, k % 3 ? "neutral" : "nervous", 1.5);
      });
      const d = 0.8 * (t - 372 / FPS), hp = gp(1.2 - 0.3 * d, 8.4 - d);
      walker(cam, out, HERW0, t, hp, -0.3, -1, "nervous", 1.4);
      break;
    }
    case "storm": case "flee": rain(out, id, f); break;
    case "alone": back(HERW0, HER_SHORE); rain(out, id, f); break;
    case "run": {
      const p = herRunAt(f);
      walker(cam, out, HERW0, t, p, HER_RUN1[0] - HER_RUN0[0], HER_RUN1[2] - HER_RUN0[2], "shock", 3.2);
      rain(out, id, f);
      break;
    }
    case "neverback": back(HERW0, HER_SHORE); birds(out, t, [-6, 9, -30], 2, 30); break;
    case "hut": {
      const raise = f >= W.hut - 2;
      stand(cam, out, HERW0, HER_HUT, { expr: raise ? "grin" : "smile", blink: bl(1, [W.hut]), prop: raise ? "raise" : null, headTilt: raise ? 5 : 0, facing: 1 });
      if (f >= W.hut - 2 && f < W.hut + 7) burstAt(out, t, (W.hut - 2) / FPS, [HER_HUT[0] + 0.5, HER_HUT[1] + 2.3, HER_HUT[2]], 0.6, 0.3, "#fff3b0");
      break;
    }
    case "hunt": {
      const u = clamp01((f - 778) / 34), p = gp(HER_HUNT0[0] + (HER_HUNT1[0] - HER_HUNT0[0]) * u, HER_HUNT0[2] + (HER_HUNT1[2] - HER_HUNT0[2]) * u);
      walker(cam, out, HERW0, t, p, 1, -0.4, "squint", 1.0);
      out.fx.push({ key: "spear", cw: 120, ch: 700, draw: (pp) => fxSpear(pp), x: p[0] + 0.28, y: p[1] + 1.15, z: p[2] - 0.1, w: 0.36, h: 2.1, upright: true, rot: -0.25 });
      sealsAt(out, t, (W.hunted + 6) / FPS);
      break;
    }
    case "dress": {
      const shim = f >= W.shimmering - 2;
      stand(cam, out, her, HER_DRESS, { expr: shim ? "relief" : "smile_closed", blink: bl(1, [W.sewed, W.shimmering]), headTilt: shim ? -5 : 3, prop: shim ? "pray" : null });
      if (f >= W.sewed - 2 && f < W.sewed + 9) burstAt(out, t, (W.sewed - 2) / FPS, [HER_DRESS[0], HER_DRESS[1] + 1.0, HER_DRESS[2] + 0.1], 1.4, 0.35, "#7fe6c0");
      if (shim) for (const [dx, dy, k] of [[-0.35, 1.0, 0], [0.32, 0.7, 0.33], [0.1, 1.25, 0.66], [-0.2, 0.5, 0.5]]) sparkleAt(out, t + k, [HER_DRESS[0] + dx, HER_DRESS[1] + dy, HER_DRESS[2] + 0.15], 0.22);
      birds(out, t, [HER_DRESS[0], HER_DRESS[1] + 6, HER_DRESS[2] - 14], 3, 16);
      break;
    }
    case "watch": case "watch1": case "watch5": case "watch10": case "watch18":
      back(f >= W.sewed ? HERW : HERW0, WATCH, { headTilt: s.cast === "watch18" ? -4 : 0 });
      if (s.cast === "watch10") rain(out, id, f);
      if (s.cast === "watch" || s.cast === "watch1") birds(out, t, [WATCH[0] - 4, WATCH[1] + 4, WATCH[2] - 30], 2, 24);
      break;
    case "land":
      HUNTW.forEach((w, k) => {
        const d = 1.0 * (t - 1056 / FPS), p0 = HUNTERS0[k], p = gp(p0[0] + 0.55 * d, p0[2] + 0.85 * d);
        walker(cam, out, w, t, p, 0.55, 0.85, k ? "neutral" : "squint", 1.4);
      });
      break;
    case "fire": case "cu": case "offer": {
      const fk = q((t * 1.7) % 1, 10);
      out.fx.push({ key: `fire${fk}`, cw: 300, ch: 400, draw: (pp) => fxFire(pp, fk), x: FIRE[0], y: FIRE[1] + 0.42, z: FIRE[2], w: 0.66, h: 0.88, upright: true });
      if (s.cast === "offer") {
        const din = f >= W.dinner - 2;
        stand(cam, out, HERW, HER_OFFER, { expr: "relief_open", blink: bl(1, [W.offered]), prop: "ball", headTilt: 4 });
        const tc = new THREE.Vector3(cam.pos.x - HER_OFFER[0], 0, cam.pos.z - HER_OFFER[2]).normalize();
        out.fx.push({ key: "bowl", cw: 260, ch: 160, draw: (pp) => fxBowl(pp), x: HER_OFFER[0] + tc.x * 0.32, y: HER_OFFER[1] + 1.12, z: HER_OFFER[2] + tc.z * 0.32, w: 0.5, h: 0.31, upright: true });
        stand(cam, out, HUNTW[0], HUNTERS_FIRE[0], { expr: din ? "relief_open" : "shock", blink: bl(40, [W.dinner]), facing: 1 });
        back(HUNTW[1], HUNTERS_FIRE[2]);
        break;
      }
      const look = f >= W.up - 2, sm2 = f >= W.smiled - 2;
      sit(cam, out, HERW, [SEAT[0], SEAT[1] + 0.4, SEAT[2]], { expr: sm2 ? "relief" : look ? "neutral" : "bored", blink: bl(1, [W.up, W.smiled]), headTilt: look ? 0 : 9, facing: s.cast === "cu" ? 0 : 1 });
      const tc = new THREE.Vector3(cam.pos.x - SEAT[0], 0, cam.pos.z - SEAT[2]).normalize();
      out.fx.push({ key: "hide", cw: 360, ch: 160, draw: (pp) => fxHide(pp), x: SEAT[0] + tc.x * 0.3, y: SEAT[1] + 0.62, z: SEAT[2] + tc.z * 0.3, w: 0.8, h: 0.36, upright: true });
      if (s.cast === "fire") HUNTW.forEach((w, k) => back(w, HUNTERS_FIRE[k]));
      if (s.cast === "cu" && f >= W.smiled - 2 && f < W.smiled + 9) burstAt(out, t, (W.smiled - 2) / FPS, [SEAT[0] - 0.4, SEAT[1] + 2.3, SEAT[2]], 0.5, 0.3, "#fff3b0");
      break;
    }
    case "rescue": {
      stand(cam, out, HERW, shipDeck(id, f, -1.5, 1.9), { expr: "smile_closed", blink: bl(1) }, 1, false);
      stand(cam, out, HUNTW[0], shipDeck(id, f, -3.2, 1.7), { expr: "smile", blink: bl(40) }, 1, false);
      stand(cam, out, HUNTW[2], shipDeck(id, f, 0.6, 1.6), { expr: "neutral", blink: bl(42) }, 1, false);
      birds(out, t, [shipDeck(id, f, 0, 0)[0], 14, shipDeck(id, f, 0, 0)[2] + 4], 3, 20);
      break;
    }
    case "crowd": case "cuTown": case "horse": case "dance": case "named": {
      const T0 = tp(0, 0);
      // the townsfolk in a loose ring round her
      const ring = s.cast === "horse" ? 6 : s.cast === "named" ? 14 : s.cast === "cuTown" ? 8 : 12;
      for (let k = 0; k < ring; k++) {
        const a = (k / ring) * Math.PI * 2 + 0.35, r = 2.4 + 1.2 * ((k * 5) % 3) / 2 + (s.cast === "dance" ? 0.6 : 0);
        let p = tp(Math.cos(a) * r, Math.sin(a) * r);
        if (s.cast === "horse") p = tp(4.6 + (k % 3) * 1.1, -1.6 - (k >> 1) * 1.0);
        const w = TOWNW[k];
        let ex: Expr = "smile", pr: FrontOpts["prop"] = null;
        if (s.cast === "crowd") ex = f >= W.nobody + k * 3 ? (["nervous", "squint", "shock", "nervous"] as Expr[])[k % 4] : "smile";
        if (s.cast === "cuTown") ex = "neutral";
        if (s.cast === "horse") ex = f >= W.horses ? "laugh" : "grin";
        if (s.cast === "dance") { ex = (["laugh", "grin", "relief_open"] as Expr[])[k % 3]; pr = k % 2 ? "raise" : null; }
        if (s.cast === "named") ex = (["grin", "smile_closed", "relief"] as Expr[])[k % 3];
        stand(cam, out, w, p, { expr: ex, blink: bl(w.i, [W.nobody + k * 3]), prop: pr, facing: 0, headTilt: s.cast === "dance" ? 4 * Math.sin(t * 6 + k) : 0 });
        if (s.cast === "crowd") qAt(out, t, (W.nobody + k * 3) / FPS, p, k % 3 === 1 ? "#ff8ac0" : undefined);
      }
      if (s.cast === "crowd") {
        const un = f >= W.understand - 2;
        stand(cam, out, HERW, PLAZA, { expr: un ? "nervous" : f >= W.nobody ? "smile" : "relief_open", blink: bl(1, [W.nobody, W.understand]), prop: un ? null : "count", headTilt: un ? -5 : 3 });
      } else if (s.cast === "cuTown") {
        stand(cam, out, HERW, PLAZA, { expr: f >= W.hers - 2 ? "smile_closed" : f >= W.language ? "smile" : "neutral", blink: bl(1, [W.language, W.hers]), headTilt: f >= W.hers - 2 ? 7 : -3 });
      } else if (s.cast === "horse") {
        const hp = HORSE, hh = 2.1, st = q((t * 0.4) % 1, 12);
        out.fx.push({ key: `horse${st}`, cw: 720, ch: 620, draw: (pp) => fxHorse(pp, st * 0.15), x: hp[0], y: hp[1] + hh * 0.5 - hh * (20 / 620), z: hp[2], w: hh * 720 / 620, h: hh, upright: true });
        blob(out, hp[0], 0, hp[2], 2.2);
        const am = f >= W.amazed - 2, ho = f >= W.horses - 2;
        stand(cam, out, HERW, tp(1.4, 1.8), { expr: ho ? "laugh" : am ? "shock" : "smile", blink: bl(1, [W.amazed, W.horses]), prop: ho ? "catch" : null, headTilt: ho ? 6 : 0, facing: 1 });
      } else if (s.cast === "dance") {
        const sang = f >= W.sang - 2;
        stand(cam, out, HERW, PLAZA, { mode: "dance", dance: 1, energy: 0.8, phase: q((t * 0.9) % 1, 16), expr: sang ? "whistle" : "laugh", blink: bl(1, [W.sang]) });
        if (sang) for (let k = 0; k < 5; k++) noteAt(out, t, (W.sang + k * 9) / FPS, [PLAZA[0] + 0.2, 2.0, PLAZA[2]], k % 3, ["#2f6a4a", "#c0353a", "#2f4f7a"][k % 3], 0.26, 1.3, 0.4 * (k % 2 ? 1 : -1));
      } else {
        stand(cam, out, HERW, PLAZA, { expr: "smile_closed", blink: bl(1), headTilt: 5 });
        stand(cam, out, PADREW, tp(1.1, 0.2), { expr: "smile", blink: bl(80), prop: f >= W.juana - 2 ? "raise" : null, facing: -1 });
      }
      break;
    }
    case "chat": {
      const u = q(smooth((f - (W.deleted - 6)) / 26), 30);
      card(out, `chat${u}`, 540, 960, (pp) => fxChat(pp, u), PANEL, PANEL_W, PANEL_H, { yaw: 0 });
      break;
    }
    case "empty18": birds(out, t, [-70, 24, -30], 3, 40); break;
    case "wash": {
      // a sheet of surf runs up over the prints and takes them away, nearest first
      const u = clamp01((f - 2058) / 40), back2 = clamp01((f - 2098) / 30), reach = 0.4 + 5.2 * smooth(u) - 4.0 * smooth(back2);
      prints(out, (i) => 1 - smooth((f - (2064 + i * 3.2)) / 10));
      const sp = q((t * 0.6) % 1, 12);
      if (f > 2050) flat(out, `foam${sp}`, 512, 256, (pp) => fxFoam(pp, sp), gp(-0.6, -1.0 + reach / 2, 0.03), 9, Math.max(0.6, reach + 1.2), Math.PI, {});
      break;
    }
    case "dolphins": {
      const t0 = 2140 / FPS;
      dolphinAt(out, t, t0 + 0.3, -10, -34, 1);
      dolphinAt(out, t, t0 + 1.2, -4, -42, 1, 1.5, 8, 2.8);
      dolphinAt(out, t, t0 + 2.1, 6, -30, -1, 1.3);
      dolphinAt(out, t, t0 + 3.2, -12, -38, 1, 1.4);
      dolphinAt(out, t, t0 + 4.0, 4, -46, -1, 1.5, 8, 3);
      birds(out, t, [0, 16, -60], 3, 50);
      break;
    }
  }
  return out;
};
export { FPS };
