# Light mode plan

The landing page is `app/page.tsx` → `components/site.tsx`, styled by `app/globals.css`, drawn by `components/motion.ts`. The `/app` crash test keeps its own palette and is out of this change.

Do this in order. No colour edits before this list.

## 1. Token file `app/tokens.css`

`:root` is dark. `[data-theme="light"]` overrides it. Values come from the light reference’s one-to-one swap, with the named pairs in the prompt (`--bg`, `--bg-story`, `--surface`, `--surface-2`, `--line`, `--line-2`, `--grid`, `--text`, `--text-2`, `--text-3`, `--mute`, `--dim`, `--pink`, `--teal`, `--blue`, `--amber`, `--ink`, `--nav-bg`). Extra pairs that the swap uses and the page already paints:

| Dark | Light | Where |
| --- | --- | --- |
| `#5B6475` | `#8A93A6` | “no” dot, scorecard rows |
| `#4E5668` / `#4A5163` | `#A3ABBD` | scene tag, ticker |
| `#FF8DB8` | `#C2185B` | proof eyebrow |
| `#E2B8C9` | `#9B3A63` | proof captions |
| `#BFF3EA` | `#0B6E61` | team tags |
| `#3A4560` | `#AEB7C7` | plate strokes |
| `#2A3040` | `#CBD2DE` | outline buttons, inputs |
| `#0F131B` | `#E6E9F0` | nav and footer rules |
| `#1C2230` | `#DCE1EA` | card wells |
| `#141A26` / `#2A3346` | `#E9ECF2` / `#C7CEDB` | proof grid cells |
| `#13202A` | `#E3F6F3` | engine cells |
| `#121722` / `#232A38` | `#E8EBF1` / `#D3D9E4` | demo tiles |
| `#080C16` | `#EEF1F7` | canvas sky |
| `#0E121A` `#0E121B` `#0F131C` `#0B0F16` `#090C12` `#090B10` `#0B0E15` | `#FFFFFF` | surfaces |
| `#08090E` `#07090D` `#F7` family | `#F7F8FB` | surface-2 |
| white overlay `rgba(255,255,255,a)` | `rgba(11,13,18,a)` | borders and haze |
| story haze `rgba(4,5,10,a)` | `rgba(243,244,248,a)` | hero vignette |

RGB triplets sit next to the hex tokens. Primary button: `--btn-bg` / `--btn-ink` (`#fff`/`#050608` dark, `#0B0D12`/`#F6F7FA` light). Logo blend stays `screen` in dark and becomes `multiply` in light. Flag SVGs in `components/marks.tsx` are not tokenised. `#000` inside `mask-image` stays.

## 2. Hard-coded colours to replace

`app/globals.css` — every hex and rgba below `:root` (nav, buttons, story layers, plates, intro cards, outro floor, grid, words, portal, form, ticker, footer, mobile blocks). `mask-image` `#000` stays.

`components/site.tsx` — inline `color`, `background`, `borderColor`, and `textShadow` on the hero, gap, legend, how-title, tag, proof, areas, audiences, scorecard, team, close, and the mobile story. The `areas` / `audiences` arrays carry accent hexes.

`components/cta-links.tsx` — outline button `rgba(4,5,10,.5)`.

`components/motion.ts` — module templates and per-frame draws:

- `LAYERS`, `PLATE_ART`, `PHASES`, `BINS`, `REPORT` (SVG fill/stroke/text)
- `buildEngine` panel, bins, method tabs, report rows, particle and chip colours
- `renderEngine` plate border, glow, cell fill, yes/no marks, feature chips, agent loop, method tabs
- `methodSvg`, `demoAccuracy`, `demoGameable`, `demoFairness`
- canvas `drawIntro`: sky stops, grid strokes, gate glow, particle RGB
- `paintIntro` card borders
- `drawOutro` ring border

`app/layout.tsx` — no colours yet; this is where the pre-paint script goes.

`app/opengraph-image.tsx` — static social card, stays dark, excluded from the hex grep.

`public/app/**` — crash-test UI, not this page.

## 3. Behaviour

`components/theme.ts` reads the tokens with `getComputedStyle` and caches them. `motion.ts` calls that cache while drawing. A nav button (40×40, sun in dark, moon in light, left of “Request a crash test”) writes `janus-theme` and sets `data-theme`. The head script sets `data-theme` from `localStorage` or `prefers-color-scheme` before paint. A `matchMedia` listener follows the system until the user chooses. Theme changes refresh the cache, repaint the 3D markup, and call the current `renderEngine` / outro frame. Scroll position stays. Colour fades 250ms on `background-color`, `color`, and `border-color` only, and not on the layers the scroll loop transforms every frame.

## 4. Tests

`e2e/theme.spec.js` screenshots both themes at story progress 0, .2, .33, .45, .6, .7, .76, .85, 1 at 1440×900 and 1366×768, and compares the light page with `janus-website-light.html`. It toggles mid-scroll, checks the first paint with `janus-theme=light`, checks body and nav contrast, checks the flags, and checks reduced motion. `tests/theme-colors.test.mts` fails if a hex or numeric `rgb`/`rgba` remains under `app/globals.css`, `app/layout.tsx`, `app/page.tsx`, or `components/` outside `app/tokens.css`, `components/marks.tsx`, and mask-image `#000`.

---

# /app redesign and ChatGPT agents

UI and agent-provider change. The lab engine in `public/engine` stays the source of the statistics. Heuristics remain the fallback when the agent is off.

## Order

1. `lib/agent/` — task schemas (zod), privacy guard, OpenAI Responses client, in-memory cache. No model name in code. `OPENAI_MODEL` comes from the environment.
2. `app/api/agent/health/route.ts` and `app/api/agent/[task]/route.ts` — the key stays on the server. Tasks: `schema`, `target`, `planner`, `critic`, `recipe`, `reporter`. Rate limit, timeout, token budget, one retry, structured output.
3. `public/engine/janus/lab/battery.py` and `session.py` — optional agent recipes and a score grid for the threshold slider. Existing scoring is unchanged when those fields are absent.
4. `public/app/app.css`, `app.html`, `app.js`, `agent.js` — shell, seven steps, and the agent calls. Engine requests still go through `bridge.js`.
5. `README.md` — `OPENAI_API_KEY`, `OPENAI_MODEL`, Vercel.
6. `tests/` — payload and digit checks, Playwright screenshots, agent-off header, client bundle has no key.

## Not rewritten

Parse, profile, battery, fairness, gameability, invariance, calibration, proxy, report numbers, and the Pyodide bridge. Agents still never type a statistic. Confirmed edits override the draft.
