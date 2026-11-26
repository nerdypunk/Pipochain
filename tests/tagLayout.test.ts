import { describe, expect, it } from "vitest";
import { liftTags, TAG_GAP, type TagBox } from "../src/game/tagLayout.ts";

const tag = (id: string, left: number, bottom: number, width = 100, height = 24): TagBox => ({ id, left, right: left + width, bottom, height });

describe("liftTags", () => {
  it("leaves tags that don't touch where they are", () => {
    const lifts = liftTags([tag("a", 0, 100), tag("b", 200, 100), tag("c", 0, 200)]);
    expect([...lifts.values()]).toEqual([0, 0, 0]);
  });

  it("lifts the tag further back just clear of the one in front", () => {
    // Side by side on nearly the same row, overlapping by 20px across.
    const lifts = liftTags([tag("pagoda", 0, 180), tag("lighthouse", 80, 176)]);
    expect(lifts.get("pagoda")).toBe(0);
    // The lighthouse's bottom ends TAG_GAP above the pagoda tag's top (180 - 24).
    expect(lifts.get("lighthouse")).toBe(176 - (180 - 24) + TAG_GAP);
  });

  it("keeps lifting through a stack, so three crowded tags all clear", () => {
    const boxes = [tag("a", 0, 200), tag("b", 10, 195), tag("c", 20, 190)];
    const lifts = liftTags(boxes);
    const placed = boxes.map((b) => ({ ...b, bottom: b.bottom - lifts.get(b.id)!, top: b.bottom - lifts.get(b.id)! - b.height }));
    for (const p of placed) for (const q of placed) if (p !== q) expect(p.bottom <= q.top || q.bottom <= p.top).toBe(true);
  });
});
