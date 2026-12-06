// Effect cards and outfits for "The Woman Who Waited 18 Years" (San Nicolas Island, 1835-1853). All original drawings.
import { Pen, INK, Outfit } from "./toon";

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
