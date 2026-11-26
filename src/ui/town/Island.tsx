// The On-chain Dojo island (grown-ups only): a separate place, reached by the ferry from the night
// city. Each landmark opens a lesson; the dojo opens the island's paths; the dock sails back. The
// lessons run on a practice network: no wallet, no tokens and no real money, ever.
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { missionsIn } from "../../app/missions.ts";
import { hover, play } from "../../app/sound.ts";
import { ISLAND_PLACES, type PlaceId } from "../../game/townLayout.ts";
import type { PipoLook } from "../../game/pipoLook.ts";
import { useLang } from "../../i18n/index.tsx";
import { LangSwitch } from "../LangSwitch.tsx";
import { Pipo } from "../Pipo.tsx";
import { SoundButton } from "../SoundButton.tsx";
import type { PlaceTag } from "./TownCanvas.tsx";

const TownCanvas = lazy(() => import("./TownCanvas.tsx"));

/** The path the island's landmarks belong to; each landmark is one of its lessons, in order. */
export const ISLAND_PATH = "onchain-basics";
const LESSON_AT: Partial<Record<PlaceId, number>> = { shrine: 0, pagoda: 1, market: 2 };

interface Props {
  look: PipoLook;
  stars: Readonly<Record<string, number>>;
  /** Start one of the island path's lessons (0-based). */
  onLesson: (index: number) => void;
  /** The island's path cards (the dojo, and the lab's lessons still to come). */
  onPaths: () => void;
  /** Sail back to the night city. */
  onBack: () => void;
}

function canDraw3D(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Island({ look, stars, onLesson, onPaths, onBack }: Props) {
  const { lang, t } = useLang();
  const [hovered, setHovered] = useState<PlaceId | null>(null);
  const [selected, setSelected] = useState<PlaceId | null>(null);
  const [has3D] = useState(canDraw3D);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => () => void (document.body.style.cursor = ""), []);
  const lessons = useMemo(() => missionsIn(lang).filter((m) => m.path === ISLAND_PATH), [lang]);
  const earned = lessons.reduce((sum, m) => sum + (stars[m.id] ?? 0), 0);

  const names: Record<string, { emoji: string; name: string }> = {
    dojo: { emoji: "⛩️", name: t.island.dojo },
    shrine: { emoji: "👛", name: t.island.shrine },
    pagoda: { emoji: "🏯", name: t.island.pagoda },
    market: { emoji: "🎏", name: t.island.market },
    lab: { emoji: "🔭", name: t.island.lab },
    dock: { emoji: "⛵", name: t.island.dock },
  };

  const tags = useMemo(() => {
    const result = {} as Record<PlaceId, PlaceTag>;
    for (const place of ISLAND_PLACES) {
      const { emoji, name } = names[place.id]!;
      const index = LESSON_AT[place.id];
      const lesson = index === undefined ? undefined : lessons[index];
      const sub =
        place.id === "dojo"
          ? t.island.dojoSub
          : place.id === "lab"
            ? t.island.labSub
            : place.id === "dock"
              ? t.island.dockSub
              : lesson
                ? t.island.lessonSub(index! + 1, lesson.title)
                : "";
      const progress =
        place.id === "dojo" && lessons.length
          ? `★ ${earned}/${lessons.length * 3}`
          : lesson && stars[lesson.id]
            ? "★".repeat(stars[lesson.id]!)
            : undefined;
      result[place.id] = { title: `${emoji} ${name}`, sub, open: true, visit: t.town.visit, ...(progress ? { progress } : {}) };
    }
    return result;
    // names follow t
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, lessons, stars, earned]);

  const go = (id: PlaceId) => {
    if (id === "dock") return onBack();
    const index = LESSON_AT[id];
    if (index !== undefined && lessons[index]) onLesson(index);
    else onPaths();
  };
  const select = (id: PlaceId) => {
    if (selected) return;
    play("fly");
    if (!has3D) return go(id);
    setSelected(id);
    setHovered(id);
  };
  const arrive = useCallback(() => {
    if (selected) go(selected);
    // go only changes with the screen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);
  const hoverPlace = (id: PlaceId | null) => {
    if (id && id !== hovered) hover(ISLAND_PLACES.findIndex((p) => p.id === id));
    setHovered(id);
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      {has3D ? (
        <Suspense
          fallback={
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <Pipo mood="thinking" className="h-28 w-28" />
              <p className="glass rounded-full px-4 py-1.5 text-sm font-extrabold text-brand-700">{t.island.loading}</p>
            </div>
          }
        >
          <div className="absolute inset-0">
            <TownCanvas
              look={look}
              tags={tags}
              hovered={hovered}
              onHover={hoverPlace}
              soonLabel={t.town.moreIslands}
              selected={selected}
              onSelect={select}
              onArrive={arrive}
              still={still}
              onchain
            />
          </div>
        </Suspense>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Pipo mood="happy" className="h-40 w-40" />
        </div>
      )}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-[45] flex items-start justify-between gap-2 p-3 md:gap-3 md:p-6">
        <div className="pointer-events-none flex min-w-0 flex-col items-start gap-2" data-town-header>
          <button
            type="button"
            onClick={() => {
              play("tap");
              onBack();
            }}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border-b-4 border-brand-800 bg-brand-600 py-1 pr-3 pl-2 text-sm font-black whitespace-nowrap text-white shadow-[0_8px_18px_-8px_rgb(45_36_112/0.6)] transition hover:bg-brand-700 active:translate-y-0.5 active:border-b-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-500 motion-reduce:transition-none md:py-1.5 md:text-base"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              ‹
            </span>
            ⛵ {t.island.back}
          </button>
          <div className="glass pointer-events-auto max-w-sm min-w-0 rounded-2xl px-3 py-2 md:px-4 md:py-2.5">
            <h1 className="text-lg leading-tight font-black text-ink md:text-2xl">⛩️ {t.island.title}</h1>
            <p className="hidden text-sm font-semibold text-gray-600 sm:block">{t.island.hint}</p>
          </div>
        </div>
        <div className="pointer-events-auto flex shrink-0 flex-row items-center gap-2">
          <LangSwitch />
          <SoundButton />
        </div>
      </header>

      <nav className="absolute inset-x-0 bottom-0 z-[45] flex flex-col items-center gap-2 p-3 md:p-6" aria-label={t.island.places}>
        <div className="pointer-events-none absolute inset-x-0 -top-10 bottom-0 -z-10 bg-gradient-to-t from-[#0b0a24] via-[#0b0a24]/80 to-transparent" aria-hidden="true" />
        <div className="grid w-full max-w-sm grid-cols-2 gap-2 max-sm:gap-1.5 sm:flex sm:w-auto sm:max-w-none sm:flex-wrap sm:justify-center">
          {ISLAND_PLACES.map((place) => {
            const on = hovered === place.id;
            const { emoji, name } = names[place.id]!;
            return (
              <button
                key={place.id}
                type="button"
                onClick={() => select(place.id)}
                onMouseEnter={() => !selected && setHovered(place.id)}
                onMouseLeave={() => !selected && setHovered(null)}
                onFocus={() => !selected && setHovered(place.id)}
                onBlur={() => !selected && setHovered(null)}
                className={`flex min-h-13 min-w-0 items-center gap-2 rounded-2xl border-b-4 py-2 pr-2.5 pl-2 text-left text-sm leading-tight font-extrabold shadow-[0_10px_24px_-12px_rgb(45_36_112/0.55)] transition-[background-color,color,border-color,transform] duration-150 active:translate-y-0.5 active:border-b-2 max-sm:min-h-10 max-sm:gap-1.5 max-sm:rounded-xl max-sm:border-b-[3px] max-sm:py-1 max-sm:text-[13px] motion-reduce:transition-none sm:pr-3.5 ${
                  on ? "border-brand-800 bg-brand-600 text-white" : "border-brand-200 bg-white text-ink"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xl max-sm:h-7 max-sm:w-7 max-sm:rounded-lg max-sm:text-base ${on ? "bg-white/20" : "bg-brand-50"}`}
                  aria-hidden="true"
                >
                  {emoji}
                </span>
                <span className="min-w-0 flex-1">{name}</span>
                <span className={`text-lg leading-none max-sm:text-base ${on ? "text-white/80" : "text-brand-400"}`} aria-hidden="true">
                  ›
                </span>
              </button>
            );
          })}
        </div>
        {/* Always on screen: what this island is, and what it never asks for. */}
        <p className="rounded-2xl bg-white/85 px-3.5 py-1.5 text-center text-xs font-extrabold text-brand-800 ring-1 ring-white sm:rounded-full">
          🧪 {t.island.practice}
        </p>
      </nav>
    </div>
  );
}
