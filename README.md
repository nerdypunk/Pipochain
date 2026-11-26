<p align="center">
  <img src=".github/readme/pipo-logo.svg" alt="Pipo, the Pipochain robot" width="96">
</p>

<h1 align="center">Pipochain</h1>

<p align="center"><b>Crypto, explained for everyone.</b><br>A <a href="https://pipodojo.com">Pipodojo</a> project to democratize tech.</p>

<p align="center"><a href="https://chain.pipodojo.com"><b>chain.pipodojo.com</b></a></p>

<p align="center">
  <a href="#practice-now-real-rewards-soon"><img alt="lessons: practice network" src="https://img.shields.io/badge/lessons-practice%20network-4FB8C9"></a>
  <a href="#practice-now-real-rewards-soon"><img alt="adults: 18+" src="https://img.shields.io/badge/for-adults%2018%2B-C04FB0"></a>
  <a href="#powered-by-muse-spark"><img alt="powered by Muse Spark" src="https://img.shields.io/badge/powered%20by-Muse%20Spark-FF8A3D"></a>
  <br>
  <a href="#english-spanish-and-japanese"><img alt="languages: English, Español and 日本語" src="https://img.shields.io/badge/languages-English%20%C2%B7%20Espa%C3%B1ol%20%C2%B7%20%E6%97%A5%E6%9C%AC%E8%AA%9E-6D5DF6"></a>
  <a href="#privacy"><img alt="privacy: no cookies" src="https://img.shields.io/badge/privacy-no%20cookies-2EA27A"></a>
  <a href="LICENSE"><img alt="license: MIT" src="https://img.shields.io/badge/license-MIT-4F6BED"></a>
  <br>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white"></a>
  <a href="https://react.dev"><img alt="React" src="https://img.shields.io/badge/React-149ECA?logo=react&logoColor=white"></a>
  <a href="https://threejs.org"><img alt="three.js" src="https://img.shields.io/badge/three.js-5D6B7A?logo=threedotjs&logoColor=white"></a>
  <a href="https://vite.dev"><img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white"></a>
  <a href="https://tailwindcss.com"><img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind%20CSS-06B6D4?logo=tailwindcss&logoColor=white"></a>
  <a href="#run-it-locally"><img alt="Vitest" src="https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white"></a>
  <a href="https://workers.cloudflare.com"><img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare%20Workers-F38020?logo=cloudflare&logoColor=white"></a>
</p>

Pipochain is a free AI playground where anyone (18+) learns how crypto works by instructing an AI agent to do crypto tasks for them. It's a [Pipodojo](https://pipodojo.com) project to democratize tech: crypto, and how it works, shouldn't be only for insiders. Pipo, a little robot agent powered by Meta's Muse Spark, gets a task: share your wallet address, swap tokens, pay a shop, join a sale run by a smart contract, check a "free tokens" message. You build the instruction by tapping ready-made pieces (no typing), press Check, and see what Pipo does with it in a pretend wallet. Leave out something that matters and you'll see it go wrong.

The skill it teaches: **an agent only knows what you tell it.** The topics are wallets, tokens, swaps, transactions, smart contracts and scams.

## Practice now, real rewards soon

- **Lessons run on a practice network.** Every lesson runs on the Kumo Network, made up for these lessons. Its tokens, KUMO and SORA, have no value, so a mistake costs nothing, and the lessons need no wallet.
- **Rewards will be real.** Coming soon: finishing lessons earns the Pipochain community token on [v4.fun](https://v4.fun), Canopy Finance's launchpad on Robinhood Chain. When the token launches, Pipochain earns creator fees from its trading on v4.fun.
- **For adults (18+).** A short notice comes before the playground.
- **Scored by rules, not AI.** Stars come from rules written in code (`src/engine/evaluator.ts`). A model never scores the player.
- **No raw errors.** Every failure falls back to something friendly.

## Run it locally

Requires Node 24 (see `.nvmrc`).

```bash
npm install
cp .dev.vars.example .dev.vars   # then paste a Meta Model API key
npm run dev                      # open http://localhost:5173
```

`npm run dev` starts Vite and the Cloudflare Worker (`worker/index.js`, running the API code in `functions/api`) together. Vite forwards `/api/*` to the Worker, which holds the API key. Without a key, the playground still runs and every lesson falls back gracefully.

Add `?debug=1` to the URL (http://localhost:5173/?debug=1) to see the run log and score breakdown.

Other commands:

- `npm test` runs the tests.
- `npm run build` builds the site into `dist`.
- `npm run check:mission -- onchain-04-transactions --runs 2` plays a lesson's key prompts against the live model and reports how often each gap shows up in Pipo's answer. Add `--lang es` or `--lang ja` for the translations, and `--url https://your-site` to call a deployed site's API instead of using a local key.

## Deploying

The site is a Cloudflare Worker with static assets (`wrangler.jsonc`): it serves the built site from `dist` and runs code only for `/api/*`.

```bash
npm run build
npx wrangler deploy
npx wrangler secret put MODEL_API_KEY   # paste the key when asked
```

The Worker is served at **chain.pipodojo.com** (the `routes` entry in `wrangler.jsonc`; deploying sets up the DNS record and certificate on the pipodojo.com zone).

Give the site its own `MODEL_API_KEY` with its own spend limit. The key is a Worker secret: it is encrypted, can't be read back, and survives every deploy. It never goes in this repo, in client code or in logs (`.dev.vars` is gitignored).

## How it works

- `missions/*.json`: one file per lesson (the situation, the prompt pieces, the pretend app Pipo can act in, and what goes wrong when a piece is missing), validated with Zod. Adding a lesson needs no code changes.
- `src/engine`: pure TypeScript engine (prompt building, asking Pipo, tool calls turned into answer lines, rule-based stars). No React.
- `src/ui`: the screens. `src/ui/town` is the 3D On-chain Dojo island (React Three Fiber), built from simple shapes in code. `src/ui/PhoneMockup.tsx` draws the pretend apps, including the practice wallet (swap, send, approve a contract, safety check).
- `functions/api/chat.js`: the chat proxy. It holds the API key, picks the model, and caps cost.
- `functions/api/image.js`: paints the end-of-path postcard with Muse Image, in a fixed style.
- `functions/api/_middleware.js`: guards the endpoints. It only answers the Pipochain page itself (other sites get 403) and limits each visitor to 100 chat calls and 6 postcards per 10 minutes (in memory, best effort).

## Playing

Make your Pipo, then explore the **On-chain Dojo**, a little 3D island at night. Each landmark is a lesson; the dojo in the middle shows every path.

**First steps on-chain**

1. **Your first wallet** (Wallet Shrine): have Pipo message a friend your public address so she can pay you back. Never the recovery phrase.
2. **Digital ownership** (Ownership Pagoda): Pipo explains what's in your wallet: tokens, and a one-of-a-kind ticket.
3. **The marketplace** (Koi Swap): swap KUMO for the real SORA, with a price limit.

**Safe on-chain**

4. **Understanding transactions** (Lantern Post): pay a shop on the right network, with a fee limit, and only call it paid once it's confirmed.
5. **Smart contracts** (Contract Lab): join a ticket sale run by a contract: the real contract, a spending limit, and read what it does first.
6. **Stay safe on-chain** (Lighthouse): check a "claim your free tokens" message against the real account, site and token before doing anything.

**Agents on-chain** (an agent that pays, schedules and keeps watch within limits you set) is coming next.

## English, Spanish and Japanese

All of Pipochain works in English, Latin American Spanish or Japanese; the 🌐 menu switches it, and a first visit follows the browser's main language.

- Screen text lives in `src/i18n/en.ts`, `src/i18n/es.ts` and `src/i18n/ja.ts`. Each file must match the English one entry for entry, or the build fails.
- Each lesson in `/missions` has a twin in `/missions/es` and `/missions/ja` with the same ids, pieces and scoring rules, only the words and the answer checks rewritten for that language. `tests/translations.test.ts` keeps every twin in step.

## Privacy

No accounts and no cookies. Your settings (language, sound, your Pipo's look, your streak, and that you read the 18+ notice) stay in your own browser's storage and are never sent anywhere. Players never type, so every prompt sent to the model is built from Pipochain's own preset pieces: nothing personal is ever sent. There's no analytics and no leaderboard. Rewards, when they launch, will need a wallet address to pay out to; that isn't built yet.

## Powered by Muse Spark

Pipo's answers come live from Meta's **Muse Spark** model through the Meta Model API, using the `muse-spark-1.2-contributor` tier (it costs less; in return Meta may use the prompts, which are only preset lesson text, to improve its models). Pipo acts with tool calling: each lesson offers pretend app actions (send a message, swap, pay, approve a contract, check a message). Muse Spark picks one and fills out the details, and the result shows on a floating phone. When Pipo is waiting for your OK, tap the button on that phone: Pipo is told to go ahead and finishes with a second tool call. A safety check never does: its OK only says "got it". Nothing real is ever sent, swapped or approved.

Tap **🔧 Under the hood** to see the real calls: the message your pieces built, the actions offered, what Muse Spark sent back, and the scoring step.

When you finish a path, Meta's **Muse Image** (`muse-image-1.0`) paints a postcard of what your Pipo did; if painting is slow or fails, a ready-made postcard shows instead.

## Credits

Pipochain is a [Pipodojo](https://pipodojo.com) project and started as a copy of [its code](https://github.com/nerdypunk/Pipodojo) (MIT). It also uses these open-source projects:

- [peel.js](https://github.com/andrewplummer/peel-js) by Andrew Plummer (MIT), copied into `src/vendor/peel` for the path reward
- [smoothui](https://smoothui.dev) and [React Bits](https://reactbits.dev), added with the shadcn CLI into `src/components`
- [three.js](https://threejs.org), [React Three Fiber](https://github.com/pmndrs/react-three-fiber) and [drei](https://github.com/pmndrs/drei) (MIT) for the 3D island
- [Paper Shaders](https://github.com/paper-design/shaders), [swup](https://swup.js.org), [egjs Flicking](https://naver.github.io/egjs-flicking/), [Motion](https://motion.dev), [canvas-confetti](https://github.com/catdad/canvas-confetti)
- [Nunito](https://fonts.google.com/specimen/Nunito) and, for Japanese, [M PLUS Rounded 1c](https://fonts.google.com/specimen/M+PLUS+Rounded+1c) fonts via Fontsource (SIL Open Font License)

Third-party code keeps its own license (React Bits components are under its MIT + Commons Clause terms).

## License

MIT © 2026 NerdyPunkDev. See [LICENSE](LICENSE).
