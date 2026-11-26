import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseMission } from "../src/engine/missionLoader.ts";
import type { Mission, ModelClient, ModelReply, ModelRequest } from "../src/engine/types.ts";

export const MISSIONS_DIR = join(import.meta.dirname, "..", "missions");

/** The English lessons by file name, or with `dir: "es"` the Spanish ones. */
export function readMissionFiles(dir = ""): Record<string, unknown> {
  const files: Record<string, unknown> = {};
  for (const name of readdirSync(join(MISSIONS_DIR, dir)).filter((n) => n.endsWith(".json"))) {
    files[name] = JSON.parse(readFileSync(join(MISSIONS_DIR, dir, name), "utf8"));
  }
  return files;
}

/** "Digital ownership": a lesson Pipo answers in text (no app), with a goal, facts and an answer shape. */
export function ownershipMission(): Mission {
  return parseMission(readMissionFiles()["onchain-02-ownership.json"], "onchain-02-ownership.json");
}

/** The best prompt for the ownership lesson. */
export const BEST_OWNERSHIP = ["explain_wallet", "tokens", "ticket", "one_kind"];

/** A fake model that replies from a script and remembers every request. */
export function scriptedClient(replies: (ModelReply | Error)[]) {
  const requests: ModelRequest[] = [];
  let i = 0;
  const client: ModelClient = {
    async complete(request) {
      requests.push(structuredClone(request));
      const reply = replies[i++];
      if (!reply) throw new Error("Script ran out of replies");
      if (reply instanceof Error) throw reply;
      return reply;
    },
  };
  return { client, requests };
}

/** A clock that advances 100 ms every time it is read. */
export function fakeClock() {
  let t = 0;
  return () => (t += 100);
}
