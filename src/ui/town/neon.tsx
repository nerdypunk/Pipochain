// Shared 3D pieces for the island: soft glows and light pools faked without post-processing
// (bright unlit materials plus additive sprites, so it stays cheap on phones), neon signs, plain
// boxes, fireflies, and the pop-up curve the landmarks grow with on arrival.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { seeded } from "../../game/townLayout.ts";
import { NIGHT } from "./night.ts";

type V3 = [number, number, number];
const noRaycast = () => null;

/** Pipo's body ink and its orange accent (see Pipo3D). */
export const INK = "#4a5163";
export const ORANGE = "#ff7a1a";

/** Grows from nothing to full size with a little overshoot, starting `delay` seconds in. */
export function grow(elapsed: number, delay: number, still: boolean): number {
  if (still) return 1;
  const t = Math.min(1, Math.max(0, (elapsed - delay) / 0.55));
  const c = 1.9;
  return t === 0 ? 0.001 : 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

// ---------- glow helpers ----------

let glowMap: THREE.CanvasTexture | null = null;
/** A soft white dot fading to clear, tinted by each material's color. Made once. */
function glowTexture(): THREE.CanvasTexture {
  if (glowMap) return glowMap;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.55)");
  g.addColorStop(0.6, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowMap = new THREE.CanvasTexture(canvas);
  glowMap.colorSpace = THREE.SRGBColorSpace;
  return glowMap;
}

/** A halo that always faces the camera: the glow round a lamp or a sign. */
export function Glow({ position, color, size, opacity = 0.7 }: { position: V3; color: string; size: number; opacity?: number }) {
  const map = useMemo(glowTexture, []);
  return (
    <sprite position={position} scale={[size, size, 1]} raycast={noRaycast} renderOrder={2}>
      <spriteMaterial map={map} color={color} opacity={opacity} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
  );
}

/** Colored light spilling on the ground under a lamp or in front of a lit shop. */
export function Pool({ position, color, size, opacity = 0.45 }: { position: V3; color: string; size: number; opacity?: number }) {
  const map = useMemo(glowTexture, []);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast} renderOrder={1}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={map} color={color} opacity={opacity} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

const signs = new Map<string, { map: THREE.CanvasTexture; aspect: number }>();
/** A neon word drawn on a canvas: a hot white core inside a colored glow. Cached per word and color. */
function signTexture(text: string, color: string, vertical: boolean) {
  const key = `${text}|${color}|${vertical}`;
  const cached = signs.get(key);
  if (cached) return cached;
  const px = 96;
  const pad = 36;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = `900 ${px}px "Nunito Variable", "Nunito", system-ui, sans-serif`;
  ctx.font = font;
  const letters = [...text];
  if (vertical) {
    canvas.width = px + pad * 2;
    canvas.height = letters.length * px * 0.98 + pad * 2;
  } else {
    canvas.width = Math.ceil(ctx.measureText(text).width + pad * 2);
    canvas.height = px + pad * 2;
  }
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const draw = () => {
    if (vertical) letters.forEach((l, i) => ctx.fillText(l, canvas.width / 2, pad + px * 0.98 * (i + 0.5)));
    else ctx.fillText(text, canvas.width / 2, canvas.height / 2 + px * 0.04);
  };
  ctx.shadowColor = color;
  ctx.fillStyle = color;
  ctx.shadowBlur = 34;
  draw();
  ctx.shadowBlur = 16;
  draw();
  ctx.shadowBlur = 3;
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  draw();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const entry = { map, aspect: canvas.width / canvas.height };
  signs.set(key, entry);
  return entry;
}

/** A neon sign: the word on a dark board, with a halo behind it. `size` is its height. */
export function NeonSign({ text, color, position, rotation = [0, 0, 0], size, vertical = false, board = true }: { text: string; color: string; position: V3; rotation?: V3; size: number; vertical?: boolean; board?: boolean }) {
  const { map, aspect } = useMemo(() => signTexture(text, color, vertical), [text, color, vertical]);
  const w = size * aspect;
  return (
    <group position={position} rotation={rotation}>
      {board && (
        <mesh position={[0, 0, -0.03]}>
          <boxGeometry args={[w * 0.92, size * 0.86, 0.05]} />
          <meshStandardMaterial color="#2a2858" roughness={0.6} />
        </mesh>
      )}
      <mesh raycast={noRaycast} renderOrder={3}>
        <planeGeometry args={[w, size]} />
        <meshBasicMaterial map={map} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <Glow position={[0, 0, 0.1]} color={color} size={Math.max(w, size) * 1.5} opacity={0.35} />
    </group>
  );
}

/** A bright tube of neon (a thin box that ignores the lighting). */
export function Neon({ size, position, color }: { size: V3; position: V3; color: string }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

export function Box({ size, position, color = NIGHT.wall, rough = 0.85 }: { size: V3; position: V3; color?: string; rough?: number }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={rough} />
    </mesh>
  );
}

const MOTES = 26;

/** Fireflies drifting round the dojo: Pipo's own glow, everywhere. */
export function Fireflies({ still }: { still: boolean }) {
  const paths = useMemo(() => {
    const rand = seeded(77);
    return Array.from({ length: MOTES }, () => ({ r: 1.8 + rand() * 3.2, a: rand() * Math.PI * 2, y: 0.6 + rand() * 2.6, speed: 0.08 + rand() * 0.14, bob: rand() * Math.PI * 2 }));
  }, []);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const group = ref.current;
    if (!group) return;
    const t = still ? 0 : clock.elapsedTime;
    group.children.forEach((child, i) => {
      const p = paths[i]!;
      const a = p.a + t * p.speed;
      child.position.set(Math.cos(a) * p.r, p.y + Math.sin(t * 0.9 + p.bob) * 0.3, Math.sin(a) * p.r);
      const s = 0.55 + 0.45 * Math.sin(t * 2.2 + p.bob * 3);
      child.scale.setScalar(Math.max(0.15, s) * 0.32);
    });
  });
  const map = useMemo(glowTexture, []);
  return (
    <group ref={ref}>
      {paths.map((_, i) => (
        <sprite key={i} raycast={noRaycast}>
          <spriteMaterial map={map} color="#fff3a0" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}

