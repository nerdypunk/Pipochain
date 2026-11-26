// A small sci-fi glider looping round the island, flown the same way as Pipodojo's propeller plane:
// a level loop, nose along it, banked in toward the middle, bobbing gently, with a soft shadow
// following on the ground. The body is a sleek arrow hull with swept wings, a glowing cockpit and two
// cyan engines that leave a short fading trail, plus blinking wingtip lights. It never takes clicks.
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { Glow } from "./neon.tsx";
import { NIGHT } from "./night.ts";
import { DYNAMIC, Static } from "./Static.tsx";

const HULL = "#d9dcf5";
const HULL_DARK = "#5b5f9e";
/** How many glowing puffs make up the engine trail, and how far apart they are along the loop (radians). */
const TRAIL = 10;
const TRAIL_STEP = 0.03;

interface Props {
  /** Middle of the loop (x, z) and its size; the loop is level, `height` above the grass. */
  center: [number, number];
  radius: number;
  height: number;
  /** How far out from the middle the shadow may go, so it stays on the island when the loop runs past the edge. */
  shadowReach: number;
  /** Radians per second round the loop. */
  speed: number;
  still: boolean;
}

export function SkyShip({ center, radius, height, shadowReach, speed, still }: Props) {
  const ref = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const trail = useRef<THREE.Group>(null);
  const lights = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  // It flies over the landmarks, so it must never catch a click meant for them.
  useLayoutEffect(() => {
    for (const g of [ref.current, trail.current]) {
      g?.traverse((o) => {
        o.raycast = () => {};
      });
    }
  }, []);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    // Parked on the left of the loop when motion is reduced.
    const t = still ? 0 : clock.elapsedTime;
    const a = still ? 2.4 : t * speed;
    const bob = (time: number) => height + Math.sin(time * 0.9) * 0.25;
    g.position.set(center[0] + Math.cos(a) * radius, bob(t), center[1] + Math.sin(a) * radius);
    // Nose along the loop, banked in toward the middle. (Local +x then points out of the loop,
    // so a positive roll lifts the outer wing; a negative pitch lifts the nose as it bobs up.)
    g.rotation.set(-Math.cos(t * 0.9) * 0.06, -a, 0.35, "YXZ");
    const reach = Math.min(radius, shadowReach);
    shadow.current?.position.set(center[0] + Math.cos(a) * reach, 0.12, center[1] + Math.sin(a) * reach);
    // The trail: puffs where the ship just was, shrinking away behind it.
    trail.current?.children.forEach((puff, i) => {
      const back = a - (i + 1) * TRAIL_STEP;
      const time = t - ((i + 1) * TRAIL_STEP) / Math.max(speed, 0.01);
      puff.position.set(center[0] + Math.cos(back) * radius, bob(time), center[1] + Math.sin(back) * radius);
      puff.visible = !still;
    });
    lights.current.forEach((m, i) => {
      if (m) m.opacity = still || Math.sin(t * 4 + i * Math.PI) > 0.2 ? 1 : 0.15;
    });
  });

  return (
    <>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.7, 1]} raycast={() => null}>
        <circleGeometry args={[0.7, 20]} />
        <meshBasicMaterial color="#0b0a24" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <group ref={ref} scale={0.75} userData={DYNAMIC}>
        <Static>
          <group>
            {/* Hull: a long tapered body with a pointed nose (the model faces +z) */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.18, 0.32, 1.9, 12]} />
              <meshStandardMaterial color={HULL} roughness={0.35} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0, 1.25]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.18, 0.6, 12]} />
              <meshStandardMaterial color={HULL} roughness={0.35} metalness={0.4} />
            </mesh>
            {/* Swept wings and a tail fin */}
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.75, -0.02, -0.35]} rotation={[0, s * 0.55, 0]}>
                <boxGeometry args={[1.3, 0.06, 0.55]} />
                <meshStandardMaterial color={HULL_DARK} roughness={0.5} metalness={0.3} />
              </mesh>
            ))}
            <mesh position={[0, 0.32, -0.75]} rotation={[-0.4, 0, 0]}>
              <boxGeometry args={[0.05, 0.5, 0.45]} />
              <meshStandardMaterial color={HULL_DARK} roughness={0.5} metalness={0.3} />
            </mesh>
            {/* Engine pods */}
            {[-0.28, 0.28].map((x) => (
              <mesh key={x} position={[x, -0.05, -0.95]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.12, 0.1, 0.35, 10]} />
                <meshStandardMaterial color={HULL_DARK} roughness={0.5} />
              </mesh>
            ))}
          </group>
        </Static>
        {/* Glowing parts: cockpit glass, a neon stripe down the spine, the engines' exhaust */}
        <mesh position={[0, 0.2, 0.35]} scale={[0.7, 0.5, 1.4]}>
          <sphereGeometry args={[0.24, 14, 10]} />
          <meshBasicMaterial color="#9ff7ff" toneMapped={false} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0, 0.2, -0.3]}>
          <boxGeometry args={[0.04, 0.03, 1.0]} />
          <meshBasicMaterial color={NIGHT.magenta} toneMapped={false} />
        </mesh>
        {[-0.28, 0.28].map((x) => (
          <group key={x} position={[x, -0.05, -1.15]}>
            <mesh>
              <sphereGeometry args={[0.1, 10, 8]} />
              <meshBasicMaterial color={NIGHT.cyan} toneMapped={false} />
            </mesh>
            <Glow position={[0, 0, -0.1]} color={NIGHT.cyan} size={0.9} opacity={0.8} />
          </group>
        ))}
        {/* Wingtip lights: red on the left, green on the right, blinking in turn */}
        {(
          [
            [-1.32, "#ff5a4f"],
            [1.32, "#4fffa0"],
          ] as const
        ).map(([x, color], i) => (
          <mesh key={x} position={[x, 0, -0.6]}>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshBasicMaterial ref={(m) => void (lights.current[i] = m)} color={color} toneMapped={false} transparent />
          </mesh>
        ))}
      </group>
      <group ref={trail} userData={DYNAMIC}>
        {Array.from({ length: TRAIL }, (_, i) => (
          <Glow key={i} position={[0, 0, 0]} color={NIGHT.cyan} size={0.6 * (1 - i / TRAIL)} opacity={0.45 - i * 0.04} />
        ))}
      </group>
    </>
  );
}
