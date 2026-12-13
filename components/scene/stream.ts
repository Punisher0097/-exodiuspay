import * as THREE from "three";
import type { Chapter, Route } from "@/lib/store";

// The Payment Stream: hundreds of physically modelled metallic fibres laid
// out as a structured ribbon (a cross-section grid, like a cable harness).
// Every fibre is a real tube with thickness and normals; a state change
// computes new target curves and the vertex shader morphs from the current
// shape to the new one, so the stream bends, converges, splits and
// reorganises instead of being swapped.

export const SEG = 110; // samples along a fibre
export const RAD = 6; // sides per fibre

export interface Layout {
  chapter: Chapter;
  phone: THREE.Vector3;
  phoneB: THREE.Vector3;
  routes: Route[];
  verified: boolean;
  claimOpen: boolean; // the stream has left the sender (claim chapter)
  dests: THREE.Vector3[]; // send: 1, fees: 3
  gate: THREE.Vector3;
  q: THREE.Vector3; // centre of the symbol the stream resolves into
}

export interface Fiber { ox: number; oy: number; r: number; seed: number }

export function makeFibers(cols: number, rows: number): Fiber[] {
  const out: Fiber[] = [];
  let s = 17;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    // a structured grid with a little manufacturing tolerance, not noise
    const ox = (c / (cols - 1)) * 2 - 1 + (rnd() - 0.5) * 0.04;
    const oy = (r / (rows - 1)) * 2 - 1 + (rnd() - 0.5) * 0.04;
    const edge = Math.max(Math.abs(ox), Math.abs(oy));
    out.push({ ox, oy, r: 0.011 + (1 - edge) * 0.009 + rnd() * 0.004, seed: rnd() });
  }
  return out;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Which route a fibre belongs to, by cumulative share of the grid columns. */
function routeOf(f: Fiber, routes: Route[]) {
  const t = (f.ox + 1) / 2;
  let acc = 0;
  for (let k = 0; k < routes.length; k++) {
    const lo = acc; acc += routes[k].pct / 100;
    if (t <= acc || k === routes.length - 1) return { k, local: Math.min(1, Math.max(0, (t - lo) / (routes[k].pct / 100))) * 2 - 1 };
  }
  return { k: 0, local: 0 };
}

export function controlPoints(f: Fiber, L: Layout, i: number): THREE.Vector3[] {
  const { ox, oy } = f;
  const P = L.phone;

  if (L.chapter === "receipt") {
    // resolve into the Exodiuspay symbol: three concentric routes round the phone, converging into the exit
    const ring = i % 3, rr = [2.45, 1.95, 1.45][ring];
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k < 9; k++) {
      const a = ((80 + (296 * k) / 8) * Math.PI) / 180;
      pts.push(v(L.q.x + Math.cos(a) * (rr + oy * 0.05), L.q.y - Math.sin(a) * (rr + oy * 0.05), L.q.z + ox * 0.08));
    }
    pts.push(v(L.q.x + 2.9 + ox * 0.03, L.q.y - 2.9 + oy * 0.03, L.q.z));
    return pts;
  }

  if (L.chapter === "verify") {
    // the instruction travels in from the left, through the verification gate, into the phone
    const G = L.gate, end = P.clone().add(v(-0.1, -1.7, -0.3));
    const g = G.clone().add(v(0, oy * 0.14, ox * 0.14));
    const head = [
      v(-17, 2.4 + oy * 0.9, -15 + ox * 3.2),
      v(-10.5, -1.1 + oy * 0.7, -8.5 + ox * 2.3),
      v(-5, 0.2 + oy * 0.45, -3.5 + ox * 1.3),
      G.clone().add(v(-2.2, 0.1 + oy * 0.22, ox * 0.3)),
      g.clone().add(v(-0.6, 0, 0)),
      g,
    ];
    if (!L.verified) {
      const stop = g.clone().add(v(0.05, 0, 0));
      return [...head, stop.add(v(0.02, 0, 0)), stop.clone().add(v(0.04, 0, 0)), stop.clone().add(v(0.06, 0, 0)), stop.clone().add(v(0.08, 0, 0))];
    }
    return [...head, g.clone().add(v(0.8, 0, 0)), g.clone().lerp(end, 0.55).add(v(0, -0.25 + oy * 0.2, ox * 0.2)), end.clone().add(v(-0.6, oy * 0.06, ox * 0.06)), end.clone().add(v(0, oy * 0.03, ox * 0.03))];
  }

  let inflow: THREE.Vector3[];
  if (L.chapter === "claim") {
    // the stream starts inside the sender's phone
    const A = P.clone().add(v(0.15, -1.62, -0.35));
    inflow = [0, 1, 2, 3, 4].map((k) => A.clone().add(v(-0.6 + k * 0.15 + ox * 0.05, oy * 0.04, ox * 0.03)));
  } else {
    inflow = [
      v(-17, 2.4 + oy * 0.9, -15 + ox * 3.2),
      v(-10.5, -1.1 + oy * 0.7, -8.5 + ox * 2.3),
      v(-5, 1.0 + oy * 0.5, -4 + ox * 1.5),
      P.clone().add(v(-1.7, -1.95 + oy * 0.2, -0.9 + ox * 0.34)),
      P.clone().add(v(0, -1.78 + oy * 0.06, -0.55 + ox * 0.12)),
    ];
  }

  let out: THREE.Vector3[];
  if (L.chapter === "fees") {
    const { k, local } = routeOf(f, L.routes);
    const D = L.dests[k] ?? L.dests[0];
    const w = Math.sqrt(L.routes[k].pct / 100);
    const O1 = P.clone().add(v(1.6, -1.65 + oy * 0.12, -0.85 + ox * 0.28));
    const mid = O1.clone().lerp(D, 0.5).add(v(0, (k - 1) * 0.35, 0.2));
    out = [
      O1,
      mid.clone().add(v(local * 0.32 * w, oy * 0.2 * w, local * 0.2 * w)),
      D.clone().add(v(-1.0, local * 0.2 * w, oy * 0.18 * w)),
      D.clone().add(v(-0.45, local * 0.1 * w, oy * 0.08 * w)),
      D.clone().add(v(0, local * 0.03, oy * 0.03)),
    ];
  } else if (L.chapter === "claim") {
    const G = L.gate;
    const end = L.chapter === "claim" ? L.phoneB.clone().add(v(-0.2, -1.62, -0.35)) : L.dests[0];
    const O1 = P.clone().add(v(1.4, -1.7 + oy * 0.1, -0.8 + ox * 0.24));
    const g = G.clone().add(v(0, oy * 0.14, ox * 0.14));
    if (!L.verified || (L.chapter === "claim" && !L.claimOpen)) {
      // rejected (or not sent yet): the stream ends at the verification structure
      const stop = L.chapter === "claim" && !L.claimOpen ? inflow[4].clone() : g.clone().add(v(-0.35, 0, 0));
      // tiny steps keep the curve non-degenerate where it comes to rest
      const step = (k: number) => stop.clone().add(v(0.03 * k, 0, 0));
      out = L.chapter === "claim" && !L.claimOpen ? [step(1), step(2), step(3), step(4), step(5)] : [O1.clone().lerp(stop, 0.5), stop, step(1), step(2), step(3)];
    } else {
      out = [O1, g, G.clone().lerp(end, 0.45).add(v(0, 0.4 + oy * 0.2, ox * 0.25)), end.clone().add(v(-0.9, oy * 0.08, ox * 0.1)), end.clone().add(v(0, oy * 0.03, ox * 0.03))];
    }
  } else {
    const D = L.dests[0];
    const O1 = P.clone().add(v(1.6, -1.65 + oy * 0.14, -0.85 + ox * 0.3));
    out = [
      O1,
      O1.clone().lerp(D, 0.45).add(v(0, 0.55 + oy * 0.24, ox * 0.4)),
      D.clone().add(v(-1.2, oy * 0.16, ox * 0.2)),
      D.clone().add(v(-0.5, oy * 0.07, ox * 0.08)),
      D.clone().add(v(0, oy * 0.03, ox * 0.03)),
    ];
  }
  return [...inflow, ...out];
}

/** Fill position/normal arrays for all fibres along the given layout. */
export function buildTubes(fibers: Fiber[], L: Layout, pos: Float32Array, nor: Float32Array) {
  const ring = RAD + 1;
  const n = new THREE.Vector3(), p = new THREE.Vector3();
  fibers.forEach((f, i) => {
    const curve = new THREE.CatmullRomCurve3(controlPoints(f, L, i), false, "centripetal", 0.5);
    const fr = curve.computeFrenetFrames(SEG, false);
    for (let s = 0; s <= SEG; s++) {
      curve.getPointAt(s / SEG, p);
      // taper the very ends so fibres terminate cleanly
      const t = s / SEG, taper = Math.min(1, t * 14, (1 - t) * 14) * 0.85 + 0.15;
      for (let k = 0; k <= RAD; k++) {
        const a = (k / RAD) * Math.PI * 2;
        const sin = Math.sin(a), cos = -Math.cos(a);
        n.set(cos * fr.normals[s].x + sin * fr.binormals[s].x, cos * fr.normals[s].y + sin * fr.binormals[s].y, cos * fr.normals[s].z + sin * fr.binormals[s].z).normalize();
        const o = ((i * (SEG + 1) + s) * ring + k) * 3;
        pos[o] = p.x + f.r * taper * n.x; pos[o + 1] = p.y + f.r * taper * n.y; pos[o + 2] = p.z + f.r * taper * n.z;
        nor[o] = n.x; nor[o + 1] = n.y; nor[o + 2] = n.z;
      }
    }
  });
}

export function makeGeometry(fibers: Fiber[]) {
  const ring = RAD + 1, perFiber = (SEG + 1) * ring;
  const count = fibers.length * perFiber;
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3);
  const t = new Float32Array(count), seed = new Float32Array(count);
  const idx: number[] = [];
  fibers.forEach((f, i) => {
    const base = i * perFiber;
    for (let s = 0; s <= SEG; s++) for (let k = 0; k <= RAD; k++) { t[base + s * ring + k] = s / SEG; seed[base + s * ring + k] = f.seed; }
    for (let s = 0; s < SEG; s++) for (let k = 0; k < RAD; k++) {
      const a = base + s * ring + k, b = base + (s + 1) * ring + k, c = base + (s + 1) * ring + k + 1, d = base + s * ring + k + 1;
      idx.push(a, b, d, b, c, d);
    }
  });
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("aPos2", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("aNor2", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("aT", new THREE.BufferAttribute(t, 1));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  g.setIndex(count > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  return g;
}

/** Brushed-silver fibre material that morphs between two shapes and carries a travelling sheen. */
export function makeFiberMaterial(uniforms: { uMix: { value: number }; uTime: { value: number }; uFlow: { value: number } }) {
  const m = new THREE.MeshPhysicalMaterial({ color: "#c9c9cf", metalness: 1, roughness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.25 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aPos2; attribute vec3 aNor2; attribute float aT; attribute float aSeed; uniform float uMix; varying float vT; varying float vSeed;")
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(mix(normal, aNor2, uMix));\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif")
      .replace("#include <begin_vertex>", "vec3 transformed = mix(position, aPos2, uMix); vT = aT; vSeed = aSeed;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTime; uniform float uFlow; varying float vT; varying float vSeed;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        // value travelling through the fibre: a soft sheen band, not a glow
        float ph = vT * 9.0 - uTime * 0.55 * uFlow + vSeed * 6.2831;
        float band = pow(0.5 + 0.5 * sin(ph), 22.0);
        totalEmissiveRadiance += vec3(0.62, 0.63, 0.66) * band * 0.55 * uFlow;
        float ends = smoothstep(0.0, 0.04, vT) * smoothstep(1.0, 0.96, vT);
        diffuseColor.rgb *= mix(0.35, 1.0, ends);`);
  };
  return m;
}
