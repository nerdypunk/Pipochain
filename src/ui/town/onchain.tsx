// The On-chain Dojo island: a Japanese coastal village at night on its own little sea, floating in
// the sky. Each landmark is a lesson: the Wallet Shrine, the Ownership Pagoda, the Koi Swap market,
// the Lantern Post's pier, the Contract Lab and the Lighthouse, plus Pipo's garage, round a central dojo with a slow
// ring of linked light-blocks over its roof (the one nod to "blockchain"; no coins, no charts).
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { ISLAND_PLACES, seeded } from "../../game/townLayout.ts";
import { Box, Glow, Neon, NeonSign, Pool } from "./neon.tsx";
import { NIGHT } from "./night.ts";
import { DYNAMIC, Static } from "./Static.tsx";

type V3 = [number, number, number];
const noRaycast = () => null;

const WOOD = "#8a5a44";
const WOOD_DARK = "#5e3b30";
const PLASTER = "#e9e4f5";
const ROOF = "#4a4f86";
const VERMILION = "#e2533f";
const STONE = "#a6a9c9";
const SAND = "#d9c9a3";
const SEA = "#1f4f7a";
/** The island's radius (its grass); the sand and the sea reach past it. */
export const ISLAND_R = 10.2;

// ---------- small pieces ----------

/** A curved Japanese roof: a squat four-sided pyramid with its eaves flared out, and a glowing ridge. */
function Roof({ w, d, h, y, color = ROOF, ridge = NIGHT.cyan }: { w: number; d: number; h: number; y: number; color?: string; ridge?: string }) {
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[0, Math.PI / 4, 0]} scale={[w / Math.SQRT2, 1, d / Math.SQRT2]} position={[0, h / 2, 0]}>
        <coneGeometry args={[1, h, 4, 1]} />
        <meshStandardMaterial color={color} roughness={0.7} flatShading />
      </mesh>
      {/* The flared eave: a thin wide slab just under the roof */}
      <Box size={[w + 0.25, 0.06, d + 0.25]} position={[0, 0.03, 0]} color={color} />
      <Neon size={[Math.max(0.3, w * 0.28), 0.04, 0.04]} position={[0, h * 0.86, 0]} color={ridge} />
    </group>
  );
}

/** A stone lantern with a warm light. */
function StoneLantern({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <Box size={[0.3, 0.1, 0.3]} position={[0, 0.05, 0]} color={STONE} />
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 0.4, 8]} />
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[0.24, 0.2, 0.24]} />
        <meshBasicMaterial color="#ffe2a8" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.76, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.26, 0.18, 4]} />
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** A torii gate in vermilion. */
function Torii({ position, rotation = 0, scale = 1 }: { position: V3; rotation?: number; scale?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      {[-0.7, 0.7].map((x) => (
        <mesh key={x} position={[x, 0.75, 0]}>
          <cylinderGeometry args={[0.07, 0.08, 1.5, 10]} />
          <meshStandardMaterial color={VERMILION} roughness={0.6} />
        </mesh>
      ))}
      <Box size={[2.0, 0.12, 0.18]} position={[0, 1.55, 0]} color={VERMILION} />
      <Box size={[1.6, 0.08, 0.12]} position={[0, 1.3, 0]} color={VERMILION} />
      <Box size={[2.15, 0.06, 0.22]} position={[0, 1.64, 0]} color="#2d2a45" />
    </group>
  );
}

function Pine({ position, scale = 1 }: { position: V3; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.06, 0.09, 0.7, 6]} />
        <meshStandardMaterial color={WOOD_DARK} roughness={0.9} />
      </mesh>
      {[0.75, 1.1, 1.4].map((y, i) => (
        <mesh key={y} position={[0, y, 0]}>
          <coneGeometry args={[0.55 - i * 0.14, 0.55, 7]} />
          <meshStandardMaterial color={i % 2 ? "#3f8a63" : "#357a57"} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}

// ---------- the landmarks ----------

/** The On-chain Dojo: a raised wooden hall, a two-tier roof, and linked light-blocks circling above. */
export function OnchainDojo({ still }: { still: boolean }) {
  const ring = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ring.current && !still) ring.current.rotation.y = clock.elapsedTime * 0.25;
  });
  const BLOCKS = 7;
  const R = 1.25;
  return (
    <group>
      {/* Stone base and wooden deck */}
      <Box size={[3.8, 0.35, 3.2]} position={[0, 0.175, 0]} color={STONE} />
      <Box size={[3.4, 0.12, 2.8]} position={[0, 0.41, 0]} color={WOOD} />
      <Box size={[1.2, 0.18, 0.5]} position={[0, 0.09, 1.82]} color={STONE} />
      {/* Plaster walls framed in dark wood, with warm paper screens */}
      <Box size={[2.8, 1.3, 2.2]} position={[0, 1.12, 0]} color={PLASTER} />
      {[-1.4, 1.4].map((x) =>
        [-1.1, 1.1].map((z) => <Box key={`${x}${z}`} size={[0.12, 1.34, 0.12]} position={[x, 1.12, z]} color={WOOD_DARK} />),
      )}
      <Box size={[2.9, 0.1, 2.3]} position={[0, 1.8, 0]} color={WOOD_DARK} />
      <Neon size={[1.9, 0.8, 0.02]} position={[0, 1.02, 1.11]} color="#ffe6bf" />
      {[-0.5, 0, 0.5].map((x) => (
        <Box key={x} size={[0.04, 0.8, 0.04]} position={[x, 1.02, 1.13]} color={WOOD_DARK} />
      ))}
      <Neon size={[0.02, 0.6, 1.4]} position={[1.41, 1.05, 0]} color="#ffe6bf" />
      {/* Two-tier roof */}
      <Roof w={3.5} d={2.9} h={0.7} y={1.85} />
      <Box size={[1.6, 0.4, 1.3]} position={[0, 2.6, 0]} color={PLASTER} />
      <Roof w={2.2} d={1.8} h={0.55} y={2.8} ridge={NIGHT.magenta} />
      {/* The name board */}
      <NeonSign text="道場" color={NIGHT.cyan} position={[0, 2.15, 1.55]} size={0.42} />
      <StoneLantern position={[-1.6, 0.35, 1.75]} />
      <StoneLantern position={[1.6, 0.35, 1.75]} />
      {/* Linked light-blocks, slowly circling: a chain of blocks */}
      <group userData={DYNAMIC} position={[0, 4.1, 0]}>
        <group ref={ring}>
          {Array.from({ length: BLOCKS }, (_, i) => {
            const a = (i / BLOCKS) * Math.PI * 2;
            const b = ((i + 1) / BLOCKS) * Math.PI * 2;
            const mid = (a + b) / 2;
            const link = 2 * R * Math.sin(Math.PI / BLOCKS);
            return (
              <group key={i}>
                <mesh position={[Math.cos(a) * R, Math.sin(a * 2) * 0.08, Math.sin(a) * R]} rotation={[0.4, a, 0.3]}>
                  <boxGeometry args={[0.22, 0.22, 0.22]} />
                  <meshBasicMaterial color={i % 2 ? NIGHT.cyan : "#b9a4ff"} toneMapped={false} transparent opacity={0.9} />
                </mesh>
                <mesh position={[Math.cos(mid) * R * 0.97, 0, Math.sin(mid) * R * 0.97]} rotation={[0, -mid, 0]}>
                  <boxGeometry args={[0.02, 0.02, link * 0.6]} />
                  <meshBasicMaterial color="#9ff7ff" toneMapped={false} transparent opacity={0.6} />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>
      <Glow position={[0, 4.1, 0]} color={NIGHT.cyan} size={3.6} opacity={0.25} />
      <Pool position={[0, 0.48, 1.6]} color="#ffcf8a" size={2.6} opacity={0.3} />
    </group>
  );
}

/** The Wallet Shrine: a small shrine behind a torii, with a glowing key lantern inside. */
export function WalletShrine() {
  return (
    <group>
      <Box size={[1.8, 0.25, 1.6]} position={[0, 0.125, -0.2]} color={STONE} />
      <Box size={[1.3, 0.9, 1.1]} position={[0, 0.7, -0.3]} color={WOOD} />
      <Neon size={[0.7, 0.55, 0.02]} position={[0, 0.65, 0.26]} color="#ffe6bf" />
      <Roof w={1.9} d={1.7} h={0.55} y={1.15} color="#5b4f8e" ridge={NIGHT.magenta} />
      {/* The key, glowing in front */}
      <group position={[0, 1.0, 0.45]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.1, 0.03, 8, 16]} />
          <meshBasicMaterial color="#ffd36b" toneMapped={false} />
        </mesh>
        <Neon size={[0.04, 0.22, 0.04]} position={[0, -0.2, 0]} color="#ffd36b" />
        <Neon size={[0.08, 0.03, 0.04]} position={[0.05, -0.27, 0]} color="#ffd36b" />
        <Glow position={[0, -0.05, 0.05]} color="#ffd36b" size={0.9} opacity={0.6} />
      </group>
      <Torii position={[0, 0, 1.25]} scale={0.8} />
      <StoneLantern position={[-0.9, 0, 0.9]} />
      <StoneLantern position={[0.9, 0, 0.9]} />
      <Pool position={[0, 0.03, 0.9]} color={NIGHT.magenta} size={2.4} opacity={0.3} />
    </group>
  );
}

/** The Ownership Pagoda: three tiers, warm windows, a spire with a glowing tip. */
export function OwnershipPagoda() {
  const tiers = [
    { w: 1.6, h: 0.75 },
    { w: 1.3, h: 0.65 },
    { w: 1.0, h: 0.55 },
  ];
  let y = 0.25;
  return (
    <group>
      <Box size={[2.0, 0.25, 2.0]} position={[0, 0.125, 0]} color={STONE} />
      {tiers.map((t, i) => {
        const at = y;
        y += t.h + 0.35;
        return (
          <group key={i} position={[0, at, 0]}>
            <Box size={[t.w, t.h, t.w]} position={[0, t.h / 2, 0]} color={i === 0 ? VERMILION : PLASTER} />
            <Neon size={[t.w * 0.45, t.h * 0.5, 0.02]} position={[0, t.h / 2, t.w / 2 + 0.01]} color="#ffe6bf" />
            <Neon size={[0.02, t.h * 0.5, t.w * 0.45]} position={[t.w / 2 + 0.01, t.h / 2, 0]} color="#ffe6bf" />
            <Roof w={t.w + 0.7} d={t.w + 0.7} h={0.3} y={t.h} color={ROOF} ridge={i === 2 ? NIGHT.cyan : "#7f86c9"} />
          </group>
        );
      })}
      <mesh position={[0, y + 0.2, 0]}>
        <cylinderGeometry args={[0.03, 0.05, 0.8, 6]} />
        <meshStandardMaterial color="#c9b37a" metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[0, y + 0.66, 0]}>
        <sphereGeometry args={[0.08, 10, 8]} />
        <meshBasicMaterial color={NIGHT.cyan} toneMapped={false} />
      </mesh>
      <Glow position={[0, y + 0.66, 0]} color={NIGHT.cyan} size={1.1} opacity={0.6} />
    </group>
  );
}

/** Koi Swap: market stalls round a koi pond where a cyan and a magenta koi trade places. */
export function KoiMarket({ still }: { still: boolean }) {
  const koi = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (koi.current && !still) koi.current.rotation.y = -clock.elapsedTime * 0.6;
  });
  const stalls: { at: V3; turn: number; color: string }[] = [
    { at: [-1.3, 0, -0.9], turn: 0.5, color: "#c04fb0" },
    { at: [1.3, 0, -0.9], turn: -0.5, color: "#3fb8c9" },
    { at: [0, 0, -1.55], turn: 0, color: "#7b6cf0" },
  ];
  return (
    <group>
      {/* Pond */}
      <mesh position={[0, 0.06, 0.5]}>
        <cylinderGeometry args={[1.0, 1.05, 0.12, 28]} />
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.125, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.9, 28]} />
        <meshStandardMaterial color="#1f6a8c" roughness={0.2} />
      </mesh>
      <group userData={DYNAMIC} position={[0, 0.14, 0.5]}>
        <group ref={koi}>
          {[0, Math.PI].map((a, i) => (
            <mesh key={a} position={[Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5]} rotation={[0, -a, 0]} scale={[0.5, 0.25, 1]}>
              <sphereGeometry args={[0.16, 10, 8]} />
              <meshBasicMaterial color={i ? NIGHT.magenta : NIGHT.cyan} toneMapped={false} />
            </mesh>
          ))}
        </group>
      </group>
      <Glow position={[0, 0.3, 0.5]} color="#7ff6ff" size={2.0} opacity={0.3} />
      {/* Stalls with striped awnings and paper lanterns */}
      {stalls.map(({ at, turn, color }, i) => (
        <group key={i} position={at} rotation={[0, turn, 0]}>
          <Box size={[1.0, 0.5, 0.5]} position={[0, 0.25, 0]} color={WOOD} />
          {[-0.45, 0.45].map((x) => (
            <Box key={x} size={[0.05, 1.1, 0.05]} position={[x, 0.55, -0.2]} color={WOOD_DARK} />
          ))}
          <mesh position={[0, 1.12, 0.05]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[1.15, 0.04, 0.75]} />
            <meshStandardMaterial color={color} roughness={0.7} />
          </mesh>
          <mesh position={[0.35, 0.85, 0.3]}>
            <sphereGeometry args={[0.08, 10, 8]} />
            <meshBasicMaterial color="#ffb36b" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <NeonSign text="KOI SWAP" color={NIGHT.magenta} position={[0, 1.6, -1.5]} size={0.32} />
      <Pool position={[0, 0.05, 0.4]} color={NIGHT.cyan} size={3.2} opacity={0.3} />
    </group>
  );
}

/** The Contract Lab: a small observatory dome on a stone base, with a glowing scroll-screen. */
export function ContractLab() {
  return (
    <group>
      <Box size={[1.9, 0.9, 1.7]} position={[0, 0.45, 0]} color={PLASTER} />
      <Box size={[2.0, 0.08, 1.8]} position={[0, 0.94, 0]} color={WOOD_DARK} />
      <mesh position={[0, 0.98, 0]}>
        <sphereGeometry args={[0.85, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#8d92cf" roughness={0.5} metalness={0.2} />
      </mesh>
      <Neon size={[0.16, 0.02, 1.7]} position={[0, 1.83, 0]} color={NIGHT.cyan} />
      {/* The telescope slot */}
      <mesh position={[0.25, 1.55, 0.45]} rotation={[-0.9, 0, 0.2]}>
        <cylinderGeometry args={[0.07, 0.09, 0.7, 10]} />
        <meshStandardMaterial color="#3a3d70" />
      </mesh>
      {/* A glowing screen like a scroll, showing lines of rules */}
      <group position={[0, 0.5, 0.86]}>
        <Neon size={[1.0, 0.5, 0.02]} position={[0, 0, 0]} color="#bdfaff" />
        {[0.12, 0, -0.12].map((y, i) => (
          <Box key={y} size={[0.7 - i * 0.15, 0.03, 0.01]} position={[-0.05, y, 0.02]} color="#2a5f8a" />
        ))}
      </group>
      <NeonSign text="LAB" color={NIGHT.cyan} position={[-0.6, 1.25, 0.88]} size={0.28} />
      <Pool position={[0, 0.03, 1.3]} color={NIGHT.cyan} size={2.4} opacity={0.3} />
    </group>
  );
}

/**
 * The Lighthouse, where Pipo keeps watch for scams: a striped tower on a rocky point, a lantern room
 * with a slowly turning beam, and a little keeper's hut.
 */
export function Lighthouse({ still }: { still: boolean }) {
  const beam = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (beam.current && !still) beam.current.rotation.y = clock.elapsedTime * 0.7;
  });
  const bands = 4;
  return (
    <group>
      {/* Rocks */}
      {[
        [-0.5, 0.15, 0.3, 0.55],
        [0.55, 0.12, -0.2, 0.5],
        [0.1, 0.1, 0.65, 0.4],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x!, y!, z!]}>
          <dodecahedronGeometry args={[r!, 0]} />
          <meshStandardMaterial color={i % 2 ? "#4a4680" : "#5a5690"} roughness={0.95} flatShading />
        </mesh>
      ))}
      {/* The tower: white and vermilion bands, narrowing as it rises */}
      {Array.from({ length: bands }, (_, i) => {
        const h = 0.75;
        const bottom = 0.62 - i * 0.07;
        return (
          <mesh key={i} position={[0, 0.2 + h / 2 + i * h, 0]}>
            <cylinderGeometry args={[bottom - 0.07, bottom, h, 16]} />
            <meshStandardMaterial color={i % 2 ? VERMILION : PLASTER} roughness={0.7} />
          </mesh>
        );
      })}
      <Box size={[1.0, 0.08, 1.0]} position={[0, 3.24, 0]} color={WOOD_DARK} />
      {/* Lantern room */}
      <mesh position={[0, 3.55, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.55, 12]} />
        <meshBasicMaterial color="#fff1c4" toneMapped={false} />
      </mesh>
      <mesh position={[0, 3.98, 0]}>
        <coneGeometry args={[0.42, 0.36, 12]} />
        <meshStandardMaterial color={ROOF} roughness={0.6} />
      </mesh>
      <Glow position={[0, 3.55, 0]} color="#ffe08a" size={2.2} opacity={0.75} />
      {/* The beam, sweeping */}
      <group userData={DYNAMIC} position={[0, 3.55, 0]}>
        <group ref={beam}>
          <mesh position={[0, 0, 1.6]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.45, 3.2, 16, 1, true]} />
            <meshBasicMaterial color="#fff2b0" transparent opacity={0.16} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        </group>
      </group>
      {/* Keeper's hut */}
      <group position={[0.85, 0, 0.55]}>
        <Box size={[0.7, 0.5, 0.55]} position={[0, 0.25, 0]} color={PLASTER} />
        <Neon size={[0.24, 0.2, 0.02]} position={[0, 0.27, 0.28]} color="#ffe6bf" />
        <Roof w={0.85} d={0.7} h={0.3} y={0.5} />
      </group>
      <Pool position={[0, 0.05, 0.8]} color="#ffe08a" size={2.4} opacity={0.3} />
    </group>
  );
}

/**
 * Pipo's garage: a small village workshop where you change how your Pipo looks. Plaster walls in a
 * dark wood frame, a curved roof, a glowing roll-up door, a cyan sign and a lit lantern.
 */
export function PipoGarage() {
  return (
    <group>
      <Box size={[2.2, 0.16, 1.9]} position={[0, 0.08, 0]} color={STONE} />
      <Box size={[2.0, 1.25, 1.6]} position={[0, 0.78, -0.05]} color={PLASTER} />
      {[-1.0, 1.0].map((x) => (
        <Box key={x} size={[0.12, 1.3, 0.12]} position={[x, 0.8, 0.75]} color={WOOD_DARK} />
      ))}
      <Box size={[2.1, 0.1, 0.12]} position={[0, 1.42, 0.75]} color={WOOD_DARK} />
      {/* The roll-up door, lit from inside */}
      <Neon size={[1.3, 0.95, 0.02]} position={[0, 0.64, 0.76]} color="#bfe6ff" />
      {Array.from({ length: 6 }, (_, i) => (
        <Box key={i} size={[1.3, 0.02, 0.03]} position={[0, 0.22 + i * 0.16, 0.78]} color="#6f86b8" />
      ))}
      <Roof w={2.4} d={2.0} h={0.55} y={1.45} color={ROOF} ridge={NIGHT.cyan} />
      <NeonSign text="GARAGE" color={NIGHT.cyan} position={[0, 1.62, 0.95]} size={0.26} />
      <StoneLantern position={[1.25, 0.16, 0.95]} />
      <Pool position={[0, 0.17, 1.35]} color="#9fd8ff" size={2.2} opacity={0.3} />
    </group>
  );
}

/** A small sky-boat with a sail and a lantern, rocking at its moorings. */
function SkyBoat({ still, phase = 0 }: { still: boolean; phase?: number }) {
  const boat = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!boat.current || still) return;
    const t = clock.elapsedTime + phase;
    boat.current.rotation.z = Math.sin(t * 1.3) * 0.05;
    boat.current.position.y = Math.sin(t * 0.9) * 0.05;
  });
  return (
    <group userData={DYNAMIC}>
      <group ref={boat}>
        <mesh scale={[0.5, 0.28, 1.2]} position={[0, 0.12, 0]}>
          <sphereGeometry args={[1, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color={WOOD} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <Box size={[0.9, 0.04, 2.1]} position={[0, 0.13, 0]} color={WOOD_DARK} />
        <mesh position={[0, 0.85, 0.1]}>
          <cylinderGeometry args={[0.025, 0.03, 1.4, 6]} />
          <meshStandardMaterial color={WOOD_DARK} />
        </mesh>
        <mesh position={[0, 0.95, 0.4]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.55, 0.9]} />
          <meshStandardMaterial color="#efe9ff" side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.45, -0.8]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshBasicMaterial color="#ffc46b" toneMapped={false} />
        </mesh>
        <Glow position={[0, 0.45, -0.8]} color="#ffc46b" size={0.9} opacity={0.7} />
      </group>
    </group>
  );
}

/** The Lantern Post: a wooden pier with posts, lanterns and the sky-boat that carries payments. */
export function Pier({ still, sign }: { still: boolean; sign?: string }) {
  return (
    <group>
      <Box size={[1.0, 0.1, 3.2]} position={[0, 0.12, 0.6]} color={WOOD} />
      {[-0.45, 0.45].map((x) =>
        [-0.8, 0.6, 2.0].map((z) => (
          <mesh key={`${x}${z}`} position={[x, -0.1, z]}>
            <cylinderGeometry args={[0.05, 0.05, 0.6, 6]} />
            <meshStandardMaterial color={WOOD_DARK} />
          </mesh>
        )),
      )}
      {[-0.42, 0.42].map((x) => (
        <group key={x} position={[x, 0.17, 2.0]}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.025, 0.03, 0.6, 6]} />
            <meshStandardMaterial color={WOOD_DARK} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <sphereGeometry args={[0.08, 10, 8]} />
            <meshBasicMaterial color="#ffc46b" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <group position={[1.05, 0, 1.4]}>
        <SkyBoat still={still} />
      </group>
      {sign && <NeonSign text={sign} color={NIGHT.cyan} position={[0, 0.95, -0.8]} size={0.3} />}
      <Glow position={[0, 0.85, 2.0]} color="#ffc46b" size={1.4} opacity={0.5} />
    </group>
  );
}

// ---------- the island and its sea ----------

/** The sea round the island, the beach, the grass and the rocky underside floating in the sky. */
export function IslandGround({ still }: { still: boolean }) {
  const sea = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!sea.current || still) return;
    (sea.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.25 + Math.sin(clock.elapsedTime * 0.8) * 0.06;
  });
  const rocks = useMemo(() => {
    const rand = seeded(9);
    return Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2 + rand() * 0.2;
      const r = 13.2 + rand() * 0.6;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: -1.4 - rand() * 1.2, s: 0.8 + rand() * 0.7 };
    });
  }, []);
  return (
    <group>
      {/* The sea, a round pool floating in the sky with a rocky underside */}
      <mesh position={[0, -1.2, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[14.2, 9.5, 2.2, 40]} />
        <meshStandardMaterial color="#3d3a73" roughness={0.95} flatShading />
      </mesh>
      <group userData={DYNAMIC}>
        <mesh ref={sea} position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <circleGeometry args={[14.2, 48]} />
          <meshStandardMaterial color={SEA} emissive="#2a8fb8" emissiveIntensity={0.25} roughness={0.25} metalness={0.1} />
        </mesh>
      </group>
      <Static>
        <group>
          {rocks.map((r, i) => (
            <mesh key={i} position={[r.x * 0.82, r.y, r.z * 0.82]} scale={r.s}>
              <dodecahedronGeometry args={[0.9, 0]} />
              <meshStandardMaterial color={i % 2 ? "#4a4680" : "#3d3a73"} roughness={0.95} flatShading />
            </mesh>
          ))}
          {/* Beach, then grass */}
          <mesh position={[0, -0.1, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[ISLAND_R + 0.9, ISLAND_R + 1.4, 0.24, 40]} />
            <meshStandardMaterial color={SAND} roughness={1} />
          </mesh>
          <mesh position={[0, 0.0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[ISLAND_R, ISLAND_R + 0.4, 0.18, 40]} />
            <meshStandardMaterial color={NIGHT.ground} roughness={1} />
          </mesh>
        </group>
      </Static>
      {/* Thin neon line round the far rim of the sea */}
      <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <ringGeometry args={[14.15, 14.3, 64]} />
        <meshBasicMaterial color="#b84fff" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Stone paths from the dojo to every landmark, edged with faint light: the island's links. */
export function IslandPaths() {
  const dojo = ISLAND_PLACES.find((p) => p.id === "dojo")!.at;
  const paths = ISLAND_PLACES.filter((p) => p.id !== "dojo").map((p) => {
    const dx = p.at[0] - dojo[0];
    const dz = p.at[1] - dojo[1];
    const len = Math.hypot(dx, dz);
    return { mid: [(p.at[0] + dojo[0]) / 2, (p.at[1] + dojo[1]) / 2] as const, len, turn: Math.atan2(dx, dz) };
  });
  return (
    <group>
      <Static>
        <group>
          {paths.map((p, i) => (
            <mesh key={i} position={[p.mid[0], 0.1, p.mid[1]]} rotation={[0, p.turn, 0]}>
              <boxGeometry args={[0.7, 0.03, p.len - 1.6]} />
              <meshStandardMaterial color="#b9b5d6" roughness={0.95} />
            </mesh>
          ))}
        </group>
      </Static>
      {paths.map((p, i) => (
        <group key={i} position={[p.mid[0], 0.125, p.mid[1]]} rotation={[0, p.turn, 0]}>
          {[-0.37, 0.37].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <boxGeometry args={[0.03, 0.02, p.len - 1.8]} />
              <meshBasicMaterial color={i % 2 ? "#9ff7ff" : "#e6a6ff"} toneMapped={false} transparent opacity={0.7} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Pines, lanterns and a few fishing boats with lanterns out on the sea. */
export function IslandScenery({ still }: { still: boolean }) {
  const spots = useMemo(() => {
    const rand = seeded(31);
    const out: { x: number; z: number; s: number }[] = [];
    for (let tries = 0; out.length < 26 && tries < 2000; tries++) {
      const a = rand() * Math.PI * 2;
      const r = 3.2 + Math.sqrt(rand()) * (ISLAND_R - 3.8);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (ISLAND_PLACES.some((p) => Math.hypot(x - p.at[0], z - p.at[1]) < p.clear + 0.6)) continue;
      // Clear of the paths: distance to each dojo-to-landmark line.
      const near = ISLAND_PLACES.some((p) => {
        const [ax, az] = [0, -0.6];
        const [bx, bz] = p.at;
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
        return Math.hypot(x - (ax + t * (bx - ax)), z - (az + t * (bz - az))) < 0.9;
      });
      if (near || out.some((o) => Math.hypot(o.x - x, o.z - z) < 1.1)) continue;
      out.push({ x, z, s: 0.8 + rand() * 0.6 });
    }
    return out;
  }, []);
  return (
    <group>
      <Static>
        <group>
          {spots.map((p, i) => (i % 5 === 4 ? <StoneLantern key={i} position={[p.x, 0.09, p.z]} /> : <Pine key={i} position={[p.x, 0.09, p.z]} scale={p.s} />))}
        </group>
      </Static>
      {[
        { at: [-11.6, -0.1, 5.5] as V3, turn: 0.6, phase: 0 },
        { at: [11.8, -0.1, -2.5] as V3, turn: -1.1, phase: 2 },
        { at: [-8.5, -0.1, -10.2] as V3, turn: 2.2, phase: 4 },
      ].map((b, i) => (
        <group key={i} position={b.at} rotation={[0, b.turn, 0]} scale={0.7}>
          <SkyBoat still={still} phase={b.phase} />
        </group>
      ))}
    </group>
  );
}

/** Moonlight and lantern light for the island. */
export function IslandLights({ shadowSize }: { shadowSize: number }) {
  return (
    <>
      <hemisphereLight args={["#c4c7ff", "#4a4380", 1.45]} />
      <directionalLight
        position={[-9, 18, 10]}
        intensity={1.15}
        color="#d6dcff"
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <pointLight position={[0, 2.4, 1.6]} color="#ffb070" intensity={8} distance={7} decay={1.6} />
      <pointLight position={[-6.4, 1.6, 3.6]} color={NIGHT.magenta} intensity={6} distance={6} decay={1.6} />
      <pointLight position={[6.0, 1.4, 4.2]} color={NIGHT.cyan} intensity={6} distance={6} decay={1.6} />
      <pointLight position={[5.2, 1.8, -4.4]} color={NIGHT.cyan} intensity={5} distance={6} decay={1.6} />
      <pointLight position={[-5.0, 2.4, -4.6]} color="#ffb070" intensity={5} distance={6} decay={1.6} />
    </>
  );
}
