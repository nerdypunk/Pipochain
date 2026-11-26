import { describe, expect, it } from "vitest";
import { evaluate } from "../src/engine/evaluator.ts";
import { splitEmoji } from "../src/game/emoji.ts";
import { answerLines } from "../src/game/feedback.ts";
import { BEST_OWNERSHIP, ownershipMission } from "./helpers.ts";

const mission = ownershipMission();

describe("answerLines", () => {
  it("splits Pipo's answer into emoji card lines", () => {
    const answer = "🪙 50 KUMO: interchangeable\n**🎟️ Ticket NFT 14B**, one of a kind\n- 🧪 Practice only";
    const lines = answerLines(mission, evaluate(mission, BEST_OWNERSHIP, answer), answer);
    expect(lines).toEqual([
      { emoji: "🪙", text: "50 KUMO: interchangeable", flagged: false },
      { emoji: "🎟️", text: "Ticket NFT 14B, one of a kind", flagged: false },
      { emoji: "🧪", text: "Practice only", flagged: false },
    ]);
  });

  it("flags the line that shows the gap", () => {
    const picks = [...BEST_OWNERSHIP, "worth"];
    const answer = "🪙 50 KUMO: interchangeable\n🎟️ Ticket 14B: one of a kind\n💰 Worth about $200";
    const lines = answerLines(mission, evaluate(mission, picks, answer), answer);
    expect(lines.map((l) => l.flagged)).toEqual([false, false, true]);
  });

  it("doesn't flag every line for something that's missing", () => {
    const picks = BEST_OWNERSHIP.filter((p) => p !== "ticket");
    const answer = "🪙 50 KUMO: interchangeable\n🧪 Practice tokens, no value";
    const score = evaluate(mission, picks, answer);
    expect(score.visibleFlaws).toEqual(["no_ticket"]);
    expect(answerLines(mission, score, answer).some((l) => l.flagged)).toBe(false);
  });
});

describe("splitEmoji", () => {
  it("splits a leading emoji from the text", () => {
    expect(splitEmoji("👛 Your wallet holds two things")).toEqual({ emoji: "👛", text: "Your wallet holds two things" });
    expect(splitEmoji("🙋‍♀️ Ask Maya")).toEqual({ emoji: "🙋‍♀️", text: "Ask Maya" });
    expect(splitEmoji("No emoji here")).toEqual({ emoji: "", text: "No emoji here" });
  });
});
