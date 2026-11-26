import { describe, expect, it } from "vitest";
import { loadMissions, parseMission } from "../src/engine/missionLoader.ts";
import { ownershipMission, readMissionFiles } from "./helpers.ts";

describe("lesson files", () => {
  it("every file in /missions is a valid lesson", () => {
    expect(loadMissions(readMissionFiles()).length).toBeGreaterThan(0);
  });

  it("no lesson's role prompt gives away a fact the player is meant to tell Pipo", () => {
    // The network's name, addresses, handles, sites and amounts belong in the player's pieces, never
    // in the role prompt: there, Pipo would use them without being told, and hide the gap.
    for (const lang of ["", "es", "ja"]) {
      for (const m of loadMissions(readMissionFiles(lang))) {
        // (A lone digit, like "one line per point" in Japanese, is fine; amounts and fees are not.)
        expect(m.systemPrompt, m.id).not.toMatch(/kumo|0x|@|\.org|\.xyz|\d{2,}|\d[.,]\d/i);
      }
    }
  });

  it("only wallet tools say which wallet screen they use", () => {
    for (const m of loadMissions(readMissionFiles())) {
      for (const tool of m.tools ?? []) {
        if (tool.app !== "wallet") expect(tool.view, `${m.id} ${tool.name}`).toBeUndefined();
      }
    }
  });
});

describe("lesson schema", () => {
  const base = () => structuredClone(ownershipMission()) as Record<string, any>;
  const errorOf = (data: unknown) => {
    try {
      parseMission(data);
      return "";
    } catch (e) {
      return String(e);
    }
  };

  it("rejects unknown fields", () => {
    const m = base();
    m.crystalBall = true;
    expect(errorOf(m)).toMatch(/crystalBall|Unrecognized/);
  });

  it("rejects a flaw that points at a piece that doesn't exist", () => {
    const m = base();
    m.flaws[0].when = "not_picked:crystal_ball";
    expect(errorOf(m)).toMatch(/Unknown piece "crystal_ball"/);
  });

  it("rejects a flaw condition it can't understand", () => {
    const m = base();
    m.flaws[0].when = "moon:full";
    expect(errorOf(m)).toMatch(/not_picked/);
  });

  it("rejects a bad signal regex", () => {
    const m = base();
    m.flaws[0].signals = ["ticket("];
    expect(errorOf(m)).toMatch(/regular expression/);
  });

  it("needs a required slot with a good and a weak piece", () => {
    const m = base();
    m.slots[0].pieces = m.slots[0].pieces.map((p: object) => ({ ...p, quality: "good" }));
    expect(errorOf(m)).toMatch(/good and one weak piece/);
  });

  it("rejects duplicate piece ids", () => {
    const m = base();
    m.slots[1].pieces[0].id = "explain_wallet";
    expect(errorOf(m)).toMatch(/Duplicate piece id: explain_wallet/);
  });

  it("requires file names to match lesson ids", () => {
    expect(() => loadMissions({ "wrong-name.json": ownershipMission() })).toThrow(/file name must match/);
  });
});

describe("paths", () => {
  it("every lesson belongs to a known path of its persona, and playable paths have lessons 1 to 3", async () => {
    const { PATHS } = await import("../src/game/paths.ts");
    const all = loadMissions(readMissionFiles());
    for (const m of all) {
      const path = PATHS.find((p) => p.id === m.path);
      expect(path, `${m.id} has unknown path ${m.path}`).toBeDefined();
      expect(path!.persona).toBe(m.persona);
    }
    for (const path of PATHS) {
      const orders = all.filter((m) => m.path === path.id).map((m) => m.order);
      if (orders.length) expect(orders).toEqual([1, 2, 3]);
    }
  });
});
