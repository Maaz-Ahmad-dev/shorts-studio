// "We're Like A Family" as one three.js scene: the boss's office. update(id, f, camera) poses shot `id`.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, prop, setSight, quad, tri, inTheWay } from "./build";
import { ctex, cloudHD, planksHD, stoneHD, grassHD, beamHD, roofHD, cobbleHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { loadRig, RigKit, Rigged } from "./rig";
import {
  FPS, SHOTS, ShotDef, ORIGIN, at, camAt, SetName, V3, ROOM, DESK, DOOR, WINDOW, BOSS_P, GUY_P,
} from "./story";

export const loadKit = () => loadRig() as unknown as Promise<Kit>;

// ---------------- painted textures ----------------
const rr = (r: () => number, a: number, b: number) => a + (b - a) * r();
/** Alsatian half-timbered facade: pink sandstone ground floor (door or shop arch), plaster upper floors framed by dark
 *  oak posts, rails and St Andrew's crosses under each window, small leaded windows with diamond panes */
const PLASTER = ["#efe2c4", "#e9cf9a", "#e7c2a2", "#dfe0c6", "#f0d8b0", "#e2c8a8", "#ecd6a0"];
const OAK = ["#5e3a26", "#6a4430", "#4f3424", "#73472c"];
const timberTex = (key: string, wm: number, hm: number, si: number, door: boolean) => {
  const PX = Math.min(64, 2048 / Math.max(wm, hm)), W = Math.round(wm * PX), H = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex("tim" + key, W, H, (g, r) => {
    const plaster = PLASTER[si % PLASTER.length], oak = OAK[si % OAK.length];
    g.fillStyle = plaster; g.fillRect(0, 0, W, H);
    for (let i = 0; i < (wm * hm) / 2; i++) { // plaster mottling
      g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "120,90,60"},${rr(r, 0.03, 0.07)})`;
      g.beginPath(); g.ellipse(r() * W, r() * H, m(rr(r, 0.2, 0.9)), m(rr(r, 0.1, 0.5)), r() * 3, 0, 7); g.fill();
    }
    const gf = m(3.0); // ground floor of sandstone
    g.fillStyle = "#c48f7c"; g.fillRect(0, H - gf, W, gf);
    for (let y = H - gf; y < H; y += m(0.42)) for (let x = ((y / m(0.42)) % 2) * m(0.35); x < W; x += m(0.7)) {
      g.fillStyle = `rgba(${r() < 0.5 ? "150,90,80" : "220,170,150"},${rr(r, 0.12, 0.3)})`; g.fillRect(x + 1, y + 1, m(0.68), m(0.4));
    }
    g.fillStyle = "rgba(90,50,45,0.35)"; for (let y = H - gf; y < H; y += m(0.42)) g.fillRect(0, y, W, 2);
    const beam = (x0: number, y0: number, x1: number, y1: number, w = m(0.2)) => {
      g.strokeStyle = oak; g.lineWidth = w; g.lineCap = "butt"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = "rgba(255,225,190,0.16)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0 - w * 0.3); g.lineTo(x1, y1 - w * 0.3); g.stroke();
    };
    const floors = Math.max(1, Math.round((hm - 3.0) / 2.7)), fh = (H - gf) / floors, nWin = Math.max(1, Math.floor(wm / 2.0));
    for (let fl = 0; fl < floors; fl++) {
      const yb = H - gf - fl * fh, yt = yb - fh;
      beam(0, yb - m(0.1), W, yb - m(0.1), m(0.26)); // sill rail
      beam(0, yt + m(0.1), W, yt + m(0.1), m(0.22)); // head rail
      for (let i = 0; i <= nWin; i++) beam((i * W) / nWin, yt, (i * W) / nWin, yb, m(0.22));
      for (let i = 0; i < nWin; i++) {
        const x0 = (i * W) / nWin, x1 = ((i + 1) * W) / nWin, cx = (x0 + x1) / 2, ww = m(0.8), wh = fh * 0.46, wy = yt + fh * 0.2;
        // St Andrew's cross under the window, braces either side
        const yc0 = wy + wh + m(0.14), yc1 = yb - m(0.16);
        beam(cx - ww / 2 - m(0.05), yc0, cx + ww / 2 + m(0.05), yc1, m(0.16)); beam(cx + ww / 2 + m(0.05), yc0, cx - ww / 2 - m(0.05), yc1, m(0.16));
        if (r() < 0.6) { beam(x0 + m(0.1), yb, x0 + (x1 - x0) * 0.22, yt + m(0.2), m(0.15)); beam(x1 - m(0.1), yb, x1 - (x1 - x0) * 0.22, yt + m(0.2), m(0.15)); }
        // the window: frame, leaded diamond panes, a little flower box now and then
        g.fillStyle = oak; g.fillRect(cx - ww / 2 - m(0.08), wy - m(0.08), ww + m(0.16), wh + m(0.16));
        const gl = g.createLinearGradient(0, wy, 0, wy + wh); gl.addColorStop(0, "#9fb4d8"); gl.addColorStop(1, "#5c6aa6");
        g.fillStyle = gl; g.fillRect(cx - ww / 2, wy, ww, wh);
        g.save(); g.beginPath(); g.rect(cx - ww / 2, wy, ww, wh); g.clip();
        g.strokeStyle = "rgba(40,40,50,0.55)"; g.lineWidth = 1.5;
        for (let d = -wh; d < ww + wh; d += m(0.16)) { g.beginPath(); g.moveTo(cx - ww / 2 + d, wy); g.lineTo(cx - ww / 2 + d - wh, wy + wh); g.stroke(); g.beginPath(); g.moveTo(cx - ww / 2 + d - wh, wy); g.lineTo(cx - ww / 2 + d, wy + wh); g.stroke(); }
        g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(cx - ww / 2 + ww * 0.2, wy, m(0.05), wh);
        g.restore();
        g.fillStyle = oak; g.fillRect(cx - m(0.025), wy, m(0.05), wh);
        if (r() < 0.35) { // flower box
          g.fillStyle = "#7a4a2c"; g.fillRect(cx - ww / 2 - m(0.05), wy + wh + m(0.02), ww + m(0.1), m(0.16));
          for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? "#d8323a" : "#4c9a37"; g.beginPath(); g.arc(cx - ww / 2 + (k + 0.5) * ww / 6, wy + wh, m(0.07), 0, 7); g.fill(); }
        }
      }
    }
    beam(0, H - gf, W, H - gf, m(0.3));
    // ground floor: a round-arched door (or a shop arch), small barred windows
    const dw = m(1.15), dh = m(2.2), dx = door ? W / 2 : W * 0.3;
    g.fillStyle = "#e2b8a6"; g.beginPath(); g.moveTo(dx - dw / 2 - m(0.14), H); g.lineTo(dx - dw / 2 - m(0.14), H - dh + dw / 2); g.arc(dx, H - dh + dw / 2, dw / 2 + m(0.14), Math.PI, 0); g.lineTo(dx + dw / 2 + m(0.14), H); g.fill();
    g.fillStyle = "#6a3e26"; g.beginPath(); g.moveTo(dx - dw / 2, H); g.lineTo(dx - dw / 2, H - dh + dw / 2); g.arc(dx, H - dh + dw / 2, dw / 2, Math.PI, 0); g.lineTo(dx + dw / 2, H); g.fill();
    for (let x = dx - dw / 2 + m(0.15); x < dx + dw / 2; x += m(0.15)) { g.fillStyle = "rgba(30,15,8,0.45)"; g.fillRect(x - 1, H - dh, 2, dh); }
    g.fillStyle = "#3a2a20"; for (const y of [H - dh * 0.75, H - dh * 0.3]) g.fillRect(dx - dw / 2, y, dw, m(0.06));
    g.fillStyle = "#d9b04a"; g.beginPath(); g.arc(dx + dw / 3, H - dh * 0.45, m(0.05), 0, 7); g.fill();
    for (const wx of door ? [W * 0.17, W * 0.83] : [W * 0.72]) if (W > m(4)) {
      g.fillStyle = "#e2b8a6"; g.fillRect(wx - m(0.5), H - m(2.2), m(1.0), m(1.1));
      g.fillStyle = "#3d3a52"; g.fillRect(wx - m(0.4), H - m(2.1), m(0.8), m(0.9));
      g.fillStyle = "#2a2430"; for (let k = 1; k < 4; k++) g.fillRect(wx - m(0.4) + k * m(0.2) - 1, H - m(2.1), 3, m(0.9));
    }
    g.fillStyle = "rgba(60,40,30,0.3)"; g.fillRect(0, H - m(0.3), W, m(0.3));
  });
};
/** the steep front gable above the eaves: posts, a rail, one small attic window, a hoist beam */
const gableTex = (key: string, si: number) => ctex("gab" + key, 512, 512, (g, r) => {
  const plaster = PLASTER[si % PLASTER.length], oak = OAK[si % OAK.length];
  g.fillStyle = plaster; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "120,90,60"},0.05)`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 40, 20, 0, 0, 7); g.fill(); }
  g.strokeStyle = oak; g.lineWidth = 14;
  for (const y of [505, 300]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (const x of [128, 256, 384]) { g.beginPath(); g.moveTo(x, 512); g.lineTo(x, 0); g.stroke(); }
  g.lineWidth = 10; for (const [a, b] of [[128, 256], [384, 256]]) { g.beginPath(); g.moveTo(a, 505); g.lineTo(b, 300); g.stroke(); }
  g.fillStyle = oak; g.fillRect(226, 330, 60, 90); g.fillStyle = "#5c6aa6"; g.fillRect(234, 338, 44, 74);
  g.fillStyle = oak; g.fillRect(226, 150, 60, 70); g.fillStyle = "#4c5890"; g.fillRect(234, 158, 44, 54);
});
const sideTex = (key: string, si: number) => ctex("sid" + key, 256, 256, (g, r) => {
  g.fillStyle = PLASTER[si % PLASTER.length]; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "120,90,60"},0.05)`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 30, 14, 0, 0, 7); g.fill(); }
  g.strokeStyle = OAK[si % OAK.length]; g.lineWidth = 9;
  for (const y of [6, 128]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  for (const x of [5, 128, 251]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
});
/** pink Vosges sandstone ashlar */
const pinkStone = (key: string, base = "#c98e7e") => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0, row = 0; y < 512; y += 32, row++) for (let x = (row % 2) * 32; x < 512; x += 64) {
    g.fillStyle = `rgba(${r() < 0.5 ? "150,90,80" : "235,185,165"},${rr(r, 0.1, 0.3)})`; g.fillRect(x + 1, y + 1, 62, 30);
  }
  g.fillStyle = "rgba(100,55,50,0.35)"; for (let y = 0; y < 512; y += 32) g.fillRect(0, y, 512, 2);
});
/** the cathedral west front: three portals, tiers of tracery, the great rose window */
const cathFrontTex = () => ctex("cathFront", 768, 1536, (g, r) => {
  const W = 768, H = 1536;
  g.fillStyle = "#c98e7e"; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 24) { g.fillStyle = "rgba(100,55,50,0.25)"; g.fillRect(0, y, W, 2); }
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "140,80,70" : "240,195,175"},0.12)`; g.fillRect(r() * W, r() * H, 14, 6); }
  // vertical tracery strings (the "harp" of the Strasbourg front)
  g.strokeStyle = "rgba(110,60,55,0.7)"; g.lineWidth = 4;
  for (let x = 24; x < W; x += 26) { g.beginPath(); g.moveTo(x, 80); g.lineTo(x, H * 0.62); g.stroke(); }
  // rose window
  const cx = W / 2, cy = H * 0.42, R = 170;
  g.fillStyle = "#8a4e48"; g.beginPath(); g.arc(cx, cy, R + 26, 0, 7); g.fill();
  g.fillStyle = "#3a3a70"; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2; g.fillStyle = ["#c83a3a", "#3a6ac8", "#e8c45a", "#4a9a5a"][k % 4];
    g.beginPath(); g.ellipse(cx + Math.cos(a) * R * 0.62, cy + Math.sin(a) * R * 0.62, 28, 14, a, 0, 7); g.fill();
    g.strokeStyle = "#c98e7e"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke();
  }
  g.fillStyle = "#c98e7e"; g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.fill();
  // three gabled portals
  for (const [px, pw] of [[W * 0.18, 150], [W * 0.5, 210], [W * 0.82, 150]] as const) {
    const top = H - 470;
    g.fillStyle = "#8a4e48"; g.beginPath(); g.moveTo(px - pw / 2 - 20, H); g.lineTo(px - pw / 2 - 20, top + 60); g.lineTo(px, top - 120); g.lineTo(px + pw / 2 + 20, top + 60); g.lineTo(px + pw / 2 + 20, H); g.fill();
    g.fillStyle = "#3a2a2e"; g.beginPath(); g.moveTo(px - pw / 2, H); g.lineTo(px - pw / 2, top + 120); g.quadraticCurveTo(px - pw / 2, top, px, top - 30); g.quadraticCurveTo(px + pw / 2, top, px + pw / 2, top + 120); g.lineTo(px + pw / 2, H); g.fill();
    g.fillStyle = "#5a3a2a"; g.fillRect(px - pw / 2 + 14, H - 260, pw - 28, 260);
    g.strokeStyle = "#2a1a14"; g.lineWidth = 4; g.beginPath(); g.moveTo(px, H - 260); g.lineTo(px, H); g.stroke();
  }
  // gallery of statues under the rose
  for (let x = 40; x < W - 30; x += 46) { g.fillStyle = "#a86e62"; g.fillRect(x, H * 0.6, 30, 70); g.fillStyle = "#8a4e48"; g.beginPath(); g.arc(x + 15, H * 0.6 - 6, 12, 0, 7); g.fill(); }
});
const towerTex = () => ctex("cathTower", 256, 512, (g, r) => {
  g.fillStyle = "#c98e7e"; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 20) { g.fillStyle = "rgba(100,55,50,0.25)"; g.fillRect(0, y, 256, 2); }
  for (let k = 0; k < 200; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "140,80,70" : "240,195,175"},0.12)`; g.fillRect(r() * 256, r() * 512, 12, 5); }
  for (const x of [40, 152]) { g.fillStyle = "#3a2a2e"; g.fillRect(x, 120, 64, 300); g.beginPath(); g.moveTo(x, 120); g.lineTo(x + 32, 60); g.lineTo(x + 64, 120); g.fill(); g.fillStyle = "#6a6a90"; g.fillRect(x + 10, 130, 44, 280); }
});
const spireTex = () => ctex("cathSpire", 256, 512, (g) => {
  g.fillStyle = "#c08474"; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = "rgba(90,45,40,0.75)"; g.lineWidth = 5;
  for (let y = 0; y < 512; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  for (let x = 0; x < 256; x += 32) for (let y = 0; y < 512; y += 34) { g.fillStyle = "rgba(60,30,30,0.5)"; g.fillRect(x + 10, y + 8, 12, 18); }
});
const plasterTex = (key: string, base: string, wains: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "120,90,60"},0.05)`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 50, 24, 0, 0, 7); g.fill(); }
  g.fillStyle = wains; g.fillRect(0, 400, 512, 112);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x, 400, 3, 112); }
  g.fillStyle = "#3a2a20"; g.fillRect(0, 396, 512, 8); g.fillRect(0, 500, 512, 12);
});
const leadedTex = (key: string, cols: string[], night = false) => ctex(key, 256, 512, (g, r) => {
  g.fillStyle = "#3a2a20"; g.fillRect(0, 0, 256, 512);
  g.save(); g.beginPath(); g.moveTo(12, 512); g.lineTo(12, 128); g.arc(128, 128, 116, Math.PI, 0); g.lineTo(244, 512); g.clip();
  for (let y = 0; y < 512; y += 36) for (let x = 0; x < 256; x += 36) { g.fillStyle = night ? "#2a3060" : cols[Math.floor(r() * cols.length)]; g.fillRect(x, y, 36, 36); }
  g.strokeStyle = "#2a2028"; g.lineWidth = 4;
  for (let d = -512; d < 768; d += 36) { g.beginPath(); g.moveTo(d, 0); g.lineTo(d + 512, 512); g.stroke(); g.beginPath(); g.moveTo(d + 512, 0); g.lineTo(d, 512); g.stroke(); }
  g.restore();
});
const haloTex = () => ctex("bulbHalo", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.25, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const awningTex = (a: string, b: string) => ctex(`awn${a}${b}`, 256, 64, (g) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? b : a; g.fillRect(k * 32, 0, 32, 64); } });
const wallTex = (key: string, wall: string, wains: string, hM = 2.6) => ctex(key, 512, 512, (g, r) => {
  const Y = (m: number) => 512 - (m / hM) * 512;
  g.fillStyle = wall; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 200; k++) { g.fillStyle = `rgba(120,100,80,${0.03 + 0.04 * r()})`; g.fillRect(r() * 512, r() * Y(1.0), 10, 4); }
  g.fillStyle = wains; g.fillRect(0, Y(0.9), 512, 512 - Y(0.9));
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(0,0,0,0.14)"; g.fillRect(x, Y(0.86), 3, 512 - Y(0.86)); }
  g.fillStyle = "#5a4232"; g.fillRect(0, Y(0.95), 512, 8);
  g.fillStyle = "#3a2a20"; g.fillRect(0, 500, 512, 12);
});
const winTex = (key: string) => ctex(key, 256, 384, (g) => {
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) {
    const gr = g.createLinearGradient(0, 8 + j * 92, 0, 8 + (j + 1) * 92); gr.addColorStop(0, "#cfe4f6"); gr.addColorStop(1, "#eaf4fb"); g.fillStyle = gr;
    g.fillRect(8 + i * 120 + 4, 8 + j * 92 + 4, 112, 84);
  }
  g.fillStyle = "rgba(120,170,110,0.55)"; g.beginPath(); g.ellipse(70, 330, 80, 50, 0, 0, Math.PI * 2); g.fill();
});
const chalkTex = () => ctex("chalkboard2", 1024, 384, (g, r) => {
  g.fillStyle = "#2f4a3a"; g.fillRect(0, 0, 1024, 384);
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,255,255,${0.03 + 0.04 * r()})`; g.fillRect(r() * 1024, r() * 384, 60 + 80 * r(), 10); }
  g.strokeStyle = "rgba(240,240,230,0.75)"; g.lineWidth = 4; g.lineCap = "round";
  for (let row = 0; row < 5; row++) { g.beginPath(); let x = 80; g.moveTo(x, 70 + row * 60); while (x < 900 - row * 90) { x += 18; g.lineTo(x, 70 + row * 60 + 6 * Math.sin(x * 0.2 + row)); } g.stroke(); }
});
const dirtTex = () => ctex("pathDirt", 256, 512, (g, r) => {
  g.fillStyle = "#b8925e"; g.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,90,50" : "230,200,150"},0.25)`; g.beginPath(); g.arc(r() * 256, r() * 512, 2 + 4 * r(), 0, 7); g.fill(); }
  g.fillStyle = "rgba(90,140,60,0.6)"; for (let y = 0; y < 512; y += 6) { g.fillRect(0, y, 8 + 10 * r(), 4); g.fillRect(248 - 10 * r(), y, 18, 4); }
});

const cyl = (r0: number, r1: number, a: THREE.Vector3, b: THREE.Vector3, n = 10) => {
  const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), n);
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1)));
  return g;
};
const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const TR = (x: number, y: number, z: number, ry: number) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
const box = (b: Batch, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) =>
  b.add(boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile, true), m);
const unlit = (map: THREE.Texture | null, col: THREE.ColorRepresentation | THREE.Color = 0xffffff) =>
  new THREE.MeshBasicMaterial({ map, color: col instanceof THREE.Color ? col : new THREE.Color(col), fog: false });

/** town / shrine lens positions: houses and trees in the way are left out */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) {
    continue;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(s.id, f), o = V(...c.pos), look = V(...c.look), fw = look.clone().sub(o), len = Math.min(fw.length(), 60);
      fw.normalize();
      const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw), ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
      for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
        out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
    }
  }
  return out;
};

type Glow = { mesh: THREE.Mesh; halo: THREE.Sprite; base: THREE.Color };
const GLOW = new THREE.Color(3.2, 2.4, 1.3);
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private sets = {} as Record<SetName, THREE.Group>;
  private gates: { g: THREE.Group; s: number }[] = [];
  private flash: { gl: Glow; ph: number }[] = [];
  private recLight: Glow | null = null;
  private lamp: Glow | null = null;
  private lamps: Glow[] = [];
  private xmas = new THREE.Group();
  private candles: Glow[] = [];
  private bulb: Glow | null = null; private beam: THREE.Object3D[] = []; private cup: THREE.Group | null = null;
  private cones: THREE.Group[] = []; private knob: THREE.Group | null = null; private led: Glow | null = null; private toy: THREE.Group | null = null;
  private fan: THREE.Group | null = null;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  private cast3d: Rigged[] = [];
  private fill = new THREE.DirectionalLight("#ffe9d6", 1.1);
  constructor(_kit: Kit) {
    const R = this.root;
    this.cast3d = makeCast(_kit as unknown as RigKit);
    for (const c of this.cast3d) R.add(c.root);
    R.add(this.fill); R.add(this.fill.target);
    // ---- sky + light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    const disc = ctex("sunDisc", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc, color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); m.userData = { a: (i / 10) * Math.PI * 2 + 0.3, d: 620 + (i % 3) * 60, h: 90 + (i % 4) * 34, w: 130 + (i % 4) * 30 };
      this.clouds.push(m); R.add(m);
    }
    for (const s of Object.keys(ORIGIN) as SetName[]) { this.sets[s] = new THREE.Group(); R.add(this.sets[s]); }
    setSight(sightLines());

    // ---- shared materials ----
    const M = {
      floor: lam("dFloor", () => ({ map: planksHD() })),
      wood: lam("dWood", () => ({ map: beamHD(), color: "#c9a27a" })),
      dark: lam("dDarkWood", () => ({ map: beamHD(), color: "#7a5a44" })),
      oak: lam("dOak", () => ({ map: beamHD(), color: "#6a4632" })),
      iron: lam("dIron", () => ({ color: "#4a4c55" })),
      cream: lam("dCream", () => ({ color: "#efe4cc" })),
      white: lam("dWhite", () => ({ color: "#f4f1ea" })),
      black: lam("dBlack", () => ({ color: "#2a2830" })),
      pink: lam("dPink", () => ({ map: pinkStone("pinkA") })),
      grey: lam("dGreyStone", () => ({ map: stoneHD("dGreyHD", ["#cfc6b6", "#c4baa8", "#d8cfc0", "#bcb2a0"], "#9a8e7c") })),
      wax: lam("dWax", () => ({ color: "#f3ead2" })),
      basket: lam("dBasket", () => ({ color: "#b8864a" })),
    };
    const glowAt = (G: THREE.Group, x: number, y: number, z: number, r: number, col = GLOW, haloS = 0.9, list?: Glow[]) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshBasicMaterial({ color: col.clone(), fog: false }));
      mesh.position.set(x, y, z); mesh.layers.set(NOINK); G.add(mesh);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 0.8, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      halo.position.copy(mesh.position); halo.scale.setScalar(haloS); halo.layers.set(NOINK); G.add(halo);
      const gl = { mesh, halo, base: col.clone() };
      list?.push(gl);
      return gl;
    };
    const plane = (G: THREE.Group, mat: THREE.Material, w: number, h: number, x: number, y: number, z: number, ry = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.position.set(x, y, z); m.rotation.y = ry; G.add(m);
      return m;
    };
    const candle = (G: THREE.Group, b: Batch, x: number, y: number, z: number, h = 0.25) => {
      b.add(new THREE.CylinderGeometry(0.03, 0.035, h, 10), M.wax, T(x, y + h / 2, z));
      glowAt(G, x, y + h + 0.04, z, 0.022, new THREE.Color(3.5, 2.2, 0.9), 0.35, this.candles);
    };

    const chair = (G: THREE.Group, b: Batch, x: number, z: number, yaw: number, col: THREE.Material = M.wood) => {
      const m = TR(x, 0, z, yaw);
      b.add(boxGeo(V(-0.22, 0.42, -0.22), V(0.22, 0.47, 0.22), 0, true), col, m);
      b.add(boxGeo(V(-0.22, 0.47, -0.24), V(0.22, 0.95, -0.2), 0, true), col, m);
      for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) b.add(boxGeo(V(lx - 0.02, 0, lz - 0.02), V(lx + 0.02, 0.42, lz + 0.02), 0, true), M.iron, m);
    };
    const room = (b: Batch, ox: number, oz: number, X0: number, X1: number, Z0: number, Z1: number, H: number, floor: THREE.Material, wall: THREE.Material, ceil: THREE.Material) => {
      b.add(quad(V(ox + X0, 0, oz + Z1), V(ox + X1, 0, oz + Z1), V(ox + X1, 0, oz + Z0), V(ox + X0, 0, oz + Z0), (X1 - X0) / 3, (Z1 - Z0) / 3), floor);
      b.add(quad(V(ox + X0, H, oz + Z0), V(ox + X1, H, oz + Z0), V(ox + X1, H, oz + Z1), V(ox + X0, H, oz + Z1), 3, 3), ceil);
      b.add(quad(V(ox + X0, 0, oz + Z0), V(ox + X1, 0, oz + Z0), V(ox + X1, H, oz + Z0), V(ox + X0, H, oz + Z0), (X1 - X0) / 4, 1), wall);
      b.add(quad(V(ox + X0, 0, oz + Z1), V(ox + X0, 0, oz + Z0), V(ox + X0, H, oz + Z0), V(ox + X0, H, oz + Z1), (Z1 - Z0) / 4, 1), wall);
      b.add(quad(V(ox + X1, 0, oz + Z0), V(ox + X1, 0, oz + Z1), V(ox + X1, H, oz + Z1), V(ox + X1, H, oz + Z0), (Z1 - Z0) / 4, 1), wall);
      b.add(quad(V(ox + X1, 0, oz + Z1), V(ox + X0, 0, oz + Z1), V(ox + X0, H, oz + Z1), V(ox + X1, H, oz + Z1), (X1 - X0) / 4, 1), wall);
    };
    const tubeLight = (G: THREE.Group, x: number, y: number, z: number, along = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(along ? 0.3 : 1.3, 0.05, along ? 1.3 : 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.5), fog: false }));
      m.position.set(x, y - 0.03, z); m.layers.set(NOINK); G.add(m);
    };
    const shelf = (b: Batch, x0: number, x1: number, z: number, ys: number[], seed: number) => {
      for (const sy of ys) {
        box(b, M.oak, x0, sy, z, x1, sy + 0.05, z + 0.38);
        for (let k = 0, x = x0 + 0.05; x < x1 - 0.2; k++) {
          const w = 0.06 + 0.05 * (((k + seed) * 7) % 3), col = ["#8c2f3a", "#2f4f6a", "#5a6a3a", "#c8963a", "#3a2a2a", "#e0a53a"][(k * 5 + seed + Math.round(sy * 10)) % 6];
          box(b, lam("dBook" + col, () => ({ color: col })), x, sy + 0.05, z + 0.05, x + w, sy + 0.05 + 0.26 + 0.07 * ((k * 3 + seed) % 3), z + 0.33);
          x += w + 0.01;
        }
      }
      for (const xx of [x0, x1]) box(b, M.oak, xx - 0.03, 0, z, xx + 0.03, ys[ys.length - 1] + 0.5, z + 0.38);
    };
    const frame = (G: THREE.Group, x: number, y: number, z: number, w: number, h: number, ry: number, key: string, art: () => THREE.Texture) =>
      plane(G, lam("frame" + key, () => ({ map: art() })), w, h, x, y, z, ry);
    const lino = lam("dLino", () => ({ map: ctex("lino", 512, 512, (g, r) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#d8d2c0" : "#b8c4b0"; g.fillRect(x * 64, y * 64, 64, 64); } g.fillStyle = "rgba(0,0,0,0.1)"; for (let k = 0; k <= 8; k++) { g.fillRect(k * 64 - 1, 0, 2, 512); g.fillRect(0, k * 64 - 1, 512, 2); } for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(90,90,80,${0.04 * r()})`; g.fillRect(r() * 512, r() * 512, 6, 3); } }) }));
    const mint = lam("dMintWall", () => ({ map: wallTex("dMintT", "#e6eedc", "#8fb8a0", 3.2) }));
    const ceilM = lam("dCeil", () => ({ color: "#f2f0e8" }));
    const diploma = () => ctex("diploma", 256, 200, (g) => { g.fillStyle = "#5a3a26"; g.fillRect(0, 0, 256, 200); g.fillStyle = "#f6efdc"; g.fillRect(16, 16, 224, 168); g.fillStyle = "rgba(60,40,30,0.5)"; for (let k = 0; k < 5; k++) g.fillRect(50, 50 + k * 22, 156 - (k % 2) * 40, 5); g.fillStyle = "#c8323a"; g.beginPath(); g.arc(200, 150, 14, 0, 7); g.fill(); });
    const painting = () => ctex("boardArt", 256, 200, (g) => { g.fillStyle = "#8a6a2a"; g.fillRect(0, 0, 256, 200); g.fillStyle = "#a8c8e0"; g.fillRect(14, 14, 228, 172); g.fillStyle = "#5d8a4a"; g.beginPath(); g.moveTo(14, 186); g.lineTo(14, 120); g.quadraticCurveTo(90, 80, 150, 118); g.quadraticCurveTo(200, 140, 242, 110); g.lineTo(242, 186); g.fill(); g.fillStyle = "#f6e6a0"; g.beginPath(); g.arc(190, 60, 16, 0, 7); g.fill(); });
    const portrait = (key: string, coat: string) => () => ctex(key, 200, 256, (g) => { g.fillStyle = "#7a5a2a"; g.fillRect(0, 0, 200, 256); g.fillStyle = "#3a3a4a"; g.fillRect(14, 14, 172, 228); g.fillStyle = coat; g.beginPath(); g.moveTo(30, 242); g.quadraticCurveTo(100, 150, 170, 242); g.fill(); g.fillStyle = "#e8c8a8"; g.beginPath(); g.ellipse(100, 120, 34, 42, 0, 0, 7); g.fill(); g.fillStyle = "#cfc8bc"; g.fillRect(70, 76, 60, 16); });

    // ======== ROOM: the boss's office (grey-blue walls, a big desk, a leather chair, a city window, a door) ========
    {
      const G = this.sets.room, b = new Batch();
      const { X0, X1, Z0, Z1, H } = ROOM;
      const owall = lam("oWall", () => ({ map: wallTex("oWallT", "#dfe3ea", "#5f6f8f", H) }));
      const carpet = lam("oCarpet", () => ({ map: ctex("oCarpetT", 256, 256, (g, r) => { g.fillStyle = "#6f7a92"; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,50,70" : "200,210,230"},0.12)`; g.fillRect(r() * 256, r() * 256, 3, 3); } }) }));
      room(b, 0, 0, X0, X1, Z0, Z1, H, carpet, owall, ceilM);
      // the window: a sunny city skyline
      {
        const W = WINDOW;
        const city = ctex("oCity", 512, 420, (g, r) => {
          const gr = g.createLinearGradient(0, 0, 0, 420); gr.addColorStop(0, "#7fb4e8"); gr.addColorStop(1, "#d4e6f6"); g.fillStyle = gr; g.fillRect(0, 0, 512, 420);
          g.fillStyle = "#ffffff"; for (const [x, y, w] of [[90, 70, 70], [330, 50, 90]]) { g.beginPath(); g.ellipse(x, y, w, 18, 0, 0, 7); g.fill(); }
          for (let k = 0; k < 11; k++) { const x = k * 48 - 10 + 10 * r(), h = 120 + 200 * r(), w = 40 + 18 * r(); g.fillStyle = ["#8a9ab8", "#a8b4c8", "#7a8aa8", "#b4bccc"][k % 4]; g.fillRect(x, 420 - h, w, h); g.fillStyle = "rgba(255,255,230,0.55)"; for (let y = 420 - h + 10; y < 410; y += 18) for (let xx = x + 6; xx < x + w - 8; xx += 12) g.fillRect(xx, y, 6, 9); }
        });
        const wm = plane(G, unlit(city, new THREE.Color(1.08, 1.08, 1.08)), W.w, W.h, W.x, W.y, Z0 + 0.015); wm.layers.set(NOINK);
        box(b, M.white, W.x - W.w / 2 - 0.07, W.y - W.h / 2 - 0.07, Z0, W.x + W.w / 2 + 0.07, W.y - W.h / 2, Z0 + 0.06);
        box(b, M.white, W.x - W.w / 2 - 0.07, W.y + W.h / 2, Z0, W.x + W.w / 2 + 0.07, W.y + W.h / 2 + 0.07, Z0 + 0.06);
        for (const sx of [-1, 0, 1]) box(b, M.white, W.x + sx * W.w / 2 - 0.035, W.y - W.h / 2, Z0, W.x + sx * W.w / 2 + 0.035, W.y + W.h / 2, Z0 + 0.06);
        box(b, M.white, W.x - W.w / 2 - 0.12, W.y - W.h / 2 - 0.1, Z0, W.x + W.w / 2 + 0.12, W.y - W.h / 2 - 0.06, Z0 + 0.16);
      }
      // the door, right on the back wall, with a "PERSONNEL" plaque
      {
        const dx = DOOR.x;
        box(b, M.oak, dx - DOOR.w / 2 - 0.07, 0, Z0, dx + DOOR.w / 2 + 0.07, DOOR.h + 0.07, Z0 + 0.05);
        box(b, lam("oDoor", () => ({ map: beamHD(), color: "#b8885a" })), dx - DOOR.w / 2, 0, Z0 + 0.05, dx + DOOR.w / 2, DOOR.h, Z0 + 0.075);
        box(b, lam("oBrass", () => ({ color: "#d9b04a" })), dx - DOOR.w / 2 + 0.08, 1.0, Z0 + 0.075, dx - DOOR.w / 2 + 0.16, 1.06, Z0 + 0.12);
        plane(G, unlit(ctex("oExit", 256, 96, (g) => { g.fillStyle = "#3f8a5a"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#ffffff"; g.font = "bold 58px Arial Black, Arial"; g.textAlign = "center"; g.fillText("EXIT", 128, 70); }), new THREE.Color(1.3, 1.3, 1.3)), 0.42, 0.16, dx, DOOR.h + 0.22, Z0 + 0.012).layers.set(NOINK);
      }
      // the boss's desk: dark wood, a modesty panel toward the candidate, a nameplate, monitor, mug, papers, pens
      {
        const D = DESK, top = lam("oTop", () => ({ map: beamHD(), color: "#7a4e32" }));
        box(b, top, D.x0, D.y - 0.06, D.z0, D.x1, D.y, D.z1);
        box(b, lam("oPanel", () => ({ map: beamHD(), color: "#5e3a26" })), D.x0 + 0.02, 0.08, D.z1 - 0.05, D.x1 - 0.02, D.y - 0.06, D.z1 - 0.02);
        for (const lx of [D.x0 + 0.05, D.x1 - 0.05]) box(b, M.oak, lx - 0.04, 0, D.z0 + 0.03, lx + 0.04, D.y - 0.06, D.z1 - 0.03);
        // nameplate facing the candidate
        const np = ctex("oName", 256, 64, (g) => { g.fillStyle = "#2a2a30"; g.fillRect(0, 0, 256, 64); g.strokeStyle = "#d9b04a"; g.lineWidth = 5; g.strokeRect(4, 4, 248, 56); g.fillStyle = "#e8c45a"; g.font = "bold 36px Georgia, serif"; g.textAlign = "center"; g.fillText("THE BOSS", 128, 45); });
        box(b, lam("oNameBase", () => ({ color: "#2a2a30" })), -0.22, D.y, D.z1 - 0.16, 0.22, D.y + 0.015, D.z1 - 0.08);
        const npm = plane(G, unlit(np, new THREE.Color(1, 1, 1)), 0.4, 0.1, 0, D.y + 0.06, D.z1 - 0.1); npm.rotation.x = -0.25; npm.layers.set(NOINK);
        // monitor (we see its back from the candidate's side)
        box(b, M.black, 0.35, D.y + 0.2, D.z0 + 0.2, 0.85, D.y + 0.52, D.z0 + 0.24);
        box(b, M.black, 0.58, D.y, D.z0 + 0.22, 0.62, D.y + 0.2, D.z0 + 0.26);
        box(b, M.black, 0.5, D.y, D.z0 + 0.16, 0.7, D.y + 0.015, D.z0 + 0.32);
        // a mug, a paper stack, a pen cup
        b.add(cyl(0.045, 0.045, V(-0.62, D.y, D.z0 + 0.35), V(-0.62, D.y + 0.11, D.z0 + 0.35), 14), lam("oMug", () => ({ color: "#2f6fb5" })));
        box(b, M.white, -0.5, D.y, D.z1 - 0.42, -0.2, D.y + 0.06, D.z1 - 0.2);
        b.add(cyl(0.035, 0.035, V(0.3, D.y, D.z1 - 0.25), V(0.3, D.y + 0.1, D.z1 - 0.25), 12), M.iron);
        for (const [dx, col] of [[-0.01, "#d8303a"], [0.012, "#2f5f9a"]] as [number, string][]) b.add(cyl(0.006, 0.006, V(0.3 + dx, D.y + 0.08, D.z1 - 0.25), V(0.3 + dx * 3, D.y + 0.18, D.z1 - 0.25 + dx), 6), lam("oPen" + col, () => ({ color: col })));
      }
      // the boss's big leather chair (behind him) and the candidate's small chair (behind him)
      {
        const leather = lam("oLeather", () => ({ color: "#2e2a30" })), [bx, , bz] = BOSS_P;
        box(b, leather, bx - 0.32, 0.42, bz - 0.28, bx + 0.32, 0.52, bz + 0.25);
        box(b, leather, bx - 0.34, 0.5, bz - 0.36, bx + 0.34, 1.65, bz - 0.22);
        b.add(cyl(0.03, 0.03, V(bx, 0.05, bz), V(bx, 0.42, bz), 8), M.iron);
        box(b, M.iron, bx - 0.3, 0.02, bz - 0.03, bx + 0.3, 0.06, bz + 0.03); box(b, M.iron, bx - 0.03, 0.02, bz - 0.3, bx + 0.03, 0.06, bz + 0.3);
        chair(G, b, GUY_P[0], GUY_P[2] + 0.05, Math.PI, lam("oGuyChair", () => ({ color: "#8a8f9a" })));
      }
      // a filing cabinet and a tall plant in the left back corner, a bookshelf on the right wall
      box(b, lam("oCab", () => ({ color: "#9aa2b0" })), X0 + 0.05, 0, Z0 + 0.05, X0 + 0.55, 1.3, Z0 + 0.65);
      for (let k = 0; k < 3; k++) box(b, M.iron, X0 + 0.2, 0.3 + k * 0.4, Z0 + 0.65, X0 + 0.4, 0.33 + k * 0.4, Z0 + 0.68);
      b.add(cyl(0.18, 0.14, V(-2.5, 0, -2.9), V(-2.5, 0.4, -2.9), 14), lam("oPot", () => ({ color: "#c8703a" })));
      for (let k = 0; k < 7; k++) b.add(new THREE.SphereGeometry(0.22, 10, 8), lam("oLeaf", () => ({ color: "#4f8f4a" })), new THREE.Matrix4().compose(V(-2.5 + 0.15 * Math.sin(k * 2.1), 0.65 + k * 0.13, -2.9 + 0.12 * Math.cos(k * 2.1)), new THREE.Quaternion(), V(1, 1.3, 1)));
      shelf(b, X1 - 0.42, X1 - 0.02, -2.0, [0.5, 1.0, 1.5], 4);
      // a motivational poster behind the candidate: "INTEGRITY" over a mountain
      frame(G, 0.2, 1.75, Z1 - 0.012, 0.9, 1.1, Math.PI, "oPoster", () => ctex("oPosterT", 300, 370, (g) => {
        g.fillStyle = "#1e2a44"; g.fillRect(0, 0, 300, 370); const gr = g.createLinearGradient(0, 20, 0, 260); gr.addColorStop(0, "#ffb26b"); gr.addColorStop(1, "#7a5aa8"); g.fillStyle = gr; g.fillRect(20, 20, 260, 240);
        g.fillStyle = "#2e3a5a"; g.beginPath(); g.moveTo(20, 260); g.lineTo(130, 90); g.lineTo(190, 170); g.lineTo(230, 130); g.lineTo(280, 260); g.fill();
        g.fillStyle = "#f4f1ea"; g.beginPath(); g.moveTo(130, 90); g.lineTo(108, 124); g.lineTo(152, 124); g.fill();
        g.fillStyle = "#f4f1ea"; g.font = "bold 40px Georgia, serif"; g.textAlign = "center"; g.fillText("INTEGRITY", 150, 315);
        g.font = "16px Georgia, serif"; g.fillText("Always tell the truth.", 150, 345);
      }));
      // a frame of the boss with a trophy on the side wall
      frame(G, X0 + 0.012, 1.8, -1.6, 0.6, 0.75, Math.PI / 2, "oDiploma", diploma);
      for (const z of [-1.4, 1.6]) tubeLight(G, 0, H, z);
      b.build(G, false);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.sets) as SetName[]) this.sets[k].visible = k === s.set;
    const outdoor = false;
    const wide = false;
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 8, 12, 110);
    if (outdoor) Rr = Math.max(Rr, wide ? 70 : 24);
    this.sun.position.copy(focus).addScaledVector(sunDir, 260); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 560; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    // the dark stage (spotlight beat): the whole world drops to ~20 %; the cards are lit by their own `dim`
    const dk = 1;
    TONE.uLitCol.value.set(...L.lit).multiplyScalar(dk);
    TONE.uShadeCol.value.set(...L.shade).multiplyScalar(dk); TONE.uShadeLift.value.set(...L.lift).multiplyScalar(dk);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    if (wide) { this.fog.near = 70; this.fog.far = 560; }
    if (this.fan) this.fan.rotation.y = f * 0.32;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], d = m.userData as { a: number; d: number; h: number; w: number };
      m.visible = outdoor && s.light !== "night";
      m.position.set(cam.position.x + Math.cos(d.a) * d.d, d.h, cam.position.z + Math.sin(d.a) * d.d); m.scale.set(d.w, d.w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light === "golden" ? "golden" : "day"][i % 4];
    }
    // ---- per-set animated bits ----
    // police lights: red and blue alternate every 5 frames; the camera's red light blinks once a second
    for (const fl of this.flash) { const on = (Math.floor(f / 5) + fl.ph) % 2 === 0; fl.gl.mesh.visible = on; fl.gl.halo.scale.setScalar(on ? 1.6 : 0.01); }
    if (this.recLight) { const on = f % 30 < 20; this.recLight.mesh.visible = on; this.recLight.halo.scale.setScalar(on ? 0.3 : 0.01); }
    for (const cdl of this.candles) cdl.halo.scale.setScalar(0.3 + 0.05 * Math.sin(f * 0.9 + cdl.mesh.position.x * 7));
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    for (const c of this.cast3d) c.update(t);
    this.fill.position.copy(cam.position).add(V(0, 0.6, 0)); this.fill.target.position.copy(focus);
    void stage; void right;
    const st = { places: [], fx: [] } as unknown as ReturnType<typeof stage>;
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      const al = p.alpha ?? 1;
      a.mat.transparent = al < 1; a.mat.opacity = al; a.mat.alphaTest = al < 1 ? 0.02 : 0.5; a.mat.depthWrite = al >= 1;
      a.mat.color.setScalar(p.dim ?? 1);
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) e2.mesh.rotation.set(0, p.yaw, p.rot ?? 0);
      else if (p.upright) { e2.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.rot ?? 0); }
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    return focus;
  }
}

export { at };
export type { V3 };

// ---------------- the rig test cast ----------------
// She walks in along the desk front, turns to the boss, sits down backwards into the visitor chair and talks;
// he waits in his leather chair and starts talking once she is seated.
const HALF = Math.PI / 2;
const makeCast = (k: RigKit): Rigged[] => {
  const zS = GUY_P[2] - 0.33, x0 = 2.4, x1 = GUY_P[0], walk = (x0 - x1) / 0.975, tS = walk + 0.5;
  const her = new Rigged(k, "female", { shirt: "#e8a33c", pants: "#34547f", shoes: "#f2f2f2", hair: "Hair_Long", hairCol: "#3a2418" },
    [{ t: 0, clip: "Walk_Loop", loop: true }, { t: walk, clip: "Idle_Loop", loop: true }, { t: tS, clip: "Sitting_Enter" },
     { t: tS + 1.3, clip: "Sitting_Talking_Loop", loop: true }],
    [{ t: 0, x: x0, z: zS, yaw: -HALF }, { t: walk, x: x1, z: zS, yaw: -HALF }, { t: tS, x: x1, z: zS, yaw: -Math.PI }, { t: 99, x: x1, z: zS, yaw: -Math.PI }]);
  const him = new Rigged(k, "male", { shirt: "#2c3d5c", pants: "#26324a", shoes: "#3a2a20", longSleeves: true, hair: "Hair_SimpleParted", hairCol: "#2a2a2a" },
    [{ t: 0, clip: "Sitting_Idle_Loop", loop: true }, { t: tS + 1.5, clip: "Sitting_Talking_Loop", loop: true }],
    [{ t: 0, x: BOSS_P[0], z: BOSS_P[2] + 0.33, yaw: 0 }, { t: 99, x: BOSS_P[0], z: BOSS_P[2] + 0.33, yaw: 0 }]);
  return [her, him];
};
