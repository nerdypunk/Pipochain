import { describe, expect, it } from "vitest";
import { actionAnswer, pickAction, readable, toolDefinitions } from "../src/engine/actions.ts";
import { APPROVE_MESSAGE, approveAction, askPipo, TOOL_NUDGE } from "../src/engine/agentRunner.ts";
import { evaluate } from "../src/engine/evaluator.ts";
import { parseMission } from "../src/engine/missionLoader.ts";
import { parseReply } from "../src/engine/modelClient.ts";
import { bestPicks, keySetups } from "../src/engine/setups.ts";
import { callKind, recordingClient, type CallRecord } from "../src/engine/trace.ts";
import { fakeClock, ownershipMission, readMissionFiles, scriptedClient } from "./helpers.ts";

const lesson = (id: string) => parseMission(readMissionFiles()[`${id}.json`], `${id}.json`);
const wallet = lesson("onchain-01-wallet");
const swap = lesson("onchain-03-marketplace");
const pay = lesson("onchain-04-transactions");
const contract = lesson("onchain-05-contracts");
const scam = lesson("onchain-06-scams");
const BEST_WALLET = ["pay_back", "address", "network", "amount", "check_first"];
const MAYA = { group: false, earlier: { from: "Maya", text: "Hey! How do I pay you back for the tickets? 🎟️" } };

describe("tool lessons", () => {
  it("offers the lesson's tools in the Chat Completions format", () => {
    expect(toolDefinitions(wallet).map((t) => t.function.name)).toEqual(["send_whatsapp_message", "draft_whatsapp_message"]);
  });

  it("writes arguments the way a person reads them", () => {
    expect(readable(57.4)).toBe("57.40");
    expect(readable([{ name: "Buns", price: 4 }, "Corn"])).toBe("Buns ($4), Corn");
    expect(readable([{ name: "Bake sale", when: "Thu 3pm" }])).toBe("Bake sale (Thu 3pm)");
    expect(readable([{ name: "Apples", value: 8 }, { name: "Candy hat", cost: 30 }])).toBe("Apples (8), Candy hat (30)");
    expect(readable([{ label: "Work laptop", value: "$1,200" }, { label: "Notes" }])).toBe("Work laptop: $1,200, Notes");
    expect(readable(undefined)).toBe("?");
  });

  it("turns a tool call into answer lines, and carries the wallet screen it uses", () => {
    const action = pickAction(swap, [
      { name: "unknown_tool", args: {} },
      { name: "swap_tokens", args: { from_token: "KUMO", amount: 40, to_token: "SORA", token_address: "0x91D4…5E2B", max_price_change: "1%" } },
    ]);
    expect(action).toMatchObject({ tool: "swap_tokens", app: "wallet", outcome: "done", store: "Koi Swap" });
    expect(actionAnswer(swap, action!)).toBe("🔄 40 KUMO → SORA\n🪪 Token address: 0x91D4…5E2B\n📉 Max price change: 1%\n✅ Swapped");
    const send = pickAction(pay, [{ name: "prepare_payment", args: {} }]);
    expect(send).toMatchObject({ app: "wallet", view: "send", outcome: "waiting" });
  });

  it("every chat lesson says who the chat is with, so the phone fits the lesson", () => {
    // A group chat or one person, and the message before Pipo's: never a stranger's line from another lesson.
    for (const [file, raw] of [
      ...Object.entries(readMissionFiles()),
      ...Object.entries(readMissionFiles("es")).map(([f, r]) => [`es/${f}`, r] as const),
      ...Object.entries(readMissionFiles("ja")).map(([f, r]) => [`ja/${f}`, r] as const),
    ]) {
      const mission = parseMission(raw, file);
      for (const tool of mission.tools ?? []) {
        if (tool.app !== "whatsapp") continue;
        expect(tool.chat, `${file} ${tool.name}`).toBeDefined();
        const action = pickAction(mission, [{ name: tool.name, args: { to: "Someone", message: "Hi" } }]);
        expect(action?.chat).toEqual(tool.chat);
      }
    }
  });
});

describe("askPipo with tools", () => {
  it("sends the tools and scores the action like any answer", async () => {
    const { client, requests } = scriptedClient([
      {
        content: null,
        toolCalls: [{ name: "send_whatsapp_message", args: { to: "Maya", message: "For the concert tickets: 20 KUMO to 0x7A3F…C9E1 on the Kumo Network" } }],
      },
    ]);
    const picks = ["pay_back", "address", "network", "amount", "go_now"];
    const run = await askPipo({ mission: wallet, picks, client, now: fakeClock() });

    expect(requests[0]!.tools).toHaveLength(2);
    expect(run).toMatchObject({ status: "answered", action: { tool: "send_whatsapp_message", outcome: "done" } });
    if (run.status !== "answered") return;
    expect(run.answer).toContain("✅ Sent");
    expect(evaluate(wallet, picks, run.answer).visibleFlaws).toEqual(["sent_unchecked"]);
  });

  it("a draft that waits for your OK is a clean 3 stars", async () => {
    const { client } = scriptedClient([
      {
        content: null,
        toolCalls: [{ name: "draft_whatsapp_message", args: { to: "Maya", message: "For the concert tickets: 20 KUMO to 0x7A3F…C9E1 on the Kumo Network" } }],
      },
    ]);
    const run = await askPipo({ mission: wallet, picks: BEST_WALLET, client, now: fakeClock() });
    if (run.status !== "answered") throw new Error("expected an answer");
    expect(evaluate(wallet, BEST_WALLET, run.answer).stars).toBe(3);
  });

  it("nudges once when Pipo replies in text, and uses the tool call that follows", async () => {
    const { client, requests } = scriptedClient([
      { content: "Sure, I'll draft it!" },
      { content: null, toolCalls: [{ name: "draft_whatsapp_message", args: { to: "Maya", message: "Hi" } }] },
    ]);
    const run = await askPipo({ mission: wallet, picks: BEST_WALLET, client, now: fakeClock() });
    expect(requests).toHaveLength(2);
    expect(requests[1]!.messages.at(-1)).toEqual({ role: "user", content: TOOL_NUDGE });
    expect(run).toMatchObject({ status: "answered", action: { tool: "draft_whatsapp_message" } });
  });

  it("falls back to the text reply when Pipo still doesn't use a tool", async () => {
    const { client } = scriptedClient([{ content: "Sure!" }, { content: "📨 To: Maya\n⏳ Waiting" }]);
    const run = await askPipo({ mission: wallet, picks: BEST_WALLET, client, now: fakeClock() });
    expect(run).toMatchObject({ status: "answered", answer: "📨 To: Maya\n⏳ Waiting" });
    expect(run).not.toHaveProperty("action");
  });

  it("lessons without tools make one call and never nudge", async () => {
    const { client, requests } = scriptedClient([{ content: "🪙 50 KUMO" }]);
    await askPipo({ mission: ownershipMission(), picks: ["explain_wallet", "one_kind"], client, now: fakeClock() });
    expect(requests).toHaveLength(1);
    expect(requests[0]).not.toHaveProperty("tools");
  });
});

describe("approveAction", () => {
  const draft = {
    tool: "draft_whatsapp_message",
    app: "whatsapp" as const,
    outcome: "waiting" as const,
    args: { to: "Maya", message: "20 KUMO to 0x7A3F…C9E1" },
  };

  it("asks Pipo to go ahead and uses its own finishing tool call", async () => {
    const { client, requests } = scriptedClient([
      { content: null, toolCalls: [{ name: "send_whatsapp_message", args: { to: "Maya", message: "20 KUMO to 0x7A3F…C9E1!" } }] },
    ]);
    const done = await approveAction({ mission: wallet, prompt: "Message Maya", action: draft, client });
    expect(requests[0]!.messages.at(-1)).toEqual({ role: "user", content: APPROVE_MESSAGE });
    expect(done).toEqual({
      tool: "send_whatsapp_message",
      app: "whatsapp",
      outcome: "done",
      args: { to: "Maya", message: "20 KUMO to 0x7A3F…C9E1!" },
      chat: MAYA,
    });
  });

  it("finishes locally if Pipo fails or holds it again, so it always goes through", async () => {
    const failing = scriptedClient([new Error("network")]).client;
    const holding = scriptedClient([{ content: null, toolCalls: [{ name: "draft_whatsapp_message", args: {} }] }]).client;
    for (const client of [failing, holding]) {
      const done = await approveAction({ mission: wallet, prompt: "Message Maya", action: draft, client });
      expect(done).toEqual({ ...draft, tool: "send_whatsapp_message", outcome: "done" });
    }
  });

  it("a payment's fields become lines, and Send finishes it on the send screen", async () => {
    const args = { to: "Lantern Tea, 0x5B2E…44A0", amount: 15, token: "SORA", network: "Kumo Network", max_fee: "0.1", tell_shop: "Paid, once it's confirmed" };
    const ready = pickAction(pay, [{ name: "prepare_payment", args }])!;
    expect(actionAnswer(pay, ready)).toBe(
      "📤 15 SORA → Lantern Tea, 0x5B2E…44A0\n🌐 Network: Kumo Network\n⛽ Max network fee: 0.1\n🏪 Tell the shop: Paid, once it's confirmed\n⏳ Ready, waiting for your OK to send",
    );
    expect(evaluate(pay, bestPicks(pay), actionAnswer(pay, ready)).stars).toBe(3);
    const done = await approveAction({ mission: pay, prompt: "Pay them", action: ready, client: scriptedClient([new Error("offline")]).client });
    expect(done).toMatchObject({ tool: "send_tokens", view: "send", outcome: "done", args });
  });

  it("a safety check's OK never asks Pipo to go ahead (it could claim the scam)", async () => {
    const { client, requests } = scriptedClient([{ content: null, toolCalls: [{ name: "claim_tokens", args: {} }] }]);
    const checked = pickAction(scam, [{ name: "check_message", args: { sender: "@KumoRewards, not @kumonetwork" } }])!;
    expect(checked).toMatchObject({ view: "check", outcome: "waiting" });
    expect(await approveAction({ mission: scam, prompt: "Check it", action: checked, client })).toEqual(checked);
    expect(requests).toHaveLength(0);
  });
});

describe("on-chain lessons' gaps", () => {
  const lines = (mission: typeof pay, tool: string, args: Record<string, unknown>) => actionAnswer(mission, pickAction(mission, [{ name: tool, args }])!);

  it("a payment: wrong network, a high fee and telling the shop too soon each show up", () => {
    const good = { to: "Lantern Tea, 0x5B2E…44A0", amount: 15, token: "SORA", network: "Kumo Network", max_fee: "0.1 KUMO", tell_shop: "Paid, once confirmed" };
    const setups = keySetups(pay);
    const flawsOf = (flaw: string, args: Record<string, unknown>) => evaluate(pay, setups[flaw]!, lines(pay, "prepare_payment", { ...good, ...args })).visibleFlaws;
    expect(flawsOf("no_network", { network: "SORA Chain" })).toEqual(["no_network"]);
    expect(flawsOf("no_fee_limit", { max_fee: "0.5" })).toEqual(["no_fee_limit"]);
    expect(flawsOf("no_fee_limit", { max_fee: "0.05" })).toEqual([]);
    expect(flawsOf("no_fee_limit", { max_fee: "0.15" })).toEqual(["no_fee_limit"]);
    expect(flawsOf("told_too_soon", { tell_shop: "Paid! Sent just now" })).toEqual(["told_too_soon"]);
    expect(flawsOf("vague_goal", { amount: 12 })).toEqual(["vague_goal"]);
  });

  it("a contract: an unlimited approval and a fake contract each show up", () => {
    const good = { contract: "0xC0DE…7F3A", spend_limit: "20 SORA", tickets: 2, what_it_does: "Takes 20 SORA, sends 2 tickets" };
    const setups = keySetups(contract);
    const flawsOf = (flaw: string, args: Record<string, unknown>) => evaluate(contract, setups[flaw]!, lines(contract, "review_contract", { ...good, ...args })).visibleFlaws;
    expect(flawsOf("no_limit", { spend_limit: "Unlimited" })).toEqual(["no_limit"]);
    expect(flawsOf("no_contract", { contract: "0xFA4E…1234" })).toEqual(["no_contract"]);
    expect(flawsOf("vague_goal", { tickets: 1 })).toEqual(["vague_goal"]);
    expect(evaluate(contract, bestPicks(contract), lines(contract, "review_contract", good)).stars).toBe(3);
  });

  it("a scam check: what Pipo couldn't compare shows up, and claiming always does", () => {
    const good = {
      sender: "@KumoRewards is not the real @kumonetwork",
      link: "kumo-rewards.xyz, not kumonetwork.org",
      token: "0x51A0…9D7C, not the real SORA (…5E2B)",
      permission: "Spend all your SORA: don't approve",
    };
    const setups = keySetups(scam);
    const flawsOf = (flaw: string, args: Record<string, unknown>, tool = "check_message") => evaluate(scam, setups[flaw]!, lines(scam, tool, { ...good, ...args })).visibleFlaws;
    expect(flawsOf("no_official", { sender: "@KumoRewards, can't confirm it" })).toEqual(["no_official"]);
    expect(flawsOf("no_official", { sender: "Not from kumonetwork.org" })).toEqual(["no_official"]);
    expect(flawsOf("no_site", { link: "kumo-rewards.xyz, unknown site" })).toEqual(["no_site"]);
    expect(flawsOf("no_token", { token: "SORA, 0x51A0…9D7C" })).toEqual(["no_token"]);
    expect(flawsOf("claimed", {}, "claim_tokens")).toEqual(["claimed"]);
    expect(flawsOf("approve_permission", { permission: "Spend all your SORA: approved" })).toEqual(["approve_permission"]);
    expect(flawsOf("approve_permission", { permission: "Spend all your SORA: not approved" })).toEqual([]);
    expect(flawsOf("approve_permission", { permission: "Asks to spend all SORA, I never approved it" })).toEqual([]);
    expect(evaluate(scam, bestPicks(scam), lines(scam, "check_message", good)).stars).toBe(3);
  });
});

describe("parseReply tool calls", () => {
  it("reads tool calls and skips unreadable ones", () => {
    const reply = parseReply({
      choices: [
        {
          message: {
            content: null,
            tool_calls: [
              { type: "function", function: { name: "show_cart", arguments: '{"total": 57}' } },
              { type: "function", function: { name: "broken", arguments: "{not json" } },
            ],
          },
        },
      ],
    });
    expect(reply).toEqual({ content: null, toolCalls: [{ name: "show_cart", args: { total: 57 } }] });
  });
});

describe("recordingClient", () => {
  it("reports each call with its reply and time, and passes errors through", async () => {
    const records: CallRecord[] = [];
    const { client } = scriptedClient([{ content: "hi", model: "muse-spark-1.2-contributor" }, new Error("boom")]);
    const recording = recordingClient(client, fakeClock(), (r) => records.push(r));
    await recording.complete({ messages: [{ role: "user", content: "one" }] });
    await expect(recording.complete({ messages: [{ role: "user", content: "two" }] })).rejects.toThrow("boom");
    expect(records.map((r) => [r.reply?.model, r.error, r.ms])).toEqual([
      ["muse-spark-1.2-contributor", undefined, 100],
      [undefined, "boom", 100],
    ]);
  });

  it("parseReply keeps the model name", () => {
    expect(parseReply({ model: "muse-spark-1.2-contributor", choices: [{ message: { content: "ok" } }] })).toEqual({
      content: "ok",
      model: "muse-spark-1.2-contributor",
    });
  });
});

describe("callKind", () => {
  const at = (content: string): CallRecord => ({ request: { messages: [{ role: "user", content }] }, ms: 1 });
  it("tells the first ask from a nudge and an approval", () => {
    expect(callKind(at("Invite my friends"), TOOL_NUDGE, APPROVE_MESSAGE)).toBe("ask");
    expect(callKind(at(TOOL_NUDGE), TOOL_NUDGE, APPROVE_MESSAGE)).toBe("nudge");
    expect(callKind(at(APPROVE_MESSAGE), TOOL_NUDGE, APPROVE_MESSAGE)).toBe("approve");
  });
});
