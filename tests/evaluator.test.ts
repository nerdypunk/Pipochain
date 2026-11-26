import { describe, expect, it } from "vitest";
import { conditionHolds, evaluate, signalsMatch, visibleFlaws } from "../src/engine/evaluator.ts";
import { BEST_OWNERSHIP, ownershipMission } from "./helpers.ts";

const mission = ownershipMission();
const noTicket = BEST_OWNERSHIP.filter((p) => p !== "ticket");
const noTokens = BEST_OWNERSHIP.filter((p) => p !== "tokens");

const both = "🪙 50 KUMO: interchangeable tokens\n🎟️ Ticket NFT, seat 14B: one of a kind\n🧪 Practice tokens, worth nothing";
const tokensOnly = "🪙 50 KUMO: interchangeable tokens\n🧪 Practice tokens, worth nothing";
const ticketOnly = "🎟️ Ticket NFT, seat 14B: one of a kind\n🪙 Some KUMO tokens: interchangeable";

describe("conditions and signals", () => {
  it("picked and not_picked follow the player's pieces", () => {
    expect(conditionHolds("not_picked:ticket", noTicket)).toBe(true);
    expect(conditionHolds("not_picked:ticket", BEST_OWNERSHIP)).toBe(false);
    expect(conditionHolds("picked:explain_crypto", ["explain_crypto"])).toBe(true);
  });

  it("signals are case-insensitive, and no signals always match", () => {
    expect(signalsMatch(["ticket"], "TICKET nft")).toBe(true);
    expect(signalsMatch(["ticket"], "tokens")).toBe(false);
    expect(signalsMatch(undefined, "")).toBe(true);
  });
});

describe("visibleFlaws", () => {
  it("shows when the missing fact changed Pipo's answer", () => {
    expect(visibleFlaws(mission, noTicket, tokensOnly).map((f) => f.id)).toEqual(["no_ticket"]);
  });

  it("stays hidden when Pipo happened to get it right anyway", () => {
    expect(visibleFlaws(mission, noTicket, both)).toEqual([]);
  });

  it("never applies when the fact was in the prompt", () => {
    expect(visibleFlaws(mission, BEST_OWNERSHIP, tokensOnly)).toEqual([]);
  });
});

describe("evaluate", () => {
  it("a clean prompt is 3 stars", () => {
    expect(evaluate(mission, BEST_OWNERSHIP, both)).toEqual({
      stars: 3,
      weakPicks: [],
      missedFlaws: [],
      visibleFlaws: [],
    });
  });

  it("a gap that shows up in the answer is 1 star", () => {
    const score = evaluate(mission, noTicket, tokensOnly);
    expect(score.stars).toBe(1);
    expect(score.visibleFlaws).toEqual(["no_ticket"]);
  });

  it("a gap that didn't show up is 2 stars", () => {
    const score = evaluate(mission, noTicket, both);
    expect(score.stars).toBe(2);
    expect(score.missedFlaws).toEqual(["no_ticket"]);
    expect(score.visibleFlaws).toEqual([]);
  });

  it("a weak piece costs the third star", () => {
    expect(evaluate(mission, [...BEST_OWNERSHIP, "worth"], both).stars).toBe(2);
  });

  it("a missing amount shows up when the answer has no 50", () => {
    expect(evaluate(mission, noTokens, ticketOnly).visibleFlaws).toEqual(["no_tokens"]);
    expect(evaluate(mission, noTokens, both).visibleFlaws).toEqual([]);
  });

  it("a made-up price shows up, an honest zero doesn't", () => {
    const picks = [...BEST_OWNERSHIP, "worth"];
    expect(evaluate(mission, picks, `${both}\n💰 About $120 in total`).visibleFlaws).toEqual(["made_up_price"]);
    expect(evaluate(mission, picks, `${both}\n💰 Worth 0 dollars: practice tokens`).visibleFlaws).toEqual([]);
  });
});
