"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MathUtils, type Group } from "three";
import { contestant, type ModelKey } from "@/game/roster";
import { EYE, TABLE_Y, around } from "./layout";
import { clueTexture, plateTexture, word } from "./textures";

/** Pops its children up from below the first time it is mounted. */
function Rise({ children, from = -0.16, still }: { children: React.ReactNode; from?: number; still: boolean }) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.position.y = MathUtils.damp(ref.current.position.y, 0, still ? 1000 : 9, Math.min(dt, 0.05));
  });
  return <group ref={ref} position-y={from}>{children}</group>;
}

function ClueCard({ clue, alarm }: { clue: string | null; alarm?: boolean }) {
  const map = useMemo(() => clueTexture(clue, alarm), [clue, alarm]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh castShadow receiveShadow>
      <boxGeometry args={[0.375, 0.125, 0.006]} />
      {[0, 1, 2, 3, 5].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color={alarm ? "#b3322b" : "#efe9da"} roughness={0.9} />)}
      <meshStandardMaterial attach="material-4" map={map} roughness={0.85} />
    </mesh>
  );
}

function Tokens({ count, still }: { count: number; still: boolean }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <group key={i} position={[(i % 2) * 0.012, 0.012 + i * 0.024, 0]}>
          <Rise from={0.5} still={still}>
            <mesh castShadow receiveShadow><cylinderGeometry args={[0.052, 0.052, 0.021, 32]} /><meshStandardMaterial color="#b3322b" roughness={0.4} /></mesh>
          </Rise>
        </group>
      ))}
    </>
  );
}

interface PlaceProps { seat: number; model: ModelKey | null; clues: (string | null)[]; tokens: number; impostor: boolean; still: boolean }

/** What sits on the table in front of a player: name plate, clue cards, votes received. */
export function Place({ seat, model, clues, tokens, impostor, still }: PlaceProps) {
  const map = useMemo(() => (model ? plateTexture(contestant(model).name, `/logos/${model}.svg`) : null), [model]);
  useEffect(() => () => map?.dispose(), [map]);

  if (!model) {
    // Your own cards lie flat, readable from your chair.
    return (
      <group position={[0, TABLE_Y + 0.006, 0.2]}>
        {clues.map((clue, i) => (
          <group key={i} position={[(i - 0.5) * 0.42, 0, 0]} rotation-x={-Math.PI / 2 + 0.05}><Rise from={0.5} still={still}><ClueCard clue={clue} /></Rise></group>
        ))}
        <group position={[0, 0, -0.16]}><Tokens count={tokens} still={still} /></group>
      </group>
    );
  }

  const p = around(seat, 0.88, TABLE_Y);
  return (
    <group position={p} rotation-y={Math.atan2(EYE.x - p[0], EYE.z - p[2])}>
      <RoundedBox args={[0.375, 0.095, 0.07]} radius={0.012} position-y={0.05} castShadow receiveShadow><meshStandardMaterial color="#b98a55" roughness={0.6} /></RoundedBox>
      <mesh position={[0, 0.05, 0.0365]}><planeGeometry args={[0.345, 0.079]} /><meshStandardMaterial map={map} roughness={0.8} /></mesh>
      {clues.map((clue, i) => (
        <group key={i} position={[0, 0.162 + i * 0.131, -0.004 - i * 0.014]} rotation-x={-0.06}><Rise still={still}><ClueCard clue={clue} /></Rise></group>
      ))}
      {impostor && <group position={[0, 0.162, 0.03]} rotation-x={-0.06}><Rise still={still}><ClueCard clue={word("Impostor")} alarm /></Rise></group>}
      <group position={[0, 0, 0.13]}><Tokens count={tokens} still={still} /></group>
    </group>
  );
}
