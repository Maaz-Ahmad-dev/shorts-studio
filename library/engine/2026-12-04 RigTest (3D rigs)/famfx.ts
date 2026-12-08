// Effect cards and outfits for "We're Like A Family". All original drawings: the "WE ARE FAMILY" poster, the candy
// bowl, and the flashback panel of a chaotic family dinner.
import { Pen, INK, Outfit } from "./toon";

// ---------------- outfits ----------------
/** the boss: navy suit, red tie, grey hair and moustache, glasses */
export const BOSS: Outfit = { jacket: "#2f3a56", pants: "#2a3046", boots: "#2a2228", hat: "hair", hair: "#9a9aa2", moustache: "#7a7a82", glasses: true, tie: "#c8303a", skin: "#f2c8a4" };
/** the Gen Z candidate: oversized lavender hoodie, dark hair, unimpressed */
export const GENZ: Outfit = { jacket: "#b8a0e0", pants: "#3a3f52", boots: "#f4f1ea", hat: "hair", hair: "#3a2a20", skin: "#e8b896", bare: true };

// ---------------- the poster ----------------
/** "WE ARE FAMILY" motivational poster, 560 x 400 */
export const fxPoster = (p: Pen) => {
  const g = p.g;
  p.ol = 8;
  p.poly([[10, 10], [550, 10], [550, 390], [10, 390]], "#2a2e3a", 8);
  const gr = g.createLinearGradient(0, 30, 0, 370); gr.addColorStop(0, "#ffb26b"); gr.addColorStop(1, "#e86a8a");
  g.fillStyle = gr; g.fillRect(30, 30, 500, 340);
  // three stick-figure coworkers holding hands
  for (let k = 0; k < 3; k++) {
    const x = 150 + k * 130;
    g.fillStyle = "#2a2e3a"; g.beginPath(); g.arc(x, 120, 26, 0, 7); g.fill();
    g.strokeStyle = "#2a2e3a"; g.lineWidth = 10; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, 146); g.lineTo(x, 210); g.moveTo(x, 210); g.lineTo(x - 20, 250); g.moveTo(x, 210); g.lineTo(x + 20, 250); g.stroke();
    g.beginPath(); g.moveTo(x - 45, 170); g.lineTo(x + 45, 170); g.stroke();
  }
  g.fillStyle = "#ffffff"; g.font = '900 54px "Arial Black", Arial, sans-serif'; g.textAlign = "center"; g.fillText("WE ARE FAMILY", 280, 320);
  g.fillStyle = "#e8303a"; g.font = '48px Arial'; g.fillText("♥", 80, 80); g.fillText("♥", 480, 80);
};

// ---------------- the candy bowl ----------------
/** a glass bowl heaped with wrapped candies, 300 x 220 */
export const fxCandy = (p: Pen) => {
  const g = p.g;
  p.ol = 7;
  const cols = ["#e8303a", "#ffd23a", "#3fa0e0", "#5ad07a", "#ff8ac0", "#a070e0"];
  for (let k = 0; k < 11; k++) {
    const x = 70 + (k % 6) * 32 + (k > 5 ? 16 : 0), y = 90 - (k > 5 ? 22 : 0) - (k % 3) * 4;
    p.ell(x, y, 18, 14, cols[k % 6], 5);
    g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.ellipse(x - 5, y - 4, 5, 3, 0, 0, 7); g.fill();
  }
  p.poly([[30, 95], [270, 95], [240, 190], [60, 190]], "rgba(200,230,245,0.75)", 7);
  p.ell(150, 200, 70, 12, "#cfe8f4", 5);
};

// ---------------- the flashback ----------------
/** her family's dinner, a comic panel on 540 x 960: everyone yelling, food flying, the dog on the table */
export const fxFlashback = (p: Pen) => {
  const g = p.g;
  p.ol = 7;
  g.fillStyle = "#fff4dc"; g.fillRect(0, 0, 540, 960);
  // warm wallpaper stripes, a crooked family photo
  for (let x = 0; x < 540; x += 54) { g.fillStyle = x % 108 ? "#f6dcb0" : "#f2cf98"; g.fillRect(x, 0, 54, 560); }
  p.poly([[60, 70], [210, 60], [215, 170], [65, 180]], "#c89a5a", 6);
  // the table
  p.poly([[0, 600], [540, 600], [540, 960], [0, 960]], "#9a5a34", 0);
  p.poly([[-10, 560], [550, 560], [550, 640], [-10, 640]], "#f4f1ea", 7);
  // bean-head family members behind the table
  const head = (x: number, y: number, r: number, skin: string, hair: string, mouth: "O" | "grr" | "zzz" | "cry", shirt: string) => {
    p.ell(x, y + r * 1.4, r * 1.05, r * 1.1, shirt, 7);
    p.ell(x, y, r, r * 0.95, skin, 7);
    g.fillStyle = hair; g.beginPath(); g.ellipse(x, y - r * 0.45, r * 1.02, r * 0.6, 0, Math.PI, 0); g.fill();
    p.ell(x - r * 0.35, y, r * 0.09, r * 0.13, INK, 0); p.ell(x + r * 0.35, y, r * 0.09, r * 0.13, INK, 0);
    if (mouth === "O") p.ell(x, y + r * 0.45, r * 0.25, r * 0.3, "#7a1a2a", 4);
    if (mouth === "grr") { p.poly([[x - r * 0.4, y + r * 0.35], [x + r * 0.4, y + r * 0.35], [x + r * 0.3, y + r * 0.6], [x - r * 0.3, y + r * 0.6]], "#ffffff", 4); p.stroke([[x - r * 0.5, y - r * 0.35], [x - r * 0.1, y - r * 0.2]], 6); p.stroke([[x + r * 0.5, y - r * 0.35], [x + r * 0.1, y - r * 0.2]], 6); }
    if (mouth === "zzz") p.stroke([[x - r * 0.25, y + r * 0.45], [x + r * 0.25, y + r * 0.45]], 5);
    if (mouth === "cry") { p.ell(x, y + r * 0.5, r * 0.35, r * 0.25, "#7a1a2a", 4); for (const s of [-1, 1]) p.stroke([[x + s * r * 0.35, y + r * 0.1], [x + s * r * 0.45, y + r * 0.7]], 6, "#5ec8ff"); }
  };
  head(90, 400, 55, "#f0c09a", "#5a3a26", "grr", "#3f6fb5");     // dad yelling
  head(230, 380, 52, "#e8b896", "#2a1e1a", "O", "#d8503c");       // mom yelling back
  head(370, 420, 48, "#f0c09a", "#c89a5a", "zzz", "#8a6a9a");     // grandpa asleep
  head(470, 470, 36, "#f5c9a0", "#3a2a20", "cry", "#f2d23c");     // baby crying
  // speech bubbles
  const bubble = (x: number, y: number, w: number, txt: string, tail: number) => {
    p.ell(x, y, w, 46, "#ffffff", 6);
    p.poly([[x + tail * 10, y + 38], [x + tail * 40, y + 80], [x + tail * 30, y + 34]], "#ffffff", 5);
    g.fillStyle = INK; g.font = '900 34px "Arial Black", Arial, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, x, y + 2);
  };
  bubble(120, 250, 110, "#@%!!", -1);
  bubble(300, 200, 130, "WHO ATE IT?!", -1);
  g.fillStyle = INK; g.font = '900 40px "Arial Black", Arial'; g.fillText("Zzz", 420, 330);
  // the dog on the table eating the turkey, food flying
  p.ell(300, 620, 90, 44, "#c8864a", 7); p.ell(370, 590, 40, 36, "#c8864a", 7); p.ell(388, 584, 6, 7, INK, 0);
  p.ell(345, 570, 14, 26, "#8a5a34", 5); p.stroke([[220, 610], [190, 580]], 12, "#c8864a");
  p.ell(240, 655, 60, 30, "#d99a3a", 6); p.ell(240, 650, 40, 16, "#e8b45a", 0);
  for (const [x, y, c] of [[60, 520, "#5ad07a"], [480, 560, "#e8303a"], [150, 480, "#ffd23a"], [430, 250, "#e8a03c"]] as [number, number, string][]) p.ell(x, y, 16, 12, c, 5);
  // motion lines, a spilled glass
  for (const [x, y] of [[40, 470], [500, 520], [160, 520]]) p.stroke([[x - 20, y], [x + 20, y - 10]], 5);
  p.poly([[100, 700], [130, 700], [124, 760], [106, 760]], "rgba(200,230,245,0.8)", 5);
  g.fillStyle = "rgba(94,180,255,0.5)"; g.beginPath(); g.ellipse(170, 780, 70, 14, 0, 0, 7); g.fill();
  // wobbly comic border
  g.strokeStyle = INK; g.lineWidth = 22; g.strokeRect(11, 11, 518, 938);
};
export { INK };
