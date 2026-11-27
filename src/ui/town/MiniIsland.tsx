// A little floating island still under construction, drifting in the sky off the On-chain Dojo:
// moonlit grass, a rocky underside, a tower crane with a blinking warning light, cones and a striped
// barrier, and a sign saying more lessons are coming. Purely decoration: it takes no clicks.
import { Construction } from "lucide-react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { Glow, INK, ORANGE } from "./neon.tsx";
import { NIGHT } from "./night.ts";
import { useTownReady } from "./ready.ts";
import { DYNAMIC, Static } from "./Static.tsx";

const noHit = () => null;
const CRANE = "#f6c945";
const PINE = ["#3f8a63", "#357a57"];

export function MiniIsland({
  position,
  scale = 1,
  phase = 0,
  label,
  still,
  compact = false,
}: {
  position: [number, number, number];
  scale?: number;
  phase?: number;
  label: { title: string; sub: string };
  still: boolean;
  /** A narrow sign whose words wrap, for the small corner beside the header on short phones. */
  compact?: boolean;
}) {
  const ready = useTownReady();
  const ref = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (lamp.current) lamp.current.opacity = still ? 1 : 0.35 + 0.65 * (Math.sin(t * 3 + phase) > 0 ? 1 : 0);
    if (!ref.current || still) return;
    ref.current.position.y = position[1] + Math.sin(t * 0.55 + phase) * 0.35;
    ref.current.rotation.y = Math.sin(t * 0.12 + phase) * 0.15;
  });
  return (
    <group ref={ref} position={position}>
      <group scale={scale}>
        <Static>
          <group>
            <mesh raycast={noHit}>
              <cylinderGeometry args={[2, 2, 0.35, 32]} />
              <meshStandardMaterial color={NIGHT.ground} roughness={1} />
            </mesh>
            <mesh position={[0, -0.25, 0]} raycast={noHit}>
              <cylinderGeometry args={[2.04, 1.85, 0.25, 32]} />
              <meshStandardMaterial color="#d9c9a3" roughness={1} />
            </mesh>
            <mesh position={[0, -1.45, 0]} rotation={[Math.PI, 0, 0]} raycast={noHit}>
              <coneGeometry args={[1.85, 2.2, 9]} />
              <meshStandardMaterial color="#4a4680" roughness={1} flatShading />
            </mesh>
            {/* Two pines, like the ones on the island */}
            {([[-1.1, 0.6, 0.7], [-0.4, -1.1, 0.55]] as const).map(([x, z, s], i) => (
              <group key={i} position={[x, 0.18, z]} scale={s}>
                <mesh position={[0, 0.3, 0]} raycast={noHit}>
                  <cylinderGeometry args={[0.07, 0.1, 0.6, 6]} />
                  <meshStandardMaterial color="#5e3b30" roughness={1} />
                </mesh>
                {[0.75, 1.1].map((y, j) => (
                  <mesh key={y} position={[0, y, 0]} raycast={noHit}>
                    <coneGeometry args={[0.55 - j * 0.15, 0.6, 7]} />
                    <meshStandardMaterial color={PINE[j % 2]} roughness={0.9} flatShading />
                  </mesh>
                ))}
              </group>
            ))}
            <Crane />
            {([[1.2, 0.9], [1.5, 0.3], [0.2, 1.4]] as const).map(([x, z], i) => (
              <group key={i} position={[x, 0.18, z]}>
                <mesh position={[0, 0.2, 0]} raycast={noHit}>
                  <coneGeometry args={[0.13, 0.4, 10]} />
                  <meshStandardMaterial color={ORANGE} roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.2, 0]} raycast={noHit}>
                  <cylinderGeometry args={[0.075, 0.09, 0.07, 10]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.8} />
                </mesh>
              </group>
            ))}
            {/* The barrier: two posts and a yellow board with dark stripes */}
            <group position={[-0.1, 0.18, 0.9]} rotation={[0, 0.35, 0]}>
              {[-0.45, 0.45].map((x) => (
                <mesh key={x} position={[x, 0.2, 0]} raycast={noHit}>
                  <boxGeometry args={[0.07, 0.4, 0.07]} />
                  <meshStandardMaterial color={INK} roughness={1} />
                </mesh>
              ))}
              <mesh position={[0, 0.34, 0]} raycast={noHit}>
                <boxGeometry args={[1.05, 0.14, 0.05]} />
                <meshStandardMaterial color={CRANE} roughness={0.8} />
              </mesh>
              {[-0.33, -0.11, 0.11, 0.33].map((x) => (
                <mesh key={x} position={[x, 0.34, 0.03]} rotation={[0, 0, 0.6]} raycast={noHit}>
                  <boxGeometry args={[0.07, 0.15, 0.01]} />
                  <meshStandardMaterial color={INK} roughness={1} />
                </mesh>
              ))}
            </group>
          </group>
        </Static>
        {/* The crane's warning light, blinking */}
        <group userData={DYNAMIC} position={[0.5, 2.05, -0.3]}>
          <mesh raycast={noHit}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshBasicMaterial ref={lamp} color="#ff5a4f" transparent toneMapped={false} />
          </mesh>
        </group>
        <Glow position={[0.5, 2.05, -0.3]} color="#ff5a4f" size={0.7} opacity={0.5} />
      </group>
      {/* The sign waits for the intro to start, like the name tags (see ready.ts). */}
      {ready && (
        // The narrow sign wraps to any height, so its bottom edge (not its middle) sits just over the island.
        <Html position={[0, compact ? 1.6 * scale : 2.6 * scale + 0.4, 0]} center={!compact} zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
          <span
            className={`block rounded-2xl bg-white/90 text-center shadow-md ring-1 ring-white ${
              compact ? "w-26 -translate-x-1/2 -translate-y-full px-2 py-1" : "px-3 py-1.5 whitespace-nowrap"
            }`}
          >
            <span className="flex items-center justify-center gap-1 text-[11px] leading-tight font-black text-amber-700 sm:text-xs">
              <Construction className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
              {label.title}
            </span>
            <span className="block text-[10px] leading-tight font-bold text-brand-800 sm:text-[11px]">{label.sub}</span>
          </span>
        </Html>
      )}
    </group>
  );
}

/** A little yellow tower crane. */
function Crane() {
  return (
    <group position={[0.5, 0.18, -0.3]}>
      <mesh position={[0, 0.85, 0]} raycast={noHit}>
        <boxGeometry args={[0.16, 1.7, 0.16]} />
        <meshStandardMaterial color={CRANE} roughness={0.7} />
      </mesh>
      <mesh position={[-0.35, 1.72, 0]} raycast={noHit}>
        <boxGeometry args={[1.5, 0.12, 0.12]} />
        <meshStandardMaterial color={CRANE} roughness={0.7} />
      </mesh>
      <mesh position={[0.32, 1.62, 0]} raycast={noHit}>
        <boxGeometry args={[0.24, 0.2, 0.2]} />
        <meshStandardMaterial color={INK} roughness={1} />
      </mesh>
      <mesh position={[-0.95, 1.45, 0]} raycast={noHit}>
        <cylinderGeometry args={[0.012, 0.012, 0.5, 4]} />
        <meshStandardMaterial color={INK} roughness={1} />
      </mesh>
      <mesh position={[-0.95, 1.16, 0]} raycast={noHit}>
        <boxGeometry args={[0.22, 0.16, 0.22]} />
        <meshStandardMaterial color="#7b6cf0" roughness={1} />
      </mesh>
    </group>
  );
}
