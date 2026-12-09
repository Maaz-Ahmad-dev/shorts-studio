// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build;
  /** pirate short: full beard colour (Blackbeard), striped shirt colour, eye patch, gold hat trim */
  beard?: string; stripes?: string; patch?: boolean; trim?: string;
  /** Hawthorne short: round glasses, white collar + bow tie colour, boater band colour */
  glasses?: boolean; bowtie?: string; band?: string;
  /** juice short: bare shoulders (no buttons), necktie colour */
  bare?: boolean; tie?: string;
  /** dancing plague: apron colour, gold chain of office, a stone statue (no ink plum, grey skin) */
  apron?: string; chain?: string;
  /** gorilla short: a person in a gorilla suit (fur head, tan face mask, chest patch, heavy arms) */
  gorilla?: boolean;
  /** mirrored aviator sunglasses; a prisoner number patch on the chest */
  shades?: boolean; num?: string;
  /** island short: long hair hanging past the shoulders, a dress of shimmering green feathers */
  longHair?: boolean; feathers?: boolean;
  /** spotlight short: a T-shirt printed with a cheesy pop singer's giant face */
  print?: boolean;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "squint" | "bored" | "yawn" | "scream" | "sob" | "smug" | "wink" | "evil";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick" | "yawn";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  squint: { eye: ["slit", "slit"], brow: [5, -1], mouth: "dash" },
  bored: { eye: ["lid", "lid"], brow: [2, 3], mouth: "frown" },
  yawn: { eye: ["squeeze", "squeeze"], brow: [-6, -5], mouth: "yawn" },
  scream: { eye: ["squeeze", "squeeze"], brow: [6, -5], mouth: "O" },
  sob: { eye: ["squeeze", "squeeze"], brow: [-5, 4], mouth: "wave" },
  smug: { eye: ["slit", "slit"], brow: [3, -4], mouth: "smirk" },
  wink: { eye: ["dot", "happy"], brow: [-3, 0], mouth: "smirk" },
  evil: { eye: ["slit", "slit"], brow: [7, -6], mouth: "grin" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "yawn": p.ell(mx, my + 5 * u, 11 * u * k, 16 * u, MOUTH, 3.2 * u); p.ell(mx, my + 13 * u, 6 * u * k, 5 * u, TONGUE, 0); p.ell(mx, my + 5 * u, 11 * u * k, 16 * u, null, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a", COIF = "#f3eee2", COIF_BRIM = "#e6dfcf";
/** parts of a hat that sit behind the head (bonnet) */
const WIG = "#f1ece2";
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.longHair) {
    // long straight hair: a mass behind the head falling in two locks past the shoulders to mid-chest
    const xs = side ? -10 * (H.a / 50) : 0, a = H.a, b = H.b;
    let pts: P2[] = [[cx + xs, hc - 1.08 * b], [cx + 1.04 * a + xs, hc - 0.45 * b], [cx + 1.16 * a + xs, hc + 0.7 * b], [cx + 1.12 * a + xs, hc + 1.9 * b],
      [cx + 0.98 * a + xs, hc + 2.55 * b], [cx + 0.62 * a + xs, hc + 2.4 * b], [cx + 0.5 * a + xs, hc + 1.0 * b], [cx - 0.5 * a + xs, hc + 1.0 * b],
      [cx - 0.62 * a + xs, hc + 2.4 * b], [cx - 0.98 * a + xs, hc + 2.55 * b], [cx - 1.12 * a + xs, hc + 1.9 * b], [cx - 1.16 * a + xs, hc + 0.7 * b],
      [cx - 1.04 * a + xs, hc - 0.45 * b]];
    for (let it = 0; it < 2; it++) { // chaikin smoothing, closed
      const q: P2[] = [];
      for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length]; q.push(lerp2(A, B, 0.25), lerp2(A, B, 0.75)); }
      pts = q;
    }
    const col = o.hair ?? "#1c1412";
    p.shadedFill(pts, col, mul(col, SH_FELT), light, a * 1.2);
    p.inkRing(pts, ow * 0.85, thick);
    for (const s of [-1, 1]) p.stroke([[cx + s * 0.85 * a + xs, hc + 1.2 * b], [cx + s * 0.86 * a + xs, hc + 2.2 * b]], 1.3 * (a / 50), shade(col, 1.6));
  }
  if (o.hat === "wig") {
    // powdered full-bottomed wig: a big pale mass behind the head reaching the shoulders, curled lower edge
    const u = H.a / 50, pts = blobPts(cx - (side ? 10 : 0) * u, hc + 0.18 * H.b, { ...H, a: H.a * 1.3, b: H.b * 1.25, asym: 0, egg: -0.1, seed: H.seed + 5 });
    p.shadedFill(pts, WIG, mul(WIG, SH_CLOTH), light, H.a * 1.3);
    p.inkRing(pts, ow * 0.85, thick);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      if (side && s > 0) continue;
      const x = cx + s * H.a * (1.02 + 0.06 * k), y = hc + H.b * (0.25 + 0.38 * k);
      p.ell(x, y, 0.2 * H.a, 0.17 * H.a, WIG, ow * 0.6);
    }
    return;
  }
  if (o.hat !== "bonnet" && o.hat !== "coif") return;
  const BC = o.hat === "coif" ? COIF : BONNET;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BC, mul(BC, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "tricorn") {
    // three-cornered hat: brim turned up into a wide low triangle, one point toward the viewer
    const yb = crown + 0.24 * HH, col = "#24212b", s = side ? 1 : facing;
    const body = R([[cx - 0.66 * W + 8 * u * s, yb + 2 * u], [cx - 0.42 * W, yb - 0.2 * HH], [cx - 0.18 * W, yb - 0.37 * HH], [cx + 0.18 * W, yb - 0.37 * HH],
      [cx + 0.42 * W, yb - 0.2 * HH], [cx + 0.66 * W + 8 * u * s, yb + 2 * u], [cx + 0.2 * W + 10 * u * s, yb + 2 * u], [cx + 8 * u * s, yb + 11 * u], [cx - 0.2 * W + 6 * u * s, yb + 2 * u]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, 0.6 * W, 0.4);
    if (o.trim) p.stroke(R([[cx - 0.62 * W + 8 * u * s, yb], [cx - 0.42 * W, yb - 0.17 * HH], [cx - 0.18 * W, yb - 0.33 * HH], [cx + 0.18 * W, yb - 0.33 * HH],
      [cx + 0.42 * W, yb - 0.17 * HH], [cx + 0.62 * W + 8 * u * s, yb]]), 3 * u, o.trim);
    p.poly(body, null, ow);
    p.stroke(R([[cx - 0.24 * W, yb - 0.24 * HH], [cx, yb - 0.3 * HH], [cx + 0.24 * W, yb - 0.24 * HH]]), 1.4 * u, "#3d3846");
  } else if (o.hat === "wig") {
    const cut = crown + 0.3 * HH, keep = (_x: number, y: number) => y < cut;
    const arc = hp.filter(([x, y]) => keep(x, y)).map(([x, y]) => [cx + (x - cx) * 1.06, hc + (y - hc) * 1.06] as P2);
    if (arc.length > 2) {
      arc.sort((A, B) => Math.atan2(A[1] - hc, A[0] - cx) - Math.atan2(B[1] - hc, B[0] - cx));
      p.shadedFill(arc, WIG, mul(WIG, SH_FELT), light, H.a, 0.35);
      p.poly(arc, null, ow * 0.85);
      for (let k = -2; k <= 2; k++) p.arc(cx + k * 0.17 * W, cut - 0.05 * HH, 0.07 * W, 0.05 * HH, 200, 340, 1.4 * u, "#c9c0b0");
    }
  } else if (o.hat === "cap" || o.hat === "hair" || o.hat === "bandana" || o.hat === "diver") {
    const cut = crown + (o.hat === "cap" ? 0.3 : o.hat === "bandana" ? 0.27 : o.hat === "diver" ? 0.36 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" || o.hat === "bandana" ? o.cap! : o.hat === "diver" ? "#22252e" : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    if (o.hat === "bandana") p.clip(arc, () => { for (let k = 0; k < 7; k++) p.dot(cx - 0.4 * W + k * 0.14 * W, cut - 0.12 * HH - (k % 2) * 0.08 * HH, 2.6 * u, "#f6efe0"); });
    p.poly(arc, null, ow);
    if (o.hat === "bandana") { // knot + two tails at the back-left
      const s = side ? -1 : -(facing || 1), kx = cx + s * 0.47 * W, ky = cut - 0.04 * HH;
      p.ell(kx, ky, 6 * u, 5 * u, shade(col, 0.85), 2 * u);
      p.poly([[kx, ky], [kx + s * 22 * u, ky + 18 * u], [kx + s * 12 * u, ky + 22 * u]], shade(col, 0.8), 2 * u);
      p.poly([[kx, ky], [kx + s * 10 * u, ky + 26 * u], [kx + s * 2 * u, ky + 26 * u]], shade(col, 0.72), 2 * u);
    }
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "boater") {
    const yb = crown + 0.2 * HH, ht = 0.24 * HH, wb = 0.36 * W, col = "#e8cf8a";
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.6 * W, 0.06 * HH, shade(col, 0.92), ow, 0, 360, (a * 180) / Math.PI);
    const body = R([...sag(yb, wb).reverse(), [cx - wb, yb - ht], [cx + wb, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wb, 0.4);
    p.clip(body, () => p.band(R([[cx - wb - 4 * u, yb - 0.07 * HH], [cx + wb + 4 * u, yb - 0.07 * HH]]), o.band ?? "#8c3b4a", 0.1 * HH, 0.8 * u));
    p.poly(body, null, ow);
  } else if (o.hat === "cowboy") {
    const yb = crown + 0.22 * HH, ht = 0.36 * HH, wb = 0.33 * W, col = o.cap ?? "#9a6a3a";
    const brimP = R([[cx - 0.8 * W, yb - 0.17 * HH], [cx - 0.62 * W, yb + 0.03 * HH], [cx, yb + 0.08 * HH], [cx + 0.62 * W, yb + 0.03 * HH], [cx + 0.8 * W, yb - 0.17 * HH],
      [cx + 0.55 * W, yb - 0.03 * HH], [cx, yb - 0.01 * HH], [cx - 0.55 * W, yb - 0.03 * HH]]);
    p.poly(brimP, shade(col, 0.88), ow);
    const body = R([...sag(yb, wb).reverse(), [cx - wb * 0.92, yb - ht], [cx - 0.14 * W, yb - ht + 0.07 * HH], [cx, yb - ht + 0.03 * HH], [cx + 0.14 * W, yb - ht + 0.07 * HH], [cx + wb * 0.92, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wb, 0.4);
    p.clip(body, () => p.band(R([[cx - wb - 4 * u, yb - 0.07 * HH], [cx + wb + 4 * u, yb - 0.07 * HH]]), "#3a2a20", 0.08 * HH, 0.8 * u));
    p.poly(body, null, ow);
  } else if (o.hat === "showercap") {
    const col = "#f08ab4", yb = crown + 0.3 * HH;
    const cap = R(ellPts(cx, yb - 0.12 * HH, 0.58 * W, 0.24 * HH, 180, 360));
    p.shadedFill(cap, col, mul(col, SH_FELT), light, 0.6 * W, 0.35);
    p.poly(cap, null, ow);
    const fr: P2[] = [];
    for (let i = 0; i <= 18; i++) fr.push([cx - 0.6 * W + (i * 1.2 * W) / 18, yb - 0.11 * HH + (i % 2 ? 5 * u : -1 * u)]);
    p.stroke(R(fr), 7 * u, INK); p.stroke(R(fr), 4.5 * u, "#fbc8dc");
    for (const [x, y] of [[-0.25, -0.24], [0.1, -0.3], [0.32, -0.2]]) { const [dx, dy] = R([[cx + x * W, yb + y * HH]])[0]; p.dot(dx, dy, 3 * u, "#ffffff"); }
  } else if (o.hat === "bonnet" || o.hat === "coif") {
    const BR = o.hat === "coif" ? COIF_BRIM : BONNET_BRIM;
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    if (o.hat === "coif") { // linen cap: a white band over the hairline, the cloth covering the crown
      const cap = R(ellPts(cx + (side ? 6 * u : 0), crown + 0.2 * HH, 0.53 * W, 0.24 * HH, 180, 360));
      p.shadedFill(cap, COIF, mul(COIF, SH_CLOTH), light, 0.55 * W, 0.35);
      p.poly(cap, null, ow * 0.85);
    }
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BR);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BR);
  } else if (o.hat === "beret") {
    // flat 1500s cap: a wide soft disc tipped to one side, a short band
    const col = o.cap ?? "#8c2f3a", deg = (a * 180) / Math.PI, s = side ? 1 : facing || (rnd(seed, 22) < 0.5 ? -1 : 1);
    const [bx, by] = R([[cx + s * 8 * u, crown + 0.08 * HH]])[0];
    p.ell(bx, by, 0.66 * W, 0.15 * HH, col, ow, 0, 360, deg + s * 6);
    p.ell(bx - s * 2 * u, by - 0.05 * HH, 0.5 * W, 0.1 * HH, mul(col, [1.12, 1.1, 1.08]), 0, 0, 360, deg + s * 6);
    const band = R([[cx - 0.45 * W, crown + 0.2 * HH], [cx + 0.45 * W, crown + 0.2 * HH]]);
    p.band(band, shade(col, 0.7), 0.07 * HH, 1.6 * u);
  } else if (o.hat === "hood") {
    // monk / pilgrim hood: cloth over the head framing the face
    const col = o.cap ?? "#7a6a5a";
    const outer = R(ellPts(cx, hc - 0.05 * HH, 0.62 * W, 0.6 * HH, 180, 360));
    p.shadedFill(outer, col, mul(col, SH_FELT), light, 0.6 * W, 0.35);
    p.poly(outer, null, ow);
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | ["hammer", number] | "chest" | "chestOpen" | "treasure" | "point" | "syringe" | "raise"
  | "clipboard" | "clipSnap" | ["work", number] | ["rub", number] | ["piano", number, number] | "facepalm" | "bulbUp" | "file" | "chart"
  | ["lemonRub", number] | ["lemonUp", number] | "polaroid" | "photo" | ["paper", number] | "sack" | "sacks" | "cuffs" | "book" | "bottle" | "phone" | "flag" | "test"
  | ["drum", number] | ["pipe", number] | "flask" | "shoes" | "bread" | "hold" | "pray" | "scratch" | "scroll"
  | ["thump", number] | "ball" | "catch" | "mobile" | "trophy" | "count" | "chalk" | "chalkLow" | "card92" | "card8" | "teacup" | "teacupLow" | "brush" | "brushLow";
const TWO_HAND = new Set(["chest", "chestOpen", "treasure", "file"]);

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall" | "dance"; look?: number;
  /** dance: style 0..3 (arm pattern) and energy 0..1 (1 = wild, low = drooping, exhausted) */
  dance?: number; energy?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
  /** seen from behind: no face, hair over the whole head */
  back?: boolean;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

/** a white prisoner-number patch with the number in black */
const numPatch = (p: Pen, num: string, nx: number, ny: number, nw: number, nh: number) => {
  p.poly([[nx - nw / 2, ny - nh / 2], [nx + nw / 2, ny - nh / 2], [nx + nw / 2, ny + nh / 2], [nx - nw / 2, ny + nh / 2]], "#fbf9f2", nh * 0.06);
  const g2 = p.g, [px, py] = p.P(nx, ny);
  g2.save(); g2.translate(px, py); if (p.rot) g2.rotate(p.rot[0]);
  g2.fillStyle = INK; g2.font = `900 ${Math.round(nh * 0.72)}px "Arial Black", Arial, sans-serif`; g2.textAlign = "center"; g2.textBaseline = "middle";
  g2.fillText(num, 0, nh * 0.05, nw * 0.88); g2.restore();
};
/** the cheesy pop singer printed on the spotlight short's T-shirt (our own cartoon): pink star burst, a huge golden
 *  pompadour, a wink and a giant toothy grin */
export const singerPrint = (p: Pen, cx: number, cy: number, r: number) => {
  const w = r / 16, star: P2[] = [];
  for (let k = 0; k < 24; k++) { const a = rad(k * 15 - 90), rr = k % 2 ? 0.82 * r : 1.08 * r; star.push([cx + rr * Math.cos(a), cy + 0.05 * r + rr * Math.sin(a)]); }
  p.poly(star, "#ef5a9a", 0);
  p.ell(cx, cy + 0.12 * r, 0.5 * r, 0.56 * r, "#f6cfa4", w);
  // the pompadour: one big swoop with a curl on top
  p.poly([[cx - 0.56 * r, cy - 0.06 * r], [cx - 0.66 * r, cy - 0.5 * r], [cx - 0.3 * r, cy - 0.86 * r], [cx + 0.3 * r, cy - 0.92 * r], [cx + 0.7 * r, cy - 0.66 * r],
    [cx + 0.56 * r, cy - 0.16 * r], [cx + 0.3 * r, cy - 0.36 * r], [cx - 0.24 * r, cy - 0.34 * r]], "#f2b630", w);
  p.arc(cx + 0.12 * r, cy - 0.7 * r, 0.16 * r, 0.12 * r, 160, 470, w * 0.9, INK);
  // one eye winks, one wide open; eyebrow raised
  p.arc(cx - 0.2 * r, cy - 0.02 * r, 0.1 * r, 0.06 * r, 200, 340, w * 1.1, INK);
  p.dot(cx + 0.2 * r, cy - 0.02 * r, 0.07 * r, INK);
  p.arc(cx + 0.2 * r, cy - 0.16 * r, 0.1 * r, 0.05 * r, 200, 340, w, INK);
  // the giant grin with teeth
  p.ell(cx, cy + 0.3 * r, 0.34 * r, 0.2 * r, "#ffffff", w, 0, 180);
  for (const dx of [-0.17, 0, 0.17]) p.stroke([[cx + dx * r, cy + 0.3 * r], [cx + dx * r, cy + 0.44 * r]], w * 0.6, INK);
  p.stroke([[cx - 0.34 * r, cy + 0.3 * r], [cx + 0.34 * r, cy + 0.3 * r]], w * 0.8, INK);
  // a sparkle off the teeth
  const sx = cx + 0.46 * r, sy = cy + 0.2 * r, sp: P2[] = [];
  for (let k = 0; k < 8; k++) { const a = rad(k * 45), rr = k % 2 ? 0.05 * r : 0.17 * r; sp.push([sx + rr * Math.cos(a), sy + rr * Math.sin(a)]); }
  p.poly(sp, "#fff27a", w * 0.6);
};
export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1, back = false, dance = 0, energy = 1 } = opts;
  const pk = Array.isArray(prop) ? prop[0] : prop;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const dn = mode === "dance", e = clamp(energy, 0, 1);
  const hop = dn ? 0.035 * tall * e * Math.abs(Math.sin(two * phase)) : 0;
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : dn ? -hop + (1 - e) * 0.04 * tall : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const kk = dn ? Math.max(0, side < 0 ? Math.sin(two * phase) : -Math.sin(two * phase)) * e : 0;
      const fx = 300 + side * (12 + 30 * kk) * u, fy = sole - 4 * u - (dn ? hop * 0.6 + kk * 0.3 * HH : 0);
      p.stroke([[300 + side * 12 * u, sole - 0.4 * HH - hop], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else if (dn) {
    // jig: the legs take turns kicking out sideways, knee up; the standing foot leaves the ground on each hop
    for (const side of [-1, 1]) {
      const kk = Math.max(0, side < 0 ? Math.sin(two * phase) : -Math.sin(two * phase)) * e;
      const hx = 300 + side * 15 * u, fx = 300 + side * (22 + 34 * kk) * u, fy = sole - 4 * u - hop * 0.6 - kk * 0.42 * HH;
      const k: P2 = [(hx + fx) / 2 + side * (6 + 16 * kk) * u, (hipY + fy) / 2 - kk * 0.14 * HH];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy - kk * 5 * u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : dn ? 8 * e * Math.sin(two * phase) + (1 - e) * 6 : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const soleB = sole - hop;
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean; late?: boolean };
  const arms: Arm[] = [];
  if (mode === "sit" && !prop && wave === undefined) for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else if (Array.isArray(prop) && (prop[0] === "work" || prop[0] === "rub" || prop[0] === "piano")) {
    // both hands busy in front: assembling at the bench (work), rubbed together (rub), on the keys to screen-left (piano)
    const ph = prop[1] * two, flair = prop[0] === "piano" ? clamp(prop[2] as number, 0, 1) : 0;
    for (const side of [-1, 1]) {
      const S = sh(side), k = Math.sin(ph + (side > 0 ? 0 : Math.PI));
      let Hd: P2;
      if (prop[0] === "work") Hd = [tcx + side * (0.34 * T.a + 6 * u * k), chin + 0.2 * HH - 7 * u * Math.max(0, k)];
      else if (prop[0] === "rub") Hd = [tcx + side * (5 * u + 4 * u * k), chin + 0.34 * HH + 3 * u * Math.cos(2 * ph)];
      else Hd = [tcx - 1.3 * T.a + side * 16 * u + 4 * u * k, chin + 0.1 * HH - (4 * u + flair * 0.3 * HH) * Math.max(0, k)];
      const E: P2 = [tcx + side * (1.08 * T.a + 4 * u) + (prop[0] === "piano" ? -10 * u : 0), S[1] + 0.4 * HH];
      arms.push({ pts: [S, E, Hd], front: true });
    }
  } else if (prop === "chart") {
    for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.1 * T.a + 6 * u), S[1] + 0.32 * HH], [tcx + side * 0.75 * T.a, chin + 0.3 * HH]], front: true }); }
  } else if (prop === "clipboard" || prop === "clipSnap") {
    const S0 = sh(-1), S1 = sh(1);
    arms.push({ pts: [S0, [tcx - 1.08 * T.a - 4 * u, S0[1] + 0.42 * HH], [tcx - 0.2 * T.a, chin + 0.5 * HH]], front: true });
    arms.push({ pts: [S1, [tcx + 1.08 * T.a + 4 * u, S1[1] + 0.4 * HH], [tcx + 0.18 * T.a, chin + 0.36 * HH]], front: true });
  } else if (prop === "facepalm") {
    arms.push({ pts: hang(-1, 0), front: false });
  } else if (pk === "paper" || pk === "book" || pk === "test") {
    for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.1 * T.a + 6 * u), S[1] + 0.32 * HH], [tcx + side * 0.8 * T.a, chin + 0.34 * HH]], front: true }); }
  } else if (pk === "cuffs") {
    for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.1 * T.a + 4 * u), S[1] + 0.42 * HH], [tcx + side * 9 * u, torsoBot - 0.3 * HH]], front: true }); }
  } else if (pk === "sacks") {
    for (const side of [-1, 1]) arms.push({ pts: hang(side, 0), front: true });
  } else if (pk === "lemonRub" || pk === "bottle" || pk === "phone") {
    arms.push({ pts: hang(-1, -sw), front: false });
    const S = sh(1), ph = Array.isArray(prop) ? (prop[1] as number) * two : 0;
    const Hd: P2 = pk === "lemonRub" ? [300 + 7 * u * facing + 30 * u + 5 * u * Math.sin(ph), hc + 16 * u + 5 * u * Math.cos(ph)]
      : pk === "bottle" ? [300 + 8 * u * facing + 2 * u, hc + 62 * u] : [300 + 0.98 * H.a, hc + 14 * u];
    arms.push({ pts: [S, [tcx + 1.15 * T.a + 14 * u, S[1] + 0.12 * HH], Hd], front: true, late: true });
  } else if (pk === "lemonUp" || pk === "polaroid" || pk === "photo" || pk === "flag" || pk === "card92" || pk === "card8") {
    arms.push({ pts: hang(-1, -sw), front: false });
    const S = sh(1), up = pk === "lemonUp" ? 1.25 : pk === "flag" ? 1 : pk === "polaroid" ? 0.75 : 0.5;
    const out = pk === "lemonUp" ? -26 * u : pk === "photo" ? 6 * u : 0;
    arms.push({ pts: [S, [tcx + 1.15 * T.a + 18 * u + out * 0.4, S[1] - 0.05 * HH - 0.25 * HH * up], [tcx + 1.2 * T.a + 40 * u - 14 * u * up + out, S[1] - 0.12 * HH - 0.62 * HH * up]], front: true });
  } else if (pk === "sack") {
    arms.push({ pts: hang(-1, -sw), front: false });
    arms.push({ pts: hang(1, sw), front: true });
  } else if (dn && !prop) {
    // flailing dance arms: 0 both up waving, 1 flung out and pumping, 2 one up one on the hip, 3 clapping overhead
    const ph = two * phase;
    for (const side of [-1, 1]) {
      const S = sh(side), sd = side < 0 ? 0 : Math.PI;
      let E: P2, Hd: P2;
      if (dance === 0 || (dance === 2 && side > 0)) {
        E = [tcx + side * (1.15 * T.a + 22 * u), S[1] - 0.22 * HH * e + 0.18 * HH * (1 - e)];
        Hd = [tcx + side * (0.85 * T.a + 22 * u + 12 * u * Math.sin(ph + sd)), S[1] - (0.72 * e + 0.05) * HH - 0.1 * HH * e * Math.sin(2 * ph + sd)];
      } else if (dance === 1) {
        E = [tcx + side * (1.15 * T.a + 22 * u), S[1] + 0.06 * HH];
        Hd = [tcx + side * (1.25 * T.a + 44 * u * (0.5 + 0.5 * e)), S[1] - 0.05 * HH + 0.38 * HH * Math.sin(ph + sd) * e + 0.3 * HH * (1 - e)];
      } else if (dance === 2) {
        E = [tcx + side * (1.2 * T.a + 18 * u), S[1] + 0.3 * HH];
        Hd = [tcx + side * 0.92 * T.a, torsoBot - 0.3 * HH];
      } else {
        const k = 0.5 + 0.5 * Math.sin(2 * ph);
        E = [tcx + side * (1.1 * T.a + 16 * u), S[1] - 0.3 * HH * e];
        Hd = [tcx + side * (6 * u + 26 * u * k), S[1] - (0.75 * e + 0.1) * HH];
      }
      arms.push({ pts: [S, E, Hd], front: false });
    }
  } else if (Array.isArray(prop) && prop[0] === "drum") {
    // tabor at the left hip, a stick in the right hand beating on it
    const k = 0.5 + 0.5 * Math.sin(prop[1] * two);
    const S0 = sh(-1), S1 = sh(1);
    arms.push({ pts: [S0, [tcx - 1.12 * T.a - 6 * u, S0[1] + 0.4 * HH], [tcx - 0.55 * T.a, torsoBot - 0.18 * HH]], front: true });
    arms.push({ pts: [S1, [tcx + 1.12 * T.a + 10 * u, S1[1] + 0.2 * HH], [tcx + 0.4 * T.a + 6 * u, torsoBot - 0.5 * HH - 0.3 * HH * k]], front: true });
  } else if (Array.isArray(prop) && prop[0] === "pipe") {
    // a shawm held at the mouth with both hands, pointing down to screen-right
    const mx = 300 + 8 * u * facing, my = hc + 22 * u, wob = 3 * u * Math.sin(prop[1] * two);
    arms.push({ pts: [sh(-1), [tcx - 1.1 * T.a - 4 * u, sh(-1)[1] + 0.3 * HH], [mx + 12 * u, my + 20 * u + wob]], front: true, late: true });
    arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 6 * u, sh(1)[1] + 0.3 * HH], [mx + 26 * u, my + 46 * u + wob]], front: true, late: true });
  } else if (pk === "shoes" || pk === "pray") {
    for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.1 * T.a + 6 * u), S[1] + 0.34 * HH], [tcx + side * (pk === "pray" ? 4 * u : 0.62 * T.a), chin + (pk === "pray" ? 0.3 : 0.42) * HH]], front: true }); }
  } else if (pk === "hold") {
    // a strong man holding a drooping dancer up under the arms (the dancer stands just in front of him)
    for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.2 * T.a + 18 * u), S[1] + 0.1 * HH], [tcx + side * (1.05 * T.a + 34 * u), S[1] + 0.02 * HH]], front: false }); }
  } else if (pk === "scratch") {
    arms.push({ pts: hang(-1, 0), front: false });
    const S = sh(1);
    arms.push({ pts: [S, [tcx + 1.2 * T.a + 22 * u, S[1] - 0.3 * HH], [300 + 0.55 * H.a, crown + 0.1 * HH]], front: true, late: true });
  } else if (pk === "scroll") {
    for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.1 * T.a + 8 * u), S[1] + 0.1 * HH], [tcx + side * 0.9 * T.a, chin + 0.05 * HH]], front: true }); }
  } else if (pk === "thump") {
    // chest thump: elbows out, fists beating on the chest in turn (k 0..1 = one left-right cycle)
    const k = (prop as [string, number])[1] * two;
    for (const side of [-1, 1]) {
      const S = sh(side), hit = Math.max(0, Math.sin(k + (side > 0 ? 0 : Math.PI)));
      arms.push({ pts: [S, [tcx + side * (1.3 * T.a + 22 * u), S[1] + 0.22 * HH], [tcx + side * (0.32 * T.a + 18 * u * (1 - hit)), chin + 0.32 * HH - 8 * u * (1 - hit)]], front: true });
    }
  } else if (pk === "ball") {
    for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.12 * T.a + 8 * u), S[1] + 0.3 * HH], [tcx + side * 0.42 * T.a, chin + 0.32 * HH]], front: true }); }
  } else if (pk === "catch") {
    // both hands up and forward, ready for the pass
    for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.2 * T.a + 14 * u), S[1] + 0.05 * HH], [tcx + side * (0.7 * T.a + 6 * u), chin - 0.05 * HH]], front: true }); }
  } else if (pk === "count") {
    // counting on the fingers: left hand low, right index finger tapping it
    const S0 = sh(-1), S1 = sh(1);
    arms.push({ pts: [S0, [tcx - 1.1 * T.a - 6 * u, S0[1] + 0.36 * HH], [tcx - 0.25 * T.a, chin + 0.42 * HH]], front: true });
    arms.push({ pts: [S1, [tcx + 1.1 * T.a + 6 * u, S1[1] + 0.36 * HH], [tcx + 0.05 * T.a, chin + 0.36 * HH]], front: true });
  } else if (typeof prop === "string" && TWO_HAND.has(prop)) {
    // both hands carry a box in front of the belly
    for (const side of [-1, 1]) {
      const S = sh(side);
      arms.push({ pts: [S, [tcx + side * (1.1 * T.a + 4 * u), S[1] + 0.42 * HH], [tcx + side * 0.62 * T.a, torsoBot - 0.18 * HH]], front: true });
    }
  } else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (prop === "point" || prop === "raise" || prop === "syringe" || prop === "bulbUp" || prop === "flask" || prop === "bread" || prop === "mobile" || prop === "trophy" || prop === "chalk" || prop === "chalkLow" || prop === "teacup" || prop === "teacupLow" || prop === "brush" || prop === "brushLow") {
      const S = sh(1), up = prop === "brush" ? 0.75 : prop === "brushLow" ? 0.3 : prop === "teacup" ? 0.62 : prop === "teacupLow" ? 0.15 : prop === "chalk" ? 0.8 : prop === "chalkLow" ? 0.35 : prop === "raise" || prop === "bulbUp" || prop === "bread" || prop === "mobile" || prop === "trophy" ? 1 : prop === "syringe" || prop === "flask" ? 0.6 : 0.15;
      arms.push({ pts: [S, [tcx + 1.15 * T.a + 18 * u, S[1] - 0.05 * HH - 0.25 * HH * up], [tcx + 1.2 * T.a + 40 * u - 14 * u * up, S[1] - 0.12 * HH - 0.62 * HH * up]], front: true });
    } else if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop) && prop[0] === "hammer") {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const gz = !!o.gorilla, armW = gz ? 10 * u : 5.2 * u, handR = gz ? 9 * u : 5.5 * u;
  const drawArm = (a: Arm) => { if (gz) p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), armW + 4 * u, INK); p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), armW, gz ? o.jacket : armCol); p.dot(a.pts[2][0], a.pts[2][1], handR, gz ? "#2a2430" : INK); };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((soleB - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, soleB - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    if (o.feathers) p.clip(dp, () => { // overlapping cormorant feathers: scalloped rows, an iridescent green-teal sheen
      const fu = u * 1.0;
      for (let r = 0, y = chin; y < soleB; r++, y += 20 * fu) for (let x = 300 - 0.6 * W + (r % 2) * 13 * fu; x < 300 + 0.6 * W; x += 26 * fu) {
        p.arc(x, y, 13 * fu, 12 * fu, 20, 160, 2.4 * fu, "#163d2a");
        if ((r * 7 + Math.round(x)) % 3 === 0) p.arc(x - 2 * fu, y + 3 * fu, 7 * fu, 6 * fu, 200, 300, 2 * fu, "#7fe6c0");
      }
    });
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
    if (o.num) numPatch(p, o.num, 300 + 3 * u * facing, chin + 0.62 * HH, 0.46 * W, 0.28 * HH);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.stripes) for (let k = 0; k < 7; k++) { const y = chin + 0.05 * HH + k * 0.17 * HH; p.band([[tcx - 1.4 * T.a, y], [tcx + 1.4 * T.a, y]], o.stripes, 0.07 * HH, 0); }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.tie) p.poly([[tcx - 5 * u, chin + 0.02 * HH], [tcx + 5 * u, chin + 0.02 * HH], [tcx + 7 * u, chin + 0.6 * HH], [tcx, chin + 0.7 * HH], [tcx - 7 * u, chin + 0.6 * HH]], o.tie, 1.6 * u);
      if (o.num) numPatch(p, o.num, tcx + 3 * u * facing, chin + 0.4 * HH, 1.0 * T.a, 0.3 * HH);
      if (o.print) singerPrint(p, tcx + 3 * u * facing, chin + 0.5 * HH, 0.4 * HH);
      if (o.gorilla) {
        p.ell(tcx + 3 * u * facing, chin + 0.42 * HH, 0.62 * T.a, 0.36 * HH, mix(o.jacket, "#9a90a0", 0.35), 0);
        for (let k = 0; k < 9; k++) { const a2 = rad(200 + k * 17); p.stroke([[tcx + 1.02 * T.a * Math.cos(a2), tcy + 1.0 * T.b * Math.sin(a2)], [tcx + 0.9 * T.a * Math.cos(a2 + 0.06), tcy + 0.88 * T.b * Math.sin(a2 + 0.06)]], 2 * u, mix(o.jacket, "#ffffff", 0.18)); }
      }
      if (!o.stripes && !o.bare && !o.tie && !o.gorilla) for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
  }
  if (o.bowtie) {
    const nx = tcx + 2 * u * facing, ny = chin + 0.06 * HH;
    for (const s of [-1, 1]) p.poly([[nx, ny + 2 * u], [nx + s * 14 * u, ny - 5 * u], [nx + s * 11 * u, ny + 12 * u]], "#fbf7ec", 1.6 * u);
    for (const s of [-1, 1]) p.poly([[nx, ny + 6 * u], [nx + s * 11 * u, ny + 1 * u], [nx + s * 11 * u, ny + 12 * u]], o.bowtie, 1.6 * u);
    p.ell(nx, ny + 6 * u, 3.5 * u, 3.5 * u, o.bowtie, 1.4 * u);
  }
  // in front of the body: hands holding props
  const rimW0 = 2.4 * u;
  for (const a of arms) if (a.front && !a.late) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "syringe") {
      p.band([[hx - 4 * u, hy - 6 * u], [hx + 10 * u, hy - 30 * u]], "#d9a441", 5 * u, 1.4 * u, "round");
      p.stroke([[hx + 10 * u, hy - 30 * u], [hx + 15 * u, hy - 39 * u]], 1.6 * u, "#8d949c");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "flask") {
      // a round glass urine flask held up to the light (the physicians' uroscopy)
      p.ell(hx + 2 * u, hy - 24 * u, 15 * u, 15 * u, "#f2d36a", 2.4 * u);
      p.ell(hx + 2 * u, hy - 30 * u, 13 * u, 7 * u, "#fbeeb8", 0);
      p.ell(hx + 2 * u, hy - 24 * u, 15 * u, 15 * u, null, 2.4 * u);
      p.poly(rrect(hx - 3 * u, hy - 46 * u, hx + 7 * u, hy - 36 * u, 2 * u), "#e8f0f0", 1.8 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "bread") {
      p.ell(hx + 4 * u, hy - 12 * u, 24 * u, 12 * u, "#c98a42", 2.4 * u, 0, 360, -20);
      for (const d of [-10, 0, 10]) p.stroke([[hx + 4 * u + d * u - 3 * u, hy - 18 * u + d * 0.36 * u], [hx + 4 * u + d * u + 3 * u, hy - 8 * u + d * 0.36 * u]], 2 * u, "#8a5422");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "mobile") {
      const R = (pts: P2[]) => rotPts(pts, rad(12), hx, hy);
      p.poly(R(rrect(hx - 9 * u, hy - 34 * u, hx + 9 * u, hy + 2 * u, 3 * u)), "#22252e", rimW0);
      p.poly(R(rrect(hx - 6.5 * u, hy - 30 * u, hx + 6.5 * u, hy - 3 * u, 1.5 * u)), "#7ab8e8", 0);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "trophy") {
      p.poly([[hx - 14 * u, hy - 44 * u], [hx + 14 * u, hy - 44 * u], [hx + 10 * u, hy - 22 * u], [hx + 3 * u, hy - 16 * u], [hx + 3 * u, hy - 6 * u], [hx - 3 * u, hy - 6 * u], [hx - 3 * u, hy - 16 * u], [hx - 10 * u, hy - 22 * u]], "#f2c23c", rimW0);
      for (const s2 of [-1, 1]) p.arc(hx + s2 * 15 * u, hy - 35 * u, 6 * u, 7 * u, s2 < 0 ? 90 : -90, s2 < 0 ? 270 : 90, 2.6 * u, "#d9a42c");
      p.poly(rrect(hx - 9 * u, hy - 7 * u, hx + 9 * u, hy + 1 * u, 1.5 * u), "#7a4a2a", 1.8 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "teacup" || prop === "teacupLow") {
      // a small china teacup with a gold rim and a handle, steam when low
      p.poly([[hx - 15 * u, hy - 20 * u], [hx + 15 * u, hy - 20 * u], [hx + 11 * u, hy - 2 * u], [hx - 11 * u, hy - 2 * u]], "#fbf6ec", rimW0);
      p.stroke([[hx - 15 * u, hy - 20 * u], [hx + 15 * u, hy - 20 * u]], 2.6 * u, "#d9b04a");
      p.arc(hx + 16 * u, hy - 12 * u, 6 * u, 6 * u, -90, 90, 2.6 * u);
      p.ell(hx, hy + 1 * u, 19 * u, 4 * u, "#fbf6ec", 2 * u);
      if (prop === "teacupLow") for (const dx of [-5, 4]) p.stroke([[hx + dx * u, hy - 25 * u], [hx + (dx + 4) * u, hy - 33 * u], [hx + dx * u, hy - 41 * u]], 2 * u, "rgba(255,255,255,0.8)");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "brush" || prop === "brushLow") {
      // a fine artist's paintbrush: wood handle, silver ferrule, soft tan bristles pointing up-forward
      p.band([[hx - 4 * u, hy + 10 * u], [hx + 6 * u, hy - 16 * u]], "#c0353a", 3.6 * u, 1.2 * u, "round");
      p.band([[hx + 6 * u, hy - 16 * u], [hx + 8 * u, hy - 22 * u]], "#c9ccd2", 4.2 * u, 1.2 * u, "butt");
      p.poly([[hx + 6 * u, hy - 22 * u], [hx + 11 * u, hy - 22 * u], [hx + 11 * u, hy - 32 * u], [hx + 9 * u, hy - 36 * u]], "#e2c58a", 1.4 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "chalk" || prop === "chalkLow") {
      p.band([[hx - 2 * u, hy + 2 * u], [hx + 8 * u, hy - 14 * u]], "#fbf8ee", 5 * u, 1.4 * u, "round");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "bulbUp") {
      p.ell(hx + 2 * u, hy - 22 * u, 11 * u, 13 * u, "#fff4c4", 2.2 * u);
      p.poly(rrect(hx - 5 * u, hy - 11 * u, hx + 8 * u, hy - 2 * u, 2 * u), "#b8bcc4", 1.6 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop) && prop[0] === "hammer") {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "clipboard" || prop === "clipSnap") {
    // brown board with a white sheet and ruled lines, held by the left hand; pencil (or its two halves) in the right
    const bx = tcx - 0.05 * T.a, by = chin + 0.42 * HH, R = (pts: P2[]) => rotPts(pts, rad(-12), bx, by);
    p.poly(R(rrect(bx - 0.5 * T.a, by - 0.34 * HH, bx + 0.5 * T.a, by + 0.3 * HH, 3 * u)), "#a8743e", 2.4 * u);
    p.poly(R(rrect(bx - 0.42 * T.a, by - 0.26 * HH, bx + 0.42 * T.a, by + 0.24 * HH, 1.5 * u)), "#fbf7ec", 1.4 * u);
    p.poly(R(rrect(bx - 0.16 * T.a, by - 0.38 * HH, bx + 0.16 * T.a, by - 0.28 * HH, 1.5 * u)), "#b8bcc4", 1.6 * u);
    for (let k = 0; k < 5; k++) p.stroke(R([[bx - 0.32 * T.a, by - 0.16 * HH + k * 0.085 * HH], [bx + (k === 4 ? 0.05 : 0.3) * T.a, by - 0.16 * HH + k * 0.085 * HH]]), 1.3 * u, "#8aa0c8");
    const [hx, hy] = arms[1].pts[2];
    if (prop === "clipboard") p.band([[hx - 4 * u, hy + 4 * u], [hx + 9 * u, hy - 24 * u]], "#f2c23c", 3.2 * u, 1.1 * u, "round");
    else { p.band([[hx - 3 * u, hy + 3 * u], [hx + 3 * u, hy - 9 * u]], "#f2c23c", 3.2 * u, 1.1 * u, "round"); p.band([[hx + 10 * u, hy - 14 * u], [hx + 22 * u, hy - 22 * u]], "#f2c23c", 3.2 * u, 1.1 * u, "round"); }
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  }
  if (prop === "chart") {
    // a sheet of the old factory records: a bar chart where one day stands tall (Monday)
    const x0 = tcx - 0.85 * T.a, x1 = tcx + 0.85 * T.a, y0 = chin + 0.02 * HH, y1 = chin + 0.6 * HH;
    p.poly(rrect(x0, y0, x1, y1, 2 * u), "#f4ecd6", 2.2 * u);
    for (let k = 0; k < 7; k++) {
      const h = (k === 1 ? 0.42 : 0.16 + 0.03 * ((k * 5) % 3)) * HH, bx = x0 + (0.14 + k * 0.11) * (x1 - x0);
      p.poly([[bx, y1 - 5 * u - h], [bx + 0.07 * (x1 - x0), y1 - 5 * u - h], [bx + 0.07 * (x1 - x0), y1 - 5 * u], [bx, y1 - 5 * u]], k === 1 ? "#d8503c" : "#7a8aa8", 1.2 * u);
    }
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  }
  if (typeof prop === "string" && TWO_HAND.has(prop)) {
    const bx = tcx, by = torsoBot - 0.12 * HH, bw = 0.95 * T.a, bh = 0.42 * HH, wood = prop === "file" ? "#c8a26a" : "#9a5a2e";
    if (prop === "chestOpen" || prop === "treasure") {
      // open lid behind, contents peeking out
      p.poly([[bx - bw, by - bh], [bx + bw, by - bh], [bx + bw * 0.92, by - bh - 0.32 * HH], [bx - bw * 0.92, by - bh - 0.32 * HH]], shade(wood, 0.75), 2.2 * u);
      if (prop === "treasure") for (let k = 0; k < 9; k++) p.ell(bx - bw * 0.8 + k * bw * 0.2, by - bh - 3 * u - (k % 3) * 5 * u, 7 * u, 5 * u, "#f2c23c", 1.6 * u);
      else for (const [dx, c, hgt] of [[-0.55, "#5aa36a", 0.22], [-0.15, "#3f7fc2", 0.3], [0.25, "#b5653f", 0.2], [0.6, "#e8e2d0", 0.26]] as const) {
        p.poly(rrect(bx + dx * bw - 6 * u, by - bh - hgt * HH, bx + dx * bw + 6 * u, by - bh + 4 * u, 3 * u), c, 1.6 * u);
        p.poly(rrect(bx + dx * bw - 3 * u, by - bh - hgt * HH - 6 * u, bx + dx * bw + 3 * u, by - bh - hgt * HH + 1 * u, 1 * u), "#c9a36a", 1.2 * u);
      }
    }
    p.poly(rrect(bx - bw, by - bh, bx + bw, by + 4 * u, 4 * u), wood, 2.6 * u);
    if (prop === "chest") p.poly(rrect(bx - bw - 2 * u, by - bh - 0.16 * HH, bx + bw + 2 * u, by - bh + 2 * u, 6 * u), shade(wood, 0.9), 2.6 * u);
    for (const s of [-0.6, 0.6]) p.band([[bx + s * bw, by - bh - (prop === "chest" ? 0.16 * HH : 0)], [bx + s * bw, by + 4 * u]], "#5b5f68", 4 * u, 1 * u);
    if (prop === "chest") { p.poly([[bx - 7 * u, by - bh - 0.06 * HH], [bx + 7 * u, by - bh - 0.06 * HH], [bx + 7 * u, by - bh + 0.08 * HH], [bx - 7 * u, by - bh + 0.08 * HH]], "#e8c45a", 1.4 * u); }
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 6 * u);
  }
  const rimW = 2.4 * u;
  if (pk === "ball") {
    const bx = tcx, by = chin + 0.3 * HH, r = 0.5 * T.a;
    p.ell(bx, by, r, r, "#e8782c", rimW);
    p.arc(bx, by, r, r * 0.35, 0, 360, 1.8 * u, "#4a2418");
    p.stroke([[bx, by - r], [bx, by + r]], 1.8 * u, "#4a2418");
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  }
  if (pk === "count" || pk === "catch") for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  if (pk === "thump") for (const a of arms) { p.dot(a.pts[2][0], a.pts[2][1], 11 * u); p.dot(a.pts[2][0], a.pts[2][1], 9 * u, "#2a2430"); }
  if (pk === "paper" || pk === "test") {
    // a sheet held up in both hands; paper: brown invisible-ink scribbles appear with reveal 0..1; test: ticks and crosses
    const x0 = tcx - 0.8 * T.a, x1 = tcx + 0.8 * T.a, y0 = chin + 0.02 * HH, y1 = chin + 0.62 * HH;
    p.poly(rrect(x0, y0, x1, y1, 2 * u), "#fbf7ec", rimW);
    if (pk === "paper") {
      const rv = clamp((prop as [string, number])[1], 0, 1);
      if (rv > 0) for (let k = 0; k < 5; k++) {
        const y = y0 + (0.16 + k * 0.16) * (y1 - y0), pts: P2[] = [];
        for (let i = 0; i <= 14; i++) pts.push([x0 + 0.12 * (x1 - x0) + i * 0.052 * (x1 - x0) * (k === 4 ? 0.6 : 1), y + 4 * u * Math.sin(i * 1.9 + k)]);
        p.stroke(pts, 3 * u, `rgba(150,82,30,${(rv * (0.9 - 0.08 * k)).toFixed(3)})`);
      }
    } else {
      for (let k = 0; k < 4; k++) {
        const y = y0 + (0.2 + k * 0.2) * (y1 - y0);
        p.stroke([[x0 + 0.12 * (x1 - x0), y], [x0 + 0.62 * (x1 - x0), y]], 1.6 * u, "#8aa0c8");
        const cx2 = x0 + 0.8 * (x1 - x0);
        if (k % 3 === 0) p.stroke([[cx2 - 5 * u, y - 1 * u], [cx2 - 1 * u, y + 4 * u], [cx2 + 7 * u, y - 7 * u]], 2.4 * u, "#2f8a4a");
        else { p.stroke([[cx2 - 5 * u, y - 5 * u], [cx2 + 5 * u, y + 5 * u]], 2.4 * u, "#d8303a"); p.stroke([[cx2 + 5 * u, y - 5 * u], [cx2 - 5 * u, y + 5 * u]], 2.4 * u, "#d8303a"); }
      }
    }
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  }
  if (pk === "book") {
    // the almanac, open: two cream pages on a red cover, ruled lines
    const bx = tcx, by = chin + 0.34 * HH, bw = 0.95 * T.a, bh = 0.3 * HH;
    p.poly([[bx - bw - 3 * u, by - bh + 4 * u], [bx, by - bh + 10 * u], [bx + bw + 3 * u, by - bh + 4 * u], [bx + bw + 3 * u, by + bh], [bx, by + bh + 6 * u], [bx - bw - 3 * u, by + bh]], "#b5303a", rimW);
    for (const s2 of [-1, 1]) {
      p.poly([[bx, by - bh + 6 * u], [bx + s2 * bw, by - bh], [bx + s2 * bw, by + bh - 4 * u], [bx, by + bh + 2 * u]], "#fbf3dc", 1.6 * u);
      for (let k = 0; k < 4; k++) p.stroke([[bx + s2 * 0.15 * bw, by - bh * 0.55 + k * 0.32 * bh], [bx + s2 * 0.8 * bw, by - bh * 0.62 + k * 0.32 * bh]], 1.3 * u, "#9aa0b0");
    }
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  }
  if (pk === "shoes") {
    // a pair of blessed red shoes held out in both hands
    const bx = tcx, by = chin + 0.42 * HH;
    for (const s2 of [-1, 1]) {
      const x = bx + s2 * 0.34 * T.a;
      p.poly([[x - 11 * u, by - 18 * u], [x + 11 * u, by - 18 * u], [x + 13 * u, by + 10 * u], [x + 8 * u, by + 22 * u], [x - 8 * u, by + 22 * u], [x - 13 * u, by + 10 * u]], "#d8323a", rimW);
      p.poly([[x - 7 * u, by - 14 * u], [x + 7 * u, by - 14 * u], [x + 6 * u, by - 2 * u], [x - 6 * u, by - 2 * u]], "#6a1a22", 1.2 * u);
      p.stroke([[x - 4 * u, by + 6 * u], [x + 4 * u, by + 6 * u]], 1.6 * u, "#f2d36a"); p.stroke([[x, by + 2 * u], [x, by + 12 * u]], 1.6 * u, "#f2d36a");
    }
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  }
  if (pk === "scroll") {
    const x0 = tcx - 0.9 * T.a, x1 = tcx + 0.9 * T.a, y0 = chin - 0.02 * HH, y1 = chin + 0.7 * HH;
    p.poly(rrect(x0, y0, x1, y1, 2 * u), "#f2e6c8", rimW);
    for (const yy of [y0, y1]) p.ell(tcx, yy, 0.95 * T.a, 5 * u, "#e2d2a8", 1.8 * u);
    for (let k = 0; k < 6; k++) p.stroke([[x0 + 0.15 * (x1 - x0), y0 + (0.16 + k * 0.13) * (y1 - y0)], [x0 + (k === 5 ? 0.5 : 0.85) * (x1 - x0), y0 + (0.16 + k * 0.13) * (y1 - y0)]], 1.8 * u, "#7a6a5a");
    p.ell(tcx, y1 + 8 * u, 7 * u, 7 * u, "#b5303a", 1.6 * u);
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  }
  if (Array.isArray(prop) && prop[0] === "drum") {
    const [hx, hy] = arms[0].pts[2], dx = hx + 4 * u, dy = hy - 4 * u, r = 30 * u;
    p.poly([[dx - r, dy - 14 * u], [dx + r, dy - 14 * u], [dx + r, dy + 30 * u], [dx - r, dy + 30 * u]], "#b5453a", rimW);
    for (let k = 0; k < 6; k++) p.stroke([[dx - r + k * (2 * r) / 6, dy - 12 * u], [dx - r + (k + 0.5) * (2 * r) / 6, dy + 28 * u]], 1.6 * u, "#f2e6c8");
    p.ell(dx, dy - 14 * u, r, 9 * u, "#f3ead6", rimW);
    p.ell(dx, dy + 30 * u, r, 9 * u, null, rimW, 0, 180);
    const [sx, sy] = arms[1].pts[2];
    p.band([[sx, sy], [sx - 26 * u, sy + 22 * u]], "#8a5a34", 3.2 * u, 1.2 * u, "round");
    p.dot(sx - 27 * u, sy + 23 * u, 4.5 * u, "#f2e6c8");
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
  }
  if (pk === "pray") for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], 6 * u);
  if (pk === "cuffs") {
    const [ax, ay] = arms[0].pts[2], [bx2, by2] = arms[1].pts[2];
    p.stroke([[ax, ay], [bx2, by2]], 2.2 * u, "#5b5f68");
    for (const [x, y] of [[ax, ay], [bx2, by2]]) { p.arc(x, y - 1 * u, 9 * u, 7 * u, 0, 360, 5 * u, INK); p.arc(x, y - 1 * u, 9 * u, 7 * u, 0, 360, 2.6 * u, "#c9ccd2"); }
  }
  if (pk === "sack" || pk === "sacks") {
    for (const a of arms) if (a.front) {
      const [hx, hy] = a.pts[2], sw2 = 30 * u, sh2 = 0.38 * HH;
      p.poly([[hx - 7 * u, hy + 2 * u], [hx + 7 * u, hy + 2 * u], [hx + sw2, hy + sh2 * 0.55], [hx + sw2 * 0.8, hy + sh2], [hx - sw2 * 0.8, hy + sh2], [hx - sw2, hy + sh2 * 0.55]], "#c8a46a", rimW);
      p.band([[hx - 9 * u, hy + 6 * u], [hx + 9 * u, hy + 6 * u]], "#7a5a34", 3 * u, 1 * u);
      p.ell(hx, hy + sh2 * 0.62, 9 * u, 9 * u, "#5d9a5a", 1.8 * u);
      p.dot(hx, hy, 6 * u);
    }
  }
  if (pk === "lemonUp" || pk === "polaroid" || pk === "photo" || pk === "flag" || pk === "card92" || pk === "card8") {
    const [hx, hy] = arms[arms.length - 1].pts[2];
    if (pk === "lemonUp") {
      // half a lemon squeezed over the head, cut face down, drips falling
      p.ell(hx, hy - 9 * u, 15 * u, 11 * u, "#ffd83a", rimW, 180, 360);
      p.poly([[hx - 15 * u, hy - 9 * u], [hx + 15 * u, hy - 9 * u], [hx + 13 * u, hy - 5 * u], [hx - 13 * u, hy - 5 * u]], "#fff1a0", 1.6 * u);
      const ph2 = (prop as [string, number])[1];
      for (let k = 0; k < 3; k++) { const yy = hy + ((ph2 * 3 + k / 3) % 1) * 60 * u; p.ell(hx - 4 * u + k * 4 * u, yy, 3 * u, 4.5 * u, "#fff3a0", 1.4 * u); }
      p.dot(hx, hy, 6 * u);
    } else if (pk === "polaroid") {
      // boxy instant camera at arm's length, lens turned toward his face (screen-left)
      const R = (pts: P2[]) => rotPts(pts, rad(-10), hx, hy);
      p.poly(R(rrect(hx - 26 * u, hy - 30 * u, hx + 22 * u, hy + 6 * u, 4 * u)), "#f4f1ea", rimW);
      p.poly(R(rrect(hx - 26 * u, hy - 6 * u, hx + 22 * u, hy + 6 * u, 3 * u)), "#3a3438", 1.6 * u);
      for (const [k, c] of [[0, "#d8503c"], [1, "#f2a03c"], [2, "#f2d23c"], [3, "#4aa06a"], [4, "#3f6fb5"]] as const)
        p.poly(R(rrect(hx + 4 * u + k * 3 * u, hy - 28 * u, hx + 7 * u + k * 3 * u, hy - 8 * u, 0)), c, 0);
      const [lx, ly] = R([[hx - 12 * u, hy - 17 * u]])[0];
      p.ell(lx, ly, 9 * u, 9 * u, "#22252e", 2 * u); p.ell(lx, ly, 4.5 * u, 4.5 * u, "#4a6a9a", 1.2 * u);
      p.dot(hx, hy, 6 * u);
    } else if (pk === "card92" || pk === "card8") {
      // a school result card held up: white card, a big score in a circle
      const pw = 0.62 * W, x0 = hx - pw / 2, y0 = hy - pw * 0.95, good = pk === "card92";
      p.poly(rrect(x0, y0, x0 + pw, y0 + pw * 1.05, 3 * u), "#fbfbf6", rimW);
      p.poly(rrect(x0, y0, x0 + pw, y0 + pw * 0.2, 3 * u), good ? "#3f8a5a" : "#b8303a", 1.4 * u);
      for (let k = 0; k < 3; k++) p.stroke([[x0 + 0.1 * pw, y0 + (0.32 + 0.1 * k) * pw], [x0 + (0.45 - 0.08 * k) * pw, y0 + (0.32 + 0.1 * k) * pw]], 1.6 * u, "#9aa0aa");
      const g2 = p.g, [px, py] = p.P(x0 + 0.5 * pw, y0 + 0.78 * pw);
      g2.save(); g2.translate(px, py); if (p.rot) g2.rotate(p.rot[0]);
      g2.fillStyle = good ? "#2f8a4a" : "#d8303a"; g2.font = `900 ${Math.round(0.36 * pw)}px "Arial Black", Arial, sans-serif`; g2.textAlign = "center"; g2.textBaseline = "middle";
      g2.fillText(good ? "92%" : "30%", 0, 0, pw * 0.9); g2.restore();
      p.dot(hx, hy, 6 * u);
    } else if (pk === "photo") {
      // the blank instant photo: wide white bottom border, pale empty picture area
      const pw = 0.5 * W, x0 = hx - pw / 2, y0 = hy - pw * 1.12;
      p.poly(rrect(x0, y0, x0 + pw, y0 + pw * 1.2, 2 * u), "#fbfbf6", rimW);
      p.poly(rrect(x0 + 0.08 * pw, y0 + 0.08 * pw, x0 + 0.92 * pw, y0 + 0.9 * pw, 1 * u), "#eceeed", 1.4 * u);
      p.dot(hx, hy, 6 * u);
    } else {
      p.band([[hx, hy + 16 * u], [hx + 4 * u, hy - 0.7 * HH]], "#8a5a34", 3.2 * u, 1.2 * u, "round");
      p.poly([[hx + 4 * u, hy - 0.7 * HH], [hx + 44 * u, hy - 0.6 * HH], [hx + 4 * u, hy - 0.46 * HH]], "#d8303a", 2 * u);
      p.dot(hx, hy, 6 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  if (back) {
    // seen from behind: hair (or cap) over the whole head, ears as two small bumps, no face
    const hairCol = o.hat === "cap" ? o.cap! : o.hair ?? "#3a2a20";
    for (const s2 of [-1, 1]) p.ell(300 + s2 * 0.98 * H.a, hc + 6 * u, 7 * u, 10 * u, skin, ow * 0.8);
    p.shadedFill(hp, hairCol, mul(hairCol, SH_FELT), light, H.a);
    p.clip(hp, () => p.poly([[300 - H.a * 1.2, hc + 0.62 * H.b], [300 + H.a * 1.2, hc + 0.62 * H.b], [300 + H.a * 1.2, hc + 2 * H.b], [300 - H.a * 1.2, hc + 2 * H.b]], skin, 0));
    p.inkRing(hp, ow, thick);
    p.rot = null;
    return;
  }
  if (o.gorilla) for (const s2 of [-1, 1]) p.ell(300 + s2 * 0.97 * H.a, hc + 2 * u, 9 * u, 11 * u, o.jacket, ow * 0.8);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  if (o.gorilla) p.clip(hp, () => {
    const fx2 = 300 + 7 * u * facing, mask = "#c2ad9a";
    p.ell(fx2, hc - 1 * u, 31 * u, 16 * u, mask, 0);
    p.ell(fx2 + 2 * u * facing, hc + 19 * u, 27 * u, 20 * u, mix(mask, "#8a7468", 0.25), 0);
    p.ell(fx2 + 2 * u * facing, hc + 19 * u, 27 * u, 20 * u, null, 2.2 * u);
    p.band([[fx2 - 34 * u, hc - 16 * u], [fx2 + 34 * u, hc - 16 * u]], shade(o.jacket, 0.8), 9 * u, 2 * u);
    for (const s2 of [-1, 1]) p.ell(fx2 + 2 * u * facing + s2 * 5 * u, hc + 11 * u, 3.2 * u, 2.4 * u, INK, 0);
  });
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "coif" && o.hat !== "cap" && o.hat !== "wig" && o.hat !== "showercap";
  if (o.beard) beardFront(p, o.beard, 300, hc, H, facing, light, thick, skin, expr);
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, o.gorilla ? "#c2ad9a" : skin, o.beard ?? o.moustache, o.build === "stout");
  if (o.patch) patchFront(p, 300, hc, W, facing);
  if (o.hat === "diver") maskFront(p, 300, hc, W, facing, look);
  if (o.glasses) {
    const gx = 300 + 7 * u * facing;
    for (const s of [-1, 1]) p.ell(gx + s * 13 * u, hc, 10 * u, 9 * u, null, 2.6 * u);
    p.stroke([[gx - 3 * u, hc - 1 * u], [gx + 3 * u, hc - 1 * u]], 2.4 * u);
  }
  if (o.shades) {
    const gx = 300 + 7 * u * facing;
    for (const s2 of [-1, 1]) {
      const ex = gx + s2 * 15 * u, ey = hc + 1 * u;
      p.ell(ex, ey, 14 * u, 11 * u, "#4e5c78", 3 * u);
      p.ell(ex - 3 * u, ey - 3.5 * u, 8 * u, 5 * u, "#a8bcd8", 0);
      p.stroke([[ex - 9 * u, ey + 5 * u], [ex + 3 * u, ey - 8 * u]], 2.4 * u, "#f4f8ff");
    }
    p.stroke([[gx - 3 * u, hc - 3 * u], [gx + 3 * u, hc - 3 * u]], 3.2 * u);
  }
  for (const a of arms) if (a.late) {
    // props held at the face: drawn over the head
    const [hx, hy] = a.pts[2];
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    if (pk === "pipe") {
      if (a === arms[0]) {
        const mx = 300 + 8 * u * facing, my = hc + 22 * u;
        p.band([[mx, my], [mx + 34 * u, my + 70 * u]], "#9a6a3a", 6 * u, 1.6 * u, "round");
        p.poly([[mx + 30 * u, my + 62 * u], [mx + 46 * u, my + 86 * u], [mx + 26 * u, my + 92 * u]], "#9a6a3a", 2 * u);
      }
      p.dot(hx, hy, 6 * u);
    } else if (pk === "scratch") {
      p.dot(hx, hy, 6 * u);
    } else if (pk === "lemonRub") {
      p.ell(hx + 6 * u, hy - 2 * u, 15 * u, 12 * u, "#ffd83a", rimW, 0, 360, -30);
      p.ell(hx + 2 * u, hy - 4 * u, 10 * u, 8 * u, "#fff1a0", 1.4 * u, 0, 360, -30);
      for (let k = 0; k < 5; k++) { const a2 = rad(k * 36 - 30); p.stroke([[hx + 2 * u, hy - 4 * u], [hx + 2 * u + 8 * u * Math.cos(a2), hy - 4 * u + 6 * u * Math.sin(a2)]], 0.9 * u, "#e8c43a"); }
      p.dot(hx - 6 * u, hy + 6 * u, 6 * u);
    } else if (pk === "bottle") {
      p.poly(rrect(hx - 8 * u, hy - 40 * u, hx + 8 * u, hy + 6 * u, 5 * u), "#e86ea0", rimW);
      p.poly(rrect(hx - 5 * u, hy - 48 * u, hx + 5 * u, hy - 38 * u, 2 * u), "#f4f1ea", 1.6 * u);
      p.poly(rrect(hx - 5 * u, hy - 26 * u, hx + 5 * u, hy - 10 * u, 2 * u), "#fbe3ee", 1 * u);
      p.dot(hx, hy, 6 * u);
    } else {
      p.band([[hx - 4 * u, hy - 10 * u], [hx - 40 * u, hy + 34 * u]], "#d9cfb8", 7 * u, 1.6 * u, "round");
      p.ell(hx - 3 * u, hy - 12 * u, 8 * u, 6 * u, "#d9cfb8", 1.6 * u);
      p.ell(hx - 42 * u, hy + 36 * u, 8 * u, 6 * u, "#d9cfb8", 1.6 * u);
      p.dot(hx, hy, 6 * u);
    }
  }
  if (prop === "facepalm") {
    // the right hand flat over the eyes: arm from the shoulder, a skin-coloured palm with an ink rim
    const S = sh(1), Hd: P2 = [300 + 7 * u * facing, hc - 3 * u], pc = mul(skin, [0.97, 0.9, 0.86]);
    p.stroke(curve(S, [tcx + 1.1 * T.a + 10 * u, S[1] - 0.02 * HH], [Hd[0] + 26 * u, Hd[1] + 12 * u]), 5.2 * u, armCol);
    // palm across both eyes, four fingers fanning to the left, thumb down toward the cheek
    for (let k = 0; k < 4; k++) p.poly(rrect(Hd[0] - 44 * u, Hd[1] - 15 * u + k * 7.5 * u, Hd[0] + 4 * u, Hd[1] - 8 * u + k * 7.5 * u, 3.5 * u), pc, 2.2 * u);
    p.ell(Hd[0] + 14 * u, Hd[1], 17 * u, 15 * u, pc, 2.6 * u);
    p.poly(rrect(Hd[0] + 4 * u, Hd[1] + 6 * u, Hd[0] + 12 * u, Hd[1] + 24 * u, 4 * u), pc, 2.2 * u);
  }
  p.rot = null;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
  /** juice short: a money sack in the near hand */
  carry?: boolean;
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol); p.dot(near[2][0], near[2][1], 5.5 * u);
  if (opts.carry) {
    const [hx, hy] = near[2], sw2 = 30 * u, sh2 = 0.38 * HH;
    p.poly([[hx - 7 * u, hy + 2 * u], [hx + 7 * u, hy + 2 * u], [hx + sw2, hy + sh2 * 0.55], [hx + sw2 * 0.8, hy + sh2], [hx - sw2 * 0.8, hy + sh2], [hx - sw2, hy + sh2 * 0.55]], "#c8a46a", 2.4 * u);
    p.band([[hx - 9 * u, hy + 6 * u], [hx + 9 * u, hy + 6 * u]], "#7a5a34", 3 * u, 1 * u);
    p.ell(hx, hy + sh2 * 0.62, 9 * u, 9 * u, "#5d9a5a", 1.8 * u);
    p.dot(hx, hy, 6 * u);
  }
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

// ---------------- pirate short additions ----------------
/** Blackbeard's beard: a big dark mass from cheek to cheek hanging past the chin, two red-ribboned braids, mouth kept clear */
const beardFront = (p: Pen, col: string, cx: number, hc: number, H: Blob, facing: number, light: number, thick: number, skin: string, expr: Expr) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, fx = cx + 5 * u * facing, top = hc + 0.06 * HH, pts: P2[] = [];
  pts.push([fx - 0.5 * W, top - 0.08 * HH]);
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI - (i / 24) * Math.PI, wob = 1 + 0.05 * Math.sin(i * 2.1);
    pts.push([fx + Math.cos(a) * 0.5 * W * wob, top + Math.sin(a) * 0.62 * HH * wob]);
  }
  pts.push([fx + 0.5 * W, top - 0.08 * HH]);
  for (let i = 0; i <= 10; i++) pts.push([fx + 0.5 * W - (i / 10) * W, top + 0.04 * HH * Math.sin((i / 10) * Math.PI)]);
  p.shadedFill(pts, col, mul(col, [0.7, 0.7, 0.8]), light, 0.5 * W, 0.35);
  p.inkRing(pts, 4.2 * u, thick);
  // curly strands
  for (let k = 0; k < 5; k++) p.arc(fx - 0.3 * W + k * 0.15 * W, top + 0.3 * HH + (k % 2) * 0.12 * HH, 5 * u, 7 * u, 200, 420, 1.4 * u, shade(col, 1.9));
  // mouth window (skin) so the mouth reads on the dark beard
  const open = expr === "grin" || expr === "laugh" || expr === "shock" || expr === "relief_open" || expr === "pained";
  p.ell(cx + 8 * u * facing, hc + 20 * u, (open ? 17 : 12) * u, (open ? 13 : 7) * u, skin, 0);
};
const patchFront = (p: Pen, cx: number, cy: number, W: number, facing: number) => {
  const u = W / 100, x = cx + 7 * u * facing - 13 * u;
  p.stroke([[cx - 0.5 * W, cy - 20 * u], [x, cy - 2 * u], [cx + 0.5 * W, cy - 6 * u]], 2.2 * u);
  p.ell(x, cy + 1 * u, 10 * u, 9 * u, "#16131a", 1.6 * u);
};
const maskFront = (p: Pen, cx: number, cy: number, W: number, facing: number, look: number) => {
  const u = W / 100, mx = cx + 7 * u * facing;
  p.poly(rrect(mx - 30 * u, cy - 14 * u, mx + 30 * u, cy + 13 * u, 11 * u), "#a8dbe8", 4 * u);
  p.stroke([[mx - 24 * u, cy - 8 * u], [mx - 12 * u, cy - 8 * u]], 2.4 * u, "#ecfbff");
  for (const s of [-1, 1]) p.ell(mx + s * 13 * u + look * 3 * u, cy, 3.8 * u, 5.2 * u, INK, 0);
  p.ell(mx + 2 * u, cy + 24 * u, 7 * u, 5 * u, "#e8c45a", 2.4 * u); // regulator mouthpiece
  p.stroke([[mx + 9 * u, cy + 25 * u], [mx + 34 * u, cy + 34 * u]], 4 * u, "#22252e");
};

const SK = SKINS;
export const BLACKBEARD: Outfit = { jacket: "#9b2f2f", pants: "#2e2a36", boots: INK, hat: "tricorn", trim: "#e8c45a", beard: "#1d1a22", buttons: "#e8c45a",
  sash: "#2f2a3a", belt: "#4a3426", build: "stout", skin: "#f2c9a4" };
export const pirate = (v = 0): Outfit => {
  const shirts = ["#f2ede0", "#c25a4a", "#3f6fb5", "#e0b14a", "#5d7a3a", "#f2ede0"];
  const caps = ["#c0353a", "#2f5f9a", "#2f6a43", "#d27a2a"];
  const o: Outfit = { jacket: shirts[v % 6], pants: ["#3b3f52", "#6b4a32", "#2e4a6a"][v % 3], boots: "#4a3426", skin: SK[(v * 3 + 1) % 4],
    hat: v % 3 === 2 ? "tricorn" : "bandana", cap: caps[v % 4], belt: v % 2 ? "#4a3426" : null };
  if (v % 6 === 0 || v % 6 === 5) o.stripes = v % 6 ? "#2f5f9a" : "#c0353a";
  if (v % 4 === 1) o.moustache = "#3a2a20";
  if (v % 5 === 3) o.patch = true;
  if (v % 7 === 4) o.build = "stout";
  return o;
};
export const WORTHY = (v = 0): Outfit => ({ jacket: ["#3f6fb5", "#5d7a3a", "#8c3b4a", "#7b5ac9"][v % 4], pants: "#3b3f52", boots: "#4a3426", hat: "wig",
  skin: SK[v % 3], buttons: "#e8c45a", build: v % 2 ? "stout" : "adult" });
export const JUDGE: Outfit = { jacket: "#a3262e", pants: "#2e2a36", boots: INK, hat: "wig", buttons: "#f1ece2", build: "stout", skin: "#f5c9a0" };
export const HERRIOT: Outfit = { jacket: "#2f4f7a", pants: "#d8cfba", boots: INK, hat: "tricorn", buttons: "#e8c45a", skin: "#ffe2c2", moustache: "#6a4a2a" };
export const MAYNARD: Outfit = { jacket: "#253d6e", pants: "#f1ece2", boots: INK, hat: "tricorn", trim: "#e8c45a", buttons: "#e8c45a", sash: "#c0353a", skin: "#ffe2c2" };
export const sailor = (v = 0): Outfit => ({ jacket: v % 2 ? "#f2ede0" : "#2f4f7a", stripes: v % 2 ? "#2f4f7a" : undefined, pants: "#f1ece2", boots: "#4a3426",
  hat: "bandana", cap: ["#2f4f7a", "#c0353a", "#f2ede0"][v % 3], skin: SK[(v + 2) % 4] });
export const DIVER: Outfit = { jacket: "#22252e", pants: "#22252e", boots: "#e8c45a", hat: "diver", skin: "#f5c9a0", belt: "#e8c45a" };
export const SWIMKID: Outfit = { jacket: "#2fb0c8", pants: "#f08a2c", boots: SKIN, hat: "cap", cap: "#f2c23c", build: "kid", stripes: "#ffffff" };
export const SWIMDAD: Outfit = { jacket: "#e2453c", pants: "#3f6fb5", boots: "#f5c9a0", hat: "hair", hair: "#5a3b2a", build: "stout", skin: "#f5c9a0", moustache: "#5a3b2a" };

/** a pile of gold coins on a 400 x 260 canvas (n = 0.2 .. 1 size of the heap) */
export const fxGold = (p: Pen, n: number) => {
  const r = (k: number) => rnd(17, k);
  const H = 200 * n, W = 190 * Math.sqrt(n);
  p.poly([[200 - W, 250], [200 - W * 0.5, 250 - H * 0.7], [200, 250 - H], [200 + W * 0.5, 250 - H * 0.7], [200 + W, 250]], "#e0a92e", 7);
  for (let k = 0; k < 26 * n + 4; k++) {
    const x = 200 + (r(k) - 0.5) * 1.6 * W * (0.4 + 0.6 * r(k + 50)), y = 250 - H * (1 - Math.abs(x - 200) / W) * r(k + 90) * 0.95;
    p.ell(x, y - 8, 16, 9, r(k + 7) > 0.3 ? "#f6cf4a" : "#fff0a0", 3);
  }
};
/** soft vertical sun shaft (underwater) on a 128 x 512 canvas */
export const fxRay = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "rgba(220,250,255,0.55)"); gr.addColorStop(1, "rgba(220,250,255,0)");
  const gx = g.createLinearGradient(0, 0, 128, 0);
  g.fillStyle = gr; g.beginPath(); g.moveTo(34, 0); g.lineTo(94, 0); g.lineTo(128, 512); g.lineTo(0, 512); g.closePath(); g.fill();
  gx.addColorStop(0, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(0,0,0,0)");
};
/** a bubble on a 100 x 100 canvas */
export const fxBubble = (p: Pen) => { p.ell(50, 50, 40, 40, "#d6f3ff", 6); p.arc(40, 40, 18, 18, 190, 260, 7, "#ffffff"); };
/** the brass syringe on a 400 x 140 canvas */
export const fxSyringe = (p: Pen) => {
  p.poly(rrect(60, 40, 300, 100, 14), "#d9a441", 8);
  p.poly(rrect(20, 54, 64, 86, 6), "#b8862e", 7);
  p.poly([[300, 58], [370, 66], [370, 74], [300, 82]], "#c7943a", 7);
  for (const x of [120, 170, 220]) p.stroke([[x, 44], [x, 70]], 5);
  p.stroke([[90, 52], [270, 52]], 6, "#f6dc8c");
};
/** a pirate flag (black, white skull + crossed bones) on a 512 x 320 canvas; ensign = navy red ensign */
export const flagPirate = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  g.fillStyle = "#17151b"; g.fillRect(0, 0, 512, 320);
  p.ol = 0;
  for (const s of [-1, 1]) p.band([[256 - 110, 160 - s * 80 + 60], [256 + 110, 160 + s * 80 + 60]], "#f4efe6", 24, 0, "round");
  p.ell(256, 140, 70, 66, "#f4efe6", 0);
  p.poly(rrect(222, 170, 290, 214, 10), "#f4efe6", 0);
  for (const s of [-1, 1]) p.ell(256 + s * 26, 140, 17, 19, "#17151b", 0);
  p.poly([[256, 160], [248, 180], [264, 180]], "#17151b", 0);
};
export const flagEnsign = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#b8282e"; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "#f4efe6"; g.fillRect(0, 0, 220, 140);
  g.fillStyle = "#c8202a"; g.fillRect(0, 50, 220, 40); g.fillRect(90, 0, 40, 140);
};


// ---------------- the Hawthorne cast (our own characters) ----------------
const HAIRS = ["#5a3b2a", "#2e2420", "#a8642e", "#3a2a20", "#7a4a2a"];
/** 1920s assembly-line women: bobbed hair, blouses */
export const WOMAN = (v = 0): Outfit => ({ jacket: ["#f2ede0", "#9fc3e0", "#e8b4a0", "#c8d8a8", "#e6c86e"][v % 5], pants: "#6a5a7a", boots: "#4a3426",
  dress: ["#6a5a7a", "#3f6fb5", "#8c3b4a", "#5d7a3a", "#4a4f6a"][v % 5], hat: "hair", hair: HAIRS[(v * 2) % 5], skin: SK[(v * 3) % 4], buttons: "#f6efe0" });
/** factory men: flat caps, waistcoats */
export const MAN = (v = 0): Outfit => ({ jacket: ["#5a5f6a", "#6a5040", "#4a5a4a", "#7a6a5a"][v % 4], pants: "#3b3f52", boots: "#4a3426",
  hat: "cap", cap: ["#6a6458", "#4a4a52", "#7a5a3a"][v % 3], skin: SK[(v + 1) % 4], moustache: v % 3 === 1 ? "#4a3020" : undefined });
export const SCIENTIST: Outfit = { jacket: "#f4f1ea", pants: "#4a4f5a", boots: INK, hat: "hair", hair: "#6a4a2a", glasses: true, moustache: "#6a4a2a",
  buttons: "#c9ccd2", skin: "#ffe2c2" };
/** the inventor on the committee: white hair, dark suit, bow tie (our own cartoon, not a likeness) */
export const INVENTOR: Outfit = { jacket: "#2e2a36", pants: "#2e2a36", boots: INK, hat: "hair", hair: "#ece8e0", bowtie: "#1d1a22", build: "stout",
  skin: "#f5c9a0", buttons: "#3d3846" };
export const SALESMAN = (v = 0): Outfit => ({ jacket: ["#c9b37a", "#8a6a9a"][v % 2], stripes: ["#a8925a", "#6e5480"][v % 2], pants: "#3b3f52", boots: "#4a3426",
  hat: "boater", band: ["#8c3b4a", "#2f4f7a"][v % 2], moustache: "#4a3020", skin: SK[v % 2], bowtie: ["#c0353a", "#2f6a43"][v % 2] });
export const PIANOKID: Outfit = { jacket: "#3f6fb5", stripes: "#f2c23c", pants: "#4a3a2a", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a", build: "kid" };
export const MUM: Outfit = { jacket: "#c0506a", dress: "#c0506a", pants: "#c0506a", boots: "#5a3b2a", hat: "hair", hair: "#7a4a2a", skin: "#f5c9a0", buttons: "#f6efe0" };
export const ECON = (v = 0): Outfit => ({ jacket: ["#4f7a9a", "#9a4f4f"][v % 2], pants: ["#3b3f52", "#5a4a3a"][v % 2], boots: "#4a3426", hat: "hair",
  hair: ["#2e2420", "#8a8a8a"][v % 2], glasses: v % 2 === 1, skin: SK[(v * 2 + 1) % 4] });
export const SUBJECT: Outfit = { jacket: "#e8a03c", pants: "#3f6fb5", boots: "#f4f1ea", hat: "hair", hair: "#2e2420", skin: SK[3] };

/** a wooden tray of telephone parts (relay coils) on a 400 x 300 canvas; n = 0 .. 1 how full */
export const fxParts = (p: Pen, n: number) => {
  const k = Math.round(2 + 16 * clamp(n, 0, 1));
  let i = 0;
  for (let row = 0; i < k; row++) {
    const per = Math.max(1, 6 - row);
    for (let c = 0; c < per && i < k; c++, i++) {
      const x = 200 + (c - (per - 1) / 2) * 52 + (row % 2) * 4, y = 236 - row * 34;
      p.poly(rrect(x - 22, y - 30, x + 22, y + 2, 6), "#2e2a36", 6);
      p.poly(rrect(x - 16, y - 24, x + 16, y - 6, 3), i % 3 ? "#c8743a" : "#d89a4a", 3);
      p.stroke([[x - 12, y - 15], [x + 12, y - 15]], 2.5, "#8a4a22");
    }
  }
  p.poly([[60, 240], [340, 240], [326, 288], [74, 288]], "#9a6a3a", 7);
  p.stroke([[80, 262], [320, 262]], 3, "#7a4a2a");
};
/** flying glass shards on a 500 x 500 canvas; t 0..1 */
export const fxShards = (p: Pen, t: number) => {
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + rnd(5, k), r = 40 + 200 * t * (0.7 + 0.5 * rnd(6, k)), x = 250 + Math.cos(a) * r, y = 250 + Math.sin(a) * r + 120 * t * t;
    const s = 22 * (1 - 0.6 * t);
    p.poly(rotPts([[x, y - s], [x + s * 0.6, y + s * 0.5], [x - s * 0.5, y + s * 0.3]], a * 3 + t * 6, x, y), k % 3 ? "#e6f6ff" : "#fff4c4", 4);
  }
};
/** a round moon with soft craters on a 256 x 256 canvas */
export const fxMoon = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 60, 128, 128, 128);
  gr.addColorStop(0, "rgba(220,230,255,0.5)"); gr.addColorStop(1, "rgba(220,230,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  p.ell(128, 128, 70, 70, "#f4f2e6", 0);
  for (const [x, y, r] of [[105, 110, 14], [150, 140, 10], [130, 165, 8], [158, 100, 7]]) p.ell(x, y, r, r, "#dcd8c6", 0);
};

// ---------------- "The Man Who Wore The Juice" cast (our own cartoons, not likenesses) ----------------
/** Wheeler: big guy, purple 90s windbreaker, red ball cap, jeans, white sneakers */
export const WHEELER: Outfit = { jacket: "#6a4fb5", pants: "#3a5a8a", boots: "#f4f1ea", hat: "cap", cap: "#d23a3a", build: "stout", skin: SK[3], buttons: "#e8e2f4" };
export const TELLER: Outfit = { jacket: "#f2ede0", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#a8642e", skin: SK[1], tie: "#2f4f7a" };
export const DETECTIVE: Outfit = { jacket: "#8a6a44", pants: "#5a4a3a", boots: INK, hat: "hair", hair: "#3a2a20", moustache: "#3a2a20", skin: SK[2], tie: "#8c3b4a", build: "stout" };
export const COP: Outfit = { jacket: "#26355e", pants: "#26355e", boots: INK, hat: "cap", cap: "#1d2848", skin: SK[0], buttons: "#e8c45a" };
export const DUNNING: Outfit = { jacket: "#9a7448", pants: "#4a4038", boots: "#4a3426", hat: "hair", hair: "#9a8a78", glasses: true, skin: SKIN, tie: "#2f4f7a" };
export const KRUGER: Outfit = { jacket: "#3f7a5a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2e2420", skin: SK[2], tie: "#c9b37a" };
export const SINGER: Outfit = { jacket: "#f2c8a6", pants: "#f2c8a6", boots: "#f2c8a6", hat: "showercap", skin: "#ffdcbc", bare: true };
export const VIEWER_M: Outfit = { jacket: "#f2ede0", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#5a3b2a", skin: SK[1], bare: true };
export const VIEWER_W: Outfit = { jacket: "#e88aa8", pants: "#c0506a", boots: "#f4f1ea", hat: "hair", hair: "#2e2420", skin: SK[3], bare: true };
export const CUSTOMER = (v = 0): Outfit => ({ jacket: ["#3f8a8a", "#c06a3a", "#5a6aa0", "#8a5a8a"][v % 4], pants: ["#3b3f52", "#5a4a3a"][v % 2], boots: "#4a3426",
  hat: "hair", hair: HAIRS[(v * 3) % 5], skin: SK[(v * 3 + 1) % 4], bare: v % 2 === 1 });
export const STUDENT = (v = 0): Outfit => ({ jacket: ["#d8503c", "#3f6fb5", "#e8a03c", "#5d9a5a", "#8a6a9a", "#2fa0a8", "#f2ede0"][v % 7], pants: "#3a4a6a",
  boots: "#f4f1ea", hat: v % 5 === 3 ? "cap" : "hair", cap: "#3f6fb5", hair: HAIRS[(v * 2 + 1) % 5], skin: SK[(v * 5 + 2) % 4], bare: true });

/** a CRT picture on a 640 x 480 canvas: Wheeler grinning on a blue news / grey tape frame, scanlines */
export const fxTV = (p: Pen, tape: boolean) => {
  const g = p.g;
  g.fillStyle = tape ? "#4a5a6a" : "#2f5fae"; g.fillRect(0, 0, 640, 480);
  if (!tape) { g.fillStyle = "#4a7fd0"; g.fillRect(0, 0, 640, 300); }
  else { g.fillStyle = "#7a8a7a"; g.fillRect(0, 300, 640, 180); }
  g.save(); g.translate(320 - 300 * 1.1, 600 - 600 * 1.1); g.scale(1.1, 1.1);
  bodyFront(new Pen(g), WHEELER, { mode: "stand", expr: "grin", seed: 4, light: rad(-120) });
  g.restore();
  if (!tape) { g.fillStyle = "#d23a3a"; g.fillRect(0, 392, 640, 56); g.fillStyle = "#f4f1ea"; g.fillRect(22, 404, 170, 32); g.fillRect(212, 412, 300, 16); }
  else { g.fillStyle = "#f4f1ea"; for (let k = 0; k < 6; k++) g.fillRect(440 + k * 28, 28, 16, 26); g.fillStyle = "#d8303a"; g.beginPath(); g.arc(40, 42, 14, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "rgba(0,0,0,0.13)"; for (let y = 0; y < 480; y += 6) g.fillRect(0, y, 640, 2);
  const vg = g.createRadialGradient(320, 240, 170, 320, 240, 420); vg.addColorStop(0, "rgba(255,255,255,0.04)"); vg.addColorStop(1, "rgba(0,0,30,0.45)");
  g.fillStyle = vg; g.fillRect(0, 0, 640, 480);
};
/** juice drops / tears on a 200 x 300 canvas: t 0..1 falling */
export const fxDrops = (p: Pen, t: number, col = "#fff1a0") => {
  for (let k = 0; k < 3; k++) {
    const u2 = (t + k / 3) % 1, x = 60 + k * 40, y = 30 + 240 * u2 * u2;
    p.poly([[x, y - 22], [x + 12, y + 2], [x, y + 14], [x - 12, y + 2]], col, 5);
  }
};
/** a sour, off-key note on a 260 x 300 canvas: bent stem, jagged flag */
export const fxSour = (p: Pen, kind: number) => {
  const col = ["#9ab83a", "#c08a3a", "#8a6ac0"][kind % 3];
  p.ell(80, 230, 50, 36, col, 9, 0, 360, -30);
  p.stroke([[122, 222], [140, 160], [112, 110], [138, 50]], 14);
  p.poly([[138, 50], [200, 70], [176, 92], [214, 116], [150, 104]], col, 8);
  p.stroke([[30, 40], [60, 70], [44, 90]], 8); p.stroke([[220, 200], [244, 230]], 8);
};
/** a soft red / blue police-light halo on a 256 x 256 canvas */
export const fxSiren = (p: Pen, red: boolean) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, red ? "rgba(255,70,70,0.95)" : "rgba(70,130,255,0.95)"); gr.addColorStop(0.35, red ? "rgba(255,70,70,0.35)" : "rgba(70,130,255,0.35)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
/** a red pennant planted on the bar top, 300 x 400 canvas */
export const fxFlag = (p: Pen, wave: number) => {
  p.band([[60, 390], [60, 30]], "#8a5a34", 12, 5, "round");
  const top: P2[] = [], bot: P2[] = [];
  for (let i = 0; i <= 8; i++) { top.push([60 + i * 26, 40 + 14 * Math.sin(i * 0.8 + wave * 6)]); bot.push([60 + i * 26, 170 + 14 * Math.sin(i * 0.8 + wave * 6)]); }
  p.poly([...top, ...bot.reverse()], "#d8303a", 8);
  p.stroke(top.map(([x, y]) => [x, y + 65] as P2), 22, "#fbf7ec");
};
/** sparkles circling (the "invisible" daydream) on a 300 x 300 canvas */
export const fxSparkle = (p: Pen, t: number) => {
  for (let k = 0; k < 5; k++) {
    const v = (t + k * 0.2) % 1, a = rad(k * 72 + t * 90), r = 60 + 60 * v, x = 150 + r * Math.cos(a), y = 150 + r * Math.sin(a), s = 16 * (1 - v) + 2;
    p.poly([[x, y - s * 2], [x + s * 0.6, y - s * 0.6], [x + s * 2, y], [x + s * 0.6, y + s * 0.6], [x, y + s * 2], [x - s * 0.6, y + s * 0.6], [x - s * 2, y], [x - s * 0.6, y - s * 0.6]], "#fff6c0", 4);
  }
};
/** shower water: streaks falling from the head, 300 x 600 canvas, t phase */
export const fxWater = (p: Pen, t: number) => {
  for (let k = 0; k < 9; k++) {
    const x = 40 + k * 28 + 6 * Math.sin(k * 2.3), y0 = ((t * 2 + k * 0.37) % 1) * 600 - 120;
    p.stroke([[x, y0], [x + 4, y0 + 90]], 6, "rgba(200,235,255,0.85)");
  }
};

// ---------------- the dancing plague (Strasbourg, 1518) ----------------
const DRESSES = ["#c8553d", "#4f7a9a", "#7a8a4a", "#b5853a", "#8a5a7a", "#5a7a6a", "#a8643a"];
const BODICE = ["#f0e2c0", "#e8d8b0", "#f2e6cc", "#e2cfa6"];
const TUNICS = ["#6a7a4a", "#8a5a3a", "#4f6a8a", "#9a4a3a", "#7a6a4a", "#5a6a5a", "#a8783a"];
const CAPS = ["#4a3a2a", "#8c2f3a", "#2f4f6a", "#5a5a3a", "#3a2a2a"];
export const TROFFEA: Outfit = { jacket: "#f0e2c0", dress: "#c8553d", pants: "#5a3b2a", boots: "#5a3b2a", hat: "coif", skin: "#ffe2c2" };
export const TROFFEA_RED: Outfit = { ...TROFFEA, boots: "#d8323a" };
export const HUSBAND: Outfit = { jacket: "#6a7a4a", pants: "#5a4a3a", boots: "#4a3426", hat: "beret", cap: "#4a3a2a", moustache: "#6a4a2a", skin: "#f5c9a0" };
export const BAKER: Outfit = { jacket: "#f2ede0", pants: "#7a6a5a", boots: "#4a3426", hat: "beret", cap: "#f4f1ea", build: "stout", skin: "#ffe2c2", moustache: "#a8642e" };
export const SMITH: Outfit = { jacket: "#6a4a32", pants: "#3a3a40", boots: INK, hat: "hair", hair: "#2e2420", moustache: "#2e2420", build: "stout", skin: "#ecd0b6", bare: true };
export const DOCTOR = (v = 0): Outfit => ({ jacket: "#2e2a3a", dress: ["#2e2a3a", "#3a2a3a", "#2a2e3a", "#3a3030"][v % 4], pants: "#2e2a36", boots: INK, hat: "beret",
  cap: ["#8c2f3a", "#2e2a36", "#5a2a4a", "#8c2f3a"][v % 4], beard: v % 2 ? "#e8e4dc" : undefined, moustache: v % 2 ? undefined : "#cfc8bc", build: "stout", skin: SKINS[v % 3] });
export const COUNCIL = (v = 0): Outfit => ({ jacket: "#6a2a3a", dress: ["#6a2a3a", "#2f3f6a", "#4a3a2a"][v % 3], pants: "#2e2a36", boots: INK, hat: "beret", cap: "#1d1a22",
  buttons: "#e8c45a", build: "stout", moustache: v % 2 ? "#6a4a2a" : undefined, beard: v === 2 ? "#8a8070" : undefined, skin: SKINS[(v + 1) % 3] });
export const MUSICIAN = (v = 0): Outfit => ({ jacket: ["#e8c45a", "#4f7a9a", "#b5303a"][v % 3], stripes: ["#b5303a", "#e8c45a", "#2f4f6a"][v % 3], pants: ["#2f4f6a", "#b5303a", "#4a3a2a"][v % 3],
  boots: "#4a3426", hat: "cap", cap: ["#2f6a43", "#b5303a", "#e8c45a"][v % 3], skin: SKINS[v % 4] });
export const STRONGMAN = (v = 0): Outfit => ({ jacket: ["#8a5a3a", "#5a4a3a"][v % 2], pants: "#3a3a40", boots: INK, hat: "hair", hair: ["#3a2a20", "#7a4a2a"][v % 2], moustache: "#3a2a20",
  build: "stout", bare: true, skin: SKINS[(v + 1) % 4] });
export const KIDM: Outfit = { jacket: "#6a8ac0", pants: "#5a4a3a", boots: "#4a3426", hat: "hair", hair: "#a8642e", build: "kid" };
export const MOTHER: Outfit = { jacket: "#efe2c6", dress: "#4f7a9a", pants: "#5a3b2a", boots: "#4a3426", hat: "coif", skin: "#f5c9a0" };
export const SICK: Outfit = { jacket: "#9a9a8a", pants: "#6a6a60", boots: "#4a3426", hat: "hair", hair: "#8a8478", skin: "#e6d8bc", moustache: "#8a8478" };
export const PRIEST: Outfit = { jacket: "#b5303a", dress: "#f3eee2", pants: "#2e2a36", boots: INK, hat: "hair", hair: "#cfc8bc", skin: "#ffe2c2", buttons: "#e8c45a" };
export const STATUE: Outfit = { jacket: "#b9b2a6", dress: "#aea79b", pants: "#b9b2a6", boots: "#a59e92", hat: "hair", hair: "#a39c90", skin: "#cbc4b8" };
export const CRIER: Outfit = { jacket: "#2f4f7a", stripes: "#e8c45a", pants: "#e8c45a", boots: INK, hat: "beret", cap: "#2f4f7a", skin: "#f5c9a0", moustache: "#5a3b2a" };
/** townsfolk of 1518: women in a dress and linen coif, men in a tunic and hose with a flat cap */
export const FOLK = (v: number): Outfit => v % 2
  ? { jacket: BODICE[v % 4], dress: DRESSES[(v >> 1) % 7], pants: "#5a3b2a", boots: "#4a3426", hat: "coif", skin: SKINS[(v >> 2) % 4] }
  : { jacket: TUNICS[(v >> 1) % 7], pants: ["#5a4a3a", "#3b3f52", "#6a5a40", "#8a3a3a"][(v >> 2) % 4], boots: "#4a3426", hat: (v >> 1) % 3 ? "beret" : "hair",
      cap: CAPS[(v >> 2) % 5], hair: ["#5a3b2a", "#2e2420", "#a8642e"][(v >> 3) % 3], skin: SKINS[(v >> 1) % 4], moustache: (v >> 3) % 3 === 1 ? "#5a3b2a" : undefined };

// ---------------- "The Experiment That Fooled Doctors" (Rosenhan, 1973): our own cartoon cast, not likenesses ----------------
/** the psychologist: tan corduroy jacket, rust tie, dark curly hair */
export const ROSEN: Outfit = { jacket: "#a07a4a", pants: "#5a4a3a", boots: "#4a3426", hat: "hair", hair: "#2e2420", skin: "#f5c9a0", tie: "#c0603a" };
/** the same man in ward pyjamas */
export const ROSEN_PJ: Outfit = { jacket: "#a8c8e0", stripes: "#f2f4f8", pants: "#a8c8e0", boots: "#f4f1ea", hat: "hair", hair: "#2e2420", skin: "#f5c9a0", bare: true };
/** the seven friends in 1970s clothes (mustard, rust, teal, brown, olive) */
export const PSEUDO = (v = 0): Outfit => v % 2
  ? { jacket: ["#e0a53a", "#3f8a8a", "#c0603a", "#8a6a9a"][(v >> 1) % 4], dress: ["#6a4a2a", "#e0a53a", "#3f5a8a", "#7a8a3a"][(v >> 1) % 4], pants: "#5a4a3a",
      boots: "#4a3426", hat: "hair", hair: ["#a8642e", "#2e2420", "#e0c070"][v % 3], skin: SK[(v * 3) % 4], buttons: "#f6efe0" }
  : { jacket: ["#7a5a3a", "#5d7a3a", "#c06a3a", "#3f6f9a"][(v >> 1) % 4], pants: ["#3b3f52", "#6a5a40", "#4a3a2a"][v % 3], boots: "#4a3426",
      hat: "hair", hair: ["#3a2a20", "#7a4a2a", "#2e2420"][v % 3], skin: SK[(v + 1) % 4], moustache: v === 2 ? "#3a2a20" : undefined, tie: v === 4 ? "#e0a53a" : undefined };
/** admitting psychiatrist: white coat, grey hair, glasses */
export const PSYCH = (v = 0): Outfit => ({ jacket: "#f4f1ea", pants: ["#4a4f5a", "#5a4a3a", "#3b3f52"][v % 3], boots: INK, hat: "hair", hair: ["#9a948a", "#3a2a20", "#cfc8bc"][v % 3],
  glasses: v % 2 === 0, moustache: v === 1 ? "#3a2a20" : undefined, tie: ["#2f4f7a", "#8c2f3a", "#3f6a4a"][v % 3], buttons: "#c9ccd2", skin: SK[(v * 2) % 4], build: v === 2 ? "stout" : "adult" });
/** ward nurse: white dress */
export const NURSE = (v = 0): Outfit => ({ jacket: "#f4f1ea", dress: "#f4f1ea", pants: "#f4f1ea", boots: "#f4f1ea", hat: "hair", hair: ["#a8642e", "#2e2420", "#e0c070"][v % 3],
  skin: SK[(v * 3 + 1) % 4], buttons: "#c9ccd2" });
/** real patients: mint gowns */
export const GOWN = (v = 0): Outfit => ({ jacket: ["#a8c8b0", "#b8c0d8", "#c8c0a8"][v % 3], pants: ["#a8c8b0", "#b8c0d8", "#c8c0a8"][v % 3], boots: "#f4f1ea", hat: "hair",
  hair: ["#5a3b2a", "#cfc8bc", "#2e2420", "#a8642e"][v % 4], skin: SK[(v + 2) % 4], bare: true, moustache: v % 4 === 1 ? "#9a948a" : undefined, build: v % 3 === 2 ? "stout" : "adult" });
/** the furious hospital chief: dark suit, grey moustache */
export const CHIEF: Outfit = { jacket: "#3a3f52", pants: "#3a3f52", boots: INK, hat: "hair", hair: "#cfc8bc", glasses: true, moustache: "#cfc8bc", tie: "#a8262e", buttons: "#c9ccd2", build: "stout", skin: "#f5c9a0" };
/** the teacher and the "troublemaker" */
export const TEACHER: Outfit = { jacket: "#8a5a7a", dress: "#5a4a6a", pants: "#5a4a6a", boots: "#4a3426", hat: "hair", hair: "#6a4a2a", glasses: true, skin: "#ffe2c2", buttons: "#f6efe0" };
export const TROUBLE: Outfit = { jacket: "#e8503c", pants: "#3a4a6a", boots: "#f4f1ea", hat: "cap", cap: "#2f6fb5", build: "kid", skin: "#f5c9a0" };

/** a little heap of pills (white, blue, pink capsules) on a 400 x 300 canvas; n = 0..1 how big the heap is */
export const fxPills = (p: Pen, n: number) => {
  const cols = ["#f8f6f0", "#7ab0e8", "#f2a0b8", "#f2d060"], R = Math.max(1, Math.round(1 + 8 * n));
  let i = 0;
  for (let r = 0; r < R; r++) for (let k = 0; k < R - r; k++, i++) {
    const x = 200 + (k - (R - r - 1) / 2) * 38 + 8 * Math.sin(i * 7.1), y = 270 - r * 24 - 5 * Math.cos(i * 3.3), a = (i * 47) % 180;
    p.ell(x, y, 18, 9, cols[i % 4], 4, 0, 360, a);
    p.ell(x + 7 * Math.cos(rad(a)), y + 7 * Math.sin(rad(a)), 8, 7, "#f8f6f0", 0);
  }
};
/** tally marks scratched on the wall, n marks, on a 600 x 240 canvas */
export const fxTally = (p: Pen, n: number) => {
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / 5), k = i % 5, x0 = 40 + (g % 4) * 140, y0 = 30 + Math.floor(g / 4) * 110;
    if (k < 4) p.stroke([[x0 + k * 22, y0 + 6 * Math.sin(i)], [x0 + k * 22 + 4, y0 + 80]], 9, "#3a3040");
    else p.stroke([[x0 - 12, y0 + 70], [x0 + 82, y0 + 12]], 9, "#3a3040");
  }
};
/** a blank manila luggage tag on a string, 300 x 420 canvas */
export const fxTag = (p: Pen) => {
  p.stroke([[150, 0], [150, 90]], 6, "#8a6a4a");
  p.poly([[70, 140], [110, 95], [190, 95], [230, 140], [230, 400], [70, 400]], "#e8c88a", 9);
  p.ell(150, 132, 16, 16, "#f6efe0", 6);
  for (let k = 0; k < 4; k++) p.stroke([[100, 210 + k * 46], [200 - (k % 2) * 30, 210 + k * 46]], 7, "rgba(90,60,40,0.35)");
};
/** water swirling down a toilet bowl, 400 x 300 canvas, phase t */
export const fxSwirl = (p: Pen, t: number) => {
  p.ell(200, 150, 180, 110, "#9fd4f0", 8);
  for (let k = 0; k < 4; k++) {
    const pts: P2[] = [];
    for (let i = 0; i < 30; i++) { const a = rad(i * 18 + t * 720 + k * 90), r = 160 * (1 - i / 32); pts.push([200 + r * Math.cos(a), 150 + 0.6 * r * Math.sin(a)]); }
    p.stroke(pts, 7, k % 2 ? "#ffffff" : "#5ab0e0");
  }
  p.ell(200, 150, 26, 16, "#3a7ab0", 0);
};

// ---------------- gorilla short cast ----------------
/** the person in the gorilla suit: fur suit, tan face mask, chest patch */
export const GORILLA: Outfit = { jacket: "#4a4352", pants: "#4a4352", boots: "#2a2430", skin: "#4a4352", gorilla: true, bare: true, build: "stout" };
/** basketball players: team in white / team in black */
export const PLAYER = (v: number, white: boolean): Outfit => ({ jacket: white ? "#f6f3ec" : "#2c2a33", pants: white ? "#3f6fb5" : "#5a5f6a", boots: "#f4f1ea",
  hat: "hair", hair: HAIRS[(v * 3 + (white ? 0 : 1)) % 5], skin: SK[(v * 5 + (white ? 1 : 2)) % 4], bare: true });
/** the two psychologists (our own cartoon, not likenesses) */
export const PSYA: Outfit = { jacket: "#4f6a8a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#3a2a20", glasses: true, skin: SK[1], bare: true };
export const PSYB: Outfit = { jacket: "#8a6a44", pants: "#4a4038", boots: "#4a3426", hat: "hair", hair: "#7a5a3a", skin: SK[0], moustache: "#7a5a3a", bare: true };
/** the volunteer watching the tape */
export const VOL: Outfit = { jacket: "#e8a03c", pants: "#3a4a6a", boots: "#f4f1ea", hat: "hair", hair: "#2e2420", skin: SK[3], bare: true };
/** radiologists, 2013: white coats over shirts and ties */
export const RAD = (v: number): Outfit => ({ jacket: "#f6f4ee", pants: ["#3b3f52", "#4a5a6a", "#5a4a3a"][v % 3], boots: INK, hat: "hair", hair: HAIRS[(v * 2 + 3) % 5],
  skin: SK[(v * 3 + 1) % 4], tie: ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#c8963a"][v % 4], glasses: v % 3 === 0 });
/** an orange basketball, 200 x 200 canvas */
export const fxBall = (p: Pen) => {
  p.ell(100, 100, 86, 86, "#e8782c", 9);
  p.ell(80, 74, 34, 24, "#f5a066", 0, 0, 360, -30);
  p.ell(100, 100, 86, 86, null, 9);
  p.stroke([[100, 14], [100, 186]], 6, "#4a2418"); p.stroke([[14, 100], [186, 100]], 6, "#4a2418");
  p.arc(100, 100, 60, 86, -90, 90, 6, "#4a2418"); p.arc(100, 100, 60, 86, 90, 270, 6, "#4a2418");
};
/** gym wall clock, 256 x 256 canvas: sec = seconds hand position */
export const fxClock = (p: Pen, sec: number) => {
  p.ell(128, 128, 116, 116, "#fbf8ee", 12);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; p.stroke([[128 + 86 * Math.cos(a), 128 + 86 * Math.sin(a)], [128 + 100 * Math.cos(a), 128 + 100 * Math.sin(a)]], k % 3 ? 5 : 10); }
  p.stroke([[128, 128], [128 + 52 * Math.cos(rad(-60)), 128 + 52 * Math.sin(rad(-60))]], 12);
  p.stroke([[128, 128], [128 + 80 * Math.cos(rad(150)), 128 + 80 * Math.sin(rad(150))]], 8);
  const a = rad(-90 + sec * 6);
  p.stroke([[128 - 20 * Math.cos(a), 128 - 20 * Math.sin(a)], [128 + 94 * Math.cos(a), 128 + 94 * Math.sin(a)]], 4, "#d8303a");
  p.ell(128, 128, 9, 9, "#d8303a", 3);
};
/** lung CT slice on a reading-room monitor, 600 x 600 canvas. gor 0..1 = the gorilla fading in (top right), eye = the
 *  eye-tracker gaze dot in canvas units (or null), ring = a yellow circle around the gorilla */
export const fxScan = (p: Pen, gor: number, eye: [number, number] | null, ring = 0) => {
  const g = p.g;
  g.fillStyle = "#06080c"; g.fillRect(0, 0, 600, 600);
  const body = g.createRadialGradient(300, 310, 60, 300, 310, 270); body.addColorStop(0, "#8a8e96"); body.addColorStop(1, "#4a4e56");
  g.fillStyle = body; g.beginPath(); g.ellipse(300, 310, 262, 214, 0, 0, Math.PI * 2); g.fill();
  for (const s of [-1, 1]) {
    g.fillStyle = "#171a20"; g.beginPath(); g.ellipse(300 + s * 112, 300, 92, 150, s * 0.12, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(170,175,185,0.22)"; g.lineWidth = 3;
    for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(300 + s * 40, 300); g.quadraticCurveTo(300 + s * (70 + k * 8), 230 + k * 22, 300 + s * (110 + k * 9), 170 + k * 40); g.stroke(); }
  }
  g.fillStyle = "#d8d8dc"; g.beginPath(); g.ellipse(300, 430, 34, 30, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#b8b8c0"; g.beginPath(); g.ellipse(300, 318, 46, 56, 0, 0, Math.PI * 2); g.fill();
  for (const [x, y] of [[176, 250], [228, 380], [408, 342], [372, 214]]) { g.fillStyle = "#e6e6ea"; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill(); }
  if (gor > 0) {
    // a gorilla thumping its chest: broad shoulders, small low head with a crest, long bent arms, fists on the chest, short legs
    g.save(); g.globalAlpha = Math.min(1, gor); g.translate(420, 200); g.fillStyle = "#f2f2f4";
    // upright gorilla facing us: massive shoulders tapering to the hips, small crested head sunk between them, long thick
    // arms hanging outside the body to knuckle fists below the hips, short bowed legs; a darker face patch
    g.beginPath(); g.moveTo(-38, -24); g.quadraticCurveTo(0, -44, 38, -24); g.quadraticCurveTo(30, 14, 18, 26); g.lineTo(-18, 26); g.quadraticCurveTo(-30, 14, -38, -24); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(0, -40, 12, 13, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-6, -50); g.quadraticCurveTo(0, -60, 6, -50); g.fill();
    g.lineCap = "round"; g.strokeStyle = "#f2f2f4"; g.lineWidth = 14;
    for (const sd of [-1, 1]) {
      g.beginPath(); g.moveTo(sd * 34, -22); g.quadraticCurveTo(sd * 50, 4, sd * 44, 38); g.stroke();
      g.beginPath(); g.ellipse(sd * 44, 42, 9, 7, 0, 0, Math.PI * 2); g.fill();
      g.lineWidth = 13; g.beginPath(); g.moveTo(sd * 12, 22); g.quadraticCurveTo(sd * 20, 34, sd * 15, 48); g.stroke(); g.lineWidth = 14;
      g.beginPath(); g.ellipse(sd * 16, 50, 9, 5, 0, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = "#9a9aa4"; g.beginPath(); g.ellipse(0, -37, 7, 6, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  if (ring > 0) { g.strokeStyle = `rgba(255,220,80,${ring})`; g.lineWidth = 7; g.beginPath(); g.arc(420, 196, 62, 0, Math.PI * 2); g.stroke(); }
  if (eye) {
    const h = g.createRadialGradient(eye[0], eye[1], 0, eye[0], eye[1], 34); h.addColorStop(0, "rgba(255,60,60,0.9)"); h.addColorStop(1, "rgba(255,60,60,0)");
    g.fillStyle = h; g.beginPath(); g.arc(eye[0], eye[1], 34, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ff3a3a"; g.beginPath(); g.arc(eye[0], eye[1], 9, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "rgba(255,255,255,0.05)"; for (let y = 0; y < 600; y += 4) g.fillRect(0, y, 600, 1);
};
/** the tape on the lab TV, 640 x 480: wooden court, white + black players, the gorilla at gx (0..1; < 0 = absent) */
export const fxGame = (p: Pen, t: number, gx: number) => {
  const g = p.g;
  g.fillStyle = "#d9a86a"; g.fillRect(0, 0, 640, 480);
  g.fillStyle = "#cfc6b4"; g.fillRect(0, 0, 640, 200);
  g.fillStyle = "rgba(120,70,30,0.25)"; for (let x = 0; x < 640; x += 40) g.fillRect(x, 200, 3, 280);
  const fig = (x: number, y: number, c: string, s = 1) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = "#241726"; g.lineWidth = 4;
    g.beginPath(); g.ellipse(0, -70, 16, 18, 0, 0, Math.PI * 2); g.fillStyle = "#f5c9a0"; g.fill(); g.stroke();
    g.fillStyle = c; g.beginPath(); g.ellipse(0, -30, 18, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-8, -6); g.lineTo(-10, 20); g.moveTo(8, -6); g.lineTo(10, 20); g.stroke(); g.restore();
  };
  for (let k = 0; k < 6; k++) fig(70 + k * 100 + 14 * Math.sin(t * 3 + k), 330 + (k % 2) * 40, k % 2 ? "#f6f3ec" : "#2c2a33", 1.15);
  const u = (t * 0.9) % 1, bx = 120 + u * 400;
  g.fillStyle = "#e8782c"; g.beginPath(); g.arc(bx, 250 - 60 * Math.sin(u * Math.PI), 11, 0, Math.PI * 2); g.fill();
  if (gx >= 0) {
    g.save(); g.translate(40 + gx * 560, 360); g.fillStyle = "#3b3542"; g.strokeStyle = "#241726"; g.lineWidth = 4;
    g.beginPath(); g.ellipse(0, -36, 30, 36, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, -92, 20, 22, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = "#c2ad9a"; g.beginPath(); g.ellipse(0, -86, 12, 12, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 0; y < 480; y += 6) g.fillRect(0, y, 640, 2);
  const vg = g.createRadialGradient(320, 240, 170, 320, 240, 420); vg.addColorStop(0, "rgba(255,255,255,0.04)"); vg.addColorStop(1, "rgba(0,0,30,0.4)");
  g.fillStyle = vg; g.fillRect(0, 0, 640, 480);
};
/** confetti, 400 x 400 canvas, t 0..1 falling */
export const fxConfetti = (p: Pen, t: number) => {
  const cols = ["#f2c23c", "#d8503c", "#3f6fb5", "#5d9a5a", "#e86ea0", "#ffffff"];
  for (let k = 0; k < 40; k++) {
    const x = 200 + 180 * Math.sin(k * 12.9898), y = ((k * 37) % 400) * 0.5 + t * 260 - 40;
    if (y < 0 || y > 400) continue;
    p.ell(x + 10 * Math.sin(t * 6 + k), y, 9, 4, cols[k % 6], 0, 0, 360, k * 40 + t * 400);
  }
};
/** spotlight floor pool, 256 x 256: a soft warm-white disc (drawn additive-looking by being bright) */
export const fxPool = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,246,214,0.95)"); gr.addColorStop(0.7, "rgba(255,240,200,0.6)"); gr.addColorStop(1, "rgba(255,240,200,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};

// ---------------- prison short cast (our own cartoons, not likenesses) ----------------
const SMOCK = "#ebe5d2";
/** a prisoner: muslin smock with a number patch, nylon stocking cap, rubber sandals */
export const PRISONER = (v: number, num: string): Outfit => ({ jacket: SMOCK, dress: SMOCK, pants: SK[(v * 3 + 1) % 4], boots: "#c8b48a", hat: "cap", cap: "#3c3a44",
  skin: SK[(v * 3 + 1) % 4], num, bare: true });
/** prisoner 8612 */
export const KORPI: Outfit = { jacket: SMOCK, dress: SMOCK, pants: SK[0], boots: "#c8b48a", hat: "cap", cap: "#3c3a44", skin: SK[0], num: "8612", bare: true };
/** the same student before the arrest, 1971 */
export const KORPI_CIV: Outfit = { jacket: "#c8783a", pants: "#3a4a6a", boots: "#4a3426", hat: "hair", hair: "#2e2420", skin: SK[0], bare: true };
/** decades later: grey hair, glasses, cardigan */
export const KORPI_OLD: Outfit = { jacket: "#6a7a9a", pants: "#4a4038", boots: "#4a3426", hat: "hair", hair: "#d8d2c8", glasses: true, moustache: "#d8d2c8", skin: SK[0], buttons: "#e8e0cc" };
/** guards: khaki shirts, mirrored sunglasses */
export const GUARD = (v: number, shades = true): Outfit => ({ jacket: "#bfa874", pants: "#7d6c4a", boots: INK, hat: "hair", hair: HAIRS[(v * 2 + 1) % 5], skin: SK[(v * 2) % 4],
  shades, buttons: "#6a5a3a" });
export const COWBOY: Outfit = { ...GUARD(0), hat: "cowboy", cap: "#9a6a3a" };
export const VILLAIN: Outfit = { ...GUARD(0), moustache: "#2e2420" };
export const ZIMBARDO: Outfit = { jacket: "#3a3f52", pants: "#3a3f52", boots: INK, hat: "hair", hair: "#2a2020", moustache: "#2a2020", skin: SK[1], tie: "#8a2a2a", buttons: "#c9ccd2" };
export const JOURNALIST: Outfit = { jacket: "#3f7a8a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#7a5a3a", skin: SK[0], bare: true };

/** a spinning coin, 200 x 200: ang = spin angle (edge-on at pi/2) */
export const fxCoin = (p: Pen, ang: number) => {
  const k = Math.max(0.08, Math.abs(Math.cos(ang)));
  p.ell(100, 100, 80 * k, 80, "#e8c45a", 8);
  if (k > 0.3) { p.ell(100, 100, 58 * k, 58, null, 5); p.ell(100 - 22 * k, 76, 16 * k, 10, "#fbe6a0", 0); }
  else p.stroke([[100, 24], [100, 176]], 6, "#c9a23a");
};
/** fluttering dollar bills, 400 x 400, t 0..1 */
export const fxMoney = (p: Pen, t: number) => {
  for (let k = 0; k < 11; k++) {
    const x = 200 + 170 * Math.sin(k * 7.13 + 1), y = ((k * 53) % 300) - 40 + t * 300 + 14 * Math.sin(t * 9 + k);
    if (y < 20 || y > 380) continue;
    const a = 0.6 * Math.sin(t * 7 + k * 1.3) + k, c = Math.cos(a), s = Math.sin(a), sq = 0.45 + 0.55 * Math.abs(Math.sin(t * 5 + k));
    const R = (px: number, py: number): [number, number] => [x + px * c - py * s * sq, y + px * s + py * c * sq];
    p.poly([R(-46, -22), R(46, -22), R(46, 22), R(-46, 22)], "#8fd08a", 4);
    p.poly([R(-38, -15), R(38, -15), R(38, 15), R(-38, 15)], null, 2.5);
    const [ox, oy] = R(0, 0); p.ell(ox, oy, 11, 11 * sq, "#5aa05a", 2.5);
  }
};
/** a newspaper, 500 x 360: masthead and headline as bars (no words), a cartoon of a guard in sunglasses behind bars */
export const fxNews = (p: Pen, v = 0) => {
  const g = p.g;
  g.fillStyle = "#f4efe0"; g.fillRect(0, 0, 500, 360);
  g.fillStyle = "#2a2628"; g.fillRect(24, 22, 452, 34);
  g.fillStyle = "#f4efe0"; for (let k = 0; k < 9; k++) g.fillRect(44 + k * 48, 32, 30, 14);
  g.fillStyle = "#2a2628"; g.fillRect(24, 64, 452, 4);
  g.fillRect(24, 78, v ? 360 : 420, 26); g.fillRect(24, 110, v ? 300 : 250, 26);
  g.fillStyle = "#cfc8b4"; g.fillRect(24, 148, 220, 180);
  g.strokeStyle = "#2a2628"; g.lineWidth = 4; g.strokeRect(24, 148, 220, 180);
  // the cartoon: a guard's head with mirrored glasses, bars over it
  g.fillStyle = "#e8c8a8"; g.beginPath(); g.ellipse(134, 236, 54, 62, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#4e5c78"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(134 + s * 24, 226, 20, 14, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.beginPath(); g.moveTo(108, 270); g.lineTo(160, 270); g.stroke();
  g.fillStyle = "#3a3640"; for (let x = 40; x < 240; x += 30) g.fillRect(x, 148, 9, 180);
  g.fillStyle = "rgba(42,38,40,0.55)";
  for (let k = 0; k < 13; k++) { g.fillRect(262, 152 + k * 14, 214 - (k % 4 === 3 ? 60 : 0), 6); }
  for (let k = 0; k < 2; k++) g.fillRect(24 + k * 0, 336, 452, 0);
};
/** a monster's shadow on a wall, 400 x 600, k 0..1 = how monstrous (horns + claws grow) */
export const fxMonster = (p: Pen, k: number) => {
  const g = p.g;
  g.fillStyle = "rgba(30,14,44,0.78)";
  g.beginPath(); g.ellipse(200, 360, 120 + 40 * k, 200, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(200, 150, 70 + 14 * k, 78, 0, 0, Math.PI * 2); g.fill();
  if (k > 0) for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(200 + s * 40, 100); g.quadraticCurveTo(200 + s * (90 + 50 * k), 50, 200 + s * (100 + 60 * k), 90 - 120 * k); g.lineTo(200 + s * 60, 120); g.fill();
    for (let c = 0; c < 3; c++) { g.beginPath(); g.moveTo(200 + s * (130 + 40 * k), 380 + c * 26); g.lineTo(200 + s * (130 + 40 * k + 50 * k), 360 + c * 26); g.lineTo(200 + s * (130 + 40 * k), 400 + c * 26); g.fill(); }
  }
  if (k > 0.5) { g.fillStyle = `rgba(255,230,120,${(k - 0.5) * 1.6})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(200 + s * 26, 150, 12, 6, s * 0.4, 0, Math.PI * 2); g.fill(); } }
};
/** a wall calendar, 360 x 320: a week of squares, the first n crossed out in red */
export const fxCalendar = (p: Pen, n: number) => {
  const g = p.g;
  g.fillStyle = "#fbf8ee"; g.fillRect(10, 20, 340, 290);
  g.fillStyle = "#c8323a"; g.fillRect(10, 20, 340, 64);
  g.strokeStyle = "#241726"; g.lineWidth = 6; g.strokeRect(10, 20, 340, 290);
  for (const x of [90, 270]) { g.fillStyle = "#6a6a74"; g.fillRect(x - 6, 6, 12, 36); }
  g.lineWidth = 3; g.strokeStyle = "#8a8090";
  for (let k = 0; k < 14; k++) { const cx = 30 + (k % 7) * 45, cy = 100 + Math.floor(k / 7) * 100; g.strokeRect(cx, cy, 40, 88); }
  g.strokeStyle = "#d8303a"; g.lineWidth = 9; g.lineCap = "round";
  for (let k = 0; k < Math.min(n, 14); k++) { const cx = 30 + (k % 7) * 45, cy = 100 + Math.floor(k / 7) * 100; g.beginPath(); g.moveTo(cx + 4, cy + 10); g.lineTo(cx + 36, cy + 78); g.moveTo(cx + 36, cy + 10); g.lineTo(cx + 4, cy + 78); g.stroke(); }
};
/** a tumbleweed, 200 x 200, rot = roll angle */
export const fxTumble = (p: Pen, rot: number) => {
  const g = p.g; g.save(); g.translate(100, 100); g.rotate(rot);
  g.strokeStyle = "#8a6a3a"; g.lineWidth = 5; g.lineCap = "round";
  for (let k = 0; k < 16; k++) { g.beginPath(); const a = k * 0.83; g.ellipse(0, 0, 70 - (k % 4) * 9, 40 + (k % 3) * 12, a, 0, Math.PI * 1.6); g.stroke(); }
  g.strokeStyle = "#5a4224"; g.lineWidth = 3;
  for (let k = 0; k < 8; k++) { g.beginPath(); const a = k * 1.7; g.ellipse(0, 0, 60, 26, a, 0.5, Math.PI * 1.3); g.stroke(); }
  g.restore();
};
/** heat waves rising, 400 x 400, t loops 0..1 */
export const fxHeat = (p: Pen, t: number) => {
  const g = p.g; g.lineCap = "round";
  for (let k = 0; k < 7; k++) {
    const x0 = 50 + k * 50, ph = t * Math.PI * 2 + k;
    g.strokeStyle = k % 2 ? "rgba(255,120,40,0.85)" : "rgba(255,200,60,0.85)"; g.lineWidth = 10;
    g.beginPath();
    for (let y = 380; y > 60; y -= 10) { const x = x0 + 14 * Math.sin(y / 30 + ph); if (y === 380) g.moveTo(x, y - ((t * 120) % 40)); else g.lineTo(x, y - ((t * 120) % 40)); }
    g.stroke();
  }
};
/** a thermometer, 100 x 300 */
export const fxThermo = (p: Pen) => {
  p.ell(50, 250, 34, 34, "#e2453c", 6);
  p.poly([[34, 30], [66, 30], [66, 228], [34, 228]], "#f4f6fa", 6);
  p.poly([[42, 120], [58, 120], [58, 236], [42, 236]], "#e2453c", 0);
  for (let k = 0; k < 6; k++) p.stroke([[60, 50 + k * 30], [66, 50 + k * 30]], 3);
};
/** chalkboard drawing, 1000 x 420: a cell with bars, a stick guard in sunglasses and a stick prisoner; x 0..1 = the red cross */
export const fxBoard = (p: Pen, x: number) => {
  const g = p.g;
  g.fillStyle = "#2f5446"; g.fillRect(0, 0, 1000, 420);
  g.fillStyle = "rgba(255,255,255,0.04)"; for (let k = 0; k < 40; k++) g.fillRect((k * 97) % 1000, (k * 61) % 420, 120, 6);
  g.strokeStyle = "rgba(245,245,235,0.92)"; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round";
  g.strokeRect(120, 60, 360, 300); for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(120 + k * 60, 60); g.lineTo(120 + k * 60, 360); g.stroke(); }
  const fig = (cx: number, glasses: boolean) => {
    g.beginPath(); g.arc(cx, 150, 34, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(cx, 184); g.lineTo(cx, 290); g.moveTo(cx - 50, 220); g.lineTo(cx + 50, 220); g.moveTo(cx, 290); g.lineTo(cx - 36, 360); g.moveTo(cx, 290); g.lineTo(cx + 36, 360); g.stroke();
    if (glasses) { g.fillStyle = "rgba(245,245,235,0.92)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 15, 146, 13, 9, 0, 0, Math.PI * 2); g.fill(); } }
  };
  fig(300, false); fig(700, true);
  g.beginPath(); g.moveTo(560, 210); g.lineTo(640, 210); g.moveTo(560, 210); g.lineTo(585, 190); g.moveTo(560, 210); g.lineTo(585, 230); g.stroke();
  if (x > 0) {
    g.strokeStyle = "#e8403a"; g.lineWidth = 34;
    const a = Math.min(1, x * 2), b = Math.max(0, x * 2 - 1);
    g.beginPath(); g.moveTo(80, 30); g.lineTo(80 + 840 * a, 30 + 360 * a); g.stroke();
    if (b > 0) { g.beginPath(); g.moveTo(920, 30); g.lineTo(920 - 840 * b, 30 + 360 * b); g.stroke(); }
  }
};
/** an open textbook, 600 x 400: text lines on the left page, the prison drawing on the right */
export const fxTextbook = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#8c2f3a"; g.fillRect(6, 18, 588, 372);
  for (const s of [0, 1]) { g.fillStyle = "#fbf8ee"; g.fillRect(20 + s * 284, 28, 276, 350); }
  g.fillStyle = "rgba(42,38,40,0.5)"; for (let k = 0; k < 14; k++) g.fillRect(40, 56 + k * 22, 236 - (k % 5 === 4 ? 80 : 0), 7);
  g.strokeStyle = "#2a2628"; g.lineWidth = 5; g.strokeRect(330, 60, 224, 190);
  for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(330 + k * 45, 60); g.lineTo(330 + k * 45, 250); g.stroke(); }
  g.beginPath(); g.arc(442, 130, 22, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(442, 152); g.lineTo(442, 220); g.stroke();
  g.fillStyle = "rgba(42,38,40,0.5)"; for (let k = 0; k < 4; k++) g.fillRect(330, 276 + k * 22, 220 - (k === 3 ? 90 : 0), 7);
  g.fillStyle = "#3a1a22"; g.fillRect(296, 18, 8, 372);
};
/** a stack of fat study books, 300 x 260 */
export const fxBooks = (p: Pen) => {
  const cols = ["#3f6fb5", "#c8963a", "#8c2f3a", "#5d7a3a"];
  for (let k = 0; k < 4; k++) {
    const y = 210 - k * 46, w = 220 - k * 14 + (k % 2) * 20, x = 150 - w / 2 + (k % 2 ? 10 : -8);
    p.poly([[x, y], [x + w, y], [x + w, y + 44], [x, y + 44]], cols[k], 6);
    p.poly([[x + w - 26, y + 6], [x + w - 4, y + 6], [x + w - 4, y + 38], [x + w - 26, y + 38]], "#fbf8ee", 3);
  }
};
/** the red recording light, 100 x 100 */
export const fxRec = (p: Pen) => {
  const g = p.g, h = g.createRadialGradient(50, 50, 4, 50, 50, 50); h.addColorStop(0, "rgba(255,70,60,1)"); h.addColorStop(0.35, "rgba(255,50,40,0.8)"); h.addColorStop(1, "rgba(255,40,30,0)");
  g.fillStyle = h; g.fillRect(0, 0, 100, 100);
};
/** a patchwork blanket, 500 x 300 */
export const fxBlanket = (p: Pen) => {
  const cols = ["#e8a03c", "#5d9a5a", "#c0506a", "#3f6fb5", "#f2c23c", "#8a6a9a"];
  const g = p.g;
  g.save(); g.beginPath(); g.moveTo(20, 60); g.quadraticCurveTo(250, 10, 480, 60); g.lineTo(470, 280); g.quadraticCurveTo(250, 300, 30, 280); g.closePath(); g.clip();
  for (let y = 0; y < 6; y++) for (let x = 0; x < 9; x++) { g.fillStyle = cols[(x + y * 2) % 6]; g.fillRect(x * 56, y * 56, 56, 56); }
  g.strokeStyle = "rgba(255,255,255,0.5)"; g.setLineDash([8, 8]); g.lineWidth = 3;
  for (let x = 0; x < 9; x++) { g.beginPath(); g.moveTo(x * 56, 0); g.lineTo(x * 56, 300); g.stroke(); }
  g.restore(); g.setLineDash([]);
  g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(20, 60); g.quadraticCurveTo(250, 10, 480, 60); g.lineTo(470, 280); g.quadraticCurveTo(250, 300, 30, 280); g.closePath(); g.stroke();
};
