// Right after "Go to the playground": Pipochain is for adults, since the topic is crypto. A plain
// notice, not a check: nothing is asked, stored or sent, except that this device remembers the OK
// (as a convenience) so the notice doesn't come back every visit.
import { FlaskConical, Gift, type LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useLang } from "../i18n/index.tsx";
import { play } from "../app/sound.ts";
import { useGoHome } from "./HomeLink.tsx";
import { IconBadge } from "./IconBadge.tsx";
import { LangSwitch } from "./LangSwitch.tsx";
import { Pipo } from "./Pipo.tsx";
import { SoundButton } from "./SoundButton.tsx";

/** A few fixed stars for the night sky (percent positions and size), the same every visit. */
const STARS: readonly [number, number, number][] = [
  [8, 14, 2], [22, 30, 1.5], [35, 9, 1], [58, 18, 2], [70, 8, 1.5], [86, 24, 1], [92, 12, 2], [14, 46, 1], [80, 42, 1.5],
];

/** Each point's icon: the practice network, then the rewards. */
const POINT_ICONS: readonly LucideIcon[] = [FlaskConical, Gift];

export function AgeNotice({ onAgree }: { onAgree: () => void }) {
  const { t } = useLang();
  const a = t.age;
  const still = useReducedMotion();
  const goHome = useGoHome();
  const enter = (i: number) =>
    still ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.08 + i * 0.08, duration: 0.35 } };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center gap-4 p-3 md:px-6 md:py-6">
      <header className="glass flex items-center gap-3 rounded-2xl py-1.5 pr-4 pl-1.5">
        {goHome && (
          <button
            type="button"
            onClick={() => {
              play("tap");
              goHome();
            }}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border-b-4 border-brand-800 bg-brand-600 py-1.5 pr-3 pl-2 text-sm font-black whitespace-nowrap text-white transition hover:bg-brand-700 active:translate-y-0.5 active:border-b-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-500 motion-reduce:transition-none md:text-base"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              ‹
            </span>
            {t.builder.home}
          </button>
        )}
        <span className="hidden text-lg font-black tracking-tight text-brand-700 sm:inline">Pipochain</span>
        <LangSwitch className="ml-auto py-1.5" />
        <SoundButton compact />
      </header>

      <motion.section
        {...enter(0)}
        aria-labelledby="age-title"
        className="overflow-hidden rounded-3xl border-b-[6px] border-[#0b0a24] shadow-[0_18px_40px_-16px_rgb(20_12_60/0.9)]"
      >
        <div className="relative flex h-36 items-end justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_70%_0%,#3a2a8c_0%,#171445_55%,#0b0a24_100%)] max-sm:h-28">
          {STARS.map(([x, y, s], i) => (
            <span
              key={i}
              className="twinkle absolute rounded-full bg-white"
              style={{ left: `${x}%`, top: `${y}%`, width: s * 2, height: s * 2, animationDelay: `${i * 0.4}s` }}
              aria-hidden="true"
            />
          ))}
          <span className="absolute top-4 right-6 h-10 w-10 rounded-full bg-[#fff4d6] shadow-[0_0_30px_8px_rgb(255_240_200/0.35)]" aria-hidden="true" />
          <span className="absolute top-5 left-6 rounded-full bg-cyan-300/15 px-3 py-1 text-sm font-black text-cyan-200 ring-1 ring-cyan-200/40">18+</span>
          <Pipo mood="happy" className="relative mb-2 h-28 w-28 drop-shadow-[0_0_18px_rgb(103_232_249/0.45)] max-sm:h-20 max-sm:w-20" />
        </div>
        <div className="bg-[#14123a] px-5 py-5 md:px-7">
          <p className="text-xs font-extrabold tracking-wide text-cyan-300 uppercase">{a.eyebrow}</p>
          <h1 id="age-title" className="mt-1 text-2xl font-black text-white md:text-3xl">
            {a.title}
          </h1>
          <p className="mt-1 font-semibold text-indigo-200">{a.lead}</p>
          <ul className="mt-4 space-y-2">
            {a.points.map((point, i) => (
              <li key={point.text} className="flex items-center gap-2.5 rounded-2xl bg-white/5 px-3 py-2 text-sm font-semibold text-indigo-100 ring-1 ring-white/10">
                <IconBadge icon={POINT_ICONS[i]} size="sm" />
                <span>{point.text}</span>
              </li>
            ))}
          </ul>
          <motion.button
            type="button"
            onClick={() => {
              play("pick");
              onAgree();
            }}
            whileTap={still ? undefined : { scale: 0.97 }}
            className="mt-5 w-full rounded-2xl border-b-4 border-brand-800 bg-brand-600 py-3 text-lg font-black text-white transition hover:bg-brand-700 active:translate-y-0.5 active:border-b-2 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-brand-300 motion-reduce:transition-none"
          >
            {a.agree}
          </motion.button>
          <p className="mt-3 text-center text-sm font-semibold text-indigo-200">{a.under}</p>
        </div>
      </motion.section>
      <p className="text-center text-xs font-bold text-brand-800 night:text-indigo-200">{a.note}</p>
    </div>
  );
}
