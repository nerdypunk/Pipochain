// The 3D island itself (react-three-fiber). Loaded on its own so lessons stay light.
// On arrival the camera swoops in and the landmarks pop up one by one. Hover a landmark to lift it
// and send Pipo over; click it and the camera flies in, then the island tells the screen to move on.
import type { LucideIcon } from "lucide-react";
import { Html } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import type { PipoLook } from "../../game/pipoLook.ts";
import { liftTags, type TagBox } from "../../game/tagLayout.ts";
import { ISLAND_PLACES, placeOf, type Place, type PlaceId } from "../../game/townLayout.ts";
import { TOUCH } from "../device.ts";
import { Pipo3D } from "./Pipo3D.tsx";
import { ReadyContext, useTownReady } from "./ready.ts";
import { Static } from "./Static.tsx";
import { Fireflies, grow } from "./neon.tsx";
import { MiniIsland } from "./MiniIsland.tsx";
import { NIGHT } from "./night.ts";
import { SkyShip } from "./SkyShip.tsx";
import { ContractLab, IslandGround, IslandLights, IslandPaths, IslandScenery, KoiMarket, Lighthouse, OnchainDojo, OwnershipPagoda, Pier, PipoGarage, WalletShrine } from "./onchain.tsx";

export interface PlaceTag {
  title: string;
  /** Drawn before the title. */
  icon?: LucideIcon;
  sub: string;
  /** Shown on the tag, e.g. "★ 4/9" for a persona with playable paths. */
  progress?: string;
  /** Shown on the tag, e.g. "🏅" when a path here is complete. */
  badge?: string;
  /** "Tap or click to visit ›", in the player's language. */
  visit?: string;
  /** False for places you can't visit yet. */
  open: boolean;
}

export interface TownCanvasProps {
  look: PipoLook;
  tags: Readonly<Record<PlaceId, PlaceTag>>;
  hovered: PlaceId | null;
  onHover: (id: PlaceId | null) => void;
  /** The place the camera is flying to, once clicked. */
  selected: PlaceId | null;
  onSelect: (id: PlaceId) => void;
  /** The camera has arrived at the selected place. */
  onArrive: () => void;
  still: boolean;
  /** The sign over the floating "under construction" islands, in the player's language. */
  soonLabel: { title: string; sub: string };
}

const CAMERA_HOME = new THREE.Vector3(20.5, 25, 30.5);
/** Where the camera looks at home: a little high, so the tall landmarks' tags clear the header. */
const LOOK_HOME = new THREE.Vector3(0, 0.2, 1.6);
/** Where the arrival swoop starts: high up, round to one side. */
const CAMERA_START = new THREE.Vector3(-14, 44, 30);

/** Pull the camera back on tall, narrow screens (phones) so the whole island still fits. */
function homeFor(aspect: number): THREE.Vector3 {
  const back = aspect >= 1.3 ? 1 : Math.min(2.4, 1.25 / aspect);
  return CAMERA_HOME.clone().multiplyScalar(back);
}
const INTRO_MS = 2000;
const FLY_MS = 1000;
/** When each landmark pops up during the intro, in seconds. */
const POP_START = 0.45;
const POP_STEP = 0.14;
const noRaycast = () => null;
/**
 * Where the "under construction" islands float. On wide screens: two, in the open sky on either
 * side of the island (left, and lower right), clear of the landmarks and name tags. (Worked out by
 * projecting through the home camera.) Tall screens get one, placed by `tallIslandSpot`.
 */
const ISLANDS_WIDE: [number, number, number][] = [
  [-19.5, -6, 5.5],
  [15.1, 7.9, 4.3],
];
/** The tall-screen island's old fixed spot, kept only for how far it sits from the camera (its size). */
const TALL_ISLAND_DEPTH_FROM = new THREE.Vector3(-15, 6, -19.5);
/**
 * On phones the place buttons and the tab bar fill the bottom of the screen, so the island is drawn
 * higher, closer to the title: the picture moves up by this share of the screen. It's a camera view
 * offset, so the name tags, worked out through the same camera, move with it.
 */
const PHONE_LIFT = 0.1;
function phoneLift(width: number, height: number): number {
  return width < 640 && width / Math.max(1, height) < 1.3 ? Math.round(height * PHONE_LIFT) : 0;
}
/** Bottom of the header card, in CSS pixels (it grows at the md breakpoint), plus a little room. */
const headerBottom = (width: number) => (width >= 768 ? 122 : 68);


/** The header card's box on screen (the island's title card), if it's there. */
function headerBox(): DOMRect | null {
  return document.querySelector("[data-town-header]")?.getBoundingClientRect() ?? null;
}

/** Bottom of the header's buttons on the right (the row on tablets, the wallet on phones), or null when hidden. */
function buttonsBottom(): number | null {
  // The row of buttons on wider screens, or the wallet button in the corner on phones: whichever shows.
  const bottoms = [...document.querySelectorAll("[data-town-buttons]")]
    .map((el) => el.getBoundingClientRect())
    .filter((box) => box.height > 0)
    .map((box) => box.bottom);
  return bottoms.length ? Math.max(...bottoms) : null;
}

/** Where a tall screen's island floats, and whether its sign is the narrow, wrapping kind. */
interface TallIsland {
  at: [number, number, number];
  scale: number;
  compact: boolean;
}

/** Half a name tag's width, roughly, in pixels: enough to tell whether one is under a spot. */
const TAG_HALF = 85;
/** The narrow sign's width (w-26) and the room it needs from the screen's edge and the header. */
const COMPACT_SIGN = 104;
const EDGE = 8;

/**
 * On tall screens (phones, narrow windows) the one island floats in the sky above the island. How
 * far up that sky reaches changes with the screen's shape, so instead of a fixed spot the island
 * is put at a screen position, then traced back into the scene through the home camera at its
 * usual distance. Where there's room, it sits toward the left (clear of the name tags over the
 * town), just low enough that its sign clears the header. On shorter phones the island reaches up
 * to the header, so it moves to the corner beside the header card instead, smaller, with a narrow
 * sign whose words wrap. Only when even that corner is too small is there no island (null).
 */
function tallIslandSpot(width: number, height: number, header: DOMRect | null): TallIsland | null {
  const aspect = width / Math.max(1, height);
  const camera = new THREE.PerspectiveCamera(30, aspect, 0.5, 140);
  const lift = phoneLift(width, height);
  if (lift) camera.setViewOffset(width, height, 0, lift, width, height);
  camera.position.copy(homeFor(aspect));
  camera.lookAt(LOOK_HOME);
  camera.updateMatrixWorld();
  const at = (x: number, y: number): [number, number, number] => {
    const ndc = new THREE.Vector3((2 * x) / width - 1, 1 - (2 * y) / height, 0.5);
    const ray = ndc.unproject(camera).sub(camera.position).normalize();
    const spot = camera.position.clone().addScaledVector(ray, camera.position.distanceTo(TALL_ISLAND_DEPTH_FROM));
    return [spot.x, spot.y, spot.z];
  };
  // The name tags over the island, in pixels; each is ~30px tall around its point.
  const tags = ISLAND_PLACES.map((p) => {
    const v = new THREE.Vector3(p.at[0], p.tag, p.at[1]).project(camera);
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
  });

  // Above the island, toward the left. The sign's top sits 55-70px above the island's middle, so
  // this leaves ~25px under the header.
  const y = (header ? header.bottom : headerBottom(width)) + 85;
  if (Math.min(...tags.map((t) => t.y)) - 15 >= y) return { at: at(width * 0.225, y), scale: 1, compact: false };

  // Beside the header card, in the top right corner (under the row of buttons, where there is one):
  // the sign at the top, the island under it. Narrow corners get the small island and narrow sign.
  const left = (header ? header.right : width * 0.68) + EDGE;
  const room = width - EDGE - left;
  if (room < COMPACT_SIGN) return null;
  const compact = room < 170;
  const x = left + room / 2;
  const buttons = buttonsBottom();
  const top = buttons !== null ? buttons + EDGE : header ? header.top : 12;
  // A wrapped sign is up to ~64px tall, and its bottom sits ~20px above the small island's middle;
  // the one-line sign's top sits 55-70px above the full-size island's middle.
  const middle = top + (compact ? 64 + 20 : 72);
  const below = tags.filter((t) => Math.abs(t.x - x) < TAG_HALF + 30).map((t) => t.y - 15);
  if (below.some((tagTop) => tagTop < middle + (compact ? 26 : 32))) return null;
  return { at: at(x, middle), scale: compact ? 0.75 : 1, compact };
}
/** Every name tag's box on screen this frame, shared so tags can keep clear of each other. */
const TAG_BOXES = new Map<PlaceId, TagBox>();

/** Closest a name tag may come to the screen's left or right edge, in pixels. */
/** Closest a name tag may come to the screen's left or right edge, in pixels. */
const TAG_MARGIN = 8;

export default function TownCanvas(props: TownCanvasProps) {
  // Paused until the shaders are ready (WarmUp), so the intro never starts with a freeze.
  const [ready, setReady] = useState(false);
  const start = useCallback(() => setReady(true), []);
  // Hidden until a whole frame of the intro is on screen, then faded in. Before that a phone can
  // briefly show the canvas half set up (a small default-sized box being resized, an empty or
  // half-drawn first frame), which looked like a glitch for a split second.
  const [shown, setShown] = useState(false);
  const show = useCallback(() => setShown(true), []);
  return (
    <Canvas
      className={`transition-opacity duration-300 motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`}
      shadows
      flat
      frameloop={ready ? "always" : "never"}
      // Sharp enough on retina screens without drawing 4x the pixels; phones a little less.
      dpr={TOUCH ? [1, 1.25] : [1, 1.5]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ position: (props.still ? homeFor(window.innerWidth / window.innerHeight) : CAMERA_START).toArray(), fov: 30, near: 0.5, far: 140 }}
      onPointerMissed={() => props.onHover(null)}
      aria-label="The On-chain Dojo island"
    >
      <ReadyContext.Provider value={ready}>
        <Island {...props} />
      </ReadyContext.Provider>
      {!ready && <WarmUp onReady={start} />}
      {ready && !shown && <Reveal onShown={show} />}
      {DEBUG && <DebugHandle />}
    </Canvas>
  );
}

/** Longest the warm-up waits for shaders before starting anyway. */
const WARM_UP_LIMIT_MS = 2500;

/**
 * Before the intro starts: compiles every shader (in the background where the browser can), then
 * draws one frame so the geometry is on the graphics chip and the shadows are built, and only
 * then starts the clock. Without this the first frames take up to a second each, and because
 * the intro runs on the clock, it jumps ahead after each freeze.
 */
function WarmUp({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera, advance, clock } = useThree();
  useEffect(() => {
    let live = true;
    const go = async () => {
      try {
        await Promise.race([gl.compileAsync(scene, camera), new Promise((r) => setTimeout(r, WARM_UP_LIMIT_MS))]);
      } catch {
        // Older browsers: the shaders compile on the first frame instead.
      }
      if (!live) return;
      advance(0);
      clock.start();
      onReady();
    };
    void go();
    return () => {
      live = false;
    };
  }, [gl, scene, camera, advance, clock, onReady]);
  return null;
}

/** Once the intro runs: when the second frame starts, the first one is already on screen. */
function Reveal({ onShown }: { onShown: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (++frames.current === 2) onShown();
  });
  return null;
}

function Island({ look, tags, hovered, onHover, selected, onSelect, onArrive, still, soonLabel }: TownCanvasProps) {
  const places = useMemo(() => ISLAND_PLACES.filter((p) => tags[p.id]), [tags]);
  const root = useRef<THREE.Group>(null);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const wide = width / Math.max(1, height) >= 1.3;
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  // Phones: the island drawn a little higher (see PHONE_LIFT).
  useLayoutEffect(() => {
    const lift = phoneLift(width, height);
    if (lift) camera.setViewOffset(width, height, 0, lift, width, height);
    else camera.clearViewOffset();
  }, [camera, width, height]);

  // The floating "under construction" islands. The header card's size changes with the language,
  // so the corner spot is worked out again then.
  const islands = useMemo((): TallIsland[] => {
    if (wide) return ISLANDS_WIDE.map((at, i) => ({ at, scale: i ? 0.8 : 1, compact: false }));
    const spot = tallIslandSpot(width, height, headerBox());
    return spot ? [spot] : [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wide, width, height, soonLabel]);

  // The island casts and catches soft shadows.
  useLayoutEffect(() => {
    root.current?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }, []);

  const active = selected ?? hovered;
  const pipoTarget = useMemo(() => {
    if (!active) return null;
    const place = placeOf(active);
    // Just outside the landmark's footprint on the camera's side, low: beside it (never inside it)
    // and well below its name tag and hover card.
    const toCamera = new THREE.Vector3(CAMERA_HOME.x, 0, CAMERA_HOME.z).normalize().multiplyScalar(place.clear + 0.4);
    return new THREE.Vector3(place.at[0] + toCamera.x, Math.min(2.4, place.tag * 0.55), place.at[1] + toCamera.z);
  }, [active]);

  const spots = places.map((place, i) => (
    <Spot
      key={place.id}
      place={place}
      tag={tags[place.id]}
      hovered={hovered === place.id}
      locked={selected !== null}
      delay={POP_START + i * POP_STEP}
      still={still}
      onHover={onHover}
      onSelect={onSelect}
    >
      {place.id === "dojo" && <OnchainDojo still={still} />}
      {place.id === "shrine" && <WalletShrine />}
      {place.id === "pagoda" && <OwnershipPagoda />}
      {place.id === "market" && <KoiMarket still={still} />}
      {place.id === "post" && <Pier still={still} sign="POST" />}
      {place.id === "lab" && <ContractLab />}
      {place.id === "lighthouse" && <Lighthouse still={still} />}
      {place.id === "garage" && <PipoGarage />}
    </Spot>
  ));

  return (
    <>
      <IslandLights shadowSize={TOUCH ? 1024 : 2048} />
      <Rig selected={selected} onArrive={onArrive} still={still} places={ISLAND_PLACES} />
      <IslandGround still={still} />
      <group ref={root}>
        <IslandPaths />
        {spots}
        <IslandScenery still={still} />
      </group>
      <Fireflies still={still} />
      <Pipo3D look={look} target={pipoTarget} still={still} />
      {/* Round the rim of the sea, above the lantern tops; its shadow stays on the grass. */}
      <SkyShip center={[0, 0]} radius={13.7} height={3.2} shadowReach={9.8} speed={0.25} still={still} />
      {/* Small islands floating off this one: more lessons to come. Placed for the screen's shape
          so they land in clear sky, away from the header and the name tags. */}
      {islands.map(({ at, scale, compact }, i) => (
        <MiniIsland key={i} position={at} scale={scale} phase={i * 2.1} label={soonLabel} still={still} compact={compact} />
      ))}
      <BakeShadows after={still ? 0.3 : POP_START + places.length * POP_STEP + 1.2} />
    </>
  );
}

const DEBUG = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug");

/** With ?debug=1, puts the scene and renderer on window.__town for checking draw calls in the console. */
function DebugHandle() {
  const { scene, gl, camera } = useThree();
  useEffect(() => {
    (window as unknown as { __town?: unknown }).__town = { scene, gl, camera };
  }, [scene, gl, camera]);
  return null;
}

/** During the intro, shadows are redrawn on one frame in this many. */
const SHADOW_EVERY = 3;

/**
 * Real shadows are the most expensive part of each frame (every building is drawn a second time
 * for them). While the town pops up they're redrawn every few frames rather than every frame,
 * and once it has, drawn one last time and kept, so the town stays smooth on slower devices.
 */
function BakeShadows({ after }: { after: number }) {
  const { gl } = useThree();
  const baked = useRef(false);
  const frame = useRef(0);
  useLayoutEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
  }, [gl]);
  useFrame(({ clock }) => {
    if (baked.current) return;
    if (clock.elapsedTime >= after) {
      baked.current = true;
      gl.shadowMap.needsUpdate = true;
      return;
    }
    if (frame.current++ % SHADOW_EVERY === 0) gl.shadowMap.needsUpdate = true;
  });
  return null;
}

type Flight = { from: THREE.Vector3; fromLook: THREE.Vector3; to: THREE.Vector3; toLook: THREE.Vector3; start: number; ms: number; done: boolean };

/** The camera: swoops in on arrival, follows the mouse a little, then flies in to a clicked place. */
function Rig({ selected, onArrive, still, places }: { selected: PlaceId | null; onArrive: () => void; still: boolean; places: readonly Place[] }) {
  const { camera, pointer, size } = useThree();
  const lookHome = LOOK_HOME;
  const home = useMemo(() => homeFor(size.width / size.height), [size.width, size.height]);
  const look = useRef(lookHome.clone());
  // The arrival swoop starts on its first frame (start -1), not on mount: the town may still be
  // warming up then.
  const flight = useRef<Flight | null>(
    still
      ? null
      : { from: CAMERA_START.clone(), fromLook: new THREE.Vector3(0, 0, 0), to: home.clone(), toLook: lookHome.clone(), start: -1, ms: INTRO_MS, done: false },
  );
  const arrive = useRef(onArrive);
  arrive.current = onArrive;

  useEffect(() => {
    if (!selected) return;
    const place = placeOf(selected, places);
    const toLook = new THREE.Vector3(place.at[0], 1.2, place.at[1]);
    const to = toLook.clone().add(CAMERA_HOME.clone().normalize().multiplyScalar(10));
    if (still) {
      arrive.current();
      return;
    }
    flight.current = { from: camera.position.clone(), fromLook: look.current.clone(), to, toLook, start: performance.now(), ms: FLY_MS, done: false };
  }, [selected, still, camera, places]);

  useFrame((_, delta) => {
    const f = flight.current;
    if (f && !f.done) {
      if (f.start < 0) f.start = performance.now();
      const t = Math.min(1, (performance.now() - f.start) / f.ms);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      camera.position.lerpVectors(f.from, f.to, ease);
      look.current.lerpVectors(f.fromLook, f.toLook, ease);
      camera.lookAt(look.current);
      if (t >= 1) {
        f.done = true;
        // The arrival swoop just hands over to the mouse drift; a clicked place moves on.
        if (selected) arrive.current();
      }
      return;
    }
    if (selected) return;
    // At home: a slow drift that follows the mouse a little.
    const goal = still ? home : home.clone().add(new THREE.Vector3(pointer.x * 1.6, pointer.y * 0.8, -pointer.x * 0.6));
    camera.position.lerp(goal, still ? 1 : Math.min(1, delta * 1.5));
    look.current.lerp(lookHome, Math.min(1, delta * 3));
    camera.lookAt(look.current);
  });
  return null;
}

interface SpotProps {
  place: Place;
  tag: PlaceTag;
  hovered: boolean;
  /** Something was clicked: stop reacting. */
  locked: boolean;
  /** When it pops up during the intro, in seconds. */
  delay: number;
  still: boolean;
  onHover: (id: PlaceId | null) => void;
  onSelect: (id: PlaceId) => void;
  children: ReactNode;
}

/** A place you can point at: it pops up on arrival, then lifts, glows and shows its name tag. */
function Spot({ place, tag, hovered, locked, delay, still, onHover, onSelect, children }: SpotProps) {
  const lift = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const hover = useRef(1);
  const ready = useTownReady();
  const label = useRef<HTMLDivElement | null>(null);
  const shift = useRef(0);
  /** How far this tag rises to clear another tag in front of it, in pixels (see tagLayout.ts). */
  const rise = useRef(0);
  const anchor = useMemo(() => new THREE.Vector3(), []);
  // The hover card sits above the tag, unless that would run under the header or off the top of
  // the screen (places at the back of town); then it drops below the tag instead.
  const [below, setBelow] = useState(false);
  const belowNow = useRef(false);

  // The tag's and card's sizes, kept up to date by a ResizeObserver. Reading sizes straight from
  // the page every frame would make the browser lay the page out again on every frame.
  const sizes = useRef({ tagW: 0, tagH: 0, cardW: 0, cardH: 80 });
  const observer = useMemo(
    () =>
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver((entries) => {
            for (const entry of entries) {
              const el = entry.target as HTMLElement;
              if (el.dataset["part"] === "card") Object.assign(sizes.current, { cardW: el.offsetWidth, cardH: el.offsetHeight });
              else Object.assign(sizes.current, { tagW: el.offsetWidth, tagH: el.offsetHeight });
            }
          }),
    [],
  );
  useEffect(() => () => observer?.disconnect(), [observer]);
  const labelRef = useCallback(
    (el: HTMLDivElement | null) => {
      label.current = el;
      if (el) observer?.observe(el);
    },
    [observer],
  );
  const cardRef = useCallback(
    (el: HTMLDivElement | null) => {
      if (el) observer?.observe(el);
      else Object.assign(sizes.current, { cardW: 0, cardH: 80 });
    },
    [observer],
  );

  // Keep the tag on screen: on narrow phones a tag centered over a building near the edge would be
  // cut off, so slide it sideways just enough to stay TAG_MARGIN inside the edge.
  useFrame(({ camera, size }) => {
    const el = label.current;
    if (!el) return;
    anchor.set(place.at[0], place.tag, place.at[1]).project(camera);
    const x = ((anchor.x + 1) / 2) * size.width;
    const y = ((1 - anchor.y) / 2) * size.height;
    const { tagW, tagH, cardW, cardH } = sizes.current;
    const flip = y - tagH - cardH - 8 < headerBottom(size.width);
    if (flip !== belowNow.current) {
      belowNow.current = flip;
      setBelow(flip);
    }
    const half = Math.max(tagW, cardW) / 2;
    const left = x - half - TAG_MARGIN;
    const right = x + half + TAG_MARGIN - size.width;
    const next = Math.round(left < 0 ? -left : right > 0 ? -right : 0);
    // Keep clear of the other tags: report this tag's box, then rise if one in front covers it.
    if (tagW > 0) TAG_BOXES.set(place.id, { id: place.id, left: x + next - tagW / 2, right: x + next + tagW / 2, bottom: y, height: tagH });
    const up = liftTags([...TAG_BOXES.values()]).get(place.id) ?? 0;
    if (next !== shift.current || up !== rise.current) {
      shift.current = next;
      rise.current = up;
      el.style.transform = `translate(calc(-50% + ${next}px), calc(-100% - ${up}px))`;
    }
  });
  useEffect(() => () => void TAG_BOXES.delete(place.id), [place.id]);

  useFrame(({ clock }, delta) => {
    const k = Math.min(1, delta * 10);
    hover.current += ((hovered ? 1.05 : 1) - hover.current) * k;
    if (lift.current) {
      lift.current.position.y += ((hovered ? 0.25 : 0) - lift.current.position.y) * k;
      lift.current.scale.setScalar(grow(clock.elapsedTime, delay, still) * hover.current);
    }
    if (ring.current) {
      const m = ring.current.material as THREE.MeshBasicMaterial;
      m.opacity += ((hovered ? 0.55 : 0) - m.opacity) * k;
    }
  });

  return (
    <group position={[place.at[0], 0, place.at[1]]}>
      <mesh ref={ring} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <ringGeometry args={[place.clear - 0.6, place.clear - 0.25, 48]} />
        <meshBasicMaterial color={NIGHT.magenta} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <group
        ref={lift}
        rotation={[0, place.turn, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (locked) return;
          onHover(place.id);
          document.body.style.cursor = tag.open ? "pointer" : "default";
        }}
        onPointerOut={() => {
          if (locked) return;
          onHover(null);
          document.body.style.cursor = "";
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (locked || !tag.open) return;
          document.body.style.cursor = "";
          onSelect(place.id);
        }}
      >
        <Static>{children}</Static>
      </group>
      {/* The tag is pinned by its bottom edge; the hover card hangs off it, above (off the building)
          or, near the top of the screen, below. */}
      {/* The hovered place's tag and card stack above every other tag, so nearby tags never cover its card.
          Tags wait for the intro to start, so they pop in with the buildings. */}
      {ready && (
      <Html position={[0, place.tag, 0]} zIndexRange={hovered ? [40, 30] : [20, 0]} style={{ pointerEvents: "none" }}>
        <div ref={labelRef} className="relative" style={{ transform: "translate(-50%, -100%)" }}>
          {hovered && (
            <div
              ref={cardRef}
              data-part="card"
              className={`pop-in absolute left-1/2 w-40 -translate-x-1/2 rounded-2xl bg-ink/90 px-3 py-2 text-center text-[11px] font-bold text-white shadow-xl sm:w-48 sm:text-xs ${
                below ? "top-full mt-1.5" : "bottom-full mb-1.5"
              }`}
            >
              {tag.sub}
              {tag.open && tag.visit && <span className="mt-1 block text-[11px] font-black text-amber-300">{tag.visit}</span>}
            </div>
          )}
          <div className="pop-in" style={{ animationDelay: `${delay + 0.35}s` }}>
            <div
              className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-black whitespace-nowrap shadow-lg ring-2 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-sm transition-transform duration-200 motion-reduce:transition-none ${
                tag.open ? "bg-white text-ink ring-white" : "bg-white/75 text-gray-600 ring-white/60"
              } ${hovered ? "scale-110" : ""}`}
            >
              {tag.icon && <tag.icon className="h-3.5 w-3.5 shrink-0 text-brand-600 sm:h-4 sm:w-4" strokeWidth={2.5} aria-hidden="true" />}
              {tag.title}
              {tag.progress && <span className="text-xs font-extrabold text-amber-600">{tag.progress}</span>}
              {tag.badge && <span aria-hidden="true">{tag.badge}</span>}
            </div>
          </div>
        </div>
      </Html>
      )}
    </group>
  );
}
