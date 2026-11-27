// The front page's footer. Pipo, the tagline and the links on the page's own dark, then a scene
// drawn in code (SVG): the On-chain Dojo island at night, floating on its little sea like in the
// playground: the dojo with its ring of light-blocks, the torii, the pagoda, the koi market and the
// lighthouse, a moon and twinkling stars, and Pipo flying across the sky. The credits sit below it.
// All static shapes plus a few CSS animations, so it costs next to nothing to draw.
import { ExternalLink, FlaskConical } from "lucide-react";
import { useLang } from "../../i18n/index.tsx";
import { Pipo } from "../Pipo.tsx";
import { PipodojoCredit } from "./PipodojoCredit.tsx";
import { ISSUES_URL, NIGHT, REPO_URL, type SectionId } from "./shared.ts";

const SITE_URL = "https://nerdypunk.dev";
const PRIVACY_URL = `${REPO_URL}#privacy`;

const LINK = "rounded-md font-semibold text-brand-100/85 transition hover:text-white focus-visible:outline-2 focus-visible:outline-brand-300";
const CREDIT = "underline decoration-white/30 underline-offset-2 hover:text-white";

interface Props {
  onPlay: () => void;
  onSection: (id: SectionId) => void;
}

export function Footer({ onPlay, onSection }: Props) {
  const { t } = useLang();
  const f = t.landing.foot;
  const nav = t.landing.nav;
  const section = (id: SectionId, label: string) => (
    <a
      href={`#${id}`}
      onClick={(e) => {
        e.preventDefault();
        onSection(id);
      }}
      className={LINK}
    >
      {label}
    </a>
  );
  const external = (href: string, label: string) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${LINK} inline-flex items-center gap-1.5`}>
      {label}
      <ExternalLink className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
    </a>
  );

  return (
    <footer className="relative text-white">
      {/* A soft fade from the page's letter field into the footer's solid dark */}
      <div className="h-24" style={{ background: `linear-gradient(to bottom, transparent, ${NIGHT})` }} aria-hidden="true" />

      <div style={{ backgroundColor: NIGHT }}>
        {/* Name, tagline and links */}
        <div className="mx-auto grid max-w-6xl gap-10 px-6 pt-6 pb-4 md:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
          <div>
            <p className="flex items-center gap-2.5 text-2xl font-black">
              <Pipo mood="happy" className="h-10 w-10" />
              Pipochain
            </p>
            <PipodojoCredit className="mt-1 inline-block text-sm font-bold text-brand-200" />
            <p className="mt-4 max-w-sm text-lg leading-snug font-semibold text-brand-100">{f.tagline}</p>
            <p className="mt-4 inline-flex items-start gap-1.5 rounded-2xl bg-cyan-300/10 px-3 py-1.5 text-sm font-extrabold text-cyan-200 ring-1 ring-cyan-200/30">
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {t.common.practice}
            </p>
          </div>
          <nav aria-label={f.site}>
            <h2 className="mb-4 font-black">{f.site}</h2>
            <ul className="space-y-3">
              <li>
                <button type="button" onClick={onPlay} className={LINK}>
                  {f.playground}
                </button>
              </li>
              <li>{section("about", nav.about)}</li>
              <li>{section("rewards", nav.rewards)}</li>
              <li>{section("open", nav.open)}</li>
            </ul>
          </nav>
          <nav aria-label={f.project}>
            <h2 className="mb-4 font-black">{f.project}</h2>
            <ul className="space-y-3">
              <li>{external(REPO_URL, f.code)}</li>
              <li>{external(PRIVACY_URL, f.privacy)}</li>
            </ul>
          </nav>
          <nav aria-label={f.involved}>
            <h2 className="mb-4 font-black">{f.involved}</h2>
            <ul className="space-y-3">
              <li>{external(ISSUES_URL, f.ideas)}</li>
              <li>{section("contact", nav.contact)}</li>
            </ul>
          </nav>
        </div>

        {/* The island at night, with Pipo flying over it */}
        <div className="relative mx-auto max-w-6xl" aria-hidden="true">
          <IslandAtNight />
          <div className="absolute top-[9%] left-[74%] w-[7%] min-w-9">
            <div className="pipo-float">
              <Pipo mood="happy" className="h-auto w-full drop-shadow-[0_0_20px_rgb(79_243_255/0.55)]" />
            </div>
          </div>
        </div>

        {/* Credits, on the dark below the scene */}
        <div className="px-6 pt-2 pb-8 text-center text-sm font-semibold text-brand-200">
          <p>
            © {new Date().getFullYear()} Pipochain · <PipodojoCredit className={CREDIT} /> ·{" "}
            {t.common.openSourceAuthorFirst ? (
              <>
                <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className={CREDIT}>
                  nerdypunk.dev
                </a>
                {t.common.openSourceBy}
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={CREDIT}>
                  {t.common.openSourceLink}
                </a>
              </>
            ) : (
              <>
                {t.common.openSourceA}{" "}
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={CREDIT}>
                  {t.common.openSourceLink}
                </a>{" "}
                {t.common.openSourceBy}{" "}
                <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className={CREDIT}>
                  nerdypunk.dev
                </a>
              </>
            )}{" "}
            · {f.powered}
          </p>
          <p className="mt-2 text-xs text-brand-200/80">{f.notAdvice}</p>
        </div>
      </div>
    </footer>
  );
}

/** Stars across the sky: fixed spots (x, y, radius, twinkle delay), the same every visit, clear of the island. */
const STARS: [number, number, number, number][] = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return [r(1) * 1200, 14 + r(2) * 170, 0.8 + r(3) * 1.4, r(4) * 4];
});

const VERMILION = "#e2533f";
const ROOF = "#4a4f86";
const PLASTER = "#e9e4f5";
const WOOD = "#8a5a44";
const CYAN = "#4ff3ff";
const MAGENTA = "#ff4fd8";
const WARM = "#ffe6bf";

/** A curved Japanese roof seen from the front: a wide flared trapezoid. */
function Roof({ x, y, w, h, color = ROOF }: { x: number; y: number; w: number; h: number; color?: string }) {
  return <path d={`M${x - w / 2 - 10} ${y} Q${x} ${y - h * 0.35} ${x + w / 2 + 10} ${y} L${x + w / 2 - w * 0.2} ${y - h} L${x - w / 2 + w * 0.2} ${y - h} Z`} fill={color} />;
}

/**
 * The On-chain Dojo island at night: the floating island and its landmarks, back to front. Drawn in
 * a 1200 x 470 box that scales with the footer.
 */
function IslandAtNight() {
  const blocks = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    return { x: 600 + Math.cos(a) * 62, y: 150 + Math.sin(a) * 14 };
  });
  return (
    <svg viewBox="0 0 1200 470" className="block h-auto w-full">
      <defs>
        <radialGradient id="isle-halo" cx="0.5" cy="0.62" r="0.5">
          <stop offset="0" stopColor="#4ff3ff" stopOpacity="0.22" />
          <stop offset="1" stopColor="#4ff3ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="isle-rock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3277" />
          <stop offset="1" stopColor="#1f1a4c" />
        </linearGradient>
        <linearGradient id="isle-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a6f9e" />
          <stop offset="1" stopColor="#1f4f7a" />
        </linearGradient>
        <radialGradient id="isle-warm" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sky: stars and the moon */}
      {STARS.map(([x, y, r, delay], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#fff" className="twinkle" style={{ animationDelay: `${delay}s` }} />
      ))}
      <circle cx="170" cy="78" r="30" fill="#fff4d6" />
      <circle cx="170" cy="78" r="56" fill="#fff4d6" opacity="0.08" />
      <ellipse cx="600" cy="300" rx="560" ry="190" fill="url(#isle-halo)" />

      {/* The floating sea and its rocky underside */}
      <path d="M210 330 Q600 470 990 330 L940 360 Q600 520 260 360 Z" fill="url(#isle-rock)" />
      <ellipse cx="600" cy="330" rx="390" ry="74" fill="url(#isle-sea)" />
      <ellipse cx="600" cy="330" rx="390" ry="74" fill="none" stroke="#b84fff" strokeWidth="2" opacity="0.8" />
      {/* Beach and grass */}
      <ellipse cx="600" cy="318" rx="300" ry="52" fill="#d9c9a3" />
      <ellipse cx="600" cy="312" rx="280" ry="46" fill="#5fae6e" />

      {/* Back: the lighthouse with its beam */}
      <path d="M900 140 L1180 90 L1180 170 Z" fill="#fff2b0" opacity="0.12" />
      <path d="M872 296 L880 150 L900 150 L908 296 Z" fill={PLASTER} />
      {[170, 210, 250].map((y) => (
        <rect key={y} x={874 + (y - 150) * 0.03} y={y} width={32 - (y - 150) * 0.06} height="18" fill={VERMILION} />
      ))}
      <rect x="878" y="128" width="24" height="22" rx="3" fill="#fff1c4" />
      <circle cx="890" cy="139" r="26" fill="#ffe08a" opacity="0.25" />
      <path d="M872 130 L890 112 L908 130 Z" fill={ROOF} />

      {/* Left: the pagoda */}
      {[0, 1, 2].map((i) => {
        const w = 70 - i * 14;
        const y = 290 - i * 46;
        return (
          <g key={i}>
            <rect x={350 - w / 2} y={y - 34} width={w} height="34" fill={i === 0 ? VERMILION : PLASTER} />
            <rect x={350 - w * 0.2} y={y - 26} width={w * 0.4} height="16" fill={WARM} />
            <Roof x={350} y={y - 32} w={w} h={16} />
          </g>
        );
      })}
      <rect x="348" y="130" width="4" height="26" fill="#c9b37a" />
      <circle cx="350" cy="128" r="5" fill={CYAN} />

      {/* Middle: the dojo, its two roofs and the ring of light-blocks */}
      <rect x="540" y="296" width="120" height="12" fill="#a6a9c9" />
      <rect x="548" y="248" width="104" height="48" fill={PLASTER} />
      <rect x="566" y="258" width="68" height="30" fill={WARM} />
      {[583, 600, 617].map((x) => (
        <rect key={x} x={x} y="258" width="2" height="30" fill="#5e3b30" />
      ))}
      <Roof x={600} y={250} w={120} h={26} />
      <rect x="572" y="206" width="56" height="20" fill={PLASTER} />
      <Roof x={600} y={208} w={76} h={22} />
      <ellipse cx="600" cy="150" rx="62" ry="14" fill="none" stroke="#9ff7ff" strokeWidth="1.5" opacity="0.6" />
      {blocks.map((b, i) => (
        <rect key={i} x={b.x - 6} y={b.y - 6} width="12" height="12" rx="2" fill={i % 2 ? CYAN : "#b9a4ff"} />
      ))}
      <circle cx="600" cy="150" r="70" fill="#4ff3ff" opacity="0.08" />
      <circle cx="600" cy="280" r="70" fill="url(#isle-warm)" />

      {/* Front left: the torii */}
      <rect x="452" y="290" width="7" height="44" fill={VERMILION} />
      <rect x="497" y="290" width="7" height="44" fill={VERMILION} />
      <rect x="442" y="284" width="72" height="8" fill={VERMILION} />
      <rect x="438" y="279" width="80" height="5" fill="#2d2a45" />
      <rect x="452" y="298" width="52" height="4" fill={VERMILION} />

      {/* Right: Koi Swap's stalls round the pond */}
      <ellipse cx="760" cy="320" rx="44" ry="10" fill="#1f6a8c" />
      <ellipse cx="748" cy="320" rx="8" ry="3" fill={CYAN} />
      <ellipse cx="772" cy="320" rx="8" ry="3" fill={MAGENTA} />
      {[
        [712, "#c04fb0"],
        [808, "#3fb8c9"],
      ].map(([x, color]) => (
        <g key={x as number}>
          <rect x={(x as number) - 22} y="282" width="44" height="22" fill={WOOD} />
          <path d={`M${(x as number) - 28} 284 L${(x as number) + 28} 284 L${(x as number) + 22} 266 L${(x as number) - 22} 266 Z`} fill={color as string} />
          <circle cx={(x as number) + 14} cy="292" r="4" fill="#ffb36b" />
        </g>
      ))}

      {/* Pines and lanterns */}
      {[
        [270, 312],
        [430, 336],
        [690, 340],
        [960, 312],
        [840, 338],
      ].map(([x, y], i) => (
        <g key={i}>
          <rect x={x! - 2} y={y! - 10} width="4" height="10" fill="#5e3b30" />
          <path d={`M${x! - 14} ${y! - 8} L${x} ${y! - 40} L${x! + 14} ${y! - 8} Z`} fill={i % 2 ? "#3f8a63" : "#357a57"} />
        </g>
      ))}
      {[520, 680].map((x) => (
        <g key={x}>
          <rect x={x - 3} y="318" width="6" height="12" fill="#a6a9c9" />
          <rect x={x - 6} y="310" width="12" height="9" fill="#ffe2a8" />
          <circle cx={x} cy="314" r="12" fill="#ffe2a8" opacity="0.25" />
        </g>
      ))}

      {/* A sky-boat with a lantern, drifting off the front */}
      <path d="M560 380 Q600 400 640 380 Z" fill={WOOD} />
      <rect x="598" y="344" width="3" height="36" fill="#5e3b30" />
      <path d="M601 348 L626 374 L601 374 Z" fill="#efe9ff" />
      <circle cx="568" cy="378" r="4" fill="#ffc46b" />
    </svg>
  );
}
