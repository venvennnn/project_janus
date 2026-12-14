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
