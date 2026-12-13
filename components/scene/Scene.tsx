"use client";

import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Html } from "@react-three/drei";
import { useQ, type Chapter } from "@/lib/store";
import { Phone } from "./Phone";
import { buildTubes, makeFiberMaterial, makeFibers, makeGeometry, type Layout } from "./stream";

// The Exodiuspay studio: one physical phone (two in the claim chapter) inside a
// dark product studio, the Payment Stream flowing through it, a machined
// verification gate and destination terminals. Every state change of the
// website re-routes the stream; the camera and phone glide between framed
// compositions per chapter.

const BG = "#080809";
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type Shot = { phone: THREE.Vector3; rot: THREE.Euler; cam: THREE.Vector3; look: THREE.Vector3; phoneB?: THREE.Vector3 };

function shots(chapter: Chapter, portrait: boolean): Shot {
  if (portrait) {
    // phone in the upper half: the chapter copy sits below it on phones
    const base: Shot = { phone: v(0, 0.4, 0), rot: new THREE.Euler(0.04, -0.28, 0.02), cam: v(0.6, 0.3, 10.5), look: v(0.3, -1.5, 0) };
    if (chapter === "fees") return { ...base, rot: new THREE.Euler(0.05, 0.25, -0.02), look: v(1.0, -1.6, 0), cam: v(1.6, 1.2, 11.5) };
    if (chapter === "verify") return { ...base, phone: v(0.9, 1.1, -0.9), rot: new THREE.Euler(0.03, -0.3, 0), cam: v(0.2, 0.6, 10.5), look: v(0.1, -2.4, -0.3) };
    if (chapter === "claim") return { phone: v(-1.25, 0.8, 0), phoneB: v(1.45, 0.5, -0.6), rot: new THREE.Euler(0.03, 0.32, 0), cam: v(0.2, 0.4, 11.5), look: v(0.1, -1.7, 0) };
    if (chapter === "receipt") return { ...base, rot: new THREE.Euler(0.02, -0.08, 0), cam: v(0, 0.2, 12.5), look: v(0, -1.8, 0) };
    return base;
  }
  switch (chapter) {
    case "send": return { phone: v(2.1, 0.1, 0), rot: new THREE.Euler(0.04, -0.2, 0.01), cam: v(0.6, 0.6, 9.4), look: v(2.2, -0.2, 0) };
    case "fees": return { phone: v(5.1, 0.15, 0.2), rot: new THREE.Euler(0.05, 0.2, -0.02), cam: v(4.6, 1.4, 12.4), look: v(5.6, -0.4, -0.6) };
    case "verify": return { phone: v(5.3, 0.45, -0.7), rot: new THREE.Euler(0.03, -0.42, 0), cam: v(2.4, 0.7, 9.4), look: v(3.2, -0.3, -0.3) };
    case "claim": return { phone: v(2.1, 0.15, 0), phoneB: v(7.3, 0.1, -0.6), rot: new THREE.Euler(0.04, 0.34, 0), cam: v(3.4, 0.9, 11.6), look: v(4.4, -0.2, -0.2) };
    case "receipt": return { phone: v(2.4, 0.1, 0.4), rot: new THREE.Euler(0.02, -0.1, 0), cam: v(1.0, 0.4, 10.5), look: v(2.4, 0, 0) };
    default: return { phone: v(2.35, 0.05, 0), rot: new THREE.Euler(0.06, -0.38, 0.03), cam: v(0, 0.5, 9.8), look: v(1.6, -0.1, 0) };
  }
}

function destinations(chapter: Chapter, P: THREE.Vector3, portrait: boolean) {
  if (chapter === "fees") return portrait
    ? [P.clone().add(v(2.2, -3.2, -1.5)), P.clone().add(v(3.4, -2.2, -2.6)), P.clone().add(v(1.0, -4.2, -1.0))]
    : [P.clone().add(v(3.9, 1.6, -2.4)), P.clone().add(v(4.9, -0.6, -1.6)), P.clone().add(v(3.5, -2.8, -2.0))];
  return portrait ? [P.clone().add(v(3.2, -3.0, -2.5))] : [P.clone().add(v(6.4, -1.4, -2.6))];
}

/* ─────────────────────────── Payment Stream ─────────────────────────── */

function Stream({ portrait, reduce }: { portrait: boolean; reduce: boolean }) {
  const { chapter, routes, verified, claim } = useQ();
  const fibers = useMemo(() => (portrait ? makeFibers(14, 8) : makeFibers(22, 10)), [portrait]);
  const geo = useMemo(() => makeGeometry(fibers), [fibers]);
  const uniforms = useMemo(() => ({ uMix: { value: 1 }, uTime: { value: 0 }, uFlow: { value: 1 } }), []);
  const mat = useMemo(() => makeFiberMaterial(uniforms), [uniforms]);
  const first = useRef(true);

  const layout = useMemo<Layout>(() => {
    const s = shots(chapter, portrait);
    return {
      chapter, phone: s.phone, phoneB: s.phoneB ?? s.phone, routes, verified,
      claimOpen: claim !== "idle", dests: destinations(chapter, s.phone, portrait),
      gate: chapter === "claim" ? s.phone.clone().lerp(s.phoneB!, 0.5).add(v(0, -1.55, -0.45)) : portrait ? v(-0.7, -1.3, 0) : v(2.3, -0.95, 0),
      q: s.phone.clone().add(v(0, 0.05, -1.4)),
    };
  }, [chapter, portrait, routes, verified, claim]);

  // new target: freeze the current blend into the "from" buffers, write the new shape into "to", morph
  useEffect(() => {
    const P = geo.getAttribute("position") as THREE.BufferAttribute, N = geo.getAttribute("normal") as THREE.BufferAttribute;
    const P2 = geo.getAttribute("aPos2") as THREE.BufferAttribute, N2 = geo.getAttribute("aNor2") as THREE.BufferAttribute;
    const a = P.array as Float32Array, an = N.array as Float32Array, b = P2.array as Float32Array, bn = N2.array as Float32Array;
    const k = uniforms.uMix.value;
    if (first.current) {
      buildTubes(fibers, layout, b, bn); a.set(b); an.set(bn); first.current = false;
      uniforms.uMix.value = 1;
    } else {
      for (let i = 0; i < a.length; i++) { a[i] += (b[i] - a[i]) * k; an[i] += (bn[i] - an[i]) * k; }
      buildTubes(fibers, layout, b, bn);
      uniforms.uMix.value = reduce ? 1 : 0;
    }
    P.needsUpdate = N.needsUpdate = P2.needsUpdate = N2.needsUpdate = true;
    geo.computeBoundingSphere();
  }, [layout, fibers, geo, uniforms, reduce]);

  useFrame((_, dt) => {
    uniforms.uTime.value += dt;
    const target = (chapter === "verify" && !verified) || (chapter === "claim" && claim === "idle") ? 0 : 1;
    uniforms.uFlow.value += (target - uniforms.uFlow.value) * Math.min(1, dt * 3);
    // ease the morph: slow out, as if the fibres had mass
    const m = uniforms.uMix.value;
    if (m < 1) uniforms.uMix.value = Math.min(1, m + dt * (0.55 + (1 - m) * 0.9));
  });

  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

/* ─────────────────────── verification gate ─────────────────────── */

function Gate({ portrait }: { portrait: boolean }) {
  const { chapter, verified, claim } = useQ();
  const visible = chapter === "verify" || chapter === "claim";
  const s = shots(chapter, portrait);
  const pos = chapter === "claim" ? s.phone.clone().lerp(s.phoneB!, 0.5).add(v(0, -1.55, -0.45)) : portrait ? v(-0.7, -1.3, 0) : v(2.3, -0.95, 0);
  const open = chapter === "claim" ? claim !== "idle" : verified;
  const g = useRef<THREE.Group>(null);
  const blades = useRef<THREE.Mesh[]>([]);
  const mats = useMemo(() => ({
    housing: new THREE.MeshPhysicalMaterial({ color: "#2f2f34", metalness: 1, roughness: 0.3, anisotropy: 0.6, clearcoat: 0.2 }),
    blade: new THREE.MeshPhysicalMaterial({ color: "#9a9aa2", metalness: 1, roughness: 0.22 }),
  }), []);
  const geo = useMemo(() => ({
    ring: new THREE.LatheGeometry([v(0.62, -0.09, 0), v(0.78, -0.09, 0), v(0.82, -0.05, 0), v(0.82, 0.05, 0), v(0.78, 0.09, 0), v(0.62, 0.09, 0)].map((p) => new THREE.Vector2(p.x, p.y)), 96),
    blade: new THREE.BoxGeometry(0.34, 0.05, 0.16),
  }), []);
  useFrame((_, dt) => {
    if (!g.current) return;
    const t = visible ? 1 : 0;
    const sc = g.current.scale.x + (t - g.current.scale.x) * Math.min(1, dt * 4);
    g.current.scale.setScalar(Math.max(0.0001, sc));
    g.current.position.lerp(pos, Math.min(1, dt * 3));
    blades.current.forEach((b, i) => {
      const r = b.userData.r ?? 0.62;
      const target = open ? 0.66 : 0.3; // closed blades meet the fibres: the stream stops here
      b.userData.r = r + (target - r) * Math.min(1, dt * 5);
      const a = (i / 8) * Math.PI * 2;
      b.position.set(Math.cos(a) * b.userData.r, Math.sin(a) * b.userData.r, 0);
      b.rotation.z = a;
    });
  });
  return (
    <group ref={g} scale={0.0001} rotation={[0, Math.PI / 2 - 0.25, 0]}>
      <mesh geometry={geo.ring} material={mats.housing} rotation={[Math.PI / 2, 0, 0]} />
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} ref={(el) => { if (el) blades.current[i] = el; }} geometry={geo.blade} material={mats.blade} />
      ))}
    </group>
  );
}

/* ─────────────────────── destination terminals ─────────────────────── */

function Terminals({ portrait }: { portrait: boolean }) {
  const { chapter, routes, recipient } = useQ();
  const s = shots(chapter, portrait);
  const show = chapter === "hero" || chapter === "send" || chapter === "fees";
  const dests = destinations(chapter, s.phone, portrait);
  const geo = useMemo(() => new THREE.LatheGeometry([[0, -0.1], [0.36, -0.1], [0.42, -0.06], [0.42, 0.06], [0.36, 0.1], [0.12, 0.1], [0.1, 0.06], [0, 0.06]].map(([x, y]) => new THREE.Vector2(x, y)), 72), []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#3b3b40", metalness: 1, roughness: 0.28, anisotropy: 0.5, clearcoat: 0.3 }), []);
  const labels = chapter === "fees" ? routes.map((r) => `${r.label} · ${r.pct}%`) : [recipient];
  return (
    <>
      {[0, 1, 2].map((i) => {
        const on = show && i < dests.length;
        const p = dests[Math.min(i, dests.length - 1)];
        return (
          <TerminalPuck key={i} on={on} pos={p} geo={geo} mat={mat} label={labels[i] ?? ""} />
        );
      })}
    </>
  );
}

function TerminalPuck({ on, pos, geo, mat, label }: { on: boolean; pos: THREE.Vector3; geo: THREE.BufferGeometry; mat: THREE.Material; label: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!g.current) return;
    g.current.position.lerp(pos, Math.min(1, dt * 3));
    const s = g.current.scale.x + ((on ? 1 : 0) - g.current.scale.x) * Math.min(1, dt * 4);
    g.current.scale.setScalar(Math.max(0.0001, s));
  });
  return (
    <group ref={g} scale={0.0001} position={pos}>
      <mesh geometry={geo} material={mat} rotation={[0, 0, Math.PI / 2]} />
      {on && (
        <Html center position={[0.2, 0.62, 0]} zIndexRange={[10, 0]} pointerEvents="none">
          <div className="whitespace-nowrap font-mono text-[11px] tracking-[0.08em] text-silver/90">{label}</div>
        </Html>
      )}
    </group>
  );
}

/* ─────────────────────────── rig ─────────────────────────── */

function Rig({ portrait, reduce }: { portrait: boolean; reduce: boolean }) {
  const chapter = useQ((s) => s.chapter);
  const phoneA = useRef<THREE.Group>(null);
  const phoneB = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const look = useRef(v(1.6, 0, 0));
  const t0 = useRef(0);
  useFrame((state, dt) => {
    const s = shots(chapter, portrait);
    const k = reduce ? 1 : 1 - Math.exp(-dt * 1.8);
    t0.current += dt;
    const t = t0.current;
    // a slow, controlled orbit around the product
    const drift = reduce ? v(0, 0, 0) : v(Math.sin(t * 0.16) * 0.35, Math.sin(t * 0.11) * 0.12, 0);
    camera.position.lerp(s.cam.clone().add(drift), k);
    look.current.lerp(s.look, k);
    camera.lookAt(look.current);
    if (phoneA.current) {
      phoneA.current.position.lerp(s.phone.clone().add(v(0, reduce ? 0 : Math.sin(t * 0.7) * 0.03, 0)), k);
      const q = new THREE.Quaternion().setFromEuler(s.rot);
      phoneA.current.quaternion.slerp(q, k);
      phoneA.current.scale.setScalar(portrait ? 0.82 : 1);
    }
    if (phoneB.current) {
      const target = s.phoneB ?? s.phone.clone().add(v(6, 0, -3));
      phoneB.current.position.lerp(target, k);
      phoneB.current.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.03, -0.34, 0)), k);
      const sc = phoneB.current.scale.x + ((s.phoneB ? (portrait ? 0.7 : 0.92) : 0) - phoneB.current.scale.x) * k;
      phoneB.current.scale.setScalar(Math.max(0.0001, sc));
      phoneB.current.visible = sc > 0.02;
    }
    void state;
  });
  return (
    <>
      <group ref={phoneA}><Phone /></group>
      <group ref={phoneB} scale={0.0001}><Phone side="recipient" interactive /></group>
    </>
  );
}

/* ─────────────────────────── studio ─────────────────────────── */

function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#000"]} />
      {/* large overhead softbox: the long reflections on titanium and fibres */}
      <Lightformer form="rect" intensity={2.2} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[12, 3, 1]} />
      {/* rim strips: silver edge highlights */}
      <Lightformer form="rect" intensity={5} position={[-6, 1, -1]} rotation-y={Math.PI / 2.2} scale={[0.8, 10, 1]} />
      <Lightformer form="rect" intensity={4} position={[7, 0.5, -1]} rotation-y={-Math.PI / 2.2} scale={[0.7, 9, 1]} />
      {/* soft key from the front-left */}
      <Lightformer form="rect" intensity={0.9} position={[-4, 2, 7]} scale={[5, 5, 1]} />
      <Lightformer form="ring" intensity={0.6} position={[3, -3, 5]} scale={2} />
    </Environment>
  );
}

export default function Scene({ portrait, reduce, active }: { portrait: boolean; reduce: boolean; active: boolean }) {
  return (
    <Canvas
      dpr={[1, portrait ? 1.5 : 1.75]}
      frameloop={active && !reduce ? "always" : "demand"}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
      camera={{ fov: portrait ? 40 : 30, near: 0.1, far: 80, position: [0, 0.5, 9.8] }}
    >
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 12, 30]} />
      <Studio />
      {/* a restrained key light; most light arrives as reflections */}
      <directionalLight position={[-3, 5, 6]} intensity={0.6} />
      <Rig portrait={portrait} reduce={reduce} />
      <Stream portrait={portrait} reduce={reduce} />
      <Gate portrait={portrait} />
      <Terminals portrait={portrait} />
    </Canvas>
  );
}
