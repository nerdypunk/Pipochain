import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseMission } from "../src/engine/missionLoader.ts";
import { PATHS } from "../src/game/paths.ts";
import { MAX_SCENE_CHARS, postcardScene } from "../src/engine/postcard.ts";
import type { Mission, RunLog } from "../src/engine/types.ts";
import { readMissionFiles } from "./helpers.ts";

const missions = Object.fromEntries(
  Object.entries(readMissionFiles()).map(([file, raw]) => {
    const mission = parseMission(raw, file);
    return [mission.id, mission];
  }),
) as Record<string, Mission>;

function log(missionId: string, answer: string, args?: Record<string, unknown>): RunLog {
  return {
    missionId,
    picks: [],
    prompt: "",
    answer,
    ...(args ? { action: { tool: "t", app: "wallet", outcome: "done", args } } : {}),
    ms: 1,
    score: { stars: 3, weakPicks: [], missedFlaws: [], visibleFlaws: [] },
  };
}

describe("postcardScene", () => {
  const basics = Object.keys(missions).filter((id) => missions[id]!.path === "onchain-basics").sort();

  it("paints what Pipo really did in each lesson, starring the player's Pipo", () => {
    const runs = [
      log(basics[0]!, "📨 To: Maya", { to: "Maya", message: "Hi Maya! My address is 0x7A3F…C9E1 🎟️" }),
      log(basics[1]!, "🪙 **50 KUMO:** interchangeable\n🎟️ Ticket 14B: one of a kind"),
      log(basics[2]!, "🔄 40 KUMO → SORA", { to_token: "SORA", amount: 40 }),
    ].map((l) => ({ mission: missions[l.missionId]!, log: l }));
    const scene = postcardScene("a small friendly mint robot named Pipo", runs);
    expect(scene).toMatch(/^Starring a small friendly mint robot named Pipo\./);
    expect(scene).toContain("Hi Maya! My address is 0x7A3F…C9E1");
    expect(scene).toContain("50 KUMO: interchangeable, Ticket 14B: one of a kind");
    expect(scene).toContain("SORA");
    expect(scene).not.toMatch(/🎟️|\*\*/);
  });

  it("every lesson adds its own part to the postcard", () => {
    for (const mission of Object.values(missions)) expect(mission.postcard, mission.id).toBeTruthy();
  });

  it("stays under the painter's limit however long the answers are", () => {
    const long = "word ".repeat(400);
    const runs = Object.keys(missions).map((id) => ({ mission: missions[id]!, log: log(id, long, { message: long, sender: long, tell_shop: long }) }));
    expect(postcardScene("Pipo", runs).length).toBeLessThanOrEqual(MAX_SCENE_CHARS);
  });

  it("matches the server's cap", async () => {
    const server = await import("../functions/api/image.js");
    expect(MAX_SCENE_CHARS).toBe(server.MAX_SCENE_CHARS);
  });
});

describe("backup postcards", () => {
  it("every playable path has its own ready-made postcard for when painting fails", () => {
    const dir = join(import.meta.dirname, "..", "public", "postcards");
    const playable = PATHS.filter((path) => Object.values(missions).some((m) => m.path === path.id));
    expect(playable.length).toBeGreaterThan(0);
    for (const path of playable) expect(existsSync(join(dir, `${path.id}.webp`)), path.id).toBe(true);
  });
});
