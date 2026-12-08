// "She Survived the Titanic" as one three.js scene: the open sea with the three Olympic-class liners (Olympic/Titanic
// share a model, the white hospital ship Britannic), the cruiser HMS Hawke, lifeboats; and a small ship's cabin.
// update() poses shot `id` (the fleet comes from story.ts fleetAt).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex, cloudHD, beamHD, waterNear, waterFar } from "./paint";
import { LIGHTS, LOOK, LightPreset, Light } from "./lights";
import { TONE, CHAR, LFB, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, ShotDef, ORIGIN, camAt, SetName, rp, ROOM, WASH, PORT, fleetAt, Fleet, LINER, DECKBOAT } from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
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

// ---------------- painted textures ----------------
/** rows of round portholes / windows on a transparent strip (white dots: tinted per light by the material colour) */
const portTex = (key: string, rows: number, per: number, rr: number, square = false) => ctex("ports" + key, 2048, 128 * rows, (g) => {
  g.clearRect(0, 0, 2048, 128 * rows);
  g.fillStyle = "#ffffff";
  for (let j = 0; j < rows; j++) for (let i = 0; i < per; i++) {
    if (i % 17 === 8) continue; // gaps between window groups
    const x = (i + 0.5) * (2048 / per), y = 64 + j * 128;
    g.beginPath(); if (square) g.rect(x - rr, y - rr * 1.3, rr * 2, rr * 2.6); else g.arc(x, y, rr, 0, 7); g.fill();
  }
});
const crossTex = () => ctex("redCross", 256, 256, (g) => {
  g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#c8262e"; g.fillRect(96, 28, 64, 200); g.fillRect(28, 96, 200, 64);
});
const moonTex = () => ctex("moonDisc", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 100, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(170,180,210,0.35)"; for (const [x, y, r] of [[96, 100, 22], [150, 150, 16], [140, 86, 12], [100, 160, 10]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
});
const starTex = () => ctex("starField", 2048, 1024, (g) => {
  g.clearRect(0, 0, 2048, 1024);
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 700; i++) { const a = 0.3 + 0.7 * r(); g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(r() * 2048, r() * 1024, 0.8 + 1.8 * r() ** 3, 0, 7); g.fill(); }
});

type Kind = "olympic" | "britannic";
type ShipParts = { g: THREE.Group; ports: THREE.MeshBasicMaterial[]; props: THREE.Object3D[] };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite; private moon: THREE.Sprite; private stars: THREE.Mesh;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "storm", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private sets = {} as Record<SetName, THREE.Group>;
  private WU: Record<string, THREE.IUniform>;
  private sea: THREE.Mesh;
  private ships = {} as Record<"A" | "B" | "BR" | "HAWKE" | "BOAT" | "BOAT2", ShipParts>;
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
    this.sets.sea.add(this.sea);

    // the moon (night) and a star dome
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), color: new THREE.Color(2.2, 2.3, 2.6), fog: false, depthWrite: false, transparent: true }));
    this.moon.renderOrder = -0.5; this.moon.frustumCulled = false; this.moon.layers.set(NOINK); R.add(this.moon);
    const st = starTex(); st.wrapS = THREE.RepeatWrapping;
    this.stars = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), new THREE.MeshBasicMaterial({ map: st, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false, color: new THREE.Color(1.4, 1.4, 1.6) }));
    st.repeat.set(3, 1);
    this.stars.renderOrder = -0.8; this.stars.frustumCulled = false; this.stars.layers.set(NOINK); R.add(this.stars);

    this.buildCabin();
    this.ships.A = this.buildLiner("olympic");
    this.ships.B = this.buildLiner("olympic");
    this.ships.BR = this.buildLiner("britannic");
    this.ships.HAWKE = this.buildHawke();
    this.ships.BOAT = this.buildLifeboat(2.0);
    this.ships.BOAT2 = this.buildLifeboat(2.0);
    for (const k of Object.keys(this.ships) as (keyof World["ships"])[]) { const g = this.ships[k].g; g.rotation.order = "YZX"; g.visible = false; this.sets.sea.add(g); }
  }

  // ======================= THE CABIN =======================
  private buildCabin() {
    const G = this.sets.cabin, b = new Batch(), sh = new Batch();
    const { X0, X1, Z0, Z1, H } = ROOM, o = rp(0, 0);
    const X = (x: number) => o[0] + x;
    const wallM = lam("cWall", () => ({ map: ctex("cWallT", 512, 512, (g, r) => {
      g.fillStyle = "#f1e6cc"; g.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(150,120,80,${0.03 * r()})`; g.fillRect(r() * 512, r() * 512, 30 + 60 * r(), 6 + 10 * r()); }
      // mahogany panelling on the lower 40 %, with panel frames
      g.fillStyle = "#7a4426"; g.fillRect(0, 300, 512, 212);
      g.strokeStyle = "#5a2e18"; g.lineWidth = 8; for (let x = 16; x < 512; x += 128) g.strokeRect(x, 330, 100, 150);
      g.fillStyle = "#c9a060"; g.fillRect(0, 292, 512, 12);
    }) }));
    const floorM = lam("cFloor", () => ({ map: ctex("cCarpet", 512, 512, (g, r) => {
      g.fillStyle = "#9a3434"; g.fillRect(0, 0, 512, 512);
      g.strokeStyle = "rgba(240,200,120,0.35)"; g.lineWidth = 6; for (let x = 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 64, 64); g.stroke(); }
      for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(60,10,10,${0.08 * r()})`; g.fillRect(r() * 512, r() * 512, 4, 4); }
    }) }));
    const ceilM = lam("cCeil", () => ({ color: "#f6efe0" }));
    const wood = lam("cWood", () => ({ map: beamHD(), color: "#8a4e2c" }));
    const brass = lam("cBrass", () => ({ color: "#d8a84a" }));
    box(sh, floorM, X(X0), -0.1, Z0, X(X1), 0, Z1, 1);
    box(sh, ceilM, X(X0), H, Z0, X(X1), H + 0.1, Z1);
    const wall = (x0: number, z0: number, x1: number, z1: number) => {
      const w = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, H);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 2.2);
      const m = new THREE.Mesh(g, wallM); m.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); m.lookAt((x0 + x1) / 2 + (z1 - z0), H / 2, (z0 + z1) / 2 - (x1 - x0));
      m.receiveShadow = true; G.add(m);
    };
    wall(X(X1), Z0, X(X0), Z0); wall(X(X0), Z1, X(X1), Z1); wall(X(X0), Z0, X(X0), Z1); wall(X(X1), Z1, X(X1), Z0);
    // the porthole: brass ring, blue sea-and-sky glass
    const [px, py, pz] = PORT;
    b.add(new THREE.TorusGeometry(0.27, 0.05, 10, 32), brass, T(px, py, pz + 0.04));
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.26, 32), new THREE.MeshBasicMaterial({ map: ctex("cPortGlass", 256, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#9fd0f4"); gr.addColorStop(0.55, "#dcefff"); gr.addColorStop(0.56, "#2a8ab8"); gr.addColorStop(1, "#1a5a8a");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    }), color: new THREE.Color(1.1, 1.1, 1.1), fog: false }));
    glass.position.set(px, py, pz + 0.02); glass.layers.set(NOINK); G.add(glass);
    // two-tier bunk along the left wall with red blankets and white pillows
    const red = lam("cBlanket", () => ({ color: "#b03a3a" })), white = lam("cPillow", () => ({ color: "#f6f3ea" }));
    for (const y of [0.35, 1.3]) {
      box(b, wood, X(X0), y - 0.08, Z0, X(X0) + 0.95, y, Z0 + 2.0, 1);
      box(b, red, X(X0) + 0.02, y, Z0 + 0.4, X(X0) + 0.9, y + 0.16, Z0 + 1.98);
      box(b, white, X(X0) + 0.1, y, Z0 + 0.04, X(X0) + 0.8, y + 0.2, Z0 + 0.38);
      box(b, wood, X(X0) + 0.9, y - 0.08, Z0, X(X0) + 0.95, y + 0.22, Z0 + 2.0);
    }
    for (const z of [Z0 + 0.02, Z0 + 1.98]) box(b, wood, X(X0) + 0.9, 0, z - 0.03, X(X0) + 0.96, 1.75, z + 0.03);
    // the washstand: a cabinet with a marble top, a basin, a mirror above, a glass for the toothbrush
    const [wx, , wz] = WASH;
    box(b, wood, wx - 0.4, 0, wz - 0.3, wx + 0.45, 0.82, wz + 0.3, 1);
    box(b, lam("cMarble", () => ({ color: "#eeeae2" })), wx - 0.44, 0.82, wz - 0.34, wx + 0.45, 0.87, wz + 0.34);
    b.add(new THREE.CylinderGeometry(0.2, 0.12, 0.1, 20), white, T(wx, 0.92, wz));
    box(b, wood, X(X1) - 0.04, 1.05, wz - 0.32, X(X1), 1.75, wz + 0.32);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.62), new THREE.MeshBasicMaterial({ color: new THREE.Color("#b8cad6"), fog: false }));
    mirror.position.set(X(X1) - 0.05, 1.4, wz); mirror.rotation.y = -Math.PI / 2; mirror.layers.set(NOINK); G.add(mirror);
    b.add(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 12), lam("cCup", () => ({ color: "#cfe6ee" })), T(wx + 0.25, 0.92, wz - 0.15));
    // a steamer trunk and a hat hook
    box(b, lam("cTrunk", () => ({ color: "#5a6a8a" })), X(X0) + 1.15, 0, Z1 - 0.9, X(X0) + 1.95, 0.45, Z1 - 0.35);
    box(b, brass, X(X0) + 1.15, 0.2, Z1 - 0.92, X(X0) + 1.95, 0.25, Z1 - 0.88);
    b.build(G); sh.build(G, false);
  }

  // ======================= THE LINERS =======================
  /** an Olympic-class liner (~240 m, bow +x): black or white hull, white upper decks, four buff funnels, lifeboats on the boat deck */
  private buildLiner(kind: Kind): ShipParts {
    const S = new THREE.Group(), b = new Batch(), fine = new Batch();
    const { L, DY, RAIL } = LINER, hl = L / 2;
    const brit = kind === "britannic";
    const hullCol = brit ? "#f2f0e8" : "#24252c";
    const hullM = lam(`hull_${kind}`, () => ({ color: hullCol })), redM = lam("antifoul", () => ({ color: "#a8382e" }));
    const whiteM = lam("supWhite", () => ({ color: "#f4f1e8" })), buff = lam("funnelBuff", () => ({ color: "#e0a24a" })), black = lam("funnelTop", () => ({ color: "#1e1e22" }));
    const deckM = lam("boatDeck", () => { const t = beamHD(); return { map: t, color: "#d8b88a" }; });
    const shape = (w: number) => {
      const s = new THREE.Shape();
      s.moveTo(-hl, -w * 0.94); s.lineTo(hl - 40, -w); s.quadraticCurveTo(hl - 8, -w * 0.9, hl, 0); s.quadraticCurveTo(hl - 8, w * 0.9, hl - 40, w);
      s.lineTo(-hl, w * 0.94); s.quadraticCurveTo(-hl - 9, w * 0.55, -hl - 9, 0); s.quadraticCurveTo(-hl - 9, -w * 0.55, -hl, -w * 0.94);
      return s;
    };
    const ext = (w: number, y0: number, y1: number, k = 1) => {
      const g = new THREE.ExtrudeGeometry(shape(w), { depth: y1 - y0, bevelEnabled: false, curveSegments: 14 });
      g.rotateX(Math.PI / 2); g.translate(0, y1, 0);
      if (k !== 1) { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) if (p.getY(i) < y0 + 0.01) { p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); }
      return g;
    };
    const HW = 14;
    { // under water: red, cut away under the stern so the propellers sit in the open below the counter
      const s2 = new THREE.Shape(), w = HW * 0.97, x0 = -hl + 14;
      s2.moveTo(x0, -w * 0.8); s2.lineTo(hl - 40, -w); s2.quadraticCurveTo(hl - 8, -w * 0.9, hl, 0); s2.quadraticCurveTo(hl - 8, w * 0.9, hl - 40, w); s2.lineTo(x0, w * 0.8); s2.quadraticCurveTo(x0 - 6, 0, x0, -w * 0.8);
      const g = new THREE.ExtrudeGeometry(s2, { depth: 9.2, bevelEnabled: false, curveSegments: 14 }); g.rotateX(Math.PI / 2); g.translate(0, 0.2, 0);
      const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) if (p.getY(i) < -8.9) p.setZ(i, p.getZ(i) * 0.75); g.computeVertexNormals();
      b.add(g, redM);
    }
    b.add(ext(HW, 0.2, DY - 8), hullM);                    // the hull
    if (brit) b.add(ext(HW + 0.06, 6.0, 7.6), lam("britGreen", () => ({ color: "#3e8a52" })));
    else b.add(ext(HW + 0.05, DY - 8.6, DY - 8.2), lam("goldLine", () => ({ color: "#e2b24a" })));
    // white upper decks (two tiers) + the boat deck floor + a bridge house
    box(b, whiteM, -hl + 18, DY - 8, -RAIL, hl - 30, DY, RAIL);
    box(fine, deckM, -hl + 18, DY - 0.02, -RAIL, hl - 30, DY + 0.03, RAIL, 1);
    box(b, whiteM, -hl + 40, DY, -LINER.PROM, hl - 45, DY + 3, LINER.PROM);
    box(b, whiteM, hl - 45, DY, -9, hl - 36, DY + 4.2, 9);
    box(b, lam("bridgeWin", () => ({ color: "#2a3a4a" })), hl - 36.05, DY + 2.4, -8, hl - 35.95, DY + 3.6, 8);
    // forecastle / poop deck tops on the hull
    box(fine, deckM, hl - 30, DY - 8.02, -12, hl - 6, DY - 7.97, 12, 1);
    // funnels (raked aft), black tops
    for (const x of [62, 26, -10, -46]) {
      const tilt = new THREE.Matrix4().compose(V(x, DY + 3 + 10, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.09)), V(1, 1, 0.78));
      b.add(new THREE.CylinderGeometry(3.4, 3.6, 20, 28), buff, tilt);
      const top = new THREE.Matrix4().compose(V(x - 0.8, DY + 3 + 18.6, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.09)), V(1, 1, 0.78));
      b.add(new THREE.CylinderGeometry(3.42, 3.42, 3.6, 28), black, top);
    }
    // masts and the aerial wire
    const mastM = lam("mast", () => ({ map: beamHD(), color: "#c9a27a" }));
    b.add(cyl(0.45, 0.25, V(hl - 22, DY - 8, 0), V(hl - 24, DY + 34, 0), 8), mastM);
    b.add(cyl(0.45, 0.25, V(-hl + 12, DY - 8, 0), V(-hl + 10, DY + 30, 0), 8), mastM);
    fine.add(cyl(0.08, 0.08, V(hl - 24, DY + 33, 0), V(-hl + 10, DY + 29, 0), 4), black);
    // railing round the boat deck: posts + a top rail
    const railM = lam("rail", () => ({ color: "#f4f1e8" }));
    for (const z of [-RAIL + 0.1, RAIL - 0.1]) {
      for (let x = -hl + 19; x < hl - 30; x += 1.6) box(fine, railM, x - 0.03, DY, z - 0.03, x + 0.03, DY + 1.05, z + 0.03);
      fine.add(cyl(0.035, 0.035, V(-hl + 18, DY + 1.05, z), V(hl - 30, DY + 1.05, z), 6), railM);
      fine.add(cyl(0.02, 0.02, V(-hl + 18, DY + 0.55, z), V(hl - 30, DY + 0.55, z), 4), railM);
    }
    // lifeboats on chocks along both sides, with davit arms
    const boatG = this.lifeboatGeo(), boatW = lam("lbWhite", () => ({ color: "#f6f3ea" })), boatIn = lam("lbIn", () => ({ map: beamHD(), color: "#c9a27a" }));
    const davit = lam("davit", () => ({ color: "#e8e4da" }));
    for (const s of [-1, 1]) for (const x of [-62, -50, -38, DECKBOAT, 53, 65]) {
      const m = new THREE.Matrix4().compose(V(x, DY + 0.55, s * (RAIL - 1.35)), new THREE.Quaternion(), V(1.9, 1.9, 1.9));
      for (const [g, mat] of boatG) b.add(g, mat === "w" ? boatW : boatIn, m);
      for (const dx of [-3.6, 3.6]) {
        fine.add(cyl(0.12, 0.1, V(x + dx, DY, s * (RAIL - 2.6)), V(x + dx, DY + 3.0, s * (RAIL - 2.2)), 6), davit);
        fine.add(cyl(0.1, 0.08, V(x + dx, DY + 3.0, s * (RAIL - 2.2)), V(x + dx, DY + 2.8, s * (RAIL - 1.0)), 6), davit);
      }
    }
    // the Britannic's red crosses (two per side) and the green band is above
    if (brit) {
      const cm = lam("redCrossM", () => ({ map: crossTex() }));
      for (const s of [-1, 1]) for (const x of [-60, 20]) {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), cm); p.position.set(x, 11, s * (HW + 0.12)); p.rotation.y = s > 0 ? 0 : Math.PI; S.add(p);
      }
    }
    // propellers under the stern (turned per frame)
    const props: THREE.Object3D[] = [];
    const bronze = lam("bronze", () => ({ color: "#c08a3a" }));
    for (const z of [-6, 0, 6]) {
      const pg = new THREE.Group(); pg.position.set(-hl + (z === 0 ? 2 : 6), -4.2, z);
      const pb = new Batch();
      pb.add(new THREE.SphereGeometry(0.9, 14, 10), bronze);
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; const bl = new THREE.BoxGeometry(0.35, 3.4, 1.5); bl.translate(0, 1.9, 0); bl.rotateX(a); pb.add(bl, bronze, new THREE.Matrix4().makeRotationY(0.0)); }
      pb.build(pg); props.push(pg); S.add(pg);
      b.add(cyl(0.3, 0.3, V(-hl + 16, -4.2, z), V(-hl + (z === 0 ? 2 : 6), -4.2, z), 8), bronze);
      if (z === 0) b.add(new THREE.BoxGeometry(1.2, 7, 0.5), redM, T(-hl - 1, -3.5, 0)); // rudder
    }
    b.build(S); fine.build(S, false);
    // portholes along the hull and windows in the white decks: one see-through strip per side, tinted per light
    const ports: THREE.MeshBasicMaterial[] = [];
    const strip = (key: string, rows: number, per: number, rr: number, len: number, hgt: number, x: number, y: number, z: number, square: boolean) => {
      const m = new THREE.MeshBasicMaterial({ map: portTex(key, rows, per, rr, square), transparent: true, depthWrite: false, fog: true, color: new THREE.Color(1, 1, 1) });
      ports.push(m);
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(len, hgt), m); p.position.set(x, y, s * z); p.rotation.y = s > 0 ? 0 : Math.PI; p.layers.set(NOINK); p.renderOrder = 2; S.add(p); }
    };
    strip("hull", 3, 120, 11, 180, 9, -6, 9.5, HW + 0.15, false);
    strip("sup", 1, 90, 16, hl * 2 - 50, 3.2, -6, DY - 4, RAIL + 0.05, true);
    return { g: S, ports, props };
  }
  /** a lifeboat as [geometry, "w" (white hull) | "i" (wood)] pairs, ~4.4 m before scaling */
  private lifeboatGeo(): [THREE.BufferGeometry, "w" | "i"][] {
    const shape = new THREE.Shape();
    shape.moveTo(-2.2, 0); shape.quadraticCurveTo(-2.0, -0.8, -0.8, -0.82); shape.lineTo(0.8, -0.82); shape.quadraticCurveTo(2.0, -0.8, 2.3, 0);
    shape.quadraticCurveTo(2.0, 0.8, 0.8, 0.82); shape.lineTo(-0.8, 0.82); shape.quadraticCurveTo(-2.0, 0.8, -2.2, 0);
    const outer = new THREE.ExtrudeGeometry(shape, { depth: 0.62, bevelEnabled: false, curveSegments: 10 }); outer.rotateX(Math.PI / 2); outer.translate(0, 0.62, 0);
    const p = outer.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.1) p.setZ(i, p.getZ(i) * 0.45);
    outer.computeVertexNormals();
    const deck = new THREE.ShapeGeometry(shape, 10); deck.rotateX(-Math.PI / 2); deck.scale(0.94, 1, 0.9); deck.translate(0, 0.3, 0);
    const out: [THREE.BufferGeometry, "w" | "i"][] = [[outer, "w"], [deck, "i"]];
    for (const x of [-1.5, -0.35, 0.8]) { const s = new THREE.BoxGeometry(0.28, 0.06, 1.5); s.translate(x, 0.47, 0); out.push([s, "i"]); }
    const gun = new THREE.BoxGeometry(4.3, 0.07, 0.07); for (const z of [-0.8, 0.8]) out.push([gun.clone().translate(0.05, 0.64, z * 0.98), "i"]);
    return out;
  }
  private buildLifeboat(s: number): ShipParts {
    const S = new THREE.Group(), b = new Batch();
    const w = lam("lbWhite", () => ({ color: "#f6f3ea" })), i = lam("lbIn", () => ({ map: beamHD(), color: "#c9a27a" }));
    const m = new THREE.Matrix4().makeScale(s, s, s);
    for (const [g, k] of this.lifeboatGeo()) b.add(g, k === "w" ? w : i, m);
    // oars resting over the gunwales
    for (const z of [-1, 1]) b.add(cyl(0.05, 0.05, V(-1.2 * s, 0.66 * s, z * 0.7 * s), V(1.4 * s, 0.4 * s, z * 1.7 * s), 6), i);
    b.build(S);
    return { g: S, ports: [], props: [] };
  }
  /** the cruiser HMS Hawke (~110 m, bow +x): grey hull with a ram bow, two funnels, a mast */
  private buildHawke(): ShipParts {
    const S = new THREE.Group(), b = new Batch();
    const grey = lam("hawkeGrey", () => ({ color: "#7a828c" })), dark = lam("hawkeDark", () => ({ color: "#4a5058" })), buff = lam("hawkeBuff", () => ({ color: "#c8b088" }));
    const s = new THREE.Shape();
    s.moveTo(-55, -8); s.lineTo(35, -9); s.quadraticCurveTo(52, -6, 58, 0); s.quadraticCurveTo(52, 6, 35, 9); s.lineTo(-55, 8); s.quadraticCurveTo(-60, 0, -55, -8);
    const hull = new THREE.ExtrudeGeometry(s, { depth: 14, bevelEnabled: false, curveSegments: 10 }); hull.rotateX(Math.PI / 2); hull.translate(0, 8, 0);
    b.add(hull, grey);
    b.add(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 8.3, 0), dark);
    box(b, grey, -30, 8, -5, 22, 12, 5); box(b, dark, 18, 12, -4, 24, 15, 4);
    for (const x of [6, -12]) b.add(new THREE.CylinderGeometry(2.0, 2.2, 13, 20), buff, T(x, 18.5, 0));
    b.add(cyl(0.3, 0.2, V(28, 8, 0), V(28, 34, 0), 8), dark);
    b.add(cyl(0.6, 0.6, V(40, 10, 0), V(52, 10.5, 0), 10), dark); // fore gun
    b.build(S);
    return { g: S, ports: [], props: [] };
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
    if (s.cast === "three" || s.cast === "twin") { this.fog.near = 350; this.fog.far = 2600; }
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" && !s.noSun;
    const showMoon = s.light === "night" && !s.noSun;
    this.moon.visible = showMoon; this.stars.visible = s.light === "night";
    this.stars.position.copy(cam.position);
    if (showMoon) { this.moon.position.copy(cam.position).addScaledVector(sunDir, 900); this.moon.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(2.2))); }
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
      m.visible = s.light !== "moon" && s.light !== "night" && s.light !== "under";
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
    // ---- the fleet ----
    const fl: Fleet = fleetAt(id, f);
    const night = s.light === "night";
    for (const k of Object.keys(this.ships) as (keyof Fleet)[]) {
      const sp = this.ships[k], ps = fl[k];
      sp.g.visible = !!ps && s.set === "sea";
      if (!ps) continue;
      const bob = ps.bob ? ps.bob * (0.12 * Math.sin(t * 1.4 + 0.5) + 0.05 * Math.sin(t * 2.3)) : 0;
      sp.g.position.set(ps.p[0], ps.p[1] + bob, ps.p[2]);
      sp.g.rotation.set((ps.roll ?? 0) + (ps.bob ? 0.03 * Math.sin(t * 1.1) : 0), ps.yaw, (ps.pitch ?? 0) + (ps.bob ? 0.02 * Math.sin(t * 0.9 + 1) : 0));
      for (const m of sp.ports) m.color.copy(night ? PORT_NIGHT : k === "BR" ? PORT_DAY_W : PORT_DAY);
      for (const pr of sp.props) pr.rotation.x = t * 4.5;
    }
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

const PORT_NIGHT = new THREE.Color(3.2, 2.3, 1.2), PORT_DAY = new THREE.Color("#6e7480"), PORT_DAY_W = new THREE.Color("#3a4250");
export type { V3 } from "./isle";
export type { Light };
