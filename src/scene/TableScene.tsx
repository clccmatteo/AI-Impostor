"use client";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { EffectComposer, N8AO, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import { MathUtils, NeutralToneMapping, Vector3, type PerspectiveCamera } from "three";
import type { ModelKey } from "@/game/roster";
import { HUMAN, type Turn } from "@/game/rules";
import { Character, type Mood } from "./Character";
import { Place } from "./Place";
import { Room } from "./Room";
import { EYE, TABLE_Y, headOf } from "./layout";

export interface SceneState {
  cast: ModelKey[];
  seated: boolean;
  turns: Turn[];
  /** Seat that is moving now. */
  active: number | null;
  activity: "thinking" | "talking" | null;
  picking: boolean;
  picked: number | null;
  /** Votes already on the table, by seat. */
  tokens: number[];
  impostor: number | null;
  escaped: boolean;
  /** The result panel is open: slide the table out from under it. */
  aside: boolean;
  still: boolean;
}

const { damp } = MathUtils;

function CameraRig({ seated, focus, aside, still }: { seated: boolean; focus: number | null; aside: boolean; still: boolean }) {
  const look = useRef(new Vector3(0, 1, 0));
  const placed = useRef(false);

  useFrame(({ camera, clock, size, pointer }, delta) => {
    const narrow = size.width / size.height;
    const cam = camera as PerspectiveCamera;
    const dt = Math.min(delta, 0.05);
    const portrait = narrow < 0.95;
    const position = new Vector3();
    const target = new Vector3();
    let fov: number, shiftX = 0, shiftY = 0;

    if (seated) {
      // On a narrow screen, lean back so the whole table still fits.
      const back = MathUtils.clamp((1.45 - narrow) * 2.2, 0, 2.2);
      position.copy(EYE).add(new Vector3(0, back * 0.42, back));
      target.set(0, portrait ? 0.95 : 1.08, -0.9);
      fov = portrait ? 70 : 52;
      if (focus !== null && focus !== HUMAN) target.lerp(headOf(focus), portrait ? 0.3 : 0.16);
      if (!still) target.add(new Vector3(pointer.x * 0.28, pointer.y * 0.1, 0));
      if (!still) position.y += Math.sin(clock.elapsedTime * 1.1) * 0.004;
      shiftY = portrait ? (aside ? 0.2 : 0.07) : 0.045;
      if (aside && !portrait) shiftX = 0.14;
    } else {
      position.set(0, portrait ? 2.35 : 1.95, portrait ? 6.5 : 4.75);
      target.set(0, portrait ? 1.0 : 0.98, -0.2);
      fov = portrait ? 52 : 40;
      if (!still) position.add(new Vector3(pointer.x * 0.12, pointer.y * 0.06, 0));
      shiftY = portrait ? -0.02 : -0.1;
    }

    const speed = !placed.current || still ? 1000 : 2.6;
    placed.current = true;
    cam.position.set(damp(cam.position.x, position.x, speed, dt), damp(cam.position.y, position.y, speed, dt), damp(cam.position.z, position.z, speed, dt));
    look.current.set(damp(look.current.x, target.x, speed, dt), damp(look.current.y, target.y, speed, dt), damp(look.current.z, target.z, speed, dt));
    cam.fov = damp(cam.fov, fov, speed, dt);
    const v = cam.view;
    const ox = damp(v?.enabled ? v.offsetX / size.width : shiftX, shiftX, speed, dt);
    const oy = damp(v?.enabled ? v.offsetY / size.height : shiftY, shiftY, speed, dt);
    cam.setViewOffset(size.width, size.height, ox * size.width, oy * size.height, size.width, size.height);
    cam.lookAt(look.current);
  });
  return null;
}

/** Your own hands, at the edge of the table. */
function Hands({ busy, still }: { busy: boolean; still: boolean }) {
  const refs = useRef<({ position: Vector3 } | null)[]>([]);
  useFrame(({ clock }, dt) => refs.current.forEach((h, i) => {
    if (h) h.position.y = damp(h.position.y, busy && i && !still ? Math.max(0, Math.sin(clock.elapsedTime * 7)) * 0.03 : 0, 14, Math.min(dt, 0.05));
  }));
  return (
    <>
      {[-1, 1].map((side, i) => (
        <group key={side} ref={(el) => { refs.current[i] = el; }}>
          <group position={[side * 0.56, TABLE_Y + 0.05, 0.86]} rotation-y={side * 0.35}>
            <mesh scale={[0.07, 0.05, 0.085]} castShadow><sphereGeometry args={[1, 28, 20]} /><meshStandardMaterial color="#e8c797" roughness={0.6} /></mesh>
            <mesh position={[0, 0.012, 0.24]} rotation-x={Math.PI / 2 + 0.08} castShadow><capsuleGeometry args={[0.043, 0.34, 8, 20]} /><meshStandardMaterial color="#e2ab3d" roughness={0.6} /></mesh>
          </group>
        </group>
      ))}
    </>
  );
}

function Lights({ detailed }: { detailed: boolean }) {
  return (
    <>
      <hemisphereLight args={["#f1f7fb", "#d3b48c", 1.55]} />
      <directionalLight
        position={[-6, 2.85, 0.75]} intensity={3.1} color="#fff0d2" castShadow
        shadow-mapSize={detailed ? [2048, 2048] : [1024, 1024]} shadow-normalBias={0.025} shadow-radius={4}
        shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-camera-near={1} shadow-camera-far={14}
      />
      {/* Soft light from behind the camera keeps every face readable. */}
      <directionalLight position={[1.2, 2.2, 5]} intensity={1.35} color="#f6f8ff" />
      <Environment resolution={128} frames={1} environmentIntensity={0.5}>
        <color attach="background" args={["#8fa9b8"]} />
        <Lightformer form="rect" intensity={5} color="#fff6e4" position={[-5, 2.5, 0]} scale={[6, 4, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.6} color="#ffffff" position={[0, 5, 0]} scale={[8, 8, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={1} color="#dcecff" position={[0, 2, 6]} scale={[8, 4, 1]} rotation-y={Math.PI} />
      </Environment>
    </>
  );
}

function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  useFrame(() => { if (++frames.current === 3) onReady(); });
  return null;
}

export default function TableScene({ state, onPick, onReady }: { state: SceneState; onPick: (seat: number) => void; onReady: () => void }) {
  const phone = useMemo(() => matchMedia("(pointer: coarse)").matches, []);
  const [detailed, setDetailed] = useState(!phone);
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-body").split(",")[0].trim();
    // Cards are drawn on canvas, so the font has to be there first.
    Promise.allSettled([500, 700, 800].map((w) => document.fonts.load(`${w} 40px ${family}`))).then(() => setFonts(true));
  }, []);

  const { cast, turns, active, activity, impostor, still } = state;
  const moodOf = (seat: number): Mood => {
    if (impostor === seat) return state.escaped ? "smug" : activity && active === seat ? activity : "caught";
    return active === seat && activity ? activity : "idle";
  };
  const watch = impostor ?? active;

  return (
    <Canvas
      shadows="percentage"
      dpr={detailed ? [1, 1.75] : [1, 1.25]}
      camera={{ fov: 40, near: 0.1, far: 30, position: [0, 1.95, 4.75] }}
      gl={{ antialias: !detailed, toneMapping: NeutralToneMapping, powerPreference: "high-performance" }}
      aria-hidden
    >
      <color attach="background" args={["#b9d6e3"]} />
      <PerformanceMonitor onDecline={() => setDetailed(false)} flipflops={1} />
      <CameraRig seated={state.seated} focus={watch} aside={state.aside} still={still} />
      <Lights detailed={detailed} />
      <Room seats={cast.length + 1} />
      {fonts && (
        <>
          {cast.map((model, i) => (
            <Character
              key={model} model={model} seat={i + 1} watch={watch} mood={moodOf(i + 1)}
              pickable={state.picking} picked={state.picked === i + 1} still={still} onPick={() => onPick(i + 1)}
            />
          ))}
          {[null, ...cast].map((model, seat) => (
            <Place
              key={model ?? "you"} seat={seat} model={model} still={still} impostor={impostor === seat}
              clues={turns.filter((t) => t.seat === seat).map((t) => t.clue)} tokens={state.tokens[seat] ?? 0}
            />
          ))}
          <Ready onReady={onReady} />
        </>
      )}
      {state.seated && <Hands busy={active === HUMAN} still={still} />}
      {detailed && (
        <EffectComposer multisampling={0}>
          <N8AO aoRadius={0.35} distanceFalloff={0.6} intensity={1.5} halfRes />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          <SMAA />
        </EffectComposer>
      )}
    </Canvas>
  );
}
