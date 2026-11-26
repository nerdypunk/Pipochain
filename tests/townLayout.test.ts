import { describe, expect, it } from "vitest";
import {
  BLOSSOM_SCALE,
  ISLAND_RADIUS,
  PIPO_ORBIT,
  PLACES,
  PLAZA_CLEAR,
  POND,
  RING,
  ringPoint,
  SAKURA_SIZE,
  sakuraBlossoms,
  sakuraToTown,
  scatterFlowers,
  scatterTrees,
} from "../src/game/townLayout.ts";

describe("town layout", () => {
  it("keeps the sakura's blossom clear of Pipo's loop round the shrine", () => {
    // Pipo is about 0.45 across from its middle and bobs 0.2 up and down.
    const pipo = 0.45;
    const low = PIPO_ORBIT.height - 0.2 - pipo;
    const high = PIPO_ORBIT.height + 0.2 + pipo;
    for (const [mx, my, mz, mr] of sakuraBlossoms()) {
      const [x, y, z] = sakuraToTown([mx, my, mz]);
      const r = mr * SAKURA_SIZE;
      const reach = Math.hypot(x, z) + r * BLOSSOM_SCALE[0];
      const bottom = y - r * BLOSSOM_SCALE[1];
      const top = y + r * BLOSSOM_SCALE[1];
      const sameHeight = bottom < high && top > low;
      if (sameHeight) expect(reach).toBeLessThan(PIPO_ORBIT.radius - pipo);
    }
  });

  it("scatters the same trees every time, clear of places, plaza and the edge", () => {
    const trees = scatterTrees(60);
    expect(trees.length).toBeGreaterThan(40);
    expect(scatterTrees(60)).toEqual(trees);
    for (const t of trees) {
      expect(Math.hypot(t.x, t.z)).toBeLessThan(ISLAND_RADIUS);
      expect(Math.max(Math.abs(t.x), Math.abs(t.z))).toBeGreaterThan(PLAZA_CLEAR);
      for (const p of PLACES) expect(Math.hypot(t.x - p.at[0], t.z - p.at[1])).toBeGreaterThanOrEqual(p.clear);
    }
  });

  it("drives cars round the ring road and back to the start", () => {
    for (const t of [0, 0.13, 0.4, 0.77]) {
      const p = ringPoint(t);
      expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeCloseTo(RING.half);
    }
    expect(ringPoint(1)).toEqual(ringPoint(0));
  });
});

describe("flowers and the pond", () => {
  it("keeps trees and flowers out of the pond", () => {
    for (const p of [...scatterTrees(60), ...scatterFlowers(40)]) {
      expect(Math.hypot(p.x - POND.at[0], p.z - POND.at[1])).toBeGreaterThan(POND.radius);
    }
    expect(scatterFlowers(40).length).toBeGreaterThan(100);
  });
});

describe("the grown-ups' night city", () => {
  it("fills its blocks with buildings that stay clear of the lots, the plaza and the base's edge", async () => {
    const { cityBlocks } = await import("../src/game/townLayout.ts");
    const half = 12.3;
    const blocks = cityBlocks(20, half);
    expect(blocks.length).toBeGreaterThan(12);
    expect(cityBlocks(20, half)).toEqual(blocks);
    for (const b of blocks) {
      expect(Math.abs(b.x) + b.w / 2).toBeLessThanOrEqual(half);
      expect(Math.abs(b.z) + b.d / 2).toBeLessThanOrEqual(half);
      expect(Math.max(Math.abs(b.x), Math.abs(b.z))).toBeGreaterThan(PLAZA_CLEAR);
      for (const p of PLACES) expect(Math.hypot(b.x - p.at[0], b.z - p.at[1])).toBeGreaterThan(p.clear);
    }
  });

  it("swaps the treehouse for the founder's loft, and kids keep their island as it was", async () => {
    const { personasFor } = await import("../src/game/personas.ts");
    const kids = personasFor("kid", "en").map((p) => p.id);
    const grownups = personasFor("grownup", "en").map((p) => p.id);
    expect(kids).toContain("kid");
    expect(kids).not.toContain("founder");
    expect(grownups).toContain("founder");
    expect(grownups).not.toContain("kid");
    for (const id of grownups) expect(PLACES.some((p) => p.id === id)).toBe(true);
  });
});

describe("the On-chain Dojo island", () => {
  it("keeps its landmarks on the island and apart from each other", async () => {
    const { ISLAND_PLACES } = await import("../src/game/townLayout.ts");
    for (const p of ISLAND_PLACES) expect(Math.hypot(p.at[0], p.at[1])).toBeLessThan(10.2);
    for (const a of ISLAND_PLACES)
      for (const b of ISLAND_PLACES) if (a !== b) expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1])).toBeGreaterThan(a.clear + b.clear);
  });

  it("puts a ferry in the night city only, so the kids' island is unchanged", async () => {
    const { CITY_PLACES } = await import("../src/game/townLayout.ts");
    expect(CITY_PLACES.some((p) => p.id === "dock")).toBe(true);
    expect(PLACES.some((p) => p.id === "dock")).toBe(false);
  });

  it("has a lesson for every landmark that opens one", async () => {
    const { loadMissions } = await import("../src/engine/missionLoader.ts");
    const { readMissionFiles } = await import("./helpers.ts");
    const lessons = loadMissions(readMissionFiles()).filter((m) => m.path === "onchain-basics");
    expect(lessons.map((m) => m.order)).toEqual([1, 2, 3]);
    expect(lessons.every((m) => m.persona === "onchain")).toBe(true);
  });
});
