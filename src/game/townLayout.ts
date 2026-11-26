// Where everything sits on the On-chain Dojo island (world units, y up, z toward the camera).
// Pure data and math, so it can be tested without a browser.

export type Vec2 = readonly [x: number, z: number];

/** The island's landmarks. Each is a lesson, except the dojo (every path, in order) and Pipo's garage. */
export type PlaceId = "dojo" | "shrine" | "pagoda" | "market" | "post" | "lab" | "lighthouse" | "garage";

export interface Place {
  id: PlaceId;
  at: Vec2;
  /** Turn around y, in radians, so the front faces a road and the camera. */
  turn: number;
  /** Keep trees this far from the center. */
  clear: number;
  /** Height of the floating name tag. */
  tag: number;
}

/**
 * The On-chain Dojo island: a coastal village round a central dojo. First steps on-chain on the
 * left and front right (shrine, pagoda, Koi Swap); Safe on-chain on the front, right and back
 * (the lantern post's pier, the contract lab, the lighthouse). Pipo's garage sits on the west coast.
 */
export const ISLAND_PLACES: readonly Place[] = [
  { id: "dojo", at: [0, -0.6], turn: 0, clear: 2.6, tag: 4.9 },
  { id: "shrine", at: [-6.4, 2.6], turn: Math.PI / 3, clear: 2.2, tag: 3.0 },
  { id: "pagoda", at: [-5.0, -5.6], turn: Math.PI / 6, clear: 2.0, tag: 5.0 },
  { id: "market", at: [6.0, 3.4], turn: -Math.PI / 6, clear: 2.6, tag: 2.6 },
  { id: "post", at: [0.6, 8.6], turn: 0, clear: 1.6, tag: 2.0 },
  { id: "lab", at: [5.2, -5.4], turn: -Math.PI / 5, clear: 2.2, tag: 3.6 },
  { id: "lighthouse", at: [0.8, -8.9], turn: 0, clear: 1.7, tag: 5.6 },
  // Pipo's garage, on the west coast between the shrine and the pagoda: change your Pipo's look.
  { id: "garage", at: [-8.7, -1.5], turn: Math.PI / 2, clear: 1.7, tag: 2.9 },
];

export const placeOf = (id: PlaceId, places: readonly Place[] = ISLAND_PLACES) => places.find((p) => p.id === id)!;

/** Pipo's idle loop round the dojo: how far out, how high (it bobs about 0.2 up and down). */
export const PIPO_ORBIT = { radius: 3.2, height: 3.6 };

/** Small deterministic random numbers, so the island looks the same on every visit. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
