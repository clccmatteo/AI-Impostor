"use client";

import { RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import { SEAT_R, TABLE_R, TABLE_Y, around, seatAngle } from "./layout";
import { woodTexture } from "./textures";

const WALL = "#b9d6e3";
const TRIM = "#eef2ef";
const [LEFT, RIGHT, BACK, FRONT, TOP] = [-3.6, 3.6, -3.3, 8, 4.6];

type Box = { at: [number, number, number]; size: [number, number, number]; color?: string };
const Slab = ({ at, size, color = WALL }: Box) => (
  <mesh position={at} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.92} /></mesh>
);

/** Left wall with a real opening, so the sun draws the window on the floor and table. */
function Window() {
  const [z0, z1, y0, y1] = [-1.7, 1.5, 0.95, 2.75];
  const mid = (z0 + z1) / 2;
  const x = LEFT;
  return (
    <group>
      <Slab at={[x, y0 / 2, mid]} size={[0.16, y0, z1 - z0]} />
      <Slab at={[x, (TOP + y1) / 2, mid]} size={[0.16, TOP - y1, z1 - z0]} />
      <Slab at={[x, TOP / 2, (BACK + z0) / 2]} size={[0.16, TOP, z0 - BACK]} />
      <Slab at={[x, TOP / 2, (FRONT + z1) / 2]} size={[0.16, TOP, FRONT - z1]} />
      <Slab at={[x + 0.12, y0, mid]} size={[0.3, 0.05, z1 - z0 + 0.2]} color={TRIM} />
      {[z0, (2 * z0 + z1) / 3, (z0 + 2 * z1) / 3, z1].map((z) => <Slab key={z} at={[x, (y0 + y1) / 2, z]} size={[0.1, y1 - y0, 0.06]} color={TRIM} />)}
      {[(y0 + y1) / 2 + 0.2, y1].map((y) => <Slab key={y} at={[x, y, mid]} size={[0.1, 0.05, z1 - z0]} color={TRIM} />)}
      <mesh position={[x - 1.2, 1.9, mid]} rotation-y={Math.PI / 2}><planeGeometry args={[9, 6]} /><meshBasicMaterial color="#eaf6ff" /></mesh>
    </group>
  );
}

function Chair({ seat }: { seat: number }) {
  const p = around(seat, SEAT_R + 0.06);
  const wood = <meshStandardMaterial color="#c4945c" roughness={0.6} />;
  return (
    <group position={p} rotation-y={seatAngle(seat) === 0 ? Math.PI : Math.atan2(-p[0], -p[2])}>
      <RoundedBox args={[0.48, 0.05, 0.46]} radius={0.02} position-y={0.45} castShadow receiveShadow>{wood}</RoundedBox>
      {[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.22, z]} castShadow><cylinderGeometry args={[0.02, 0.016, 0.45, 10]} />{wood}</mesh>
      ))}
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.72, -0.22]} rotation-x={-0.06} castShadow><cylinderGeometry args={[0.017, 0.02, 0.56, 10]} />{wood}</mesh>
      ))}
      {[0.72, 0.93].map((y) => (
        <RoundedBox key={y} args={[0.46, 0.1, 0.024]} radius={0.01} position={[0, y, -0.23]} rotation-x={-0.06} castShadow>{wood}</RoundedBox>
      ))}
    </group>
  );
}

function Shelf() {
  // Stacked board-game boxes: width, height, colour, offset, lying flat.
  const boxes: [number, number, string, number][][] = [
    [[0.5, 0.09, "#c4483a", 0], [0.46, 0.07, "#f0c24b", 0.02], [0.4, 0.1, "#2f6d74", -0.02]],
    [[0.52, 0.08, "#3f7f58", 0], [0.48, 0.1, "#e58a3c", -0.02], [0.36, 0.06, "#c4483a", 0.03], [0.3, 0.05, "#e7e0cd", 0]],
  ];
  return (
    <group position={[-2.5, 1.72, BACK + 0.24]}>
      <RoundedBox args={[1.5, 0.045, 0.34]} radius={0.01} castShadow receiveShadow><meshStandardMaterial color="#c4945c" roughness={0.6} /></RoundedBox>
      {boxes.map((stack, s) => {
        const heights = stack.map((_, i) => stack.slice(0, i).reduce((sum, b) => sum + b[1], 0.023));
        return stack.map(([w, h, color, dx], i) => (
          <mesh key={`${s}${i}`} position={[-0.36 + s * 0.7 + dx, heights[i] + h / 2, 0]} rotation-y={dx * 2} castShadow receiveShadow>
            <boxGeometry args={[w, h, 0.27]} /><meshStandardMaterial color={color} roughness={0.75} />
          </mesh>
        ));
      })}
    </group>
  );
}

function Clock() {
  const now = useMemo(() => new Date(), []);
  const hand = (turn: number, length: number, width: number) => (
    <group rotation-z={-turn * Math.PI * 2} position-z={0.045}>
      <mesh position-y={length / 2 - 0.02}><boxGeometry args={[width, length, 0.008]} /><meshStandardMaterial color="#14263b" /></mesh>
    </group>
  );
  return (
    <group position={[2.55, 2.0, BACK + 0.1]}>
      <mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.27, 0.27, 0.05, 48]} /><meshStandardMaterial color="#b3322b" roughness={0.45} /></mesh>
      <mesh position-z={0.028}><circleGeometry args={[0.235, 48]} /><meshStandardMaterial color="#fbf8ef" roughness={0.7} /></mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <group key={i} rotation-z={(i / 12) * Math.PI * 2} position-z={0.032}>
          <mesh position-y={0.2}><boxGeometry args={[0.01, i % 3 ? 0.022 : 0.045, 0.004]} /><meshStandardMaterial color="#14263b" /></mesh>
        </group>
      ))}
      {hand(((now.getHours() % 12) + now.getMinutes() / 60) / 12, 0.14, 0.02)}
      {hand(now.getMinutes() / 60, 0.19, 0.013)}
    </group>
  );
}

function Plant() {
  return (
    <group position={[2.75, 0, -2.55]}>
      <mesh position-y={0.2} castShadow receiveShadow><cylinderGeometry args={[0.24, 0.18, 0.4, 32]} /><meshStandardMaterial color="#f0ece0" roughness={0.6} /></mesh>
      {Array.from({ length: 13 }, (_, i) => {
        const a = i * 2.4;
        const lean = 0.18 + (i % 4) * 0.14;
        return (
          <group key={i} position-y={0.36} rotation={[0, a, 0]}>
            <mesh position={[lean * 0.75, 0.42 + (i % 3) * 0.14, 0]} rotation-z={-lean} scale={[0.085, 0.42 + (i % 3) * 0.08, 0.02]} castShadow>
              <sphereGeometry args={[1, 14, 14]} /><meshStandardMaterial color={i % 2 ? "#4c8a5a" : "#3d7550"} roughness={0.7} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function Room({ seats }: { seats: number }) {
  const [floor, birch] = useMemo(() => {
    const f = woodTexture("#c89a68", "#7a4f2a", "floor", 9);
    f.repeat.set(2, 2.6);
    const b = woodTexture("#dfbb88", "#9a6b3c", "table");
    return [f, b];
  }, []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, (BACK + FRONT) / 2]} receiveShadow>
        <planeGeometry args={[RIGHT - LEFT, FRONT - BACK]} /><meshStandardMaterial map={floor} roughness={0.62} />
      </mesh>
      <Slab at={[0, TOP / 2, BACK]} size={[RIGHT - LEFT, TOP, 0.16]} />
      <Slab at={[RIGHT, TOP / 2, (BACK + FRONT) / 2]} size={[0.16, TOP, FRONT - BACK]} />
      <Slab at={[0, 0.48, BACK + 0.1]} size={[RIGHT - LEFT, 0.96, 0.05]} color="#dfe8e6" />
      <Slab at={[0, 0.98, BACK + 0.12]} size={[RIGHT - LEFT, 0.05, 0.09]} color={TRIM} />
      <Slab at={[0, 0.07, BACK + 0.13]} size={[RIGHT - LEFT, 0.14, 0.04]} color={TRIM} />
      <Slab at={[RIGHT - 0.1, 0.48, (BACK + FRONT) / 2]} size={[0.05, 0.96, FRONT - BACK]} color="#dfe8e6" />
      <Window />
      <Shelf />
      <Clock />
      <Plant />

      <mesh position-y={0.006} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[2.35, 72]} /><meshStandardMaterial color="#4d8398" roughness={1} /></mesh>
      <mesh position-y={0.008} rotation-x={-Math.PI / 2} receiveShadow><ringGeometry args={[2.1, 2.18, 72]} /><meshStandardMaterial color="#e9e3d0" roughness={1} /></mesh>

      <mesh position-y={TABLE_Y - 0.03} castShadow receiveShadow><cylinderGeometry args={[TABLE_R, TABLE_R - 0.025, 0.06, 96]} /><meshStandardMaterial color="#c99c65" roughness={0.55} /></mesh>
      <mesh position-y={TABLE_Y + 0.001} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[TABLE_R - 0.004, 96]} /><meshStandardMaterial map={birch} roughness={0.5} /></mesh>
      <mesh position-y={0.4} castShadow><cylinderGeometry args={[0.13, 0.17, 0.66, 32]} /><meshStandardMaterial color="#b98a55" roughness={0.6} /></mesh>
      <mesh position-y={0.04} castShadow receiveShadow><cylinderGeometry args={[0.5, 0.56, 0.07, 48]} /><meshStandardMaterial color="#b98a55" roughness={0.6} /></mesh>

      {Array.from({ length: seats }, (_, i) => <Chair key={i} seat={i} />)}
    </group>
  );
}
