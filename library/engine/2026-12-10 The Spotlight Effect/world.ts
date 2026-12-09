// "The Woman Who Waited 18 Years" as one three.js scene: San Nicolas Island (sea, beach, dunes, the cliff, seal rocks,
// the whale-bone hut, the schooners) and Santa Barbara 1853 (adobe plaza, the mission, hills). update() poses shot `id`.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex, cloudHD, stoneHD, roofHD, beamHD, waterNear, waterFar } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, untone, twoTone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, ShotDef, ORIGIN, camAt, SetName, shipAt, hutOn, fireOn, boatOn, rp, bp, ROOM, BOARD, DOOR, STAGE, STAGE_Y, SEATS, SPOTS, HERO_SPOT, BEDR, MATTRESS, BLANKET, spotOn } from "./story";
import { ground, inland, ROCKS, HUT, FIRE, BOAT, CLIFF, tp, MISSION } from "./isle";

export const loadKit = () => Promise.resolve({} as Kit);

const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const TR = (x: number, y: number, z: number, ry: number, s: THREE.Vector3 = V(1, 1, 1)) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), s);
const cyl = (r0: number, r1: number, a: THREE.Vector3, b: THREE.Vector3, n = 10) => {
  const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), n);
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1)));
  return g;
};
const box = (b: Batch, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0, mm?: THREE.Matrix4) => {
  const g = boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile, true);
  b.add(g, m, mm);
};
const haloTex = () => ctex("bulbHalo", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.25, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
/** a lumpy rock: a subdivided dodecahedron with seeded radial jitter, flattened a bit */
const rockGeo = (r: number, seed: number, flat = 0.7) => {
  const g = new THREE.DodecahedronGeometry(r, 1), p = g.attributes.position as THREE.BufferAttribute, rr = rng(seed * 97 + 13);
  const key = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let s = key.get(k); if (s === undefined) { s = 0.78 + 0.4 * rr(); key.set(k, s); }
    p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * flat, p.getZ(i) * s);
  }
  g.computeVertexNormals();
  return g;
};
/** a rounded scrub bush */
const bushGeo = (seed: number) => {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position as THREE.BufferAttribute, rr = rng(seed * 31 + 7);
  const key = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let s = key.get(k); if (s === undefined) { s = 0.85 + 0.25 * rr(); key.set(k, s); }
    p.setXYZ(i, p.getX(i) * s, Math.max(-0.2, p.getY(i)) * s * 0.62, p.getZ(i) * s);
  }
  g.computeVertexNormals();
  return g;
};

// ---------------- painted textures ----------------
const grainTex = () => ctex("isleGrain", 512, 512, (g, r) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 2600; k++) { const d = r() < 0.5; g.fillStyle = d ? `rgba(90,70,50,${0.05 + 0.08 * r()})` : `rgba(255,255,255,${0.1 * r()})`; g.beginPath(); g.arc(r() * 512, r() * 512, 1 + 3 * r(), 0, 7); g.fill(); }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(110,90,60,${0.05 * r()})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + 50 * r(), 10 + 20 * r(), r() * 3, 0, 7); g.fill(); }
});
const adobeTex = (key: string, wm: number, hm: number, wall: string, door: boolean, nWin: number) => {
  const PX = 64, W = Math.round(wm * PX), H = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex("adobe" + key, W, H, (g, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < wm * hm * 3; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "150,110,70"},${0.04 + 0.06 * r()})`; g.beginPath(); g.ellipse(r() * W, r() * H, m(0.3 + 0.8 * r()), m(0.15 + 0.4 * r()), r() * 3, 0, 7); g.fill(); }
    // worn plaster showing adobe bricks near the ground
    for (let i = 0; i < wm; i++) { const x = r() * W, y = H - m(0.4 + 1.0 * r()); g.fillStyle = "rgba(170,110,70,0.35)"; g.fillRect(x, y, m(0.5), m(0.22)); g.fillRect(x + m(0.25), y + m(0.25), m(0.5), m(0.22)); }
    g.fillStyle = "rgba(140,90,60,0.4)"; g.fillRect(0, H - m(0.45), W, m(0.45)); // splash band
    const dw = m(1.1), dh = m(2.1);
    const cols = door ? nWin + 1 : nWin;
    for (let i = 0; i < cols; i++) {
      const cx = ((i + 0.5) * W) / cols;
      if (door && i === Math.floor(cols / 2)) {
        g.fillStyle = "#5a3a26"; g.fillRect(cx - dw / 2 - m(0.1), H - dh - m(0.1), dw + m(0.2), dh + m(0.1));
        g.fillStyle = "#7a4e32"; g.fillRect(cx - dw / 2, H - dh, dw, dh);
        g.strokeStyle = "rgba(40,25,15,0.6)"; g.lineWidth = 3; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(cx - dw / 2 + (k * dw) / 4, H - dh); g.lineTo(cx - dw / 2 + (k * dw) / 4, H); g.stroke(); }
      } else {
        const ww = m(0.9), wh = m(1.1), wy = H - m(2.4);
        g.fillStyle = "#5a3a26"; g.fillRect(cx - ww / 2 - m(0.08), wy - m(0.08), ww + m(0.16), wh + m(0.16));
        g.fillStyle = "#2a2230"; g.fillRect(cx - ww / 2, wy, ww, wh);
        g.fillStyle = "#7a4e32"; for (let k = 1; k < 5; k++) g.fillRect(cx - ww / 2 + (k * ww) / 5 - 2, wy, 5, wh); // wooden bars
        g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(cx - ww / 2 - m(0.12), wy + wh + m(0.08), ww + m(0.24), m(0.08));
      }
    }
  });
};
const dirtTex = () => ctex("plazaDirt", 1024, 1024, (g, r) => {
  g.fillStyle = "#d2b48a"; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "140,100,60" : "240,220,180"},${0.08 + 0.12 * r()})`; g.beginPath(); g.arc(r() * 1024, r() * 1024, 1 + 4 * r(), 0, 7); g.fill(); }
  for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(120,140,70,${0.15 * r()})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 30 + 60 * r(), 14 + 30 * r(), r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 14; k++) { g.strokeStyle = "rgba(120,85,50,0.18)"; g.lineWidth = 10; g.beginPath(); const y = r() * 1024; g.moveTo(0, y); g.bezierCurveTo(300, y + 60 * (r() - 0.5), 700, y + 60 * (r() - 0.5), 1024, y); g.stroke(); }
});
const sailTex = () => ctex("sailCloth", 256, 256, (g, r) => {
  g.fillStyle = "#f2ead6"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(140,120,90,0.25)"; g.lineWidth = 2; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let k = 0; k < 200; k++) { g.fillStyle = `rgba(150,130,100,${0.05 * r()})`; g.fillRect(r() * 256, r() * 256, 6, 3); }
});
const thatchTex = () => ctex("thatch", 512, 512, (g, r) => {
  g.fillStyle = "#a89058"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { const x = r() * 512, y = r() * 512; g.strokeStyle = `rgba(${r() < 0.5 ? "90,70,40" : "220,200,140"},${0.3 + 0.3 * r()})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 * (r() - 0.5), y + 30 + 20 * r()); g.stroke(); }
});

type Glow = { mesh: THREE.Mesh; halo: THREE.Sprite; base: THREE.Color };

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
  private cloudMaps: Record<"day" | "golden" | "storm", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private sets = {} as Record<SetName, THREE.Group>;
  private WU: Record<string, THREE.IUniform>;
  private foamU = { uFoamT: { value: 0 } };
  private sea: THREE.Mesh;
  private ship: THREE.Group; private sails: THREE.Object3D[] = [];
  private boat: THREE.Group; private hut!: THREE.Group; private fireG!: THREE.Group; private fireGlow: Glow | null = null;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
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
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      storm: [0, 1, 2, 3].map((k) => cloudHD(k + 10, LOOK.storm.cloud)) };
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); m.userData = { a: (i / 12) * Math.PI * 2 + 0.3, d: 620 + (i % 3) * 60, h: 70 + (i % 4) * 30, w: 140 + (i % 4) * 34 };
      this.clouds.push(m); R.add(m);
    }
    for (const s of Object.keys(ORIGIN) as SetName[]) { this.sets[s] = new THREE.Group(); R.add(this.sets[s]); }

    // ---- the sea: depression-angle colour gradient + drifting crest/glint marks (bridge river shader) ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", WATER_DECL)
        .replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "sea1";
    const seaG = new THREE.PlaneGeometry(3200, 3200, 1, 1); seaG.rotateX(-Math.PI / 2);
    this.sea = new THREE.Mesh(seaG, waterM);
    this.sea.receiveShadow = true;
    this.sets.isle.add(this.sea);

    this.buildIsle();
    this.buildTown();
    this.buildRoom();
    this.buildBed();
    // ---- ships (posed per frame) ----
    this.ship = this.buildSchooner();
    this.sets.isle.add(this.ship);
    this.boat = this.buildRowboat();
    this.boat.position.set(...BOAT); this.boat.rotation.y = 0.5;
    this.sets.isle.add(this.boat);
  }

  // ======================= THE SEMINAR ROOM, CORNELL 2000 =======================
  private desks = new THREE.Group(); private cones = new THREE.Group(); private panes: THREE.MeshBasicMaterial[] = [];
  private buildRoom() {
    const G = this.sets.room, b = new Batch(), sh = new Batch(), db = new Batch();
    const { X0, X1, Z0, Z1, H } = ROOM, o = rp(0, 0);
    const X = (x: number) => o[0] + x;
    const wallM = lam("sWall", () => ({ map: ctex("sWallT", 512, 512, (g, r) => {
      g.fillStyle = "#e6e2d6"; g.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(120,120,140,${0.03 * r()})`; g.fillRect(r() * 512, r() * 512, 30 + 60 * r(), 6 + 10 * r()); }
      g.fillStyle = "#c2523e"; g.fillRect(0, 384, 512, 128); g.fillStyle = "#8a3426"; g.fillRect(0, 376, 512, 10);
    }) }));
    const floorM = lam("sFloor", () => ({ map: ctex("sCarpet", 512, 512, (g, r) => {
      g.fillStyle = "#4f6a8c"; g.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 4000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "30,40,70" : "140,160,200"},${0.12 * r()})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
      g.strokeStyle = "rgba(30,40,70,0.25)"; g.lineWidth = 6; for (let x = 0; x < 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    }) }));
    const ceilM = lam("sCeil", () => ({ color: "#f4f1ea" }));
    const oak = lam("sOak", () => ({ map: beamHD(), color: "#b8834e" }));
    const steel = lam("sSteel", () => ({ color: "#5d666e" }));
    const deskTop = lam("sDeskTop", () => ({ color: "#d9c39a" }));
    const chairM = lam("sChair", () => ({ color: "#3f6fb5" }));
    box(sh, floorM, X(X0), -0.1, Z0, X(X1), 0, Z1, 1);
    box(sh, ceilM, X(X0), H, Z0, X(X1), H + 0.1, Z1);
    const wall = (x0: number, z0: number, x1: number, z1: number) => {
      const w = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, H);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 2.5);
      const m = new THREE.Mesh(g, wallM); m.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); m.lookAt((x0 + x1) / 2 + (z1 - z0), H / 2, (z0 + z1) / 2 - (x1 - x0));
      m.receiveShadow = true; G.add(m);
    };
    wall(X(X1), Z0, X(X0), Z0); wall(X(X0), Z1, X(X1), Z1); wall(X(X0), Z0, X(X0), Z1); wall(X(X1), Z1, X(X1), Z0);
    // the whiteboard: aluminium frame, marker doodles (a bell curve, arrows, little stick heads)
    box(b, steel, X(BOARD.x - BOARD.w / 2 - 0.06), BOARD.y - BOARD.h / 2 - 0.06, Z0, X(BOARD.x + BOARD.w / 2 + 0.06), BOARD.y + BOARD.h / 2 + 0.06, Z0 + 0.04);
    const wb = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), lam("sBoard", () => ({ map: ctex("sBoardT", 1024, 362, (g) => {
      g.fillStyle = "#fbfbf7"; g.fillRect(0, 0, 1024, 362);
      g.lineCap = "round"; g.lineJoin = "round";
      g.strokeStyle = "#2f5fb5"; g.lineWidth = 7; g.beginPath(); g.moveTo(80, 300); g.lineTo(460, 300); g.moveTo(80, 300); g.lineTo(80, 60); g.stroke();
      g.strokeStyle = "#c0353a"; g.beginPath(); for (let x = 0; x <= 360; x += 6) g.lineTo(90 + x, 300 - 220 * Math.exp(-(((x - 180) / 70) ** 2))); g.stroke();
      g.strokeStyle = "#2a2a2a"; g.lineWidth = 6;
      for (let k = 0; k < 5; k++) { const x = 600 + k * 70; g.beginPath(); g.arc(x, 150, 22, 0, 7); g.moveTo(x, 172); g.lineTo(x, 230); g.stroke(); }
      g.strokeStyle = "#2f8a4a"; g.beginPath(); g.moveTo(560, 290); g.lineTo(940, 290); g.moveTo(900, 270); g.lineTo(940, 290); g.lineTo(900, 310); g.stroke();
      g.strokeStyle = "#c0353a"; g.beginPath(); g.ellipse(670, 150, 50, 60, 0, 0, 7); g.stroke();
    }) })));
    wb.position.set(X(BOARD.x), BOARD.y, Z0 + 0.045); wb.receiveShadow = true; G.add(wb);
    box(b, steel, X(BOARD.x - BOARD.w / 2), BOARD.y - BOARD.h / 2 - 0.08, Z0, X(BOARD.x + BOARD.w / 2), BOARD.y - BOARD.h / 2 - 0.05, Z0 + 0.1);
    // the door (front wall, right): frame, panel, a little window, a handle
    const dM = lam("sDoor", () => ({ map: beamHD(), color: "#9a6a3e" }));
    box(b, lam("sFrame", () => ({ color: "#f4f1ea" })), X(DOOR.x - DOOR.w / 2 - 0.08), 0, Z0, X(DOOR.x + DOOR.w / 2 + 0.08), DOOR.h + 0.08, Z0 + 0.05);
    box(b, dM, X(DOOR.x - DOOR.w / 2), 0, Z0 + 0.02, X(DOOR.x + DOOR.w / 2), DOOR.h, Z0 + 0.08);
    box(b, lam("sDoorWin", () => ({ color: "#bcd4ec" })), X(DOOR.x - 0.16), 1.35, Z0 + 0.081, X(DOOR.x + 0.16), 1.8, Z0 + 0.09);
    box(b, steel, X(DOOR.x + DOOR.w / 2 - 0.16), 1.0, Z0 + 0.08, X(DOOR.x + DOOR.w / 2 - 0.06), 1.05, Z0 + 0.14);
    // windows on the left wall (bright sky by day, dark at night)
    for (const z of [-1.8, 1.4, 4.2]) {
      const pm = new THREE.MeshBasicMaterial({ map: ctex("sWin", 256, 256, (g) => {
        const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#8fbff0"); gr.addColorStop(1, "#dcecf8"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
        g.fillStyle = "#4f8a4a"; g.beginPath(); g.ellipse(60, 250, 90, 60, 0, 0, 7); g.ellipse(210, 256, 80, 70, 0, 0, 7); g.fill();
        g.fillStyle = "#f4f1ea"; g.fillRect(122, 0, 12, 256); g.fillRect(0, 122, 256, 12);
      }), color: new THREE.Color(1.15, 1.15, 1.15), fog: false });
      this.panes.push(pm);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.5), pm);
      pane.position.set(X(X0) + 0.02, 1.75, z); pane.rotation.y = Math.PI / 2; G.add(pane);
      box(b, lam("sFrame", () => ({ color: "#f4f1ea" })), X(X0), 0.95, z - 0.85, X(X0) + 0.12, 1.0, z + 0.85);
    }
    // posters on the right wall, ceiling light panels, a wall clock
    const postC = ["#3f6fb5", "#e0a23c", "#2f8a6a"];
    [-2.4, 0.4, 3.0].forEach((z, k) => {
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.0), lam("sPoster" + k, () => ({ map: ctex("sPosterT" + k, 192, 256, (g) => {
        g.fillStyle = postC[k]; g.fillRect(0, 0, 192, 256); g.fillStyle = "#fbf8f0"; g.fillRect(16, 16, 160, 120);
        g.fillStyle = ["#c0353a", "#3f6fb5", "#e0a23c"][k]; g.beginPath(); g.arc(96, 76, 40, 0, 7); g.fill();
        g.fillStyle = "rgba(255,255,255,0.8)"; for (let i = 0; i < 4; i++) g.fillRect(24, 160 + i * 20, 144 - i * 22, 8);
      }) })));
      pm.position.set(X(X1) - 0.02, 1.7, z); pm.rotation.y = -Math.PI / 2; G.add(pm);
    });
    for (const z of [-2, 1, 4]) for (const x of [-2.5, 2.5]) box(b, lam("sPanel", () => ({ color: "#ffffff", emissive: new THREE.Color(0.35, 0.35, 0.33) })), X(x - 0.6), H - 0.02, z - 0.3, X(x + 0.6), H, z + 0.3);
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), lam("sClock", () => ({ map: ctex("sClockT", 256, 256, (g) => {
      g.fillStyle = "#fbf8f0"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = "#2a2a2a"; g.stroke();
      g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 50); g.moveTo(128, 128); g.lineTo(180, 150); g.stroke();
    }) })));
    clock.position.set(X(2.0), 2.7, Z0 + 0.03); G.add(clock);
    // desks + chairs at every seat (hidden for the spotlight finale)
    for (const s of SEATS) {
      const dz = s[2] - 0.45;
      box(db, deskTop, s[0] - 0.42, 0.72, dz - 0.25, s[0] + 0.42, 0.76, dz + 0.2, 1);
      for (const [lx, lz] of [[-0.38, -0.22], [0.34, -0.22], [-0.38, 0.14], [0.34, 0.14]]) box(db, steel, s[0] + lx, 0, dz + lz, s[0] + lx + 0.04, 0.72, dz + lz + 0.04);
      box(db, chairM, s[0] - 0.22, 0.42, s[2] - 0.2, s[0] + 0.22, 0.46, s[2] + 0.2, 1);
      box(db, chairM, s[0] - 0.22, 0.46, s[2] + 0.17, s[0] + 0.22, 0.95, s[2] + 0.21);
      for (const [lx, lz] of [[-0.2, -0.18], [0.16, -0.18], [-0.2, 0.15], [0.16, 0.15]]) box(db, steel, s[0] + lx, 0, s[2] + lz, s[0] + lx + 0.03, 0.42, s[2] + lz + 0.03);
    }
    // the stage at the back (+z): wooden deck and a deep blue velvet curtain with gold trim
    const S0 = STAGE;
    box(b, oak, S0[0] - 2.6, 0, S0[2] - 1.0, S0[0] + 2.6, STAGE_Y, Z1, 1);
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(5.2, H), lam("sCurtain", () => ({ map: ctex("sCurtainT", 512, 256, (g) => {
      for (let x = 0; x < 512; x++) { const k = 0.7 + 0.3 * Math.sin(x * 0.09); g.fillStyle = `rgb(${Math.round(58 * k)},${Math.round(52 * k)},${Math.round(140 * k)})`; g.fillRect(x, 0, 1, 256); }
      g.fillStyle = "#e8c45a"; g.fillRect(0, 0, 512, 16); g.fillRect(0, 240, 512, 16);
    }) })));
    curtain.position.set(S0[0], H / 2, Z1 - 0.03); curtain.rotation.y = Math.PI; curtain.receiveShadow = true; G.add(curtain);
    // spotlight cones + pools of light (finale only): additive, unlit, no ink
    const coneTex = ctex("sCone", 64, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,240,200,0.9)"); gr.addColorStop(0.5, "rgba(255,230,180,0.45)"); gr.addColorStop(1, "rgba(255,220,160,0.25)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    });
    const poolTex = ctex("sPool", 256, 256, (g) => {
      const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "rgba(255,236,190,1)"); gr.addColorStop(0.7, "rgba(255,226,170,0.75)"); gr.addColorStop(1, "rgba(255,220,160,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    });
    const coneM = new THREE.MeshBasicMaterial({ map: coneTex, color: new THREE.Color(0.2, 0.18, 0.13), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, fog: false });
    const poolM = new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(0.9, 0.82, 0.62), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    for (const p of [...SPOTS, HERO_SPOT]) {
      const y0 = p === HERO_SPOT ? STAGE_Y : 0, h = H - y0;
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.66, h, 40, 1, true), coneM);
      cone.position.set(p[0], y0 + h / 2, p[2]); cone.layers.set(NOINK); cone.renderOrder = 4; this.cones.add(cone);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), poolM);
      pool.rotation.x = -Math.PI / 2; pool.position.set(p[0], y0 + 0.012, p[2]); pool.layers.set(NOINK); pool.renderOrder = 0.6; this.cones.add(pool);
      box(b, lam("sLamp", () => ({ color: "#2a2a30" })), p[0] - 0.12, H - 0.25, p[2] - 0.12, p[0] + 0.12, H, p[2] + 0.12);
    }
    G.add(this.cones, this.desks);
    b.build(G); sh.build(G, false); db.build(this.desks);
  }

  // ======================= THE BEDROOM AT 3 AM =======================
  private buildBed() {
    const G = this.sets.bed, b = new Batch(), sh = new Batch();
    const { X0, X1, Z0, Z1, H } = BEDR, o = bp(0, 0);
    const X = (x: number) => o[0] + x;
    const wallM = lam("bWall", () => ({ map: ctex("bWallT", 512, 512, (g, r) => {
      g.fillStyle = "#5f8f9a"; g.fillRect(0, 0, 512, 512);
      for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x, 0, 22, 512); }
      for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(30,50,60,${0.05 * r()})`; g.fillRect(r() * 512, r() * 512, 40, 8); }
    }) }));
    box(sh, lam("bFloor", () => ({ map: beamHD(), color: "#b07a4a" })), X(X0), -0.1, Z0, X(X1), 0, Z1, 1);
    box(sh, lam("bCeil", () => ({ color: "#e8e4da" })), X(X0), H, Z0, X(X1), H + 0.1, Z1);
    const wall = (x0: number, z0: number, x1: number, z1: number) => {
      const w = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, H);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 2.5);
      const m = new THREE.Mesh(g, wallM); m.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); m.lookAt((x0 + x1) / 2 + (z1 - z0), H / 2, (z0 + z1) / 2 - (x1 - x0));
      m.receiveShadow = true; G.add(m);
    };
    wall(X(X1), Z0, X(X0), Z0); wall(X(X0), Z1, X(X1), Z1); wall(X(X0), Z0, X(X0), Z1); wall(X(X1), Z1, X(X1), Z0);
    // the bed: frame, headboard, mattress, pillow, a patchwork quilt over the hero
    const wood = lam("bWood", () => ({ map: beamHD(), color: "#8a5a34" }));
    box(b, wood, X(-1.2), 0, Z0 + 0.02, X(1.1), 0.4, -0.72, 1);
    box(b, wood, X(-1.25), 0, Z0 + 0.02, X(-1.15), 1.15, -0.72);
    box(b, wood, X(1.05), 0, Z0 + 0.02, X(1.12), 0.7, -0.72);
    box(b, lam("bMat", () => ({ color: "#f2efe6" })), X(-1.15), 0.4, Z0 + 0.05, X(1.05), MATTRESS, -0.76);
    const pil = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), lam("bPillow", () => ({ color: "#dfe8f4" })));
    pil.scale.set(0.3, 0.12, 0.42); pil.position.set(X(-0.86), MATTRESS + 0.1, -1.27); pil.castShadow = true; pil.receiveShadow = true; G.add(pil);
    const quilt = lam("bQuilt", () => ({ map: ctex("bQuiltT", 512, 512, (g) => {
      const cols = ["#e8a03c", "#5d9a5a", "#c0506a", "#3f6fb5", "#f2c23c", "#8a6a9a"];
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = cols[(x + y * 2) % 6]; g.fillRect(x * 64, y * 64, 64, 64); }
      g.strokeStyle = "rgba(255,255,255,0.55)"; g.setLineDash([10, 10]); g.lineWidth = 4;
      for (let x = 0; x <= 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(512, x); g.stroke(); }
    }) }));
    box(b, quilt, X(BLANKET.x0), MATTRESS - 0.02, BLANKET.z0, X(BLANKET.x1), BLANKET.top, BLANKET.z1, 1);
    box(b, quilt, X(BLANKET.x0), 0.3, BLANKET.z1, X(BLANKET.x1), BLANKET.top, BLANKET.z1 + 0.04, 1); // the quilt hanging over the side
    // nightstand + glowing alarm clock (3:07)
    box(b, wood, X(-1.85), 0, -1.7, X(-1.3), 0.58, -1.15, 1);
    box(b, lam("bClockBody", () => ({ color: "#2a2a30" })), X(-1.72), 0.58, -1.5, X(-1.42), 0.72, -1.4);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.1), new THREE.MeshBasicMaterial({ map: ctex("bClockF", 256, 100, (g) => {
      g.fillStyle = "#120808"; g.fillRect(0, 0, 256, 100); g.fillStyle = "#ff3a2a"; g.font = "bold 78px 'Courier New', monospace"; g.textAlign = "center"; g.fillText("3:07", 128, 80);
    }), color: new THREE.Color(1.6, 1.3, 1.3), fog: false }));
    face.position.set(X(-1.57), 0.65, -1.395); G.add(face);
    // the window above the bed: night sky, a moon, stars, curtains
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), new THREE.MeshBasicMaterial({ map: ctex("bWinT", 256, 210, (g, r) => {
      const gr = g.createLinearGradient(0, 0, 0, 210); gr.addColorStop(0, "#0e1636"); gr.addColorStop(1, "#2a3a70"); g.fillStyle = gr; g.fillRect(0, 0, 256, 210);
      g.fillStyle = "#ffffff"; for (let k = 0; k < 40; k++) g.fillRect(r() * 256, r() * 160, 2, 2);
      g.fillStyle = "#fff4cc"; g.beginPath(); g.arc(180, 60, 26, 0, 7); g.fill(); g.fillStyle = "#0e1636"; g.beginPath(); g.arc(194, 52, 24, 0, 7); g.fill();
      g.fillStyle = "#1a2244"; g.fillRect(0, 170, 256, 40); for (let x = 0; x < 256; x += 30) g.fillRect(x, 150 + (x % 3) * 8, 22, 40);
      g.fillStyle = "#ffd27a"; for (let x = 6; x < 256; x += 30) g.fillRect(x, 175, 5, 6);
      g.fillStyle = "#e8e4da"; g.fillRect(124, 0, 8, 210); g.fillRect(0, 100, 256, 8);
    }), color: new THREE.Color(1.1, 1.1, 1.1), fog: false }));
    win.position.set(X(0.2), 1.75, Z0 + 0.02); G.add(win);
    box(b, lam("bFrame", () => ({ color: "#e8e4da" })), X(-0.4), 1.24, Z0, X(0.8), 1.3, Z0 + 0.1);
    for (const s of [-1, 1]) box(b, lam("bCurtain", () => ({ color: "#c0506a" })), X(0.2 + s * 0.62 - 0.12), 1.15, Z0 + 0.03, X(0.2 + s * 0.62 + 0.12), 2.4, Z0 + 0.09);
    // a poster and a desk with a chair on the right
    const post = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.85), lam("bPoster", () => ({ map: ctex("bPosterT", 192, 272, (g) => {
      g.fillStyle = "#2a2440"; g.fillRect(0, 0, 192, 272); g.fillStyle = "#f2c23c"; g.beginPath(); g.arc(96, 110, 60, 0, 7); g.fill();
      g.fillStyle = "#e8508a"; g.beginPath(); g.moveTo(30, 260); g.lineTo(96, 150); g.lineTo(162, 260); g.fill();
    }) })));
    post.position.set(X(X1) - 0.02, 1.6, -0.6); post.rotation.y = -Math.PI / 2; G.add(post);
    box(b, wood, X(1.2), 0.72, 0.2, X(1.85), 0.76, 1.3, 1);
    for (const [lx, lz] of [[1.22, 0.22], [1.8, 0.22], [1.22, 1.24], [1.8, 1.24]]) box(b, wood, X(lx), 0, lz, X(lx + 0.04), 0.72, lz + 0.04);
    box(b, lam("bRug", () => ({ color: "#d8a050" })), X(-0.9), 0.0, -0.6, X(0.9), 0.015, 0.7);
    b.build(G); sh.build(G, false);
  }

  // ======================= SAN NICOLAS ISLAND =======================
  private buildIsle() {
    const G = this.sets.isle;
    // ---- terrain: one height-field mesh with painted vertex colours (wet sand, sand, dry scrub grass, cliff rock) ----
    const X0 = -190, X1 = 190, Z0 = -32, Z1 = 170, ST = 1.0;
    const nx = Math.round((X1 - X0) / ST) + 1, nzz = Math.round((Z1 - Z0) / ST) + 1;
    const pos = new Float32Array(nx * nzz * 3), col = new Float32Array(nx * nzz * 3), uv = new Float32Array(nx * nzz * 2);
    const c = new THREE.Color(), cWet = new THREE.Color("#b89a72"), cSand = new THREE.Color("#ead6a6"), cSand2 = new THREE.Color("#dcc490"),
      cDry = new THREE.Color("#c4b47a"), cGreen = new THREE.Color("#8fa45a"), cRock = new THREE.Color("#a3927e"), cDeep = new THREE.Color("#8a8a70");
    const H = (x: number, z: number) => ground(x, z);
    for (let j = 0; j < nzz; j++) for (let i = 0; i < nx; i++) {
      const x = X0 + i * ST, z = Z0 + j * ST, y = H(x, z), k = j * nx + i;
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = x / 6; uv[k * 2 + 1] = z / 6;
      const d = inland(x, z), sl = Math.hypot(H(x + 0.5, z) - H(x - 0.5, z), H(x, z + 0.5) - H(x, z - 0.5));
      const n = 0.5 + 0.5 * Math.sin(x * 0.23 + z * 0.17) * Math.cos(z * 0.31 - x * 0.07);
      if (y < 0.05) c.copy(cWet).lerp(cDeep, Math.min(1, -y / 2));
      else if (y < 0.35 && d < 6) c.copy(cWet).lerp(cSand, (y - 0.05) / 0.3);
      else { c.copy(cSand).lerp(cSand2, n); const gk = THREE.MathUtils.smoothstep(d, 7, 14); if (gk > 0) c.lerp(new THREE.Color().copy(cDry).lerp(cGreen, n), gk); }
      if (sl > 0.75) c.lerp(cRock, THREE.MathUtils.smoothstep(sl, 0.75, 1.3));
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    const idx: number[] = [];
    for (let j = 0; j < nzz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
      if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[d * 3 + 1], pos[e * 3 + 1]) < -1.5) continue;
      idx.push(a, d, b, b, d, e);
    }
    const tg = new THREE.BufferGeometry();
    tg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); tg.setAttribute("color", new THREE.BufferAttribute(col, 3)); tg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    tg.setIndex(idx); tg.computeVertexNormals();
    const gt = grainTex(); gt.wrapS = gt.wrapT = THREE.RepeatWrapping;
    const terrM = twoTone(new THREE.MeshLambertMaterial({ vertexColors: true, map: gt }));
    const base = terrM.onBeforeCompile;
    terrM.onBeforeCompile = (sh, r) => {
      base.call(terrM, sh, r);
      Object.assign(sh.uniforms, this.foamU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vTW;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvTW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      // surf: a white foam band that washes up and back over the wet sand
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vTW;\nuniform float uFoamT;")
        .replace("#include <color_fragment>", `#include <color_fragment>
  { float run = 0.07 + 0.07 * sin(uFoamT * 1.3 + vTW.x * 0.05) + 0.03 * sin(uFoamT * 2.9 + vTW.x * 0.21);
    float band = smoothstep(run - 0.05, run - 0.015, vTW.y) * (1.0 - smoothstep(run - 0.01, run + 0.02, vTW.y));
    float lace = 0.6 + 0.4 * sin(vTW.x * 3.1 + vTW.z * 2.3 + uFoamT * 1.7);
    float under = 1.0 - smoothstep(-0.02, run - 0.03, vTW.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.98, 1.0), band * lace * 0.95);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.78, 0.82), under * 0.6); }`);
    };
    terrM.customProgramCacheKey = () => "isleTerrain2";
    const terr = new THREE.Mesh(tg, terrM);
    terr.receiveShadow = true; terr.castShadow = true;
    G.add(terr);

    // ---- props: rocks, scrub, driftwood ----
    const b = new Batch();
    const stoneM = lam("isleStone", () => ({ map: stoneHD("isleStoneHD", ["#b4a690", "#a89a84", "#bcae98", "#9c8e7a"], "#8a7c68") }));
    const darkStone = lam("isleWetStone", () => ({ color: "#6e6658" }));
    const bushM = [lam("bushA", () => ({ color: "#6f8a46" })), lam("bushB", () => ({ color: "#86964e" })), lam("bushC", () => ({ color: "#5e7a44" }))];
    const wood = lam("drift", () => ({ map: beamHD(), color: "#c8b498" }));
    const rr = rng(4242);
    // camera positions of every island shot: nothing big may sit within 3 m of a lens
    const lenses: THREE.Vector3[] = [];
    for (const s of SHOTS) if (s.set === "isle") for (let f = s.a; f < s.b; f += 4) lenses.push(V(...camAt(s.id, f).pos));
    const clear = (x: number, y: number, z: number, r: number) => lenses.every((l) => l.distanceTo(V(x, y, z)) > r + 2.5);
    // seal rocks
    for (const [x, z, r] of ROCKS) { const y = ground(x, z); if (clear(x, y, z, r)) b.add(rockGeo(r, Math.round(x * 7 + z)), darkStone, T(x, y + r * 0.1, z)); }
    // boulders along the beach toe and around the cliff foot
    for (let k = 0; k < 70; k++) {
      const a = rr() * Math.PI * 2, rad = CLIFF.rx * (1.0 + 0.25 * rr()), x = CLIFF.x + Math.cos(a) * rad, z = CLIFF.z + Math.sin(a) * CLIFF.rz * (1.0 + 0.25 * rr());
      const y = ground(x, z), r = 0.6 + 1.8 * rr();
      if (y < 4 && clear(x, y, z, r)) b.add(rockGeo(r, k + 100), k % 3 ? stoneM : darkStone, T(x, Math.max(y, -0.6) + r * 0.15, z));
    }
    for (let k = 0; k < 40; k++) {
      const x = -50 + 110 * rr(), z = 6 + 18 * rr(), y = ground(x, z), r = 0.3 + 0.7 * rr();
      if (Math.hypot(x - HUT[0], z - HUT[2]) < 7 || !clear(x, y, z, r)) continue;
      b.add(rockGeo(r, k + 300), stoneM, T(x, y + r * 0.1, z));
    }
    // scrub on the dunes and hills, denser inland
    for (let k = 0; k < 1500; k++) {
      const x = -175 + 350 * rr(), z = 4 + 160 * rr(), d = inland(x, z);
      if (d < 9 + 6 * rr() || Math.hypot(x - HUT[0], z - HUT[2]) < 6) continue;
      const y = ground(x, z), s = 0.5 + 1.3 * rr() * Math.min(1, d / 40);
      if (!clear(x, y, z, s)) continue;
      b.add(bushGeo(k), bushM[k % 3], TR(x, y - 0.1, z, rr() * 6, V(s * (1 + 0.4 * rr()), s, s)));
    }
    // cliff-top scrub (her lookout stays clear)
    for (let k = 0; k < 90; k++) {
      const a = rr() * Math.PI * 2, rad = Math.sqrt(rr()) * 0.85, x = CLIFF.x + Math.cos(a) * CLIFF.rx * rad, z = CLIFF.z + Math.sin(a) * CLIFF.rz * rad;
      if (Math.hypot(x + 66, z + 4) < 6) continue;
      const y = ground(x, z), s = 0.4 + 0.8 * rr();
      if (clear(x, y, z, s)) b.add(bushGeo(k + 2000), bushM[k % 3], TR(x, y - 0.1, z, rr() * 6, V(s, s, s)));
    }
    // driftwood logs on the beach
    for (const [x, z, a, l] of [[-12, 3.5, 0.4, 3.2], [14, 4.5, -0.8, 2.4], [-24, 2.2, 1.2, 4.0], [16, 8.5, 2.0, 1.8]]) {
      const y = ground(x, z) + 0.12;
      b.add(cyl(0.16, 0.12, V(x - Math.cos(a) * l / 2, y, z - Math.sin(a) * l / 2), V(x + Math.cos(a) * l / 2, y, z + Math.sin(a) * l / 2), 8), wood);
    }
    // fire-pit ring of stones
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; const x = FIRE[0] + Math.cos(a) * 0.55, z = FIRE[2] + Math.sin(a) * 0.55; b.add(rockGeo(0.14, k + 500, 0.8), darkStone, T(x, ground(x, z) + 0.04, z)); }
    // a log seat by the fire
    b.add(cyl(0.2, 0.2, V(FIRE[0] - 2.2, FIRE[1] + 0.18, FIRE[2] - 0.6), V(FIRE[0] - 1.0, FIRE[1] + 0.18, FIRE[2] + 0.4), 10), wood);
    b.build(G);

    // ---- the whale-bone hut (shown once she has built it) ----
    this.hut = new THREE.Group();
    const hb = new Batch();
    const bone = lam("whaleBone", () => ({ color: "#efe4cc" }));
    const thatch = lam("hutThatch", () => ({ map: thatchTex() }));
    const [hx, hy, hz] = HUT;
    // brush-and-hide shell over the back half, opening toward the beach (-z)
    const shell = new THREE.SphereGeometry(1.9, 22, 12, 0, Math.PI * 1.25, 0, Math.PI / 2);
    shell.scale(1, 1.05, 1); shell.rotateY(-Math.PI * 0.125 + Math.PI);
    hb.add(shell, thatch, T(hx, hy - 0.05, hz));
    // curved rib bones standing in a ring and leaning in to meet over the top
    for (let k = 0; k < 11; k++) {
      const a = Math.PI * 0.95 - (k / 10) * Math.PI * 1.9 + Math.PI / 2, bx = hx + Math.cos(a) * 2.05, bz = hz + Math.sin(a) * 2.05;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 10; i++) { const u = i / 10, rr2 = 2.05 * (1 - 0.82 * u ** 1.6); pts.push(V(hx + Math.cos(a) * rr2, hy - 0.05 + 2.35 * Math.sin(u * Math.PI * 0.5), hz + Math.sin(a) * rr2)); }
      hb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.075 - 0.012 * (k % 3), 7, false), bone);
      hb.add(new THREE.SphereGeometry(0.1, 8, 6), bone, T(bx, hy, bz));
    }
    // a whale skull-ish jaw bone lying by the door, and a drying rack of two sticks + a cross bar
    hb.add(new THREE.TorusGeometry(0.9, 0.08, 6, 18, Math.PI * 0.8), bone, new THREE.Matrix4().compose(V(hx + 2.6, hy + 0.08, hz - 1.6), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.4)), V(1, 1, 1)));
    const stick = lam("hutStick", () => ({ map: beamHD(), color: "#8a6a4a" }));
    for (const dx of [-1, 1]) hb.add(cyl(0.04, 0.035, V(hx - 3 + dx * 0.8, hy, hz - 0.5), V(hx - 3 + dx * 0.8, hy + 1.7, hz - 0.5), 6), stick);
    hb.add(cyl(0.035, 0.035, V(hx - 3.9, hy + 1.6, hz - 0.5), V(hx - 2.1, hy + 1.6, hz - 0.5), 6), stick);
    hb.build(this.hut);
    G.add(this.hut);
    // ---- fire glow ----
    this.fireG = new THREE.Group();
    const fm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.0, 0.8), fog: false }));
    fm.position.set(FIRE[0], FIRE[1] + 0.25, FIRE[2]); fm.layers.set(NOINK); this.fireG.add(fm);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 0.6, 0.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.position.copy(fm.position); halo.scale.setScalar(2.2); halo.layers.set(NOINK); this.fireG.add(halo);
    this.fireGlow = { mesh: fm, halo, base: new THREE.Color(3.4, 2.0, 0.8) };
    G.add(this.fireG);
  }

  /** a two-masted schooner (~22 m), bow toward local +x */
  private buildSchooner() {
    const S = new THREE.Group(), b = new Batch();
    const hullM = lam("hull", () => ({ map: beamHD(), color: "#4a3428" })), stripe = lam("hullStripe", () => ({ color: "#d9b04a" }));
    const deckM = lam("deck", () => ({ map: beamHD(), color: "#c9a27a" })), mastM = lam("mast", () => ({ map: beamHD(), color: "#8a6440" }));
    const sailM = twoTone(new THREE.MeshLambertMaterial({ map: sailTex(), side: THREE.DoubleSide }));
    const shape = new THREE.Shape();
    shape.moveTo(-10, -2.4); shape.lineTo(5, -2.8); shape.quadraticCurveTo(10, -2.2, 12.5, 0); shape.quadraticCurveTo(10, 2.2, 5, 2.8); shape.lineTo(-10, 2.4); shape.quadraticCurveTo(-11, 0, -10, -2.4);
    const hull = new THREE.ExtrudeGeometry(shape, { depth: 3.2, bevelEnabled: false, curveSegments: 10 });
    hull.rotateX(Math.PI / 2); // extrude goes down (-y) from y = 0
    const hp = hull.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < hp.count; i++) { const y = hp.getY(i); if (y < -0.1) { const k = 0.62; hp.setX(i, hp.getX(i) * (0.92 + 0.08 * k)); hp.setZ(i, hp.getZ(i) * k); } }
    hull.translate(0, 1.6, 0); hull.computeVertexNormals();
    b.add(hull, hullM);
    const deck = new THREE.ShapeGeometry(shape, 10); deck.rotateX(-Math.PI / 2); deck.translate(0, 1.55, 0);
    b.add(deck, deckM);
    b.add(new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false }).rotateX(Math.PI / 2).scale(1.01, 1, 1.01).translate(0, 1.0, 0), stripe);
    // masts, bowsprit, cabin
    b.add(cyl(0.2, 0.14, V(3.5, 1.5, 0), V(3.5, 17, 0), 10), mastM);
    b.add(cyl(0.2, 0.14, V(-3.5, 1.5, 0), V(-3.5, 18, 0), 10), mastM);
    b.add(cyl(0.14, 0.08, V(11, 2.2, 0), V(17, 3.4, 0), 8), mastM);
    box(b, deckM, -8.5, 1.55, -1.4, -5.5, 2.5, 1.4);
    b.build(S);
    // gaff sails + jib (their own meshes: they disappear when the ship is at anchor)
    const sail = (pts: [number, number][], x0: number) => {
      const g = new THREE.BufferGeometry(), v: number[] = [], u: number[] = [];
      for (const i of [0, 1, 2, 0, 2, 3]) { const p = pts[i % pts.length]; v.push(x0 + p[0], p[1], 0.05); u.push(p[0] / 4, p[1] / 4); }
      g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, sailM); m.castShadow = true; m.receiveShadow = true; return m;
    };
    const main = sail([[0, 2.6], [-7.5, 2.4], [-7.0, 13.5], [0, 16.5]], -3.6);
    const fore = sail([[0, 2.6], [-6.2, 2.4], [-5.8, 12.5], [0, 15.5]], 3.4);
    const jibG = new THREE.BufferGeometry(); jibG.setAttribute("position", new THREE.Float32BufferAttribute([3.8, 2.4, 0, 16.5, 3.3, 0, 3.8, 15.5, 0], 3)); jibG.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 3, 0, 0, 3], 2)); jibG.computeVertexNormals();
    const jib = new THREE.Mesh(jibG, sailM); jib.castShadow = true;
    // rigging lines
    const rig = new Batch(), rope = lam("rope", () => ({ color: "#3a2a20" }));
    for (const [a, c2] of [[[3.5, 17, 0], [16.5, 3.4, 0]], [[3.5, 17, 0], [-3.5, 18, 0]], [[-3.5, 18, 0], [-10, 1.6, 0]], [[3.5, 17, 0], [3.5, 1.6, 2.6]], [[3.5, 17, 0], [3.5, 1.6, -2.6]], [[-3.5, 18, 0], [-3.5, 1.6, 2.4]], [[-3.5, 18, 0], [-3.5, 1.6, -2.4]]] as [number[], number[]][])
      rig.add(cyl(0.03, 0.03, V(a[0], a[1], a[2]), V(c2[0], c2[1], c2[2]), 4), rope);
    rig.build(S, false);
    this.sails = [main, fore, jib];
    S.add(main, fore, jib);
    return S;
  }
  private buildRowboat() {
    const S = new THREE.Group(), b = new Batch();
    const hullM = lam("rowHull", () => ({ map: beamHD(), color: "#7a5a3e" })), seat = lam("rowSeat", () => ({ map: beamHD(), color: "#c9a27a" }));
    const shape = new THREE.Shape();
    shape.moveTo(-2, -0.7); shape.lineTo(1.0, -0.8); shape.quadraticCurveTo(2.0, -0.5, 2.4, 0); shape.quadraticCurveTo(2.0, 0.5, 1.0, 0.8); shape.lineTo(-2, 0.7); shape.lineTo(-2, -0.7);
    const outer = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }); outer.rotateX(Math.PI / 2); outer.translate(0, 0.62, 0);
    const p = outer.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.1) p.setZ(i, p.getZ(i) * 0.5);
    outer.computeVertexNormals();
    b.add(outer, hullM);
    box(b, seat, -0.3, 0.45, -0.7, 0.0, 0.52, 0.7); box(b, seat, -1.5, 0.45, -0.65, -1.2, 0.52, 0.65);
    b.add(cyl(0.03, 0.03, V(-0.5, 0.6, 0.6), V(1.6, 0.1, 1.4), 5), seat);
    b.build(S);
    return S;
  }

  // ======================= SANTA BARBARA, 1853 =======================
  private buildTown() {
    const G = this.sets.town, b = new Batch(), O = tp(0, 0);
    const dirt = lam("plazaDirtM", () => { const t = dirtTex(); t.repeat.set(1, 1); return { map: t }; });
    const gnd = new THREE.PlaneGeometry(900, 900, 1, 1); gnd.rotateX(-Math.PI / 2);
    const uvA = gnd.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uvA.count; i++) uvA.setXY(i, uvA.getX(i) * 90, uvA.getY(i) * 90);
    b.add(gnd, dirt, T(O[0], 0, O[2]));
    const roofM = lam("tileRoof", () => ({ map: roofHD("#b8583a") }));
    const beamM = lam("adobeBeam", () => ({ map: beamHD(), color: "#6a4a32" }));
    const rr = rng(77);
    // adobe houses: one storey, thick plaster walls, low red tile roofs, some with a front porch (ramada)
    const adobe = (x: number, z: number, yaw: number, w: number, d: number, h: number, k: number, porch: boolean) => {
      const walls = ["#efe2c8", "#f2dcc0", "#e8d4b4", "#f4e8d4", "#ecd2b0"], wall = walls[k % walls.length];
      const m = TR(O[0] + x, 0, O[2] + z, yaw);
      const front = lam(`adF${k}`, () => ({ map: adobeTex(`F${k}`, w, h, wall, true, Math.max(1, Math.round(w / 3.2))) }));
      const side = lam(`adS${k}`, () => ({ map: adobeTex(`S${k}`, d, h, wall, false, 1) }));
      const hw = w / 2, hd = d / 2;
      const q = (a: number[], bb: number[], c: number[], dd: number[], mat: THREE.Material) => {
        const g = new THREE.BufferGeometry(), v = [a, bb, c, a, c, dd].flat();
        g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeVertexNormals();
        b.add(g, mat, m);
      };
      q([-hw, 0, hd], [hw, 0, hd], [hw, h, hd], [-hw, h, hd], front);
      q([hw, 0, -hd], [-hw, 0, -hd], [-hw, h, -hd], [hw, h, -hd], side);
      q([-hw, 0, -hd], [-hw, 0, hd], [-hw, h, hd], [-hw, h, -hd], side);
      q([hw, 0, hd], [hw, 0, -hd], [hw, h, -hd], [hw, h, hd], side);
      // low gable roof along x, tiles overhang
      const rh = 1.1, o = 0.5;
      const roofQ = (a: number[], bb: number[], c: number[], dd: number[]) => {
        const g = new THREE.BufferGeometry(), v = [a, bb, c, a, c, dd].flat(), uw = (w + 2 * o) / 3, vh = (hd + o) / 3;
        g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, uw, 0, uw, vh, 0, 0, uw, vh, 0, vh], 2)); g.computeVertexNormals();
        b.add(g, roofM, m);
      };
      roofQ([-hw - o, h - 0.2, hd + o], [hw + o, h - 0.2, hd + o], [hw + o, h + rh, 0], [-hw - o, h + rh, 0]);
      roofQ([hw + o, h - 0.2, -hd - o], [-hw - o, h - 0.2, -hd - o], [-hw - o, h + rh, 0], [hw + o, h + rh, 0]);
      const gw = lam(`adG${k}`, () => ({ color: wall }));
      for (const s of [-1, 1]) {
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(s < 0 ? [-hw, h, -hd, -hw, h, hd, -hw, h + rh, 0] : [hw, h, hd, hw, h, -hd, hw, h + rh, 0], 3)); g.computeVertexNormals();
        b.add(g, gw, m);
      }
      if (porch) {
        for (const px of [-hw + 0.4, 0, hw - 0.4]) b.add(cyl(0.09, 0.09, V(px, 0, hd + 2.0), V(px, h - 0.5, hd + 2.0), 8), beamM, m);
        box(b, beamM, -hw, h - 0.55, hd, hw, h - 0.45, hd + 2.2, 0, m);
        box(b, roofM, -hw - 0.1, h - 0.45, hd, hw + 0.1, h - 0.38, hd + 2.3, 0, m);
      }
    };
    // ring of houses around the plaza; north is left open for the mission
    const spots: [number, number, number, number, number, number, boolean][] = [
      [-19, -6, Math.PI / 2, 12, 7, 3.6, true], [-20, 9, Math.PI / 2, 10, 7, 3.4, false], [19, -7, -Math.PI / 2, 11, 7, 3.8, false], [20, 8, -Math.PI / 2, 12, 7, 3.5, true],
      [-8, 20, Math.PI, 11, 7, 3.6, true], [7, 21, Math.PI, 10, 6, 3.3, false], [-30, -18, Math.PI / 3, 9, 6, 3.2, false], [31, -18, -Math.PI / 3, 9, 6, 3.4, false],
      [-34, 18, Math.PI * 0.7, 10, 6, 3.4, false], [33, 20, -Math.PI * 0.7, 10, 6, 3.3, true], [-12, -16, Math.PI * 0.15, 7, 6, 3.2, false], [13, -16, -Math.PI * 0.15, 7, 6, 3.2, false],
    ];
    spots.forEach(([x, z, yaw, w, d, h, porch], k) => adobe(x, z, yaw, w, d, h, k, porch));
    // the mission: a long nave, a broad facade with a stepped pediment, two bell towers with domed caps and crosses
    {
      const [mx, , mz] = MISSION, wallM = lam("missionWall", () => ({ map: adobeTex("mission", 18, 11, "#f2e6cc", true, 2) })), plain = lam("missionPlain", () => ({ color: "#efe0c2" }));
      const trim = lam("missionTrim", () => ({ color: "#d9a86a" })), dark = lam("missionDark", () => ({ color: "#3a2a26" })), dome = lam("missionDome", () => ({ color: "#c8603a" }));
      box(b, plain, mx - 7, 0, mz - 42, mx + 7, 10, mz - 1); // nave
      b.add(new THREE.PlaneGeometry(14, 10), wallM, T(mx, 5, mz + 0.02));
      b.add(new THREE.BoxGeometry(14.6, 0.5, 1), trim, T(mx, 10.2, mz - 0.4));
      const ped = new THREE.Shape(); ped.moveTo(-7, 0); ped.lineTo(-4.5, 2.5); ped.lineTo(-2, 2.5); ped.lineTo(0, 4.4); ped.lineTo(2, 2.5); ped.lineTo(4.5, 2.5); ped.lineTo(7, 0);
      b.add(new THREE.ExtrudeGeometry(ped, { depth: 0.8, bevelEnabled: false }), plain, T(mx, 10.4, mz - 0.6));
      b.add(cyl(0.6, 0.6, V(mx, 12.2, mz + 0.25), V(mx, 12.2, mz + 0.3), 18), dark); // round window
      for (const s of [-1, 1]) {
        const tx = mx + s * 9.6;
        box(b, plain, tx - 2.6, 0, mz - 4.6, tx + 2.6, 13.5, mz + 0.4);
        box(b, trim, tx - 2.8, 13.5, mz - 4.8, tx + 2.8, 14.0, mz + 0.6);
        box(b, plain, tx - 2.0, 14.0, mz - 4.0, tx + 2.0, 17.0, mz - 0.2);
        box(b, dark, tx - 0.9, 14.6, mz - 0.22, tx + 0.9, 16.4, mz - 0.1); // bell opening
        box(b, trim, tx - 2.2, 17.0, mz - 4.2, tx + 2.2, 17.4, mz);
        const dm = new THREE.SphereGeometry(1.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); b.add(dm, dome, T(tx, 17.4, mz - 2.1));
        box(b, dark, tx - 0.07, 19.2, mz - 2.17, tx + 0.07, 20.6, mz - 2.03); box(b, dark, tx - 0.45, 20.0, mz - 2.17, tx + 0.45, 20.14, mz - 2.03);
      }
      for (let k = 0; k < 4; k++) box(b, lam("missionStep", () => ({ map: stoneHD() })), mx - 6 - k * 0.3, 0, mz + 0.3 + k * 0.5, mx + 6 + k * 0.3, 0.6 - k * 0.15, mz + 0.8 + k * 0.5);
    }
    // oaks round the edge, a hitching rail, a cart wheel
    const leaf = [lam("oakA", () => ({ color: "#5d7f3e" })), lam("oakB", () => ({ color: "#6f9046" }))], bark = lam("oakBark", () => ({ map: beamHD(), color: "#6a4e3a" }));
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * Math.PI * 2 + 0.2, rad = 46 + 18 * rr(), x = O[0] + Math.cos(a) * rad, z = O[2] + Math.sin(a) * rad;
      if (Math.abs(x - MISSION[0]) < 18 && z < O[2] - 20) continue;
      const s = 0.9 + 0.6 * rr();
      b.add(cyl(0.35 * s, 0.25 * s, V(x, 0, z), V(x, 3.2 * s, z), 8), bark);
      for (let i = 0; i < 4; i++) b.add(bushGeo(k * 5 + i), leaf[(k + i) % 2], TR(x + (i - 1.5) * 1.3 * s, 3.6 * s + (i % 2) * 0.8 * s, z + ((i * 7) % 3 - 1) * 1.1 * s, i, V(2.6 * s, 2.4 * s, 2.6 * s)));
    }
    b.add(cyl(0.06, 0.06, V(O[0] + 5.5, 0.95, O[2] - 1), V(O[0] + 5.5, 0.95, O[2] + 3.5), 6), beamM);
    for (const zz of [-1, 3.5]) b.add(cyl(0.07, 0.07, V(O[0] + 5.5, 0, O[2] + zz), V(O[0] + 5.5, 1.05, O[2] + zz), 6), beamM);
    // distant hills (the mountains behind Santa Barbara)
    const hillM = [lam("hillA", () => ({ color: "#8a9a62" })), lam("hillB", () => ({ color: "#9aa06a" })), lam("hillC", () => ({ color: "#7a8e5a" }))];
    for (let k = 0; k < 9; k++) {
      const x = O[0] - 420 + k * 105 + 30 * rr(), z = O[2] - 260 - 60 * rr(), s = 90 + 60 * rr();
      b.add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hillM[k % 3], TR(x, -4, z, 0, V(s * 1.4, s * 0.55, s)));
    }
    b.build(G);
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
    cam.fov = c.fov; cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    for (const k of Object.keys(this.sets) as SetName[]) this.sets[k].visible = k === s.set;
    const spot = spotOn(id);
    this.cones.visible = spot; this.desks.visible = !spot;
    for (const pm of this.panes) pm.color.setScalar(s.light === "stage" ? 0.06 : 1.15);
    const wide = dist > 60;
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 8, 12, 110);
    Rr = Math.max(Rr, wide ? 90 : 24);
    this.sun.position.copy(focus).addScaledVector(sunDir, 300); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 700; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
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
    if (wide && s.light !== "storm") { this.fog.near = 90; this.fog.far = 900; }
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" && !s.noSun;
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    const cm = s.light === "golden" ? "golden" : s.light === "storm" ? "storm" : "day";
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], d = m.userData as { a: number; d: number; h: number; w: number };
      m.visible = s.light !== "moon";
      const dd = s.light === "storm" ? d.d * 0.55 : d.d, hh = s.light === "storm" ? d.h * 0.6 : d.h;
      m.position.set(cam.position.x + Math.cos(d.a + t * 0.004) * dd, hh, cam.position.z + Math.sin(d.a + t * 0.004) * dd); m.scale.set(d.w, d.w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[cm][i % 4];
    }
    // ---- sea colours (on-screen targets, tone-map-inverted), surf ----
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    this.sea.position.set(cam.position.x, 0, cam.position.z);
    this.foamU.uFoamT.value = t * (s.light === "storm" ? 2.0 : 1.0);
    // ---- ships, hut, fire ----
    const sp = shipAt(id, f);
    this.ship.visible = sp.show;
    if (sp.show) {
      this.ship.position.set(sp.p[0], -0.35 + 0.18 * Math.sin(t * 1.3), sp.p[2]); this.ship.rotation.set(0.02 * Math.sin(t * 1.1), sp.yaw, 0.04 * Math.sin(t * 0.9 + 1) + sp.heel);
      for (const m of this.sails) m.visible = sp.sails;
    }
    this.boat.visible = boatOn(id, f);
    this.hut.visible = hutOn(id, f);
    const fire = fireOn(id, f);
    this.fireG.visible = fire;
    if (fire && this.fireGlow) this.fireGlow.halo.scale.setScalar(2.0 + 0.3 * Math.sin(f * 0.8) + 0.15 * Math.sin(f * 2.3));
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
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
      if (!p.always && !this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) e2.mesh.rotation.set(0, p.yaw, p.rot ?? 0);
      else if (p.upright) { e2.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.rot ?? 0); }
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w * (p.mirror ? -1 : 1), p.h, 1);
      e2.mesh.renderOrder = p.order ?? 0;
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    return focus;
  }
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));       // depression angle of the view ray
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);         // 1 at the horizon .. 0 at 24 deg down
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.25 * wTime, 0.45 * wTime);  // swell rolling in toward the beach
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;

export type { V3 } from "./isle";
