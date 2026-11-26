import { describe, expect, it } from "vitest";
import { ANSWER_STYLE, askPipo } from "../src/engine/agentRunner.ts";
import { BEST_OWNERSHIP, fakeClock, ownershipMission, scriptedClient } from "./helpers.ts";

const mission = ownershipMission();

function ask(picks: string[], replies: Parameters<typeof scriptedClient>[0]) {
  const { client, requests } = scriptedClient(replies);
  return { result: askPipo({ mission, picks, client, now: fakeClock() }), requests };
}

describe("askPipo", () => {
  it("sends the role prompt and exactly the player's prompt, nothing else", async () => {
    const { result, requests } = ask(BEST_OWNERSHIP, [{ content: "🪙 50 KUMO: interchangeable" }]);
    const run = await result;
    expect(run).toEqual({
      status: "answered",
      prompt:
        "Explain what's in my practice wallet, in plain words. I have 50 KUMO tokens. I also have one concert ticket NFT, for seat 14B. For each one, say in one line what it is and whether it's one of a kind or interchangeable.",
      answer: "🪙 50 KUMO: interchangeable",
      ms: 100,
    });
    expect(requests[0]!.messages).toEqual([
      { role: "system", content: `${mission.systemPrompt}\n\n${ANSWER_STYLE}` },
      { role: "user", content: run.prompt },
    ]);
  });

  it("doesn't leak the lesson's facts to Pipo", async () => {
    const { result, requests } = ask(["explain_wallet", "one_kind"], [{ content: "ok" }]);
    await result;
    expect(JSON.stringify(requests)).not.toContain("14B");
    expect(JSON.stringify(requests)).not.toContain("50 KUMO");
  });

  it("won't ask until every pick-one row has a piece", async () => {
    const { result, requests } = ask(["explain_wallet"], [{ content: "ok" }]);
    expect(await result).toMatchObject({ status: "failed" });
    expect(requests).toHaveLength(0);
  });

  it("fails quietly (no throw) when the model call fails", async () => {
    const { result } = ask(BEST_OWNERSHIP, [new Error("HTTP 500")]);
    expect(await result).toMatchObject({ status: "failed", failure: "HTTP 500" });
  });

  it("treats an empty answer as a failure", async () => {
    const { result } = ask(BEST_OWNERSHIP, [{ content: null }]);
    expect(await result).toMatchObject({ status: "failed" });
  });
});
