// Rigged 3D characters (Quaternius Universal Base Characters + Universal Animation Library, both CC0) in the engine.
// Everything is posed from the frame number only (no clock), so Remotion renders stay deterministic.
import * as THREE from "three";
import { GLTFLoader, GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";

export type RigKit = { male: GLTF; female: GLTF; hair: Record<string, GLTF>; clips: Record<string, THREE.AnimationClip> };

const load = (url: string) => new Promise<GLTF>((res, rej) => new GLTFLoader().load(url, res, undefined, rej));

export const loadRig = async (): Promise<RigKit> => {
  const H = ["Hair_SimpleParted", "Hair_Long", "Hair_Buns", "Hair_Beard"];
  const [male, female, anims, ...hs] = await Promise.all([
    load(staticFile("rig/Superhero_Male_FullBody.gltf")),
    load(staticFile("rig/Superhero_Female_FullBody.gltf")),
    load(staticFile("rig/anims.glb")),
    ...H.map((h) => load(staticFile(`rig/hair/${h}.gltf`))),
  ]);
  const clips: Record<string, THREE.AnimationClip> = {};
  for (const c of anims.animations) clips[c.name] = c;
  const hair: Record<string, GLTF> = {};
  H.forEach((h, i) => (hair[h] = hs[i]));
  return { male, female, hair, clips };
};

// ---------------- clothes: painted from the skin weights (which bone moves each vertex) ----------------
export type Outfit = { shirt: string; pants: string; shoes: string; longSleeves?: boolean; hair?: string; hairCol?: string; skin?: string };
const region = (bone: string, long: boolean): number => {
  if (/^(Head|neck_01)$/.test(bone) || /^(hand|index|middle|pinky|ring|thumb)/.test(bone)) return 0; // skin
  if (/^lowerarm/.test(bone)) return long ? 1 : 0;
  if (/^(spine|clavicle|upperarm)/.test(bone)) return 1; // shirt
  if (/^(pelvis|thigh|calf|root)/.test(bone)) return 2; // trousers
  if (/^(foot|ball)/.test(bone)) return 3; // shoes
  return 0;
};

// The body keeps its skin; every clothed area gets a second skinned "fabric shell": the clothed triangles,
// smoothed (Taubin, so the anatomy melts into cloth without shrinking) and pushed out along the normal.
// The body is cut away under the shell, so nothing pokes through.
const THICK = [0, 0.02, 0.012, 0.022];
const HEM = 0.93;
const dress = (mesh: THREE.SkinnedMesh, o: Outfit) => {
  const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position, n = si.count;
  const names = mesh.skeleton.bones.map((b) => b.name);
  const reg = new Uint8Array(n);
  const acc = [0, 0, 0, 0];
  for (let v = 0; v < n; v++) {
    acc.fill(0);
    for (let k = 0; k < 4; k++) acc[region(names[si.getComponent(v, k)] ?? "", !!o.longSleeves)] += sw.getComponent(v, k);
    let r = 0; for (let k = 1; k < 4; k++) if (acc[k] > acc[r]) r = k;
    const y = pos.getY(v);
    if (r === 2 && y > HEM) r = 1;            // an untucked top: one clean hem line over the hips
    if ((r === 2 || r === 0) && y < 0.11 && acc[0] < 0.9) r = 3; // shoes come up over the ankle
    if (r === 0 && y < 0.11) r = 3;
    reg[v] = r;
  }
  // body: cut away where clothed
  const mask = new Float32Array(n); for (let v = 0; v < n; v++) mask[v] = reg[v] ? 1 : 0;
  g.setAttribute("clothMask", new THREE.BufferAttribute(mask, 1));
  const m = (mesh.material as THREE.MeshStandardMaterial).clone();
  const skin = o.skin ? new THREE.Color(o.skin) : null;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float clothMask; varying float vMask;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMask = clothMask;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vMask;")
      .replace("#include <map_fragment>", `if (vMask > 0.5) discard;\n#include <map_fragment>
        ${skin ? `diffuseColor.rgb *= vec3(${skin.r.toFixed(3)}, ${skin.g.toFixed(3)}, ${skin.b.toFixed(3)});` : ""}`);
  };
  m.customProgramCacheKey = () => `body-${o.skin ?? ""}`;
  mesh.material = m;
  // shell: weld by position, keep the triangles touching any clothed vertex
  const idx = g.index ? (g.index.array as ArrayLike<number>) : Array.from({ length: n }, (_, i) => i);
  const weld = new Int32Array(n), keyMap = new Map<string, number>();
  for (let v = 0; v < n; v++) {
    const k = `${Math.round(pos.getX(v) * 1e4)},${Math.round(pos.getY(v) * 1e4)},${Math.round(pos.getZ(v) * 1e4)}`;
    let w = keyMap.get(k); if (w === undefined) { w = keyMap.size; keyMap.set(k, w); } weld[v] = w;
  }
  const W = keyMap.size, wreg = new Uint8Array(W);
  for (let v = 0; v < n; v++) if (reg[v]) wreg[weld[v]] = reg[v];
  const tris: number[] = [];
  for (let t = 0; t < idx.length; t += 3) if (reg[idx[t]] || reg[idx[t + 1]] || reg[idx[t + 2]]) tris.push(idx[t], idx[t + 1], idx[t + 2]);
  const nb: Set<number>[] = Array.from({ length: W }, () => new Set<number>());
  for (let t = 0; t < tris.length; t += 3) for (let e = 0; e < 3; e++) { const a = weld[tris[t + e]], b = weld[tris[t + (e + 1) % 3]]; nb[a].add(b); nb[b].add(a); }
  // garment of an unclothed (cuff / collar) vertex: its clothed neighbour's
  const gar = new Uint8Array(W);
  for (let w = 0; w < W; w++) { gar[w] = wreg[w]; if (!gar[w]) for (const q of nb[w]) if (wreg[q]) { gar[w] = wreg[q]; break; } }
  const P = new Float32Array(W * 3);
  for (let v = 0; v < n; v++) { const w = weld[v]; P[w * 3] = pos.getX(v); P[w * 3 + 1] = pos.getY(v); P[w * 3 + 2] = pos.getZ(v); }
  const D = new Float32Array(W * 3);
  for (let it = 0; it < 80; it++) {
    const lam = it % 2 ? -0.53 : 0.5;
    D.fill(0);
    for (let w = 0; w < W; w++) {
      if (!wreg[w] || nb[w].size === 0) continue; // cuffs and collars stay put on the skin
      let x = 0, y = 0, z = 0; for (const q of nb[w]) { x += P[q * 3]; y += P[q * 3 + 1]; z += P[q * 3 + 2]; }
      const c = nb[w].size; D[w * 3] = x / c - P[w * 3]; D[w * 3 + 1] = y / c - P[w * 3 + 1]; D[w * 3 + 2] = z / c - P[w * 3 + 2];
    }
    for (let i = 0; i < W * 3; i++) P[i] += lam * D[i];
  }
  // shell geometry (one vertex per welded point, so the normals come out smooth)
  const used = new Int32Array(W).fill(-1), src: number[] = [];
  const index: number[] = [];
  for (const v of tris) { const w = weld[v]; if (used[w] < 0) { used[w] = src.length; src.push(v); } index.push(used[w]); }
  const N = src.length, sp = new Float32Array(N * 3), col = new Float32Array(N * 3), sIdx = new Uint16Array(N * 4), sWt = new Float32Array(N * 4);
  const cols = [new THREE.Color(o.shirt), new THREE.Color(o.shirt), new THREE.Color(o.pants), new THREE.Color(o.shoes)];
  src.forEach((v, i) => {
    const w = weld[v]; sp.set([P[w * 3], P[w * 3 + 1], P[w * 3 + 2]], i * 3);
    const c = cols[gar[w]]; col.set([c.r, c.g, c.b], i * 3);
    for (let k = 0; k < 4; k++) { sIdx[i * 4 + k] = si.getComponent(v, k); sWt[i * 4 + k] = sw.getComponent(v, k); }
  });
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  sg.setAttribute("color", new THREE.BufferAttribute(col, 3));
  sg.setAttribute("skinIndex", new THREE.BufferAttribute(sIdx, 4));
  sg.setAttribute("skinWeight", new THREE.BufferAttribute(sWt, 4));
  sg.setIndex(index);
  sg.computeVertexNormals();
  const nr = sg.attributes.normal;
  src.forEach((v, i) => { const t = THICK[gar[weld[v]]] * (wreg[weld[v]] ? 1 : 0.35); sp[i * 3] += nr.getX(i) * t; sp[i * 3 + 1] += nr.getY(i) * t; sp[i * 3 + 2] += nr.getZ(i) * t; });
  sg.attributes.position.needsUpdate = true;
  sg.computeVertexNormals();
  const shell = new THREE.SkinnedMesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 }));
  shell.name = mesh.name + "_clothes";
  shell.castShadow = true; shell.receiveShadow = true; shell.frustumCulled = false;
  shell.position.copy(mesh.position); shell.quaternion.copy(mesh.quaternion); shell.scale.copy(mesh.scale);
  mesh.parent!.add(shell);
  shell.bind(mesh.skeleton, mesh.bindMatrix);
};

// ---------------- an actor: a character, its mixer and a timeline of clips + a path ----------------
export type Seg = { t: number; clip: string; loop?: boolean; speed?: number; from?: number };
export type PathKey = { t: number; x: number; z: number; yaw: number; y?: number };
const BLEND = 0.25;
const sm = (u: number) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };

export class Rigged {
  root = new THREE.Group();
  private model: THREE.Object3D;
  private mixer: THREE.AnimationMixer;
  private acts = new Map<string, THREE.AnimationAction>();
  constructor(kit: RigKit, who: "male" | "female", o: Outfit, private segs: Seg[], private path: PathKey[]) {
    const src = kit[who];
    this.model = src.scene; // each source model is used once in a test; clone with SkeletonUtils for crowds
    this.root.add(this.model);
    this.model.updateMatrixWorld(true);
    let head: THREE.Bone | null = null;
    const bodies: THREE.SkinnedMesh[] = [];
    this.model.traverse((c) => {
      const s = c as THREE.SkinnedMesh;
      if ((c as THREE.Bone).isBone && c.name === "Head") head = c as THREE.Bone;
      if (s.isMesh) { s.frustumCulled = false; s.castShadow = true; s.receiveShadow = true; }
      if (s.isSkinnedMesh && /superhero/i.test(s.name)) bodies.push(s);
    });
    for (const b of bodies) dress(b, o);
    if (o.hair && head) {
      const hb = head as THREE.Bone;
      const h = kit.hair[o.hair].scene;
      const inv = new THREE.Matrix4().copy(hb.matrixWorld).invert();
      h.applyMatrix4(inv);
      h.traverse((c) => {
        const m = c as THREE.Mesh;
        if (m.isMesh) {
          m.castShadow = true; m.frustumCulled = false;
          if (o.hairCol) { const mm = (m.material as THREE.MeshStandardMaterial).clone(); mm.color.set(o.hairCol); m.material = mm; }
        }
      });
      hb.add(h);
    }
    this.mixer = new THREE.AnimationMixer(this.model);
    for (const s of segs) if (!this.acts.has(s.clip)) {
      const a = this.mixer.clipAction(kit.clips[s.clip]);
      a.play(); a.setEffectiveWeight(0);
      this.acts.set(s.clip, a);
    }
  }
  private clipTime(s: Seg, t: number) {
    const a = this.acts.get(s.clip)!, d = a.getClip().duration;
    const x = (s.from ?? 0) + (t - s.t) * (s.speed ?? 1);
    return s.loop ? ((x % d) + d) % d : Math.max(0, Math.min(d - 1e-3, x));
  }
  update(t: number) {
    // body: the current segment fades in over BLEND s on top of the previous one
    let i = 0; while (i + 1 < this.segs.length && t >= this.segs[i + 1].t) i++;
    for (const a of this.acts.values()) a.setEffectiveWeight(0);
    const cur = this.segs[i], w = i > 0 ? sm((t - cur.t) / BLEND) : 1;
    const ac = this.acts.get(cur.clip)!;
    ac.time = this.clipTime(cur, t); ac.setEffectiveWeight(w);
    if (w < 1 && i > 0) {
      const p = this.segs[i - 1], ap = this.acts.get(p.clip)!;
      if (ap !== ac) { ap.time = this.clipTime(p, t); ap.setEffectiveWeight(1 - w); }
      else ac.setEffectiveWeight(1);
    }
    this.mixer.update(0);
    // place: eased between path keys (linear in position for walking keys, so feet keep pace)
    const P = this.path;
    let k = 0; while (k + 1 < P.length && t >= P[k + 1].t) k++;
    const a = P[k], b = P[Math.min(k + 1, P.length - 1)];
    const u = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
    const ue = sm(u);
    this.root.position.set(a.x + (b.x - a.x) * u, (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * u, a.z + (b.z - a.z) * u);
    this.root.rotation.y = a.yaw + (b.yaw - a.yaw) * ue;
  }
}
