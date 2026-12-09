// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export type Light = "day" | "golden" | "under" | "indoor" | "moon" | "night" | "evening" | "storm" | "stage";
export const LIGHTS: Record<Light, LightPreset> = {
  day: {
    az: 145, el: 46,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  // underwater (pirate short): sun high overhead through 8 m of water, cyan lit side, deep blue shade, blue fog close in
  under: {
    az: 150, el: 70,
    lit: [0.95, 1.35, 1.45], shade: [0.16, 0.3, 0.46], lift: [0.03, 0.09, 0.16], lambert: 0.4, sideK: 0.84, term: 0.2,
    charTint: [0.8, 1.0, 1.05], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.2, sideTint: [0.8, 0.95, 1.0],
    blob: [0.55, 0.7, 0.8], actorShadow: false,
    top: "#7fd3e6", hor: "#1f7fa8", skyCurve: [0.0, 0.5, 0.6], fog: "#1f7fa8", fogNear: 4, fogFar: 46, sunDisc: "#000000",
    sunCol: "#e6fbff", sunI: 2.4, sky: "#bfefff", ground: "#2a6a8a", hemiI: 0.6,
    bias: -0.00025, normalBias: 0.015,
  },
  // indoor (Hawthorne short): warm window light from one side, high bounce fill (walls are close), almost no fog
  indoor: {
    az: 62, el: 38,
    lit: [1.46, 1.36, 1.17], shade: [0.44, 0.39, 0.42], lift: [0.06, 0.05, 0.06], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.95, 0.9], charShade: 0.88, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.94, 0.9, 0.92],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#d9c7a8", fogNear: 60, fogFar: 600, sunDisc: "#000000",
    sunCol: "#fff0d8", sunI: 2.4, sky: "#f2e6d2", ground: "#a08870", hemiI: 0.6,
    bias: -0.0003, normalBias: 0.012,
  },
  // moonlit room: cold blue key through the window, deep blue-violet shade (never black)
  moon: {
    az: 115, el: 30,
    lit: [0.3, 0.38, 0.72], shade: [0.07, 0.08, 0.18], lift: [0.02, 0.03, 0.08], lambert: 0.4, sideK: 0.84, term: 0.2,
    charTint: [0.2, 0.26, 0.55], charShade: 0.84, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.7, 0.75, 1.0],
    blob: [0.5, 0.55, 0.75], actorShadow: false,
    top: "#0d1430", hor: "#24305a", skyCurve: [0.0, 0.5, 0.6], fog: "#1a2340", fogNear: 60, fogFar: 600, sunDisc: "#000000",
    sunCol: "#bcd0ff", sunI: 1.6, sky: "#3a4c80", ground: "#1a2036", hemiI: 0.4,
    bias: -0.0003, normalBias: 0.012,
  },
  // night street (arrest): cool blue-violet moonlight key, sodium-warm lamps add their own glow; readable faces
  night: {
    az: 120, el: 35,
    lit: [0.62, 0.66, 1.05], shade: [0.16, 0.16, 0.32], lift: [0.03, 0.04, 0.1], lambert: 0.4, sideK: 0.84, term: 0.2,
    charTint: [0.62, 0.66, 0.92], charShade: 0.86, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.75, 0.78, 1.0],
    blob: [0.5, 0.55, 0.75], actorShadow: false,
    top: "#0f1838", hor: "#33406e", skyCurve: [0.0, 0.5, 0.6], fog: "#2a3560", fogNear: 30, fogFar: 260, sunDisc: "#000000",
    sunCol: "#bcd0ff", sunI: 1.8, sky: "#3a4c80", ground: "#1a2036", hemiI: 0.45,
    bias: -0.0003, normalBias: 0.015,
  },
  // living room at 11 pm: warm lamp key, cool TV-blue shade
  evening: {
    az: 70, el: 30,
    lit: [1.12, 0.92, 0.74], shade: [0.24, 0.24, 0.4], lift: [0.04, 0.05, 0.1], lambert: 0.38, sideK: 0.84, term: 0.2,
    charTint: [0.95, 0.85, 0.82], charShade: 0.86, charGrad: 0.09, bodyGrad: 0.22, sideTint: [0.8, 0.85, 1.05],
    blob: [0.5, 0.5, 0.6], actorShadow: false,
    top: "#0f1838", hor: "#33406e", skyCurve: [0.0, 0.5, 0.6], fog: "#2a2840", fogNear: 60, fogFar: 600, sunDisc: "#000000",
    sunCol: "#ffd8a8", sunI: 2.0, sky: "#6a6a90", ground: "#3a3040", hemiI: 0.45,
    bias: -0.0003, normalBias: 0.012,
  },
  // storm over the island: low flat grey-violet key, heavy blue-grey shade, fog close in, no sun disc
  storm: {
    az: 120, el: 40,
    lit: [0.78, 0.8, 0.9], shade: [0.26, 0.27, 0.36], lift: [0.05, 0.06, 0.1], lambert: 0.3, sideK: 0.84, term: 0.2,
    charTint: [0.78, 0.8, 0.9], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.2, sideTint: [0.85, 0.88, 1.0],
    blob: [0.55, 0.58, 0.7], actorShadow: false,
    top: "#3a4256", hor: "#7a8296", skyCurve: [0.0, 0.5, 0.6], fog: "#6e7688", fogNear: 20, fogFar: 260, sunDisc: "#000000",
    sunCol: "#d0d8f0", sunI: 1.6, sky: "#8a92a8", ground: "#4a4a54", hemiI: 0.6,
    bias: -0.00025, normalBias: 0.015,
  },
  // the spotlight finale: a dark hall, only the spotlights (additive cones + brightened cards) carry light
  stage: {
    az: 150, el: 60,
    lit: [0.2, 0.2, 0.36], shade: [0.05, 0.05, 0.11], lift: [0.02, 0.02, 0.06], lambert: 0.4, sideK: 0.84, term: 0.2,
    charTint: [0.34, 0.32, 0.4], charShade: 0.86, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.8, 0.8, 0.95],
    blob: [0.5, 0.5, 0.6], actorShadow: false,
    top: "#0f1020", hor: "#1a1a30", skyCurve: [0.0, 0.5, 0.6], fog: "#12121e", fogNear: 60, fogFar: 600, sunDisc: "#000000",
    sunCol: "#fff0d8", sunI: 0.8, sky: "#30304a", ground: "#141420", hemiI: 0.3,
    bias: -0.0003, normalBias: 0.012,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<Light, WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  under: {
    sky: { c: ["#1f7fa8", "#2a93b8", "#45b0cc", "#6cc8dc", "#9adfea"], e: [0, 6, 20, 45, 80] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0.02, 0.03],
    sat: 1.0,
  },
  indoor: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0.03, 0.02, 0.0],
    sat: 1.05,
  },
  moon: {
    sky: { c: ["#24305a", "#1d2850", "#162044", "#111a3a", "#0d1430"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0.02],
    sat: 1.0,
  },
  night: {
    sky: { c: ["#24305a", "#1d2850", "#162044", "#111a3a", "#0d1430"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0.02],
    sat: 1.0,
  },
  evening: {
    sky: { c: ["#24305a", "#1d2850", "#162044", "#111a3a", "#0d1430"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0.02],
    sat: 1.0,
  },
  storm: {
    sky: { c: ["#7a8296", "#666e84", "#545c72", "#464e64", "#3a4256"], e: [0, 3, 8, 16, 40] },
    water: { near: "#3e5a6a", mid: "#33495c", far: "#5a6678", crest: "#c8d4dc", trough: "#22323e", glint: "#e0e8f0", shade: [0.6, 0.62, 0.72] },
    cloud: { lit: "#a8aebc", mid: "#8a90a0", shade: "#5e6474" },
    bounce: [0, 0, 0.01],
    sat: 0.85,
  },
  stage: {
    sky: { c: ["#1a1a30", "#16162a", "#121224", "#10101e", "#0f1020"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0.01],
    sat: 1.0,
  },
};
