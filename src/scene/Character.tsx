"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CatmullRomCurve3, DoubleSide, LatheGeometry, MathUtils, TubeGeometry, Vector2, Vector3, type Group, type Mesh } from "three";
import { contestant, type ModelKey } from "@/game/roster";
import { HEADS } from "./heads";
import { EYE, HEAD_Y, SEAT_R, TABLE_Y, around, headOf } from "./layout";
import { seeded } from "./random";

export type Mood = "idle" | "thinking" | "talking" | "caught" | "smug";

interface Props {
  model: ModelKey;
  seat: number;
  /** Seat to look at; null means glance around. */
  watch: number | null;
  mood: Mood;
  pickable: boolean;
  picked: boolean;
  still: boolean;
  onPick: () => void;
}

const { damp, clamp } = MathUtils;

const BODY = new LatheGeometry(
  [[0, 0.3], [0.2, 0.3], [0.215, 0.34], [0.205, 0.55], [0.185, 0.78], [0.16, 0.9], [0.11, 0.985], [0.065, 1.03], [0.06, 1.12], [0, 1.12]]
    .map(([x, y]) => new Vector2(x, y)),
  40,
);

const arm = (side: number) =>
  new TubeGeometry(new CatmullRomCurve3([
    new Vector3(side * 0.15, 0.89, 0.02), new Vector3(side * 0.285, 0.8, 0.2), new Vector3(side * 0.2, 0.82, 0.52),
  ]), 20, 0.042, 12);
const ARMS = [arm(-1), arm(1)];

export function Character({ model, seat, watch, mood, pickable, picked, still, onPick }: Props) {
  const { paint } = contestant(model);
  const { head: Head, face } = HEADS[model];
  const position = around(seat, SEAT_R);
  const facing = Math.atan2(-position[0], -position[2]);
  const rnd = useMemo(() => seeded(model), [model]);
  const own = useRef({ phase: rnd() * 10, blink: 1 + rnd() * 4, glance: 0, target: 0, yaw: 0, pitch: 0, hover: false });

  const root = useRef<Group>(null);
  const head = useRef<Group>(null);
  const eyes = useRef<(Group | null)[]>([]);
  const pupils = useRef<(Group | null)[]>([]);
  const brows = useRef<(Mesh | null)[]>([]);
  const mouth = useRef<Mesh>(null);
  const line = useRef<Mesh>(null);
  const hands = useRef<(Group | null)[]>([]);

  useFrame(({ clock }, delta) => {
    if (!root.current || !head.current || !mouth.current) return;
    const o = own.current;
    const dt = Math.min(delta, 0.05);
    const now = clock.elapsedTime;
    const t = still ? 0 : now + o.phase;

    if (now > o.glance) {
      o.glance = now + 1.8 + rnd() * 3.5;
      o.target = Math.floor(rnd() * 6);
      if (o.target === seat) o.target = 0;
    }
    const point = headOf(watch !== null && watch !== seat ? watch : o.target);
    const wanted = Math.atan2(point.x - position[0], point.z - position[2]) - facing;
    const toYou = Math.atan2(EYE.x - position[0], EYE.z - position[2]) - facing;
    // Keep part of every turn towards you, so no face is ever lost in profile.
    let yaw = MathUtils.lerp(clamp(Math.atan2(Math.sin(wanted), Math.cos(wanted)), -1, 1), toYou, 0.45);
    let pitch = 0;
    if (mood === "thinking") { yaw *= 0.25; pitch = -0.2 + Math.sin(t * 1.3) * 0.03; }
    if (mood === "caught") { yaw = 0; pitch = 0.42; }
    if (still) { yaw *= 0.6; }
    o.yaw = damp(o.yaw, yaw, 5, dt);
    o.pitch = damp(o.pitch, pitch, 5, dt);
    head.current.rotation.set(
      o.pitch + (mood === "talking" ? Math.sin(t * 9) * 0.035 : 0),
      o.yaw * 0.72,
      Math.sin(t * 0.7) * 0.035 + (mood === "thinking" ? 0.12 : 0) + (mood === "smug" ? Math.sin(t * 5) * 0.09 : 0),
    );
    const lift = (o.hover && pickable) || picked ? 0.05 : 0;
    head.current.position.y = damp(head.current.position.y, HEAD_Y + lift + Math.sin(t * 1.6) * 0.006, 10, dt);
    root.current.rotation.x = damp(root.current.rotation.x, mood === "caught" ? 0.1 : mood === "talking" ? 0.06 : 0, 5, dt);
    root.current.rotation.z = Math.sin(t * 0.55) * 0.012;

    if (now > o.blink + 0.14) o.blink = now + 2 + rnd() * 4;
    const open = !still && now > o.blink ? 0.08 : mood === "smug" ? 0.62 : 1;
    eyes.current.forEach((e) => e && (e.scale.y = damp(e.scale.y, open, 40, dt)));
    pupils.current.forEach((p) => {
      if (!p) return;
      p.position.x = damp(p.position.x, clamp(yaw - o.yaw * 0.72, -0.5, 0.5) * 0.045, 9, dt);
      p.position.y = damp(p.position.y, mood === "thinking" ? 0.016 : mood === "caught" ? -0.014 : 0, 9, dt);
    });
    brows.current.forEach((b, i) => {
      if (!b) return;
      const side = i ? 1 : -1;
      const tilt = mood === "caught" ? 0.35 : mood === "smug" ? -0.32 : mood === "thinking" ? (i ? 0.2 : -0.12) : 0.05;
      b.rotation.z = Math.PI / 2 - side * tilt;
      b.position.y = damp(b.position.y, mood === "thinking" && i ? 0.105 : 0.088, 8, dt);
    });
    // An open mouth for talking and thinking, a drawn line for everything else.
    const gape = mood === "talking" ? 0.35 + Math.abs(Math.sin(t * 11) * Math.sin(t * 6.1 + 1)) * 0.9 : mood === "thinking" ? 0.4 : 0.001;
    mouth.current.scale.y = damp(mouth.current.scale.y, gape, 22, dt);
    mouth.current.scale.x = damp(mouth.current.scale.x, mood === "talking" ? 0.85 : mood === "thinking" ? 0.4 : 0.001, 16, dt);
    if (line.current) {
      line.current.scale.x = damp(line.current.scale.x, mood === "smug" ? 1.5 : mood === "idle" || mood === "caught" ? 1 : 0.001, 16, dt);
      line.current.scale.y = damp(line.current.scale.y, mood === "caught" ? -0.9 : mood === "smug" ? 1.5 : 0.6, 10, dt);
    }
    hands.current.forEach((h, i) => {
      if (!h) return;
      const drum = mood === "thinking" && i ? Math.max(0, Math.sin(t * 7)) * 0.03 : 0;
      const wave = mood === "talking" && !i ? 0.045 + Math.sin(t * 6) * 0.03 : 0;
      h.position.y = damp(h.position.y, drum + wave, 14, dt);
    });
  });

  return (
    <group position={position} rotation-y={facing}>
      <group
        ref={root}
        onClick={pickable ? (e) => { e.stopPropagation(); onPick(); } : undefined}
        onPointerOver={pickable ? (e) => { e.stopPropagation(); own.current.hover = true; document.body.style.cursor = "pointer"; } : undefined}
        onPointerOut={() => { own.current.hover = false; document.body.style.cursor = ""; }}
      >
        <mesh geometry={BODY} castShadow receiveShadow><meshStandardMaterial color={paint} roughness={0.5} /></mesh>
        {ARMS.map((g, i) => (
          <group key={i} ref={(el) => { hands.current[i] = el; }}>
            <mesh geometry={g} castShadow><meshStandardMaterial color={paint} roughness={0.5} /></mesh>
            <mesh position={[(i ? 1 : -1) * 0.2, TABLE_Y + 0.052, 0.53]} scale={[0.062, 0.05, 0.072]} castShadow>
              <sphereGeometry args={[1, 24, 18]} /><meshStandardMaterial color="#e8c797" roughness={0.6} />
            </mesh>
          </group>
        ))}
        <group ref={head} position-y={HEAD_Y}>
          <Head />
          <group position={[0, face.y, face.z]} scale={face.scale}>
            {[-1, 1].map((side, i) => (
              <group key={side} position={[side * face.gap, 0.03, 0]}>
                <group ref={(el) => { eyes.current[i] = el; }}>
                  <mesh scale={[0.046, 0.054, 0.02]}><sphereGeometry args={[1, 24, 18]} /><meshStandardMaterial color="#ffffff" roughness={0.25} /></mesh>
                  <group ref={(el) => { pupils.current[i] = el; }} position-z={0.012}>
                    <mesh scale={[0.026, 0.032, 0.014]}><sphereGeometry args={[1, 20, 16]} /><meshStandardMaterial color="#12161c" roughness={0.12} /></mesh>
                  </group>
                </group>
                <mesh ref={(el) => { brows.current[i] = el; }} position={[0, 0.088, 0.008]} rotation-z={Math.PI / 2}>
                  <capsuleGeometry args={[0.009, 0.05, 4, 10]} /><meshStandardMaterial color="#1a2129" roughness={0.6} />
                </mesh>
              </group>
            ))}
            <mesh ref={mouth} position={[0, -0.085, 0.002]}>
              <sphereGeometry args={[0.042, 24, 16]} /><meshStandardMaterial color="#4a1717" roughness={0.5} />
            </mesh>
            <mesh ref={line} position={[0, -0.08, 0.008]} rotation-z={Math.PI}>
              <torusGeometry args={[0.034, 0.0068, 10, 24, Math.PI]} /><meshStandardMaterial color="#1a2129" roughness={0.5} side={DoubleSide} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
