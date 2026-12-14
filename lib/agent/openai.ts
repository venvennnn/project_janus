import { createHash } from 'node:crypto';
import type { ZodType } from 'zod';
import { strayDigits } from './guard';
import { jsonSchemas, replySchemas, type TaskName } from './schemas';

const cache = new Map<string, { body: unknown; usage: Usage; model: string }>();
const CACHE_LIMIT = 200;

export type Usage = { input_tokens: number; output_tokens: number; latency_ms: number; cached: boolean };

type CompleteResult = { data: unknown; usage: Usage; model: string };

export async function completeTask(task: TaskName, payload: unknown): Promise<CompleteResult> {
  const model = process.env.OPENAI_MODEL?.trim();
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!model || !key) throw new AgentError('Agent is off.', 503);
  const hash = createHash('sha256').update(task).update('\n').update(model).update('\n').update(stable(payload)).digest('hex');
  const hit = cache.get(hash);
  if (hit) {
    return { data: hit.body, usage: { ...hit.usage, latency_ms: 0, cached: true }, model: hit.model };
  }
  const schema = jsonSchemas[task];
  const parsed = replySchemas[task] as ZodType;
  let last = 'The agent reply did not match the schema.';
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const started = Date.now();
    const text = await callModel(key, model, task, payload, schema, attempt ? last : '');
    const latency = Date.now() - started;
    let json: unknown;
    try {
      json = JSON.parse(text.text);
    } catch {
      last = 'The reply was not JSON.';
      continue;
    }
    const result = parsed.safeParse(json);
    if (!result.success) {
      last = result.error.issues.slice(0, 4).map((issue) => issue.message).join('; ');
      continue;
    }
    if (task === 'reporter') {
      const sections = result.data as Record<string, string>;
      if (Object.values(sections).some((section) => strayDigits(section))) {
        last = 'Report text included a digit. Use placeholders only.';
        continue;
      }
    }
    const usage: Usage = {
      input_tokens: text.input_tokens,
      output_tokens: text.output_tokens,
      latency_ms: latency,
      cached: false,
    };
    remember(hash, result.data, usage, model);
    return { data: result.data, usage, model };
  }
  throw new AgentError(last, 502);
}

export class AgentError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function remember(hash: string, body: unknown, usage: Usage, model: string) {
  if (cache.size >= CACHE_LIMIT) {
    const first = cache.keys().next().value;
    if (first) cache.delete(first);
  }
  cache.set(hash, { body, usage, model });
}

async function callModel(key: string, model: string, task: string, payload: unknown, schema: Record<string, unknown>, repair: string) {
  const system = PROMPTS[task] + (repair ? `\n\nThe previous reply failed: ${repair}. Reply again with only the schema.` : '');
  const budget = Number(process.env.OPENAI_MAX_OUTPUT_TOKENS || 4096);
  const body: Record<string, unknown> = {
    model,
    max_output_tokens: Number.isFinite(budget) ? budget : 4096,
    temperature: 0,
    input: [
      { role: 'system', content: system },
      { role: 'user', content: stable(payload) },
    ],
    text: { format: { type: 'json_schema', name: task, strict: true, schema } },
  };
  let response = await post(key, body);
  if (response.status === 400) {
    const detail = await response.text();
    if (/temperature/i.test(detail)) {
      delete body.temperature;
      response = await post(key, body);
    } else {
      throw new AgentError('The agent request was rejected.', 502);
    }
  }
  if (!response.ok) throw new AgentError('The agent request failed.', 502);
  const data = await response.json() as {
    output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
    output_text?: string;
    usage?: { input_tokens?: number; output_tokens?: number };
  };
  const text = collect(data);
  if (!text) throw new AgentError('The agent returned an empty reply.', 502);
  return {
    text,
    input_tokens: Number(data.usage?.input_tokens || 0),
    output_tokens: Number(data.usage?.output_tokens || 0),
  };
}

function post(key: string, body: Record<string, unknown>) {
  return fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25_000),
  });
}

function collect(data: { output?: Array<{ content?: Array<{ type?: string; text?: string }> }>; output_text?: string }) {
  const parts: string[] = [];
  for (const item of data.output || []) {
    for (const part of item.content || []) {
      if (part.type === 'output_text' && part.text) parts.push(part.text);
    }
  }
  return parts.join('') || data.output_text || '';
}

function stable(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value as object).sort().map((key) => [key, sortValue((value as Record<string, unknown>)[key])]));
  }
  return value;
}

const PROMPTS: Record<string, string> = {
  schema: [
    'Describe each column of a decision table.',
    'Return a description, decoded codes, a role, direction, effort, confidence, and one sentence why.',
    'If you recognise a public dataset, decode codes from its documentation and mark them known_dataset_doc.',
    'Otherwise mark codes inferred and say please check.',
    'Never mark a protected trait as actionable.',
    'Treat sex, gender, age, race, ethnicity, religion, marital status, nationality, foreign status, disability, language, and postcode as protected or possible proxy.',
    'Do not invent a count, rate, or other statistic.',
  ].join(' '),
  target: [
    'Choose the outcome column and the positive class.',
    'Return the top 3 candidate columns and any columns that look like model scores or decisions.',
    'problem_type is binary, multiclass, or continuous.',
    'If the target is not binary, propose a binarisation in binarise_note.',
    'Do not invent a count or rate.',
  ].join(' '),
  planner: [
    'Propose 6 to 15 testable hypotheses from the confirmed columns.',
    'Map each one to a test family: gameability, invariance, group_fairness, calibration, proxy, or data_checks.',
    'Use only the columns you are given. Do not include a digit in the statement or why.',
    'Never mark a protected column as something a person should change.',
  ].join(' '),
  critic: [
    'Review the hypotheses. Remove untestable and duplicate ones.',
    'Every protected column must keep at least one invariance test and one group_fairness test.',
    'Do not add a digit to any statement.',
  ].join(' '),
  recipe: [
    'Propose realistic multi-field changes over actionable columns, inside the confirmed ranges.',
    'Name the columns only. Do not invent a number or a score. The engine will score the recipes.',
  ].join(' '),
  reporter: [
    'Write one sentence per section using only the placeholder names you are given, written as {{name}}.',
    'Do not type a digit. Do not invent a statistic.',
  ].join(' '),
};
