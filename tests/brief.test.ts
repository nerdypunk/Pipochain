import { describe, expect, it } from "vitest";
import { buildPrompt, emptySlots, filledShare, hasGoodGoal, isPromptReady, togglePick, weakPicks } from "../src/engine/brief.ts";
import { BEST_OWNERSHIP, ownershipMission } from "./helpers.ts";

const mission = ownershipMission();

describe("togglePick", () => {
  it("swaps the choice in a pick-one slot", () => {
    expect(togglePick(mission, ["explain_crypto", "one_kind"], "explain_wallet")).toEqual(["one_kind", "explain_wallet"]);
  });

  it("taps a picked piece again to take it out", () => {
    expect(togglePick(mission, ["explain_wallet"], "explain_wallet")).toEqual([]);
  });

  it("toggles pieces in a pick-many slot", () => {
    const on = togglePick(mission, ["explain_wallet"], "tokens");
    expect(on).toEqual(["explain_wallet", "tokens"]);
    expect(togglePick(mission, on, "tokens")).toEqual(["explain_wallet"]);
  });

  it("ignores ids that aren't pieces", () => {
    expect(togglePick(mission, ["explain_wallet"], "nope")).toEqual(["explain_wallet"]);
  });
});

describe("buildPrompt", () => {
  it("joins the pieces in slot order, whatever order they were tapped", () => {
    expect(buildPrompt(mission, ["one_kind", "ticket", "explain_wallet", "tokens"])).toBe(
      "Explain what's in my practice wallet, in plain words. I have 50 KUMO tokens. I also have one concert ticket NFT, for seat 14B. For each one, say in one line what it is and whether it's one of a kind or interchangeable.",
    );
  });

  it("is empty with nothing picked", () => {
    expect(buildPrompt(mission, [])).toBe("");
  });
});

describe("prompt readiness and quality", () => {
  it("is ready once every pick-one slot has a piece (pick-any rows can stay empty)", () => {
    expect(isPromptReady(mission, ["explain_wallet"])).toBe(false);
    expect(emptySlots(mission, ["explain_wallet"]).map((s) => s.id)).toEqual(["shape"]);
    expect(isPromptReady(mission, ["explain_wallet", "one_kind"])).toBe(true);
  });

  it("knows a good goal and weak picks", () => {
    expect(hasGoodGoal(mission, BEST_OWNERSHIP)).toBe(true);
    expect(hasGoodGoal(mission, ["explain_crypto"])).toBe(false);
    expect(weakPicks(mission, ["explain_crypto", "worth", "everything"])).toEqual(["explain_crypto", "worth", "everything"]);
  });
});

describe("filledShare", () => {
  it("counts rows with at least one piece", () => {
    expect(filledShare(mission, [])).toBe(0);
    expect(filledShare(mission, ["explain_wallet", "tokens"])).toBeCloseTo(2 / 3);
    expect(filledShare(mission, BEST_OWNERSHIP)).toBe(1);
  });
});
