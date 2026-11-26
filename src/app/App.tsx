import { useEffect, useRef, useState } from "react";
import { postcardScene } from "../engine/postcard.ts";
import type { RunLog } from "../engine/types.ts";
import { pathById } from "../game/paths.ts";
import { DEFAULT_LOOK, describeLook, parseLook, type PipoLook } from "../game/pipoLook.ts";
import { currentDays, dayKey, parseStreak, playedOn, type Streak } from "../game/streak.ts";
import { AgeNotice } from "../ui/AgeNotice.tsx";
import { Backdrop } from "../ui/Backdrop.tsx";
import { DesktopNote } from "../ui/DesktopNote.tsx";
import { LessonComplete } from "../ui/LessonComplete.tsx";
import { MissionPlayer } from "../ui/MissionPlayer.tsx";
import { TransitionOverlay, usePageTransition } from "../ui/PageTransition.tsx";
import { PathPicker } from "../ui/PathPicker.tsx";
import { PipoLookContext } from "../ui/Pipo.tsx";
import { PipoBuilder } from "../ui/PipoBuilder.tsx";
import { PromptChoice } from "../ui/PromptChoice.tsx";
import { Island, preloadIsland } from "../ui/town/Island.tsx";
import { Landing } from "../ui/landing/Landing.tsx";
import { HomeContext } from "../ui/HomeLink.tsx";
import { initialLang, LangContext, saveLang, type Lang } from "../i18n/index.tsx";
import { loadJapaneseFont } from "./japaneseFont.ts";
import { missionsIn } from "./missions.ts";
import { paintPostcard, type Postcard } from "./postcard.ts";
import { cueMusic, installAudioUnlock, installHoverSounds } from "./sound.ts";

type Screen =
  /** The front page: what Pipochain is, and the way into the playground. */
  | { kind: "landing" }
  /** The 18+ notice, right after "Go to the playground" (once per device). */
  | { kind: "age" }
  /** Make your Pipo: first thing in the playground, and later from Pipo's garage. */
  | { kind: "build"; first: boolean }
  /** The On-chain Dojo island: home. */
  | { kind: "island" }
  | { kind: "paths" }
  | { kind: "lesson"; path: string; index: number };

const LOOK_KEY = "pipochain.look";
const STREAK_KEY = "pipochain.streak";
const ADULT_KEY = "pipochain.adult";

/** Whether this device already said OK to the 18+ notice (false without storage). */
function loadAdult(): boolean {
  try {
    return localStorage.getItem(ADULT_KEY) === "yes";
  } catch {
    return false;
  }
}

/** The day streak is kept on this device; storage may be missing, which just means no streak. */
function loadStreak(): Streak | null {
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    return raw ? parseStreak(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** The look is a per-device convenience: storage may be missing or blocked, which is fine. */
function loadLook(): PipoLook {
  try {
    const raw = localStorage.getItem(LOOK_KEY);
    return raw ? parseLook(JSON.parse(raw)) : DEFAULT_LOOK;
  } catch {
    return DEFAULT_LOOK;
  }
}

/** The lesson just finished, shown in a box on the dark sweep panel until the player moves on. */
interface Finished {
  path: string;
  index: number;
  log: RunLog;
}

/**
 * The front page, then the 18+ notice, then make your Pipo, then the On-chain Dojo island. Each
 * landmark opens a lesson; the dojo opens every path. Screens change behind a dark full-page
 * sweep: forward left to right, back right to left. After a lesson the sweep stops halfway,
 * covering the page, and the lesson complete box sits on it; Continue sweeps it away into the next
 * lesson.
 */
export function App() {
  const [screen, setScreen] = useState<Screen>({ kind: "landing" });
  const [finished, setFinished] = useState<Finished | null>(null);
  // Best stars per lesson, for this visit.
  const [stars, setStars] = useState<Record<string, number>>({});
  const [look, setLook] = useState<PipoLook>(loadLook);
  const [adult, setAdult] = useState(loadAdult);
  // Every screen past the front page gets the night look (see index.css: [data-night]).
  const night = screen.kind !== "landing";
  useEffect(() => {
    if (night) document.documentElement.dataset["night"] = "";
    else delete document.documentElement.dataset["night"];
  }, [night]);
  // The latest run of each lesson this visit, and the postcard painted from them at the end of a path.
  const runs = useRef<Record<string, RunLog>>({});
  const [postcard, setPostcard] = useState<Postcard | null>(null);
  const painting = useRef(0);
  const [streak, setStreak] = useState<Streak | null>(loadStreak);
  const streakDays = currentDays(streak, dayKey(new Date()));
  const { direction, go, cover, uncover } = usePageTransition();
  // English, Spanish or Japanese: remembered on this device, first guessed from the browser.
  const [lang, setLangState] = useState<Lang>(initialLang);
  const setLang = (next: Lang) => {
    saveLang(next);
    setLangState(next);
  };
  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang === "ja") void loadJapaneseFont();
  }, [lang]);
  const missions = missionsIn(lang);

  // Fetch the 3D island while the player is still reading the notice or picking a look.
  useEffect(preloadIsland, []);
  // Wake the audio on the first tap. The music waits for the island (or any screen past making
  // your Pipo), then fades in. The front page stays quiet.
  useEffect(installAudioUnlock, []);
  useEffect(installHoverSounds, []);
  const firstScreen = screen.kind === "landing" || screen.kind === "age" || (screen.kind === "build" && screen.first);
  useEffect(() => {
    if (!firstScreen) cueMusic();
  }, [firstScreen]);

  useEffect(() => {
    try {
      localStorage.setItem(LOOK_KEY, JSON.stringify(look));
    } catch {
      // Storage unavailable: the look just won't be remembered.
    }
  }, [look]);

  // Lessons come sorted by path and order (see missionLoader).
  const lessonsOf = (path: string) => missions.filter((m) => m.path === path);
  const toIsland = () => void go("to-left", () => setScreen({ kind: "island" }));
  // "Pipochain" in the playground's headers leads back to the front page.
  const goHome = () => void go("to-left", () => setScreen({ kind: "landing" }));

  const finish = async (path: string, index: number, log: RunLog) => {
    // Finishing a lesson keeps the day streak going.
    setStreak((prev) => {
      const next = playedOn(prev, dayKey(new Date()));
      try {
        localStorage.setItem(STREAK_KEY, JSON.stringify(next));
      } catch {
        // Not saved this time.
      }
      return next;
    });
    setStars((s) => ({ ...s, [log.missionId]: Math.max(s[log.missionId] ?? 0, log.score.stars) }));
    runs.current[log.missionId] = log;
    const lessons = lessonsOf(path);
    if (index === lessons.length - 1) {
      // Last lesson: Pipo starts painting now, while the box and the gift come up.
      const scene = postcardScene(
        describeLook(look),
        lessons.flatMap((mission) => (runs.current[mission.id] ? [{ mission, log: runs.current[mission.id]! }] : [])),
      );
      const ticket = ++painting.current;
      setPostcard({ status: "painting", startedAt: Date.now() });
      void paintPostcard(scene, path).then((ready) => {
        if (ticket === painting.current) setPostcard(ready);
      });
    }
    if (await cover("to-right")) setFinished({ path, index, log });
  };

  const leaveBox = (next: Screen) => {
    setFinished(null);
    void uncover(() => setScreen(next));
  };

  let content;
  const lessons = screen.kind === "lesson" ? lessonsOf(screen.path) : [];
  const mission = screen.kind === "lesson" ? lessons[screen.index] : undefined;
  if (screen.kind === "lesson" && mission) {
    const { path, index } = screen;
    content = (
      <MissionPlayer
        key={`${mission.id}-${lang}`}
        mission={mission}
        lesson={{ number: index + 1, total: lessons.length }}
        onFinish={(log) => void finish(path, index, log)}
        onBack={toIsland}
        picker={pathById(path)?.mode === "pick" ? (props) => <PromptChoice mission={mission} {...props} /> : undefined}
      />
    );
  } else if (screen.kind === "paths") {
    content = (
      <PathPicker
        persona="onchain"
        stars={stars}
        onStart={(path) => void go("to-right", () => setScreen({ kind: "lesson", path, index: 0 }))}
        onBack={toIsland}
      />
    );
  } else if (screen.kind === "landing") {
    content = <Landing onPlay={() => void go("to-right", () => setScreen(adult ? { kind: "island" } : { kind: "age" }))} />;
  } else if (screen.kind === "age") {
    content = (
      <AgeNotice
        onAgree={() => {
          setAdult(true);
          try {
            localStorage.setItem(ADULT_KEY, "yes");
          } catch {
            // Not remembered this time: the notice shows again next visit.
          }
          void go("to-right", () => setScreen({ kind: "build", first: true }));
        }}
      />
    );
  } else if (screen.kind === "island") {
    content = (
      <Island
        look={look}
        stars={stars}
        streak={streakDays}
        onLesson={(path, index) => void go("to-right", () => setScreen({ kind: "lesson", path, index }))}
        onPaths={() => void go("to-right", () => setScreen({ kind: "paths" }))}
        onGarage={() => void go("to-right", () => setScreen({ kind: "build", first: false }))}
      />
    );
  } else {
    const first = screen.kind === "build" && screen.first;
    content = (
      <PipoBuilder
        look={look}
        onChange={setLook}
        first={first}
        onDone={() => {
          cueMusic();
          void go(first ? "to-right" : "to-left", () => setScreen({ kind: "island" }));
        }}
      />
    );
  }

  return (
    <LangContext.Provider value={{ lang, setLang }}>
    <HomeContext.Provider value={goHome}>
    <PipoLookContext.Provider value={look}>
      {/* The front page has its own dark backgrounds that cover this one completely. */}
      <Backdrop paused={screen.kind === "landing"} night={night} />
      <div className="swup-transition-main" data-screen={screen.kind}>{content}</div>
      <TransitionOverlay direction={direction} />
      {screen.kind !== "landing" && <DesktopNote />}
      {finished && (
        <LessonComplete
          pathName={pathById(finished.path, lang)?.name ?? ""}
          lessons={lessonsOf(finished.path)}
          index={finished.index}
          log={finished.log}
          stars={stars}
          postcard={postcard}
          brag={pathById(finished.path, lang)?.brag ?? ""}
          streak={streakDays}
          onContinue={() => leaveBox({ kind: "lesson", path: finished.path, index: finished.index + 1 })}
          onBack={() => leaveBox({ kind: "paths" })}
          onTown={() => leaveBox({ kind: "island" })}
        />
      )}
    </PipoLookContext.Provider>
    </HomeContext.Provider>
    </LangContext.Provider>
  );
}
