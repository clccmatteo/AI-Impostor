"use client";

import { RoundedBox } from "@react-three/drei";
import type { ReactNode } from "react";
import {
  BufferAttribute, CatmullRomCurve3, Color, ExtrudeGeometry, Shape, TubeGeometry, Vector3, type BufferGeometry,
} from "three";
import type { ModelKey } from "@/game/roster";

/** Where the face goes on each head: depth, height, size and spacing of the eyes. */
export interface FaceSpot { z: number; y: number; scale: number; gap: number }

/** Extrudes a closed outline given in polar form. */
function puck(radius: (angle: number) => number, depth: number, bevel: number, steps = 180): ExtrudeGeometry {
  const shape = new Shape();
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = radius(a) - bevel;
    if (i === 0) shape.moveTo(Math.sin(a) * r, Math.cos(a) * r);
    else shape.lineTo(Math.sin(a) * r, Math.cos(a) * r);
  }
  shape.closePath();
  const g = new ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 1,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  g.computeVertexNormals();
  return g;
}

// Heads come and go with each new table; their geometry is built once and kept.
const built = new Map<string, unknown>();
function once<T>(key: string, make: () => T): T {
  if (!built.has(key)) built.set(key, make());
  return built.get(key) as T;
}

const Paint = ({ color }: { color: string }) => <meshStandardMaterial color={color} roughness={0.48} />;

function Solid({ geometry, color, ...rest }: { geometry: BufferGeometry; color?: string; "position-z"?: number; "rotation-z"?: number; scale?: number }) {
  return (
    <mesh geometry={geometry} castShadow receiveShadow {...rest}>
      {color ? <Paint color={color} /> : <meshStandardMaterial vertexColors roughness={0.48} />}
    </mesh>
  );
}

function Claude() {
  const g = once("claude", () => {
    const rays = 11;
    const long = [1, 0.9, 1.04, 0.92, 1.02, 0.9, 1, 0.94, 1.03, 0.9, 0.98];
    return puck((a) => {
      const t = (a / (Math.PI * 2)) * rays;
      const i = Math.round(t) % rays;
      return 0.215 + 0.135 * long[i] * Math.pow(Math.max(0, Math.cos((t - Math.round(t)) * Math.PI)), 1.5);
    }, 0.27, 0.045, 330);
  });
  return <Solid geometry={g} color="#d97757" />;
}

function Gpt() {
  // Six interlocking links, like the mark.
  return (
    <>
      <mesh castShadow receiveShadow scale={[0.215, 0.215, 0.15]}><sphereGeometry args={[1, 40, 28]} /><Paint color="#f3f1ea" /></mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} rotation-z={(i * Math.PI) / 3}>
          <mesh castShadow receiveShadow position={[0.045, 0.205, 0]} rotation={[0, 0.16, Math.PI / 2 - 0.3]} scale={[1, 1, 1.35]}>
            <capsuleGeometry args={[0.078, 0.17, 10, 24]} /><Paint color="#f3f1ea" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Gemini() {
  const g = once("gemini", () => {
    const star = puck((a) => 0.21 + 0.19 * Math.pow(Math.abs(Math.cos(a * 2)), 3.2), 0.28, 0.055, 240);
    const pos = star.attributes.position;
    const stops = [["#e94335", 0], ["#3b7ded", 0.25], ["#34a853", 0.5], ["#f9bc15", 0.75], ["#e94335", 1]].map(
      ([c, t]) => [new Color(c as string), t as number] as const,
    );
    const out = new Float32Array(pos.count * 3);
    const c = new Color();
    for (let i = 0; i < pos.count; i++) {
      const t = (Math.atan2(pos.getX(i), pos.getY(i)) / (Math.PI * 2) + 1) % 1;
      const k = Math.min(3, Math.floor(t * 4));
      c.lerpColors(stops[k][0], stops[k + 1][0], t * 4 - k).toArray(out, i * 3);
    }
    star.setAttribute("color", new BufferAttribute(out, 3));
    return star;
  });
  return <Solid geometry={g} />;
}

function Muse() {
  const g = once("muse", () => {
    const pts = Array.from({ length: 64 }, (_, i) => {
      const t = (i / 64) * Math.PI * 2;
      return new Vector3(0.265 * Math.cos(t), 0.25 * Math.sin(t) * Math.cos(t), 0.19 - 0.1 * Math.cos(t) ** 2 + 0.018 * Math.sin(t));
    });
    return new TubeGeometry(new CatmullRomCurve3(pts, true), 160, 0.034, 14, true);
  });
  return (
    <>
      <mesh castShadow receiveShadow scale={[0.27, 0.25, 0.2]}><sphereGeometry args={[1, 40, 28]} /><Paint color="#d6e4f8" /></mesh>
      <group position-y={0.03}><Solid geometry={g} color="#1f6fe0" /></group>
    </>
  );
}

function Mistral() {
  const rows = ["#ffcd12", "#ffa51f", "#fb7a1c", "#f04e1b", "#d8261c"];
  return (
    <>
      {rows.map((c, i) => (
        <RoundedBox key={c} args={[0.5, 0.098, 0.34]} radius={0.016} position-y={0.17 - i * 0.1} castShadow receiveShadow><Paint color={c} /></RoundedBox>
      ))}
      {[-0.195, 0.195].map((x) => (
        <RoundedBox key={x} args={[0.11, 0.1, 0.34]} radius={0.016} position={[x, 0.27, 0]} castShadow><Paint color="#ffcd12" /></RoundedBox>
      ))}
    </>
  );
}

function DeepSeek() {
  const tail = once("tail", () => {
    const s = new Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(-0.03, 0.09, -0.09, 0.12, -0.17, 0.11);
    s.bezierCurveTo(-0.13, 0.19, -0.05, 0.2, 0, 0.15);
    s.bezierCurveTo(0.05, 0.2, 0.13, 0.19, 0.17, 0.11);
    s.bezierCurveTo(0.09, 0.12, 0.03, 0.09, 0, 0);
    const g = new ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.016, bevelSegments: 4 });
    g.translate(0, 0, -0.012);
    return g;
  });
  return (
    <>
      <mesh castShadow receiveShadow scale={[0.31, 0.25, 0.24]}><sphereGeometry args={[1, 40, 28]} /><Paint color="#4d6bfe" /></mesh>
      <mesh receiveShadow position={[0, -0.075, 0.03]} scale={[0.27, 0.17, 0.215]}><sphereGeometry args={[1, 36, 24]} /><Paint color="#e6ecff" /></mesh>
      <group position={[0.06, 0.2, -0.08]} rotation={[-0.15, -0.25, -0.22]}><Solid geometry={tail} color="#4d6bfe" /></group>
      {[-1, 1].map((s) => (
        <mesh key={s} castShadow position={[s * 0.31, -0.08, 0]} rotation={[0, 0, s * 0.7]} scale={[0.085, 0.034, 0.06]}><sphereGeometry args={[1, 20, 14]} /><Paint color="#3f59dd" /></mesh>
      ))}
    </>
  );
}

function Qwen() {
  const g = once("qwen", () => puck((a) => {
    const t = ((a / (Math.PI * 2)) * 6) % 1;
    return 0.225 + 0.115 * Math.pow(Math.abs(t - 0.5) * 2, 1.15);
  }, 0.12, 0.03, 240));
  return (
    <>
      <Solid geometry={g} color="#6a4fd0" position-z={-0.05} rotation-z={Math.PI / 6} />
      <Solid geometry={g} color="#9a7cf0" position-z={0.055} />
    </>
  );
}

function Glm() {
  const slash = once("slash", () => {
    const s = new Shape();
    s.moveTo(-0.2, 0);
    s.lineTo(0.08, 0);
    s.lineTo(0.22, 0.13);
    s.lineTo(-0.06, 0.13);
    const g = new ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 3 });
    g.translate(0, 0, -0.12);
    return g;
  });
  return (
    <>
      <RoundedBox args={[0.46, 0.42, 0.36]} radius={0.07} smoothness={5} castShadow receiveShadow><Paint color="#343a42" /></RoundedBox>
      <group position-y={0.2}><Solid geometry={slash} color="#eceff1" /></group>
    </>
  );
}

export const HEADS: Record<ModelKey, { head: () => ReactNode; face: FaceSpot }> = {
  claude: { head: Claude, face: { z: 0.135, y: 0, scale: 1, gap: 0.075 } },
  gpt: { head: Gpt, face: { z: 0.148, y: 0, scale: 0.95, gap: 0.07 } },
  gemini: { head: Gemini, face: { z: 0.14, y: 0, scale: 0.95, gap: 0.072 } },
  muse: { head: Muse, face: { z: 0.165, y: 0.03, scale: 1.02, gap: 0.135 } },
  mistral: { head: Mistral, face: { z: 0.172, y: 0.02, scale: 1.1, gap: 0.1 } },
  deepseek: { head: DeepSeek, face: { z: 0.215, y: 0.055, scale: 1, gap: 0.115 } },
  qwen: { head: Qwen, face: { z: 0.116, y: 0, scale: 0.95, gap: 0.075 } },
  glm: { head: Glm, face: { z: 0.182, y: 0, scale: 1.1, gap: 0.095 } },
};
