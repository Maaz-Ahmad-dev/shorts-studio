// Effect cards and outfits for "The Woman Who Waited 18 Years" (San Nicolas Island, 1835-1853). All original drawings.
import { Pen, INK, Outfit, bodyFront } from "./toon";

type P2 = [number, number];

// ---------------- outfits ----------------
const HER_SKIN = "#b9805a";
/** the lone woman before 1835: a plain hide dress */
export const HER0: Outfit = { jacket: "#9a6a44", dress: "#8a5c3a", pants: HER_SKIN, boots: HER_SKIN, hat: "hair", hair: "#1c1412", longHair: true, skin: HER_SKIN, bare: true };
/** after she sews it: the shimmering green cormorant-feather dress */
export const HER: Outfit = { jacket: "#2f6a4a", dress: "#2c6646", pants: HER_SKIN, boots: HER_SKIN, hat: "hair", hair: "#1c1412", longHair: true, feathers: true, skin: HER_SKIN, bare: true };
/** the islanders of 1835 */
const ISLE_SKIN = ["#b9805a", "#a8704c", "#c48a62", "#9a6440"];
export const islander = (v = 0): Outfit => v % 2
  ? { jacket: ["#d2aa78", "#c49a68", "#dcb688"][v % 3], dress: ["#c49a68", "#d2aa78", "#b88c5c"][v % 3], pants: ISLE_SKIN[v % 4], boots: ISLE_SKIN[v % 4], hat: "hair", hair: "#1c1412", longHair: true, skin: ISLE_SKIN[v % 4], bare: true }
  : { jacket: ["#d2aa78", "#b88c5c", "#c49a68"][v % 3], pants: "#a07a50", boots: ISLE_SKIN[v % 4], hat: "hair", hair: "#1c1412", skin: ISLE_SKIN[v % 4], bare: true };
/** the sea-otter hunters of 1853: the old captain with a grey beard, a red-shirted crewman, a blue-shirted one */
export const CAPTAIN: Outfit = { jacket: "#6a5040", pants: "#3b3f52", boots: "#4a3426", hat: "cowboy", cap: "#7a5a3a", beard: "#b8b2a8", build: "stout", skin: "#f0c8a0" };
export const CREW = (v = 0): Outfit => ({ jacket: ["#b8403a", "#3f6fb5", "#d8c8a0"][v % 3], pants: ["#3b3f52", "#5a4a3a", "#3b3f52"][v % 3], boots: "#4a3426",
  hat: v % 2 ? "cap" : "cowboy", cap: ["#5a4632", "#3a3a46", "#8a6a44"][v % 3], skin: ["#f5c9a0", "#ecd0b6", "#e8b896"][v % 3], moustache: v === 0 ? "#6a4a2a" : undefined });
/** Santa Barbara, 1853: Californio townsfolk in ponchos, wide hats and bright dresses, a Franciscan padre */
export const TOWN = (v = 0): Outfit => v % 2
  ? { jacket: ["#f2ede0", "#e8b4a0", "#c8d8a8", "#9fc3e0"][(v >> 1) % 4], dress: ["#c0353a", "#3f6fb5", "#e0a53a", "#7b5ac9"][(v >> 1) % 4], pants: "#5a3b2a", boots: "#4a3426", hat: "hair", hair: ["#2e2420", "#3a2a20", "#5a3b2a"][v % 3], skin: ["#e8b896", "#d8a07a", "#f0c8a0"][v % 3], buttons: "#f6efe0" }
  : { jacket: ["#c0603a", "#3f8a8a", "#8a6a9a", "#d9a441"][(v >> 1) % 4], stripes: ["#f2ede0", "#2e2420", "#f2c23c", "#2f4f7a"][(v >> 1) % 4], pants: "#3b3f52", boots: "#4a3426", hat: "cowboy", cap: ["#3a2a20", "#7a5a3a", "#2e2a36"][v % 3], skin: ["#d8a07a", "#e8b896", "#c99067"][v % 3], moustache: v % 4 === 0 ? "#3a2a20" : undefined };
export const PADRE: Outfit = { jacket: "#6a4a32", dress: "#6a4a32", pants: "#6a4a32", boots: "#4a3426", hat: "hair", hair: "#cfc8bc", skin: "#f0c8a0", belt: "#f1efe6", build: "stout" };

// ---------------- animals ----------------
/** a harbour seal lying on a rock, 420 x 240, head up (look 0..1 raises the head, flop = tail lift) */
export const fxSeal = (p: Pen, look = 0, flop = 0, col = "#8a8278") => {
  p.ol = 7;
  const g = p.g, hy = 120 - 40 * look;
  // body: a fat teardrop from the tail (left) to the neck (right)
  p.poly([[40, 170 - 25 * flop], [90, 150], [180, 128], [270, 122], [320, hy + 40], [335, 205], [250, 222], [140, 222], [70, 205], [32, 190 - 20 * flop]], col, 7);
  g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.ellipse(210, 150, 90, 18, -0.08, 0, 7); g.fill();
  for (let k = 0; k < 14; k++) { g.fillStyle = "rgba(40,30,30,0.25)"; g.beginPath(); g.arc(110 + ((k * 53) % 200), 150 + ((k * 29) % 55), 5, 0, 7); g.fill(); }
  // tail flippers
  p.poly([[40, 170 - 25 * flop], [8, 150 - 30 * flop], [14, 182 - 20 * flop], [32, 190 - 20 * flop]], "#6a6258", 6);
  // front flipper
  p.poly([[250, 200], [232, 232], [268, 228], [280, 205]], "#6a6258", 6);
  // head
  p.ell(340, hy + 10, 52, 44, col, 7);
  p.ell(380, hy + 24, 24, 18, "#a89f94", 6);
  p.dot(352, hy, 7, INK); p.dot(330, hy - 2, 6, INK);
  p.dot(392, hy + 16, 6, INK);
  for (const s of [-1, 1]) p.stroke([[386, hy + 28], [420, hy + 24 + s * 10]], 2.2, INK);
};
/** a horse in side view, 720 x 620 (hooves at y = 600), step 0..1 walk phase */
export const fxHorse = (p: Pen, step = 0) => {
  p.ol = 8;
  const col = "#8a5432", dark = "#5a3420", s = Math.sin(step * Math.PI * 2);
  const leg = (x: number, a: number, c: string) => { p.stroke([[x, 400], [x + 14 * a, 500], [x + 6 * a, 590]], 26, INK); p.stroke([[x, 400], [x + 14 * a, 500], [x + 6 * a, 590]], 18, c); p.ell(x + 6 * a, 594, 16, 8, INK, 0); };
  leg(200, -s, dark); leg(470, s, dark);
  // body + neck + head
  p.poly([[150, 300], [230, 255], [440, 250], [520, 270], [540, 330], [520, 410], [440, 430], [230, 430], [160, 400], [140, 350]], col, 8);
  p.poly([[480, 290], [560, 160], [600, 120], [650, 140], [690, 210], [670, 240], [610, 220], [560, 320]], col, 8);
  p.ell(668, 226, 30, 24, "#a8704a", 6);
  p.dot(630, 170, 8, INK); p.dot(676, 222, 4, INK);
  p.poly([[592, 122], [586, 86], [612, 112]], col, 6);
  // mane + tail
  p.poly([[600, 118], [560, 150], [520, 220], [490, 280], [520, 250], [560, 190], [590, 150]], "#2a1c16", 6);
  p.poly([[150, 310], [100, 360], [92, 460], [118, 400], [160, 340]], "#2a1c16", 6);
  leg(240, s, col); leg(500, -s, col);
  // saddle blanket
  p.poly([[300, 255], [400, 252], [410, 330], [290, 332]], "#c0353a", 6);
  p.stroke([[300, 300], [405, 298]], 6, "#f2c23c");
};
/** a leaping dolphin, 420 x 220, nose to the right */
export const fxDolphin = (p: Pen) => {
  p.ol = 7;
  p.poly([[20, 150], [60, 110], [140, 70], [240, 55], [330, 70], [380, 95], [405, 110], [372, 118], [330, 120], [250, 140], [150, 165], [70, 170]], "#5e7f9a", 7);
  p.poly([[150, 160], [250, 135], [330, 118], [300, 150], [200, 170]], "#cfdbe4", 0);
  p.poly([[210, 60], [220, 15], [262, 58]], "#4a6a84", 6);
  p.poly([[24, 150], [0, 120], [10, 168], [0, 205], [40, 165]], "#4a6a84", 6);
  p.poly([[200, 150], [180, 195], [232, 150]], "#4a6a84", 6);
  p.dot(345, 96, 6, INK);
  p.arc(360, 112, 24, 8, 10, 120, 3, INK);
};
/** a cormorant in flight, 220 x 140, flap 0..1 */
export const fxBird = (p: Pen, flap = 0) => {
  p.ol = 5;
  const w = Math.sin(flap * Math.PI * 2) * 40;
  p.poly([[110, 70], [60, 40 - w], [10, 50 - w * 1.2], [70, 76]], "#1e2a26", 5);
  p.poly([[110, 70], [160, 40 - w], [210, 50 - w * 1.2], [150, 76]], "#1e2a26", 5);
  p.ell(110, 76, 34, 14, "#24302c", 5);
  p.poly([[140, 70], [190, 60], [200, 66], [146, 80]], "#24302c", 4);
  p.dot(186, 62, 2.5, "#7fe6c0");
};
/** campfire, 300 x 400 (logs at the bottom), k = flicker phase */
export const fxFire = (p: Pen, k = 0) => {
  p.ol = 6;
  const g = p.g, j = (n: number) => Math.sin(k * 6.3 + n) * 10;
  const flame = (sc: number, col: string) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(150 - 80 * sc, 340);
    g.quadraticCurveTo(150 - 95 * sc + j(1), 240, 150 - 40 * sc + j(2), 150 + 40 * (1 - sc));
    g.quadraticCurveTo(150 - 10 * sc, 230, 150 + j(3), 60 + 120 * (1 - sc));
    g.quadraticCurveTo(150 + 30 * sc, 210, 150 + 50 * sc + j(4), 130 + 60 * (1 - sc));
    g.quadraticCurveTo(150 + 100 * sc + j(5), 250, 150 + 80 * sc, 340); g.closePath(); g.fill();
  };
  flame(1, "#ff7a2a"); flame(0.72, "#ffb43a"); flame(0.45, "#fff0a0");
  p.poly([[40, 330], [260, 362], [256, 384], [36, 352]], "#6a4028", 5);
  p.poly([[260, 330], [40, 362], [44, 384], [264, 352]], "#5a3420", 5);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; p.ell(150 + Math.cos(a) * 130, 372 + Math.sin(a) * 16, 22, 14, "#9a948a", 4); }
};
/** one bare footprint pressed into wet sand, 120 x 220 (toes up), soft card */
export const fxFoot = (p: Pen, wet = 1) => {
  const g = p.g;
  // a bare footprint pressed into wet sand: ball, narrow arch, round heel, five toes; lit rim on the far side
  const sole = new Path2D();
  sole.ellipse(64, 108, 34, 34, 0, 0, 7); sole.ellipse(58, 178, 25, 28, 0, 0, 7);
  sole.moveTo(32, 112); sole.quadraticCurveTo(44, 150, 36, 176); sole.lineTo(80, 176); sole.quadraticCurveTo(86, 140, 96, 112); sole.closePath();
  g.fillStyle = `rgba(122,92,60,${0.8 * wet})`; g.fill(sole);
  g.save(); g.clip(sole); g.fillStyle = `rgba(92,66,42,${0.5 * wet})`; g.beginPath(); g.ellipse(66, 150, 30, 70, 0.05, 0, 7); g.fill(); g.restore();
  const toes: [number, number, number][] = [[36, 60, 13], [58, 50, 10], [77, 52, 9], [92, 60, 8], [103, 72, 7]];
  for (const [x, y, r] of toes) { g.fillStyle = `rgba(112,84,56,${0.75 * wet})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.strokeStyle = `rgba(255,244,220,${0.5 * wet})`; g.lineWidth = 4; g.beginPath(); g.ellipse(64, 108, 37, 37, 0, 3.4, 6.0); g.stroke();
};
/** rain streaks, 512 x 512, soft card, phase k */
export const fxRain = (p: Pen, k = 0) => {
  const g = p.g;
  g.strokeStyle = "rgba(220,230,255,0.32)"; g.lineWidth = 2; g.lineCap = "round";
  for (let i = 0; i < 55; i++) {
    const x = (i * 97.3 + k * 60) % 560 - 24, y = (i * 61.7 + k * 380) % 560 - 24;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 14, y + 46); g.stroke();
  }
};
/** a bold question mark in a white puff, 200 x 240 */
export const fxQ = (p: Pen, col = "#ffd23a") => {
  p.ol = 6;
  const g = p.g;
  g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 12; g.lineJoin = "round";
  g.font = '900 200px "Arial Black", Arial, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
  g.strokeText("?", 100, 120); g.fillText("?", 100, 120);
};
/** an abalone-shell bowl of food held out, 260 x 160 */
export const fxBowl = (p: Pen) => {
  p.ol = 6;
  p.ell(130, 70, 90, 30, "#f2c86a", 6);
  for (let k = 0; k < 6; k++) p.ell(80 + k * 20, 58 + (k % 2) * 8, 16, 12, ["#e8a03c", "#c8643f", "#f6e6a0"][k % 3], 4);
  p.poly([[40, 72], [220, 72], [200, 120], [130, 138], [60, 120]], "#7fb0b8", 6);
  const g = p.g; g.fillStyle = "rgba(255,255,255,0.45)"; g.beginPath(); g.ellipse(100, 98, 30, 8, -0.2, 0, 7); g.fill();
  g.fillStyle = "rgba(200,120,220,0.35)"; g.beginPath(); g.ellipse(160, 100, 26, 10, 0.3, 0, 7); g.fill();
};
/** a seal hide stretched over her lap, 360 x 160 */
export const fxHide = (p: Pen) => {
  p.ol = 6;
  p.poly([[10, 60], [60, 30], [180, 20], [300, 30], [350, 60], [330, 130], [200, 150], [60, 140], [20, 110]], "#7a6a5a", 6);
  for (let k = 0; k < 16; k++) { const g = p.g; g.fillStyle = "rgba(40,30,30,0.25)"; g.beginPath(); g.arc(50 + ((k * 67) % 270), 50 + ((k * 31) % 80), 6, 0, 7); g.fill(); }
  p.stroke([[170, 40], [190, 120]], 3, "#4a3a2e");
};
/** a bone-tipped spear, 120 x 700 (point up) */
export const fxSpear = (p: Pen) => {
  p.ol = 5;
  p.stroke([[60, 120], [60, 690]], 16, INK); p.stroke([[60, 120], [60, 690]], 10, "#a8784a");
  p.poly([[60, 10], [84, 120], [60, 140], [36, 120]], "#efe6d0", 6);
  p.stroke([[44, 150], [76, 150]], 6, "#5a3a26");
};

// ---------------- the group chat ----------------
/** a phone showing a family group chat, 540 x 960; u 0..1 = the messages pop away one by one, bottom to top */
export const fxChat = (p: Pen, u = 0) => {
  const g = p.g;
  p.ol = 8;
  g.fillStyle = "#1e1c24"; g.beginPath(); g.roundRect(30, 20, 480, 920, 60); g.fill();
  g.fillStyle = "#eef1f6"; g.beginPath(); g.roundRect(52, 60, 436, 840, 34); g.fill();
  g.fillStyle = "#1e1c24"; g.beginPath(); g.roundRect(210, 72, 120, 26, 13); g.fill();
  // header: a round group avatar (a little house) and grey bars instead of words
  g.fillStyle = "#dfe5ee"; g.fillRect(52, 110, 436, 90);
  p.ell(110, 155, 30, 30, "#ffb26b", 5);
  p.poly([[94, 162], [110, 146], [126, 162], [126, 174], [94, 174]], "#ffffff", 3);
  g.fillStyle = "#9aa4b4"; g.beginPath(); g.roundRect(156, 138, 160, 16, 8); g.fill(); g.beginPath(); g.roundRect(156, 164, 100, 12, 6); g.fill();
  // messages: colourful bubbles with squiggle "text" and little emoji faces
  const msgs: { x: number; y: number; w: number; h: number; me: boolean; col: string }[] = [
    { x: 76, y: 230, w: 260, h: 70, me: false, col: "#ffffff" }, { x: 210, y: 320, w: 250, h: 60, me: true, col: "#5ad07a" },
    { x: 76, y: 400, w: 300, h: 90, me: false, col: "#ffffff" }, { x: 76, y: 510, w: 180, h: 60, me: false, col: "#ffffff" },
    { x: 190, y: 590, w: 270, h: 80, me: true, col: "#5ad07a" }, { x: 76, y: 690, w: 240, h: 60, me: false, col: "#ffffff" },
    { x: 230, y: 770, w: 230, h: 70, me: true, col: "#5ad07a" },
  ];
  const n = msgs.length;
  msgs.forEach((m, i) => {
    const order = n - 1 - i, t0 = order / n, k = Math.max(0, Math.min(1, (u - t0) * n * 1.4)); // 0 = there .. 1 = gone
    if (k >= 1) return;
    const s = 1 - k * k, cx = m.x + m.w / 2, cy = m.y + m.h / 2;
    g.save(); g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy); g.globalAlpha = 1 - k * 0.6;
    if (!m.me) p.ell(m.x - 2, m.y + m.h - 12, 14, 14, ["#e8a03c", "#7b5ac9", "#3fa0e0"][i % 3], 3);
    g.fillStyle = m.col; g.strokeStyle = "rgba(30,28,36,0.25)"; g.lineWidth = 3;
    g.beginPath(); g.roundRect(m.x + (m.me ? 0 : 18), m.y, m.w, m.h, 22); g.fill(); g.stroke();
    g.strokeStyle = m.me ? "rgba(255,255,255,0.85)" : "rgba(80,88,104,0.6)"; g.lineWidth = 7; g.lineCap = "round";
    for (let l = 0; l < Math.floor(m.h / 30); l++) { const y = m.y + 24 + l * 28, x0 = m.x + (m.me ? 22 : 40); g.beginPath(); g.moveTo(x0, y); for (let x = x0; x < x0 + m.w - 70 - l * 30; x += 18) g.quadraticCurveTo(x + 4, y - 5, x + 9, y), g.quadraticCurveTo(x + 13, y + 5, x + 18, y); g.stroke(); }
    if (i % 2 === 0) { const ex = m.x + m.w - 18 + (m.me ? 0 : 18), ey = m.y + m.h / 2; p.ell(ex, ey, 14, 14, "#ffd23a", 3); p.dot(ex - 5, ey - 3, 2.4); p.dot(ex + 5, ey - 3, 2.4); p.arc(ex, ey + 2, 6, 5, 20, 160, 2.2); }
    g.restore();
  });
  // once everything is gone: an empty-chat ghost bubble
  if (u > 0.92) { g.globalAlpha = Math.min(1, (u - 0.92) * 12); g.strokeStyle = "#b8c0cc"; g.lineWidth = 6; g.setLineDash([14, 12]); g.beginPath(); g.roundRect(170, 440, 200, 90, 30); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  // input bar
  g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(70, 850, 340, 36, 18); g.fill();
  p.ell(446, 868, 22, 22, "#5ad07a", 3);
};
export { INK };
export type { P2 };

/** a sheet of surf washing up the sand, 512 x 256, soft card (u 0..1 = lacy edge phase) */
export const fxFoam = (p: Pen, u = 0) => {
  const g = p.g;
  const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, "rgba(255,255,255,0.0)"); gr.addColorStop(0.55, "rgba(225,238,245,0.3)"); gr.addColorStop(0.8, "rgba(255,255,255,0.75)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, 256);
  for (let x = 0; x <= 512; x += 16) g.lineTo(x, 40 + 18 * Math.sin(x * 0.04 + u * 6) + 10 * Math.sin(x * 0.11 - u * 4));
  g.lineTo(512, 256); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,0.45)";
  for (let k = 0; k < 40; k++) { const x = (k * 53.7) % 512, y = 60 + ((k * 31.3) % 120); g.beginPath(); g.ellipse(x, y, 10 + (k % 4) * 4, 3, 0, 0, 7); g.fill(); }
};

// ================= the Pratfall short (1966) =================
export const GENIUS: Outfit = { jacket: "#34456a", pants: "#2a3142", boots: "#2a2020", hat: "hair", hair: "#3a2a20", glasses: true, tie: "#c0353a", skin: "#f0c8a0" };
export const AVERAGE: Outfit = { jacket: "#b07a46", pants: "#5a5a4a", boots: "#3a2a20", hat: "hair", hair: "#8a5a30", skin: "#e8b890", buttons: "#5a3a20" };
export const PROF: Outfit = { jacket: "#6a5a48", pants: "#3b3f52", boots: "#2a2020", hat: "hair", hair: "#2a2420", glasses: true, tie: "#2f4f7a", skin: "#f0c8a0", build: "stout" };
const SJ = ["#c0353a", "#2f6a4a", "#e0a23c", "#3f6fb5", "#8a5a9a", "#d8763c", "#2f8a8a", "#b84a6a", "#5a7a3a"];
const SH = ["#3a2a20", "#e0b050", "#6a3a20", "#1c1412", "#a0602a", "#2a2420", "#d8a050", "#4a2a1a", "#8a5a30"];
const SS = ["#f0c8a0", "#e8b890", "#c48a62", "#f4d0b0", "#a8704c", "#f0c8a0", "#e0b088", "#f4d0b0", "#d0a078"];
export const STUDENT = (v: number): Outfit => v % 3 === 1
  ? { jacket: SJ[v % 9], dress: SJ[v % 9], pants: SS[v % 9], boots: "#3a2a20", hat: "hair", hair: SH[v % 9], longHair: v % 2 === 0, skin: SS[v % 9] }
  : { jacket: SJ[v % 9], pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: SH[v % 9], skin: SS[v % 9], glasses: v === 4 };

/** a white coffee mug, 200 x 200, tipped by rot outside; pour 0..1 draws the coffee leaving the rim */
export const fxCup = (p: Pen, pour = 0) => {
  const g = p.g;
  g.lineJoin = "round"; g.lineWidth = 9; g.strokeStyle = "#241726";
  if (pour > 0) { // the coffee tongue spilling out of the mouth (upper right)
    g.fillStyle = "#6a3a1e"; g.beginPath(); g.moveTo(130, 52); g.quadraticCurveTo(170 + 20 * pour, 40, 186, 60 + 90 * pour);
    g.quadraticCurveTo(160, 80, 140, 78); g.closePath(); g.fill(); g.stroke();
  }
  g.fillStyle = "#fbf8f0"; g.beginPath(); g.moveTo(52, 50); g.lineTo(140, 50); g.lineTo(132, 168); g.quadraticCurveTo(96, 180, 60, 168); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(146, 104, 22, 30, 0, -1.4, 1.4); g.stroke();
  g.fillStyle = "#6a3a1e"; g.beginPath(); g.ellipse(96, 54, 42, 9, 0, 0, 7); g.fill();
  g.fillStyle = "#c0353a"; g.fillRect(64, 98, 64, 14);
};
/** a brown coffee stain splat for the shirt front, 200 x 200 */
export const fxStain = (p: Pen) => {
  const g = p.g; g.fillStyle = "rgba(106,58,30,0.9)";
  g.beginPath();
  for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI * 2, r = 62 + (k % 2 ? 22 : -8) + 10 * Math.sin(k * 2.3); g.lineTo(100 + r * Math.cos(a), 100 + r * Math.sin(a)); }
  g.fill();
  for (const [x, y, r] of [[30, 40, 10], [170, 60, 8], [160, 170, 11], [40, 160, 7], [100, 190, 6]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = "rgba(140,84,48,0.5)"; g.beginPath(); g.ellipse(92, 88, 30, 20, 0.4, 0, 7); g.fill();
};
/** a red cartoon heart, 200 x 200 */
export const fxHeart = (p: Pen) => {
  const g = p.g; g.fillStyle = "#e8384a"; g.strokeStyle = "#241726"; g.lineWidth = 10; g.lineJoin = "round";
  g.beginPath(); g.moveTo(100, 172); g.bezierCurveTo(20, 120, 10, 60, 52, 40); g.bezierCurveTo(78, 28, 96, 44, 100, 64);
  g.bezierCurveTo(104, 44, 122, 28, 148, 40); g.bezierCurveTo(190, 60, 180, 120, 100, 172); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.ellipse(62, 66, 12, 8, -0.6, 0, 7); g.fill();
};
/** a thumbs-down hand, 200 x 200 */
export const fxThumb = (p: Pen) => {
  const g = p.g; g.fillStyle = "#f0c8a0"; g.strokeStyle = "#241726"; g.lineWidth = 10; g.lineJoin = "round";
  g.beginPath(); g.roundRect(50, 40, 90, 80, 22); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(76, 100, 34, 82, 16); g.fill(); g.stroke();
  g.fillStyle = "#3f6fb5"; g.beginPath(); g.roundRect(140, 34, 30, 92, 8); g.fill(); g.stroke();
  g.beginPath(); for (const y of [62, 84]) { g.moveTo(50, y); g.lineTo(84, y); } g.stroke();
};
/** a 1960s reel-to-reel tape recorder, 400 x 300; ang turns the reels */
export const fxTape = (p: Pen, ang = 0) => {
  const g = p.g; g.lineJoin = "round"; g.strokeStyle = "#241726"; g.lineWidth = 10;
  g.fillStyle = "#8a6a4a"; g.beginPath(); g.roundRect(20, 150, 360, 130, 16); g.fill(); g.stroke();
  g.fillStyle = "#d8d0c0"; g.beginPath(); g.roundRect(40, 170, 320, 70, 8); g.fill(); g.stroke();
  for (const [x, c] of [[160, "#2f4f7a"], [240, "#c0353a"]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, 260, 9, 0, 7); g.fill(); }
  for (const cx of [110, 290]) {
    g.fillStyle = "#3a3438"; g.beginPath(); g.arc(cx, 100, 78, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#c8c0b4"; g.beginPath(); g.arc(cx, 100, 28, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#3a3438"; for (let k = 0; k < 3; k++) { const a = ang + (k * Math.PI * 2) / 3; g.beginPath(); g.arc(cx + 50 * Math.cos(a), 100 + 50 * Math.sin(a), 14, 0, 7); g.fillStyle = "#6a6266"; g.fill(); }
  }
  g.strokeStyle = "#5a4a3a"; g.lineWidth = 5; g.beginPath(); g.moveTo(110, 178); g.lineTo(200, 206); g.lineTo(290, 178); g.stroke();
};

// ================= the Rubber Hand short (1998) =================
export const VOLUNTEER: Outfit = { jacket: "#3f8a8a", pants: "#3a4a6a", boots: "#f4f1ea", hat: "hair", hair: "#5a2e1c", longHair: true, skin: "#f0c8a0", bare: true };
export const SCI_A: Outfit = { jacket: "#f6f4ee", pants: "#3b3f52", boots: "#2a2020", hat: "hair", hair: "#2a2420", glasses: true, tie: "#2f4f7a", skin: "#e8b890" };
export const SCI_B: Outfit = { jacket: "#f6f4ee", pants: "#4a4038", boots: "#2a2020", hat: "hair", hair: "#a8642e", skin: "#f4d0b0", moustache: "#a8642e", buttons: "#c9ccd2" };
export const VENTRO: Outfit = { jacket: "#7a2a3a", pants: "#2a2430", boots: "#2a2020", hat: "hair", hair: "#1c1412", bowtie: "#e8c45a", skin: "#f0c8a0", buttons: "#e8c45a" };
export const AMPUTEE: Outfit = { jacket: "#5a7a3a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#3a2a20", beard: "#3a2a20", skin: "#c48a62", bare: true };

const HINK = "#241726";
/** a hand seen from above (back of the hand), fingers toward canvas top, 300 x 420. kind: skin / rubber (sleeve cuff,
 *  shiny) / pros (prosthetic: grey shell, joint lines). squash 0..1 flattens it (the hammer). spread = finger splay */
export const fxHandTop = (p: Pen, kind: "skin" | "rubber" | "pros", squash = 0, col = "#f0c8a0") => {
  const g = p.g; g.lineJoin = "round"; g.lineCap = "round";
  const fill = kind === "rubber" ? "#f4bfa6" : kind === "pros" ? "#b9c0c8" : col;
  const sx = 1 + 0.35 * squash, sy = 1 - 0.3 * squash;
  const X = (x: number) => 150 + (x - 150) * sx, Y = (y: number) => 400 - (400 - y) * sy;
  // fingers: [base x, length, angle]
  const F: [number, number, number][] = [[98, 120, -0.16], [134, 140, -0.05], [170, 134, 0.05], [204, 108, 0.16]];
  const fw = 34 * (1 + 0.2 * squash);
  for (const [bx, L, a] of F) {
    const x0 = X(bx), y0 = Y(210), x1 = X(bx + Math.sin(a) * L), y1 = Y(210 - Math.cos(a) * L);
    g.strokeStyle = HINK; g.lineWidth = fw + 16; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = fill; g.lineWidth = fw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.fillStyle = kind === "pros" ? "#8e959e" : "rgba(255,255,255,0.55)"; g.beginPath(); g.ellipse(x1, y1 + 8, 9, 11, a, 0, 7); g.fill(); // nail
    if (kind === "pros") { g.strokeStyle = "#6a7078"; g.lineWidth = 4; for (const k of [0.35, 0.65]) { const xx = x0 + (x1 - x0) * k, yy = y0 + (y1 - y0) * k; g.beginPath(); g.moveTo(xx - 14, yy); g.lineTo(xx + 14, yy); g.stroke(); } }
  }
  // thumb (left side: this is a LEFT hand seen from above)
  const tx0 = X(250), ty0 = Y(290), tx1 = X(282), ty1 = Y(200);
  g.strokeStyle = HINK; g.lineWidth = 52; g.beginPath(); g.moveTo(tx0, ty0); g.lineTo(tx1, ty1); g.stroke();
  g.strokeStyle = fill; g.lineWidth = 36; g.beginPath(); g.moveTo(tx0, ty0); g.lineTo(tx1, ty1); g.stroke();
  // back of the hand + wrist
  g.fillStyle = fill; g.strokeStyle = HINK; g.lineWidth = 8;
  g.beginPath(); g.moveTo(X(80), Y(212)); g.quadraticCurveTo(X(150), Y(190), X(224), Y(206)); g.quadraticCurveTo(X(262), Y(270), X(236), Y(330));
  g.lineTo(X(210), Y(420)); g.lineTo(X(96), Y(420)); g.lineTo(X(84), Y(330)); g.quadraticCurveTo(X(66), Y(270), X(80), Y(212)); g.closePath(); g.fill(); g.stroke();
  // knuckle creases / shine
  g.strokeStyle = kind === "pros" ? "#6a7078" : "rgba(150,90,70,0.45)"; g.lineWidth = 4;
  for (const [bx] of F) { g.beginPath(); g.arc(X(bx), Y(222), 10, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  if (kind === "rubber") { g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.ellipse(X(130), Y(270), 34, 12, -0.3, 0, 7); g.fill(); }
  if (kind === "pros") { g.fillStyle = "#4f7a9a"; g.beginPath(); g.arc(X(158), Y(300), 16, 0, 7); g.fill(); g.stroke(); }
  // rubber: a cuff of blue cloth hides the wrist; skin: the sleeve of her teal top
  if (kind !== "pros") {
    g.fillStyle = kind === "rubber" ? "#4a5a8a" : "#3f8a8a";
    g.beginPath(); g.roundRect(X(70), Y(360), X(230) - X(70), 64, 10); g.fill(); g.stroke();
  } else { g.fillStyle = "#3a3f4a"; g.beginPath(); g.roundRect(X(80), Y(370), X(220) - X(80), 50, 8); g.fill(); g.stroke(); }
  if (squash > 0.05) { // cracks + a flat "pancake" shine
    g.strokeStyle = HINK; g.lineWidth = 5;
    for (const [a, b, c, d] of [[120, 260, 150, 300], [150, 300, 132, 330], [190, 250, 172, 296]]) { g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(d)); g.stroke(); }
  }
};
/** a rubber hand standing on a little wooden plinth, fingers up, palm to camera, 300 x 460 */
export const fxHandUp = (p: Pen) => {
  const g = p.g; g.lineJoin = "round";
  fxHandTop(p, "rubber");
  g.fillStyle = "#8a5a34"; g.strokeStyle = HINK; g.lineWidth = 8;
  g.beginPath(); g.roundRect(50, 410, 200, 44, 8); g.fill(); g.stroke();
};
/** an artist's paintbrush, 80 x 400, bristles DOWN (y 400) so the tip touches what is under the card */
export const fxBrush = (p: Pen) => {
  const g = p.g; g.lineJoin = "round"; g.strokeStyle = HINK; g.lineWidth = 6;
  g.fillStyle = "#c0353a"; g.beginPath(); g.roundRect(28, 8, 24, 250, 10); g.fill(); g.stroke();
  g.fillStyle = "#c9ccd2"; g.beginPath(); g.roundRect(26, 250, 28, 60, 4); g.fill(); g.stroke();
  g.fillStyle = "#e2c58a"; g.beginPath(); g.moveTo(26, 306); g.lineTo(54, 306); g.quadraticCurveTo(60, 360, 40, 396); g.quadraticCurveTo(20, 360, 26, 306); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(33, 20, 5, 220);
};
/** a claw hammer, 220 x 420, head at the BOTTOM (striking face down) */
export const fxHammer = (p: Pen) => {
  const g = p.g; g.lineJoin = "round"; g.strokeStyle = HINK; g.lineWidth = 8;
  g.fillStyle = "#a8743e"; g.beginPath(); g.roundRect(94, 10, 32, 330, 12); g.fill(); g.stroke();
  g.fillStyle = "#8a9098"; g.beginPath(); g.moveTo(20, 330); g.lineTo(150, 330); g.quadraticCurveTo(200, 316, 210, 290); g.lineTo(196, 350); g.lineTo(150, 380);
  g.lineTo(150, 410); g.lineTo(60, 410); g.lineTo(60, 380); g.lineTo(20, 372); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.45)"; g.fillRect(70, 340, 70, 8);
};
/** a cartoon pink brain, 320 x 260; think 0..1 wobbles the folds */
export const fxBrain = (p: Pen, think = 0) => {
  const g = p.g; g.lineJoin = "round"; g.lineCap = "round";
  g.fillStyle = "#f2a6b4"; g.strokeStyle = HINK; g.lineWidth = 10;
  g.beginPath();
  for (let k = 0; k <= 40; k++) { const a = (k / 40) * Math.PI * 2, r = 1 + 0.07 * Math.sin(a * 9 + think * 6); g.lineTo(160 + 140 * r * Math.cos(a), 122 + 100 * r * Math.sin(a)); }
  g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "#c86a80"; g.lineWidth = 7;
  g.beginPath(); g.moveTo(160, 30); g.bezierCurveTo(150, 90, 172, 150, 160, 214); g.stroke();
  for (const [x, y, s] of [[90, 80, 1], [100, 150, -1], [220, 90, -1], [214, 160, 1], [60, 120, 1], [260, 128, -1]]) {
    g.beginPath(); g.moveTo(x - 26, y); g.bezierCurveTo(x - 10, y - 20 * s, x + 10, y + 20 * s, x + 26, y + 4 * Math.sin(think * 6)); g.stroke();
  }
  g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.ellipse(100, 60, 30, 12, -0.4, 0, 7); g.fill();
};
/** a big cartoon eye, 320 x 200; look -1..1 moves the pupil sideways */
export const fxEye = (p: Pen, look = 0) => {
  const g = p.g; g.lineJoin = "round"; g.strokeStyle = HINK; g.lineWidth = 10;
  g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(20, 100); g.quadraticCurveTo(160, -20, 300, 100); g.quadraticCurveTo(160, 220, 20, 100); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#3f8a6a"; g.beginPath(); g.arc(160 + 50 * look, 100, 50, 0, 7); g.fill(); g.stroke();
  g.fillStyle = HINK; g.beginPath(); g.arc(160 + 50 * look, 100, 22, 0, 7); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(144 + 50 * look, 84, 10, 0, 7); g.fill();
};
/** the ventriloquist's puppet (a little wooden man in a bowler hat), 280 x 400; jaw 0..1 drops the mouth */
export const fxPuppet = (p: Pen, jaw = 0) => {
  const g = p.g; g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = HINK; g.lineWidth = 9;
  // body: little check jacket
  g.fillStyle = "#d8a03c"; g.beginPath(); g.moveTo(70, 400); g.lineTo(80, 270); g.quadraticCurveTo(140, 240, 200, 270); g.lineTo(210, 400); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "rgba(120,60,20,0.5)"; g.lineWidth = 4; for (let x = 96; x < 200; x += 22) { g.beginPath(); g.moveTo(x, 270); g.lineTo(x, 400); g.stroke(); }
  g.strokeStyle = HINK; g.lineWidth = 9;
  g.fillStyle = "#c0353a"; g.beginPath(); g.moveTo(140, 272); g.lineTo(118, 258); g.lineTo(118, 288); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(140, 272); g.lineTo(162, 258); g.lineTo(162, 288); g.closePath(); g.fill(); g.stroke();
  // head: wooden, big round eyes, hinged jaw
  const wood = "#f0c89a", jy = 22 * jaw;
  g.fillStyle = wood; g.beginPath(); g.roundRect(84, 196 + jy, 112, 50, 18); g.fill(); g.stroke(); // jaw
  g.fillStyle = "#7a2030"; if (jaw > 0.05) { g.fillRect(96, 192, 88, jy + 6); }
  g.fillStyle = wood; g.beginPath(); g.ellipse(140, 150, 70, 68, 0, Math.PI * 0.98, Math.PI * 2.02); g.lineTo(196, 196); g.lineTo(84, 196); g.closePath(); g.fill(); g.stroke();
  for (const x of [112, 168]) { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, 140, 17, 0, 7); g.fill(); g.stroke(); g.fillStyle = HINK; g.beginPath(); g.arc(x + 3, 142, 7, 0, 7); g.fill(); }
  g.strokeStyle = HINK; g.lineWidth = 5; for (const x of [96, 184]) { g.beginPath(); g.moveTo(x, 190); g.lineTo(x, 200 + jy); g.stroke(); }
  g.lineWidth = 9;
  g.fillStyle = "#2e2a36"; g.beginPath(); g.ellipse(140, 92, 92, 14, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(84, 92); g.quadraticCurveTo(84, 24, 140, 24); g.quadraticCurveTo(196, 24, 196, 92); g.closePath(); g.fill(); g.stroke();
};
/** a speech bubble with three wavy "talk" lines, 300 x 220 */
export const fxTalk = (p: Pen, u = 0) => {
  const g = p.g; g.lineJoin = "round"; g.strokeStyle = HINK; g.lineWidth = 10; g.fillStyle = "#ffffff";
  g.beginPath(); g.ellipse(160, 96, 130, 82, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(60, 150); g.lineTo(24, 210); g.lineTo(104, 168); g.fill(); g.stroke();
  g.fillStyle = "#ffffff"; g.fillRect(62, 148, 40, 16);
  g.lineWidth = 9; g.lineCap = "round";
  for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 0; x <= 150; x += 10) g.lineTo(84 + x, 66 + k * 32 + 7 * Math.sin(x * 0.12 + u * 8 + k)); g.stroke(); }
};
/** a ring of "touch" sparks where the brush meets skin, 240 x 240 (t 0..1 grows the ring) */
export const fxTouch = (p: Pen, t = 0, col = "#fff3b0") => {
  const g = p.g; g.lineCap = "round";
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.2, r0 = 30 + 50 * t, r1 = r0 + 34 * (1 - t);
    g.strokeStyle = HINK; g.lineWidth = 16; g.beginPath(); g.moveTo(120 + r0 * Math.cos(a), 120 + r0 * Math.sin(a)); g.lineTo(120 + r1 * Math.cos(a), 120 + r1 * Math.sin(a)); g.stroke();
    g.strokeStyle = col; g.lineWidth = 9; g.beginPath(); g.moveTo(120 + r0 * Math.cos(a), 120 + r0 * Math.sin(a)); g.lineTo(120 + r1 * Math.cos(a), 120 + r1 * Math.sin(a)); g.stroke();
  }
};
/** a big check mark (green) or cross (red), 200 x 200 */
export const fxCheck = (p: Pen, ok = true) => {
  const g = p.g; g.lineCap = "round"; g.lineJoin = "round";
  const pts: [number, number][][] = ok ? [[[30, 110], [80, 160], [174, 44]]] : [[[44, 44], [156, 156]], [[156, 44], [44, 156]]];
  for (const s of pts) {
    g.strokeStyle = HINK; g.lineWidth = 46; g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.strokeStyle = ok ? "#4fb85a" : "#e2453c"; g.lineWidth = 28; g.beginPath(); s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  }
};

// ======================= THE SPOTLIGHT EFFECT (2026-12-10) =======================
/** our hero: messy black curls, warm brown skin; in the experiment he wears the singer T-shirt, in bed a plain tee */
export const GUY: Outfit = { jacket: "#f6f3ec", pants: "#3a4a6a", boots: "#e8e4da", hat: "hair", hair: "#1c1412", skin: "#c48a62", bare: true, print: true };
export const GUY_PJ: Outfit = { jacket: "#6f8fc8", pants: "#4a5a8a", boots: "#c48a62", hat: "hair", hair: "#1c1412", skin: "#c48a62", bare: true };
/** the two psychologists (our own cartoons, not likenesses): a woman in a mustard cardigan, a bearded man in a blazer */
export const PSY1: Outfit = { jacket: "#d9a441", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#6a3a20", longHair: true, glasses: true, skin: "#f0c8a0", buttons: "#7a5a2a" };
export const PSY2: Outfit = { jacket: "#4a5a7a", pants: "#3a3440", boots: "#2a2020", hat: "hair", hair: "#3a2a20", beard: "#3a2a20", skin: "#e8b890", tie: "#c0505a" };
/** classmates, 2000: hoodies and tees in bright colours */
const CJ = ["#c0353a", "#2f8a6a", "#e0a23c", "#3f6fb5", "#8a5a9a", "#e86a4a", "#2f8a8a", "#b84a6a", "#5a7a3a", "#4a4a6a"];
const CH = ["#3a2a20", "#e0b050", "#6a3a20", "#1c1412", "#a0602a", "#2a2420", "#d8a050", "#4a2a1a", "#8a5a30", "#1c1412"];
const CS = ["#f0c8a0", "#e8b890", "#c48a62", "#f4d0b0", "#a8704c", "#f0c8a0", "#8a5a3c", "#f4d0b0", "#d0a078", "#e0b088"];
export const CLASSMATE = (v: number): Outfit => v % 3 === 1
  ? { jacket: CJ[v % 10], pants: "#3a4a6a", boots: "#f4f1ea", hat: "hair", hair: CH[v % 10], longHair: true, skin: CS[v % 10], bare: true }
  : { jacket: CJ[v % 10], pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: CH[v % 10], skin: CS[v % 10], glasses: v === 4 || v === 8, bare: true };

/** a thought cloud, 600 x 440, puffs trailing to the lower left; kind = what the thinker pictures; t animates it */
export const fxThought = (p: Pen, kind: "trip" | "hair" | "voice" | "shirt" | "pop", t = 0) => {
  const g = p.g; g.lineJoin = "round"; g.lineCap = "round";
  const cloud = () => { g.beginPath(); for (let k = 0; k <= 60; k++) { const a = (k / 60) * Math.PI * 2, r = 1 + 0.06 * Math.abs(Math.sin(a * 5)); g.lineTo(320 + 250 * r * Math.cos(a), 190 + 150 * r * Math.sin(a)); } g.closePath(); };
  g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = 12;
  for (const [x, y, r] of [[96, 392, 22], [56, 424, 13]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
  cloud(); g.fill(); g.stroke();
  g.save(); cloud(); g.clip();
  const mini = (o: Outfit, x: number, y: number, s: number, mode: "stand" | "fall" | "stroll", expr: "shock" | "nervous" | "scream" | "pained", ph = 0, rot = 0) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.translate(-300, -975);
    bodyFront(new Pen(g), o, { mode, expr, phase: ph, light: -2.3, seed: 3 }); g.restore();
  };
  if (kind === "trip") { // a floor line, a crowd of little heads, our hero mid-trip
    g.fillStyle = "#e8e2d4"; g.fillRect(0, 300, 640, 200);
    g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 300); g.lineTo(640, 300); g.stroke();
    const fall = t > 0.45, k = fall ? Math.min(1, (t - 0.45) / 0.2) : 0;
    mini(GUY_PJ, 290 + 60 * t, 300, 0.32, fall ? "fall" : "stroll", fall ? "scream" : "nervous", (t * 3) % 1, k * 1.3);
    if (fall) { for (const [x, y] of [[430, 130], [470, 170]]) { g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(x, y, 10 + 8 * k, 0, 7); g.fill(); } }
  } else if (kind === "hair" || kind === "voice" || kind === "pop") {
    const tone = kind === "voice" ? "#f2a0a0" : "#f4d0b0";
    g.fillStyle = tone; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.ellipse(320, 210, 92, 104, 0, 0, 7); g.fill(); g.stroke();
    if (kind === "hair") { // a wild tangle of hair
      g.strokeStyle = "#5a3a20"; g.lineWidth = 16;
      for (let k = 0; k < 11; k++) { const a = Math.PI * (1.05 + 0.9 * k / 10), w2 = 0.2 * Math.sin(t * 9 + k); g.beginPath(); g.moveTo(320 + 80 * Math.cos(a), 200 + 90 * Math.sin(a)); g.quadraticCurveTo(320 + 150 * Math.cos(a + 0.3 + w2), 190 + 160 * Math.sin(a + 0.3), 320 + 170 * Math.cos(a - 0.2), 190 + 170 * Math.sin(a - 0.2)); g.stroke(); }
      g.fillStyle = INK; for (const x of [290, 350]) { g.beginPath(); g.arc(x, 210, 11, 0, 7); g.fill(); }
      g.lineWidth = 8; g.strokeStyle = INK; g.beginPath(); g.moveTo(296, 262); g.quadraticCurveTo(320, 248, 344, 262); g.stroke();
    } else if (kind === "voice") { // red face, open mouth, a wobbly sound line
      g.fillStyle = INK; for (const x of [290, 350]) { g.beginPath(); g.arc(x, 196, 11, 0, 7); g.fill(); }
      g.fillStyle = "#7a2030"; g.beginPath(); g.ellipse(320, 262, 30, 22, 0, 0, 7); g.fill();
      g.strokeStyle = "#3f6fb5"; g.lineWidth = 10;
      for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 0; x <= 110; x += 8) g.lineTo(420 + x, 160 + k * 40 + 14 * Math.sin(x * 0.2 + t * 12 + k)); g.stroke(); }
    } else { // pop: the hero's own nervous face
      g.fillStyle = INK; for (const x of [290, 350]) { g.beginPath(); g.arc(x, 200, 13, 0, 7); g.fill(); }
      g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); for (let x = 0; x <= 60; x += 6) g.lineTo(290 + x, 262 + 6 * Math.sin(x * 0.3)); g.stroke();
    }
  } else if (kind === "shirt") { // a T-shirt with a big brown stain
    g.fillStyle = "#e0a23c"; g.strokeStyle = INK; g.lineWidth = 11;
    g.beginPath(); g.moveTo(250, 90); g.lineTo(180, 130); g.lineTo(210, 190); g.lineTo(240, 176); g.lineTo(240, 320); g.lineTo(400, 320); g.lineTo(400, 176); g.lineTo(430, 190); g.lineTo(460, 130); g.lineTo(390, 90);
    g.quadraticCurveTo(320, 130, 250, 90); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "rgba(106,58,30,0.92)"; g.beginPath();
    for (let k = 0; k <= 20; k++) { const a = (k / 20) * Math.PI * 2, r = 38 + (k % 2 ? 14 : -4); g.lineTo(330 + r * Math.cos(a), 236 + r * Math.sin(a)); } g.fill();
  }
  g.restore();
};
/** sleepy "z z z", 260 x 300; t floats them up */
export const fxZzz = (p: Pen, t = 0) => {
  const g = p.g; g.lineJoin = "round"; g.lineCap = "round";
  for (let k = 0; k < 3; k++) {
    const u = (t + k / 3) % 1, s = 30 + 26 * u, x = 60 + 120 * u + 20 * k, y = 260 - 220 * u, a = Math.min(1, 4 * (1 - u));
    g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = 0.42 * s;
    g.beginPath(); g.moveTo(x - s / 2, y - s / 2); g.lineTo(x + s / 2, y - s / 2); g.lineTo(x - s / 2, y + s / 2); g.lineTo(x + s / 2, y + s / 2); g.stroke();
    g.strokeStyle = "#9fc3ff"; g.lineWidth = 0.22 * s; g.stroke();
  }
  g.globalAlpha = 1;
};
