// The On-chain Dojo's paths, three lessons each. A path is playable once its lessons exist in
// /missions (matched by the lesson's "path" id); the rest show their lesson names as coming soon.
import type { Lang, Persona } from "../engine/types.ts";

interface PathText {
  name: string;
  /** The shareable one-liner for the end-of-path card, e.g. "My AI agent just handled a whole school week". */
  brag: string;
  blurb: string;
  /** Lesson names, shown on the card (and as "coming soon" until the lessons are built). */
  lessons: readonly string[];
}

/** How the path's lessons are played: build the message from pieces, or pick one of two finished messages. */
export type PathMode = "build" | "pick";

export interface PathCard extends PathText {
  id: string;
  persona: Persona;
  /** Build the message from pieces, or pick one of two finished messages. */
  mode: PathMode;
  emoji: string;
  /** Card art tint, from the purple-blue family. */
  tint: string;
}

/** English text inline; `es` holds the Spanish, `ja` the Japanese. */
const DATA: readonly (PathCard & { es: PathText; ja: PathText })[] = [
  // Blockchain basics on a practice network where tokens have no value. Nothing here is real
  // money, and no wallet or token is ever needed.
  {
    id: "onchain-basics",
    mode: "build",
    brag: "I learned how wallets, tokens and swaps work with my AI agent ⛩️",
    persona: "onchain",
    name: "First steps on-chain",
    emoji: "👛",
    blurb: "A practice wallet on a practice network. Pipo shares your address safely, explains what you own and swaps tokens.",
    lessons: ["Your first wallet", "Digital ownership", "The marketplace"],
    tint: "from-cyan-300 to-brand-700",
    es: { name: "Primeros pasos on-chain", brag: "Aprendí cómo funcionan las billeteras, los tokens y los intercambios con mi agente de IA ⛩️", blurb: "Una billetera de práctica en una red de práctica. Pipo comparte tu dirección con cuidado, te explica lo que tienes e intercambia tokens.", lessons: ["Tu primera billetera", "Propiedad digital", "El mercado"] },
    ja: { name: "オンチェーンのはじめの一歩", brag: "AIエージェントと一緒に、ウォレットとトークンとスワップのしくみを学んだ ⛩️", blurb: "練習用ネットワークの練習用ウォレット。Pipoがアドレスを安全に共有し、持っているものを説明し、トークンをスワップします。", lessons: ["はじめてのウォレット", "デジタルの所有", "マーケットプレイス"] },
  },
  {
    id: "onchain-safety",
    mode: "build",
    brag: "My AI agent and I learned to stay safe on-chain 🛡️",
    persona: "onchain",
    name: "Safe on-chain",
    emoji: "🛡️",
    blurb: "How transactions and smart contracts work, and how to spot the scams around them.",
    lessons: ["Understanding transactions", "Smart contracts", "Stay safe on-chain"],
    tint: "from-fuchsia-400 to-brand-800",
    es: { name: "Seguro on-chain", brag: "Mi agente de IA y yo aprendimos a cuidarnos on-chain 🛡️", blurb: "Cómo funcionan las transacciones y los contratos inteligentes, y cómo detectar las estafas a su alrededor.", lessons: ["Entiende las transacciones", "Contratos inteligentes", "Cuídate on-chain"] },
    ja: { name: "オンチェーンで安全に", brag: "AIエージェントと一緒に、オンチェーンで身を守る方法を学んだ 🛡️", blurb: "トランザクションとスマートコントラクトのしくみと、そのまわりの詐欺の見分け方。", lessons: ["トランザクションを知る", "スマートコントラクト", "オンチェーンで身を守る"] },
  },
  {
    id: "onchain-agents",
    mode: "build",
    brag: "My AI agent pays, schedules and keeps watch on-chain, within the limits I set 🤖",
    persona: "onchain",
    name: "Agents on-chain",
    emoji: "🤖",
    blurb: "An agent that pays, schedules and keeps watch for you, only within the limits you set.",
    lessons: ["Pay with a limit", "Schedule a payment", "Keep watch"],
    tint: "from-amber-300 to-brand-700",
    es: { name: "Agentes on-chain", brag: "Mi agente de IA paga, programa y vigila on-chain, dentro de los límites que yo pongo 🤖", blurb: "Un agente que paga, programa y vigila por ti, solo dentro de los límites que tú pones.", lessons: ["Paga con un límite", "Programa un pago", "Mantente atento"] },
    ja: { name: "オンチェーンのエージェント", brag: "AIエージェントが、決めた上限の中で支払い・予約・見張りをしてくれる 🤖", blurb: "あなたが決めた上限の中だけで、支払い、予約、見張りをしてくれるエージェント。", lessons: ["上限つきで支払う", "支払いを予約する", "見張りを頼む"] },
  },
];

const inLang = (card: (typeof DATA)[number], lang: Lang): PathCard => {
  const { es, ja, ...base } = card;
  return lang === "en" ? base : { ...base, ...{ es, ja }[lang] };
};

/** All paths in English. */
export const PATHS: readonly PathCard[] = DATA.map((card) => inLang(card, "en"));

export const pathsOf = (persona: Persona, lang: Lang = "en") => DATA.filter((p) => p.persona === persona).map((p) => inLang(p, lang));
export const pathById = (id: string, lang: Lang = "en") => {
  const card = DATA.find((p) => p.id === id);
  return card && inLang(card, lang);
};
