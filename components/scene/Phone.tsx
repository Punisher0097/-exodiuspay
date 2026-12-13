"use client";

import * as THREE from "three";
import { useMemo } from "react";
import { Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { PhoneScreen } from "./PhoneScreen";

// A physically modelled phone: machined black-titanium band with chamfered
// edges, front cover glass, an inset display carrying the live Exodiuspay
// interface, side controls and a camera plateau with sapphire lenses.
// Proportions follow a 6.1" device (71.5 × 147 × 7.8 mm); 1 unit ≈ 49 mm.

export const PH = { w: 1.459, h: 3.0, d: 0.16, r: 0.235 };
const SCREEN = { w: PH.w - 0.11, h: PH.h - 0.11 };

function rounded(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

export function usePhoneMaterials() {
  return useMemo(() => ({
    titanium: new THREE.MeshPhysicalMaterial({ color: "#55555c", metalness: 1, roughness: 0.3, anisotropy: 0.55, anisotropyRotation: Math.PI / 2, clearcoat: 0.15, clearcoatRoughness: 0.4 }),
    glass: new THREE.MeshPhysicalMaterial({ color: "#040405", metalness: 0, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.03, reflectivity: 0.6, envMapIntensity: 1.1 }),
    backGlass: new THREE.MeshPhysicalMaterial({ color: "#16161a", metalness: 0.1, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    sapphire: new THREE.MeshPhysicalMaterial({ color: "#050508", metalness: 0.2, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.4 }),
    ring: new THREE.MeshPhysicalMaterial({ color: "#7d7d84", metalness: 1, roughness: 0.22 }),
  }), []);
}

export function Phone({ side = "sender", interactive = false }: { side?: "sender" | "recipient"; interactive?: boolean }) {
  const m = usePhoneMaterials();
  // a stable portal target: otherwise drei re-creates the HTML root when the
  // canvas connects its event source, and the screen can come up empty
  const gl = useThree((st) => st.gl);
  const portal = useMemo(() => ({ current: gl.domElement.parentElement as HTMLElement }), [gl]);
  const geo = useMemo(() => {
    const bevel = 0.022;
    const body = new THREE.ExtrudeGeometry(rounded(PH.w - bevel * 2, PH.h - bevel * 2, PH.r - bevel), {
      depth: PH.d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 8, curveSegments: 28,
    });
    body.translate(0, 0, -(PH.d - bevel * 2) / 2);
    const front = new THREE.ShapeGeometry(rounded(PH.w - 0.03, PH.h - 0.03, PH.r - 0.015), 28);
    const back = new THREE.ShapeGeometry(rounded(PH.w - 0.05, PH.h - 0.05, PH.r - 0.025), 28);
    const plateau = new THREE.ExtrudeGeometry(rounded(0.64, 0.66, 0.15), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 4, curveSegments: 16 });
    const lens = new THREE.CylinderGeometry(0.105, 0.11, 0.035, 48);
    const lensRing = new THREE.TorusGeometry(0.112, 0.012, 12, 48);
    const button = new THREE.CapsuleGeometry(0.018, 0.2, 6, 12);
    return { body, front, back, plateau, lens, lensRing, button };
  }, []);

  const z = PH.d / 2;
  return (
    <group>
      <mesh geometry={geo.body} material={m.titanium} castShadow />
      <mesh geometry={geo.front} material={m.glass} position={[0, 0, z + 0.0015]} />
      <mesh geometry={geo.back} material={m.backGlass} position={[0, 0, -z - 0.0015]} rotation={[0, Math.PI, 0]} />
      {/* camera plateau and lenses on the back */}
      <group position={[PH.w / 2 - 0.4, PH.h / 2 - 0.42, -z - 0.004]} rotation={[0, Math.PI, 0]}>
        <mesh geometry={geo.plateau} material={m.backGlass} />
        {[[-0.14, 0.15], [-0.14, -0.15], [0.15, 0]].map(([x, y], i) => (
          <group key={i} position={[x, y, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh geometry={geo.lens} material={m.sapphire} />
            <mesh geometry={geo.lensRing} material={m.ring} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.018, 0]} />
          </group>
        ))}
      </group>
      {/* side controls */}
      <mesh geometry={geo.button} material={m.titanium} position={[-PH.w / 2 - 0.004, 0.62, 0]} />
      <mesh geometry={geo.button} material={m.titanium} position={[-PH.w / 2 - 0.004, 0.3, 0]} />
      <mesh geometry={geo.button} material={m.titanium} position={[-PH.w / 2 - 0.004, 0.95, 0]} scale={[1, 0.45, 1]} />
      <mesh geometry={geo.button} material={m.titanium} position={[PH.w / 2 + 0.004, 0.45, 0]} scale={[1, 1.4, 1]} />
      {/* the live interface, mapped to the display: 390 CSS px across the screen width */}
      <Html transform portal={portal} position={[0, 0, z + 0.004]} distanceFactor={(SCREEN.w / 390) * 400} zIndexRange={[20, 0]} pointerEvents={interactive ? "auto" : "none"}
        style={{ width: 390, height: 844 }}>
        <PhoneScreen side={side} />
      </Html>
    </group>
  );
}
