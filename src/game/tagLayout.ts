// Keeps the island's floating name tags from covering each other. On narrow screens (phones) the
// camera sits far back, so tags over landmarks near each other on screen can collide. Each tag is
// a box pinned by its bottom edge over its landmark; when two overlap, the one further back (higher
// on screen) moves up just enough to clear the one in front. Pure math, in screen pixels.

export interface TagBox {
  id: string;
  /** Left and right edges, in pixels. */
  left: number;
  right: number;
  /** The bottom edge, where the tag is pinned over its landmark. */
  bottom: number;
  height: number;
}

/** Room left between two tags once they're moved apart, in pixels. */
export const TAG_GAP = 3;

/**
 * How far up (in pixels) to lift each tag so none covers another. Tags lower on screen (nearer the
 * camera) stay put and are placed first; each tag behind them rises until it clears every tag
 * already placed. Returns 0 for tags that don't touch anything.
 */
export function liftTags(boxes: readonly TagBox[]): Map<string, number> {
  const lifts = new Map<string, number>();
  const placed: { left: number; right: number; top: number; bottom: number }[] = [];
  const order = [...boxes].sort((a, b) => b.bottom - a.bottom || a.id.localeCompare(b.id));
  for (const box of order) {
    let lift = 0;
    // A lift can push a tag into another placed one above it, so check again until it's clear.
    for (let tries = 0; tries <= placed.length; tries++) {
      const bottom = box.bottom - lift;
      const top = bottom - box.height;
      const hit = placed.find((p) => box.left < p.right + TAG_GAP && box.right > p.left - TAG_GAP && top < p.bottom + TAG_GAP && bottom > p.top - TAG_GAP);
      if (!hit) break;
      lift = box.bottom - hit.top + TAG_GAP;
    }
    lifts.set(box.id, Math.max(0, Math.round(lift)));
    placed.push({ left: box.left, right: box.right, bottom: box.bottom - lift, top: box.bottom - lift - box.height });
  }
  return lifts;
}
