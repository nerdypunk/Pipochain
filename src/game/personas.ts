// Who the lessons are for. Pipochain has one place to learn, the On-chain Dojo island, with its
// paths in paths.ts. Kept as a type so the lesson format can grow more places later.
import type { Lang, Persona } from "../engine/types.ts";

interface PersonaText {
  name: string;
  /** Where the lessons happen. */
  place: string;
  blurb: string;
}

export interface PersonaCard extends PersonaText {
  id: Persona;
  emoji: string;
  /** Background tint for the card's art, from the purple-blue family. */
  tint: string;
}

/** English text inline; `es` holds the Spanish, `ja` the Japanese. */
const DATA: readonly (PersonaCard & { es: PersonaText; ja: PersonaText })[] = [
  {
    id: "onchain",
    name: "On-chain Dojo",
    emoji: "⛩️",
    place: "On-chain Dojo island",
    blurb: "Wallets, tokens, swaps and staying safe, on a practice network.",
    tint: "from-cyan-300 to-brand-700",
    es: { name: "Dojo On-chain", place: "Isla del Dojo On-chain", blurb: "Billeteras, tokens, intercambios y seguridad, en una red de práctica." },
    ja: { name: "オンチェーン道場", place: "オンチェーン道場の島", blurb: "ウォレット、トークン、スワップ、身の守り方を、練習用ネットワークで。" },
  },
];

const inLang = (card: (typeof DATA)[number], lang: Lang): PersonaCard => {
  const { es, ja, ...base } = card;
  return lang === "en" ? base : { ...base, ...{ es, ja }[lang] };
};

/** The personas, with their words in a language. */
export const personasIn = (lang: Lang): PersonaCard[] => DATA.map((card) => inLang(card, lang));

export const personaById = (id: Persona, lang: Lang = "en") => inLang(DATA.find((p) => p.id === id) ?? DATA[0]!, lang);
