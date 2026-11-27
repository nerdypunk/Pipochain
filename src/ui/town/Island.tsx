// The On-chain Dojo island: Pipochain's home. A 3D island where each landmark opens a lesson and
// the dojo opens every path. The buttons along the bottom do the same as clicking the island, for
// keyboards and screen readers, and stand in for it if a browser can't draw 3D. The lessons run on
// a practice network, and the screen says so at all times: no wallet, no tokens, no real money.
import { ArrowLeftRight, Cpu, Flame, FlaskConical, Gem, Landmark, Laptop, ScrollText, Send, ShieldCheck, Wallet, Wrench, type LucideIcon } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { missionsIn } from "../../app/missions.ts";
import { hover, play } from "../../app/sound.ts";
import { pathsOf } from "../../game/paths.ts";
import { ISLAND_PLACES, type PlaceId } from "../../game/townLayout.ts";
import type { PipoLook } from "../../game/pipoLook.ts";
import { useLang } from "../../i18n/index.tsx";
import { useGoHome } from "../HomeLink.tsx";
import { LangSwitch } from "../LangSwitch.tsx";
import { Pipo } from "../Pipo.tsx";
import { SoundButton } from "../SoundButton.tsx";
import { WalletSoonButton } from "../WalletSoonButton.tsx";
import { PhoneTabBar } from "./PhoneTabBar.tsx";
import type { PlaceTag } from "./TownCanvas.tsx";

const REPO_URL = "https://github.com/nerdypunk/Pipochain";
const SITE_URL = "https://nerdypunk.dev";

const loadCanvas = () => import("./TownCanvas.tsx");
const TownCanvas = lazy(loadCanvas);

/** Starts downloading the 3D island early (e.g. while the player picks a look), so it opens at once. */
export function preloadIsland() {
  void loadCanvas().catch(() => {});
}

/** Which lesson each landmark opens: its path and its place in that path (0-based). */
export const LESSON_AT: Partial<Record<PlaceId, { path: string; index: number }>> = {
  shrine: { path: "onchain-basics", index: 0 },
  pagoda: { path: "onchain-basics", index: 1 },
  market: { path: "onchain-basics", index: 2 },
  post: { path: "onchain-safety", index: 0 },
  lab: { path: "onchain-safety", index: 1 },
  lighthouse: { path: "onchain-safety", index: 2 },
};

/** Each landmark's icon: what its lesson is about. */
export const PLACE_ICON: Record<PlaceId, LucideIcon> = {
  dojo: Landmark,
  shrine: Wallet,
  pagoda: Gem,
  market: ArrowLeftRight,
  post: Send,
  lab: ScrollText,
  lighthouse: ShieldCheck,
  garage: Wrench,
};

interface Props {
  look: PipoLook;
  /** Best stars per lesson id this visit. */
  stars: Readonly<Record<string, number>>;
  /** Days in a row (0 if the streak has lapsed). */
  streak: number;
  /** Start a lesson: its path, and its place in that path (0-based). */
  onLesson: (path: string, index: number) => void;
  /** Every path, as cards (the dojo). */
  onPaths: () => void;
  /** Change how your Pipo looks. */
  onGarage: () => void;
}

function canDraw3D(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Island({ look, stars, streak, onLesson, onPaths, onGarage }: Props) {
  const { lang, t } = useLang();
  const goHome = useGoHome();
  const [hovered, setHovered] = useState<PlaceId | null>(null);
  const [selected, setSelected] = useState<PlaceId | null>(null);
  const [has3D] = useState(canDraw3D);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  // The 3D landmarks set a pointer cursor on hover; never leave it behind.
  useEffect(() => () => void (document.body.style.cursor = ""), []);
  const lessons = useMemo(() => missionsIn(lang), [lang]);
  const total = Object.values(stars).reduce((sum, s) => sum + s, 0);
  const earned = lessons.reduce((sum, m) => sum + (stars[m.id] ?? 0), 0);
  // Whole paths finished (for the phone's progress card).
  const pathsDone = pathsOf("onchain", lang).filter((path) => {
    const inPath = lessons.filter((m) => m.path === path.id);
    return inPath.length > 0 && inPath.every((m) => (stars[m.id] ?? 0) > 0);
  }).length;

  const names: Record<PlaceId, string> = {
    dojo: t.island.dojo,
    shrine: t.island.shrine,
    pagoda: t.island.pagoda,
    market: t.island.market,
    post: t.island.post,
    lab: t.island.lab,
    lighthouse: t.island.lighthouse,
    garage: t.island.garage,
  };
  const lessonAt = (id: PlaceId) => {
    const at = LESSON_AT[id];
    if (!at) return undefined;
    const lesson = lessons.filter((m) => m.path === at.path)[at.index];
    return lesson && { ...at, lesson };
  };

  const tags = useMemo(() => {
    const result = {} as Record<PlaceId, PlaceTag>;
    for (const place of ISLAND_PLACES) {
      const at = lessonAt(place.id);
      const sub = place.id === "dojo" ? t.island.dojoSub : place.id === "garage" ? t.island.garageSub : at ? t.island.lessonSub(at.lesson.title) : t.island.soon;
      const progress =
        place.id === "dojo" && lessons.length
          ? `★ ${earned}/${lessons.length * 3}`
          : at && stars[at.lesson.id]
            ? "★".repeat(stars[at.lesson.id]!)
            : undefined;
      result[place.id] = { title: names[place.id], icon: PLACE_ICON[place.id], sub, open: true, visit: t.island.visit, ...(progress ? { progress } : {}) };
    }
    return result;
    // names and lessonAt follow lang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, lessons, stars, earned]);

  const go = (id: PlaceId) => {
    if (id === "garage") return onGarage();
    const at = lessonAt(id);
    if (at) onLesson(at.path, at.index);
    else onPaths();
  };
  // Clicking flies the camera in; the screen moves on once it lands.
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
  // A soft chime when the mouse moves onto a landmark, a different note for each.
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
            <TownCanvas look={look} tags={tags} hovered={hovered} onHover={hoverPlace} selected={selected} onSelect={select} onArrive={arrive} still={still} soonLabel={t.island.moreIslands} />
          </div>
        </Suspense>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Pipo mood="happy" className="h-40 w-40" />
        </div>
      )}

      {/* Top: the way home and the title, then (wider screens) streak, stars, garage, language and sound */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-[45] flex items-start justify-between gap-2 p-3 md:gap-3 md:p-6">
        <div data-town-header className="pointer-events-none flex min-w-0 flex-col items-start gap-2">
          {goHome && (
            <button
              type="button"
              onClick={() => {
                play("tap");
                goHome();
              }}
              className="pointer-events-auto flex items-center gap-1.5 rounded-xl border-b-4 border-brand-800 bg-brand-600 py-1 pr-3 pl-2 text-sm font-black whitespace-nowrap text-white shadow-[0_8px_18px_-8px_rgb(45_36_112/0.6)] transition hover:bg-brand-700 active:translate-y-0.5 active:border-b-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-500 motion-reduce:transition-none md:py-1.5 md:text-base"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                ‹
              </span>
              {t.island.backHome}
            </button>
          )}
          <div className="glass pointer-events-auto max-w-sm min-w-0 rounded-2xl px-3 py-2 md:px-4 md:py-2.5">
            <h1 className="flex items-center gap-2 text-lg leading-tight font-black text-ink md:text-2xl">
              <Landmark className="h-5 w-5 shrink-0 text-brand-600 md:h-6 md:w-6" aria-hidden="true" />
              {t.island.title}
            </h1>
            <p className="hidden text-sm font-semibold text-gray-600 sm:block">{t.island.hint}</p>
          </div>
        </div>
        {/* From sm up, one row of buttons. Phones have the tab bar along the bottom instead (PhoneTabBar). */}
        <div data-town-buttons className="pointer-events-auto flex shrink-0 flex-row items-center gap-2 max-sm:hidden">
          <span className="chip flex items-center gap-1 rounded-full px-3 py-2 text-sm font-black" title={t.island.streakTitle}>
            <Flame className="h-4 w-4 text-orange-300" aria-hidden="true" />
            {streak} <span className="sr-only">{t.island.streak}</span>
          </span>
          <span className="chip flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-black">
            <span className="text-amber-300" aria-hidden="true">
              ★
            </span>
            {total} <span className="sr-only">{t.island.stars}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              play("tap");
              onGarage();
            }}
            className="chip flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-extrabold transition hover:bg-brand-700 active:translate-y-px focus-visible:outline-3 focus-visible:outline-white md:px-4"
            aria-label={t.island.garage}
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.island.garage}</span>
          </button>
          <LangSwitch />
          <SoundButton />
          <WalletSoonButton />
        </div>
        {/* Phones: the buttons row gives way to the tab bar, but the wallet stays in the corner. */}
        <div data-town-buttons className="pointer-events-auto shrink-0 sm:hidden">
          <WalletSoonButton iconOnly />
        </div>
      </header>

      <PhoneTabBar streak={streak} stars={total} pathsDone={pathsDone} onGarage={onGarage} />

      {/* Bottom: the same landmarks as buttons, the practice-network notice, and who powers Pipo.
          On phones they sit just above the tab bar. */}
      <nav
        className="absolute inset-x-0 bottom-0 z-[45] flex flex-col items-center gap-2 p-3 max-sm:bottom-[calc(4rem+env(safe-area-inset-bottom))] max-sm:gap-1.5 max-sm:pb-2 md:p-6"
        aria-label={t.island.places}
      >
        {/* A soft fade behind the buttons, rising from the screen's bottom edge to just above them. */}
        <div
          className="pointer-events-none absolute inset-x-0 -top-10 bottom-0 -z-10 bg-gradient-to-t from-[#0b0a24] via-[#0b0a24]/80 to-transparent max-sm:-bottom-[calc(4rem+env(safe-area-inset-bottom))]"
          aria-hidden="true"
        />
        <div className="grid w-full max-w-sm grid-cols-2 gap-2 max-sm:gap-1.5 sm:flex sm:w-auto sm:max-w-3xl sm:flex-wrap sm:justify-center">
          {ISLAND_PLACES.map((place) => {
            const on = hovered === place.id;
            return (
              <button
                key={place.id}
                type="button"
                onClick={() => select(place.id)}
                onMouseEnter={() => !selected && setHovered(place.id)}
                onMouseLeave={() => !selected && setHovered(null)}
                onFocus={() => !selected && setHovered(place.id)}
                onBlur={() => !selected && setHovered(null)}
                className={`${place.id === "dojo" ? "max-sm:col-span-2" : ""} ${place.id === "garage" ? "max-sm:hidden" : ""} flex min-h-13 min-w-0 items-center gap-2 rounded-2xl border-b-4 py-2 pr-2.5 pl-2 text-left text-sm leading-tight font-extrabold shadow-[0_10px_24px_-12px_rgb(45_36_112/0.55)] transition-[background-color,color,border-color,transform] duration-150 active:translate-y-0.5 active:border-b-2 max-sm:min-h-10 max-sm:gap-1.5 max-sm:rounded-xl max-sm:border-b-[3px] max-sm:py-1 max-sm:text-[13px] motion-reduce:transition-none sm:pr-3.5 ${
                  on ? "border-brand-800 bg-brand-600 text-white" : "border-brand-200 bg-white text-ink"
                }`}
              >
                <PlaceIcon icon={PLACE_ICON[place.id]} on={on} />
                <span className="min-w-0 flex-1">{names[place.id]}</span>
                {tags[place.id].progress && place.id !== "dojo" && (
                  <span className={`text-xs ${on ? "text-amber-200" : "text-amber-500"}`} aria-label={t.common.starsOf(tags[place.id].progress!.length)}>
                    {tags[place.id].progress}
                  </span>
                )}
                <span className={`text-lg leading-none max-sm:text-base ${on ? "text-white/80" : "text-brand-400"}`} aria-hidden="true">
                  ›
                </span>
              </button>
            );
          })}
        </div>
        {/* Always on screen: what this island is, and what it never asks for. */}
        <p className="rounded-2xl bg-cyan-50 px-3.5 py-1.5 text-center text-xs font-extrabold text-cyan-900 ring-1 ring-cyan-200 max-sm:py-1 max-sm:text-[11px] sm:rounded-full">
          <FlaskConical className="mr-1 inline h-3.5 w-3.5 -translate-y-px align-middle" aria-hidden="true" />
          {t.common.practice}
        </p>
        <div className="flex flex-col items-center gap-1 rounded-2xl bg-white/85 px-3.5 py-2 text-xs font-extrabold text-brand-800 ring-1 ring-white max-sm:hidden sm:flex-row sm:gap-2 sm:rounded-full sm:py-1">
          <p className="inline-flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t.common.poweredBy}
          </p>
          <span className="hidden text-brand-300 sm:inline" aria-hidden="true">
            ·
          </span>
          <p className="inline-flex items-center gap-1.5">
            <Laptop className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t.common.openSourceAuthorFirst ? (
              // Japanese puts the maker first, with no spaces.
              <span>
                <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline underline-offset-2 hover:text-brand-900">
                  nerdypunk.dev
                </a>
                {t.common.openSourceBy}
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline underline-offset-2 hover:text-brand-900">
                  {t.common.openSourceLink}
                </a>
              </span>
            ) : (
              <span>
                {t.common.openSourceA}{" "}
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline underline-offset-2 hover:text-brand-900">
                  {t.common.openSourceLink}
                </a>{" "}
                {t.common.openSourceBy}{" "}
                <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline underline-offset-2 hover:text-brand-900">
                  nerdypunk.dev
                </a>
              </span>
            )}
          </p>
        </div>
      </nav>
    </div>
  );
}

/** A landmark's icon in its button: violet on white, white on the hovered (violet) button. */
function PlaceIcon({ icon: Icon, on }: { icon: LucideIcon; on: boolean }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl max-sm:h-7 max-sm:w-7 max-sm:rounded-lg ${on ? "bg-white/20 text-white" : "bg-brand-50 text-brand-600"}`}
      aria-hidden="true"
    >
      <Icon className="h-5 w-5 max-sm:h-4 max-sm:w-4" strokeWidth={2.25} />
    </span>
  );
}
