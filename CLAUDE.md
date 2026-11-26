# CLAUDE.md

Project: Pipochain, a free AI playground where adults (18+) learn how crypto works by instructing an AI agent (Pipo, a little robot) to do crypto tasks for them. Build an instruction by tapping preset pieces (never typing), press Check, and see what Pipo (Muse Spark) does with it in a pretend wallet or app. The skill taught: an agent only knows what you tell it. Topics: wallets, tokens, swaps, transactions, smart contracts and scams. Call it an AI playground, never "a game". Pipochain is a Pipodojo project ("A Pipodojo project to democratize tech"): the front page header, headline and footer say so and link to https://pipodojo.com. Pipodojo itself has no crypto in it. Live at https://chain.pipodojo.com (a custom domain on the pipodojo.com zone, set in `wrangler.jsonc`).

## Stack
TypeScript (strict), React 18, Vite, Tailwind CSS v4, Motion, Zod, Vitest, canvas-confetti, three.js with React Three Fiber and drei (the 3D island), Paper Shaders, swup, egjs Flicking, lucide icons, Nunito and M PLUS Rounded 1c (Japanese only) via Fontsource. Models: `muse-spark-1.2-contributor` (Pipo, with tool calling) and `muse-image-1.0` (postcards), both fixed server-side. Backend is `functions/api` (chat, image, guard middleware), run by the Cloudflare Worker in `worker/index.js`. Hosting is a Cloudflare Worker with static assets (`wrangler.jsonc`).
- Ask before adding any dependency.

## Hard rules
- Free. No accounts, no cookies, no analytics, nothing that identifies a person.
- Never commit secrets. `MODEL_API_KEY` lives in `.dev.vars` (gitignored) locally and in a Cloudflare Worker secret in production. Never in client code, build output or logs. The repo is public.
- No chat UI. The player never types.
- Scoring is rule-based in code. Never ask a model to score.
- A player never sees a raw error; every failure falls back.
- Lessons run on the made-up Kumo Network (tokens KUMO and SORA), where tokens have no value. Rewards (coming soon) are a real token on v4.fun (Robinhood Chain), earned by finishing lessons. Always be clear which is which: `t.common.practice` on the island and in the footer, and the badge on wallet screens. Pipochain earns creator fees from the token's trading, and the site says so.
- Don't pile warnings onto screens and don't moralize. One clear line about practice vs real rewards is enough.
- Lessons need no wallet connection and no real tokens. Every address in a lesson is made up. Never show made-up numbers as real blockchain data. Lesson content teaches how things work: no price predictions or "which token to buy".
- Rewards aren't built yet. They will need a wallet address to pay out to; plan that before collecting any.
- `src/engine` is pure TypeScript with no React imports. Model client, clock and storage are injected.

## Writing lessons
- One JSON file per lesson in `/missions`, with twins in `/missions/es` and `/missions/ja` (`tests/translations.test.ts` keeps them in step).
- A "gap" is something the player left out that visibly goes wrong in Pipo's answer (a flaw with regex signals on the answer lines).
- Never put a fact the player must supply into the system prompt (`tests/missions.test.ts` checks for names, addresses and amounts). Pipo would use it without being told and hide the gap.
- Safe-by-default behavior can hide a gap (Pipo refuses on its own). Design gaps around missing information, not around Pipo doing something unsafe. A weak piece still costs the third star, and its hint can say "Pipo held back this time".
- Signal regexes must allow for number words, honest zeros, negations ("not approved") and Spanish/Japanese phrasing. Don't use `\b` next to Japanese text.
- Aim for every gap showing in 2 out of 2 runs before a lesson ships: `npm run check:mission -- <id> --runs 2 [--lang es|ja] [--url https://<site>]`.
- The practice wallet's screen follows the tool's `view`: `swap`, `send`, `approve` or `check`. A `check` is never "approved" by asking Pipo to go ahead.

## Commands (keep these working)
- `npm run dev`: Vite and the Worker together for local development.
- `npm run build`: production build to `dist`.
- `npm test`: Vitest.
- `npm run check:mission -- <lesson-id> --runs 2`: plays a lesson against the live model (local key in `.dev.vars`, or `--url` for a deployed site) and reports how often each gap shows.

## Cloudflare
The project has `wrangler.jsonc`, so use Wrangler (`npx wrangler deploy`, `npx wrangler secret put MODEL_API_KEY`).

## Style
- Friendly, plain-language UI copy in sentence case. Never blame the player.
- Mobile-first, accessible, respects reduced motion.
- Keep components small and typed. Prefer clarity over cleverness.
