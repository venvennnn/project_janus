# Janus

Marketing site and the in-browser crash-test at `/app`. The statistics engine runs in the browser. The file never leaves the device.

## Crash-test agent

Column descriptions, roles, the target, hypotheses, recipes, and report wording can be drafted by ChatGPT. The browser sends only a profile (names, types, aggregates, and up to five example values for columns that are not personal). Raw rows are rejected by the server route.

Set these on the server (Vercel → Project → Settings → Environment Variables), then redeploy:

| Name | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Server-only key. Do not prefix it with `NEXT_PUBLIC_`. |
| `OPENAI_MODEL` | Model id for the Responses API, for example `gpt-4.1-mini`. The app does not choose a model itself. |
| `OPENAI_MAX_OUTPUT_TOKENS` | Optional output cap. Defaults to 4096. |

The route is `POST /api/agent/{schema,target,planner,critic,recipe,reporter}`. `GET /api/agent/health` returns `connected` when both the key and the model are set, and `off` otherwise. When the agent is off, the same flow still runs on the heuristic drafts.

Replies use the Responses API with strict structured outputs, are checked again with zod, and are retried once. Identical task, payload, and model are cached in memory. The route is rate-limited per IP and logs task, model, tokens, and latency.

## Tests

```bash
node --experimental-strip-types --test tests/*.mts
npx playwright test
```

The live ChatGPT smoke test runs only when `OPENAI_API_KEY` and `OPENAI_MODEL` are set on the server. Without them, the crash test still completes on the heuristic drafts and the header says off.
