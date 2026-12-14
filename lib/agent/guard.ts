/** Rejects payloads that could carry raw rows. The agent only sees a profile. */

const FORBIDDEN = new Set([
  'rows',
  'row',
  'preview',
  'frame',
  'records',
  'csv',
  'file',
  'raw',
  'table',
]);

const MAX_BYTES = 48_000;
const MAX_COLUMNS = 80;
const MAX_EXAMPLES = 5;
const MAX_TOP = 10;
const MAX_STRING = 240;

export type GuardResult = { ok: true; payload: Record<string, unknown> } | { ok: false; error: string };

export function guardPayload(body: unknown): GuardResult {
  const encoded = JSON.stringify(body ?? null);
  if (encoded.length > MAX_BYTES) return { ok: false, error: 'The agent payload is too large.' };
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'The agent payload must be an object.' };
  }
  const record = body as Record<string, unknown>;
  const walked = walk(record, 0);
  if (!walked.ok) return walked;
  if (Array.isArray(record.columns) && record.columns.length > MAX_COLUMNS) {
    return { ok: false, error: 'Too many columns for one agent call.' };
  }
  return { ok: true, payload: record };
}

function walk(value: unknown, depth: number): GuardResult {
  if (depth > 6) return { ok: false, error: 'The agent payload is nested too deeply.' };
  if (typeof value === 'string') {
    if (value.length > MAX_STRING) return { ok: false, error: 'A field in the agent payload is too long to be a summary.' };
    if (value.split(',').length > 8) return { ok: false, error: 'The agent payload looks like a raw row.' };
    return { ok: true, payload: {} };
  }
  if (typeof value === 'number' || typeof value === 'boolean' || value == null) return { ok: true, payload: {} };
  if (Array.isArray(value)) {
    if (value.length > MAX_COLUMNS) return { ok: false, error: 'A list in the agent payload is too long.' };
    if (value.length > 12 && value.every((item) => item && typeof item === 'object' && !Array.isArray(item))) {
      const wide = value.some((item) => Object.keys(item as object).length > 8);
      if (wide) return { ok: false, error: 'The agent payload looks like a table of rows.' };
    }
    for (const item of value) {
      const next = walk(item, depth + 1);
      if (!next.ok) return next;
    }
    return { ok: true, payload: {} };
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value as object);
    if (keys.length > 16) return { ok: false, error: 'The agent payload looks like a raw row.' };
    for (const key of keys) {
      if (FORBIDDEN.has(key)) return { ok: false, error: 'Raw rows are not sent to the agent.' };
      const next = walk((value as Record<string, unknown>)[key], depth + 1);
      if (!next.ok) return next;
    }
    return { ok: true, payload: {} };
  }
  return { ok: false, error: 'The agent payload has an unsupported value.' };
}

export function trimProfile(payload: Record<string, unknown>): Record<string, unknown> {
  const columns = Array.isArray(payload.columns) ? payload.columns : [];
  return {
    file_name: typeof payload.file_name === 'string' ? payload.file_name.slice(0, 180) : '',
    columns: columns.slice(0, MAX_COLUMNS).map((column) => trimColumn(column)),
    model: payload.model && typeof payload.model === 'object' ? payload.model : undefined,
    hypotheses: Array.isArray(payload.hypotheses) ? payload.hypotheses.slice(0, 20) : undefined,
    placeholders: Array.isArray(payload.placeholders) ? payload.placeholders.slice(0, 40) : undefined,
  };
}

function trimColumn(column: unknown): Record<string, unknown> {
  const item = column && typeof column === 'object' ? (column as Record<string, unknown>) : {};
  const top = Array.isArray(item.top) ? item.top.slice(0, MAX_TOP) : [];
  const examples = Array.isArray(item.examples) ? item.examples.slice(0, MAX_EXAMPLES) : [];
  return {
    name: item.name,
    type: item.type,
    missing_rate: item.missing_rate,
    n_unique: item.n_unique,
    stats: item.stats && typeof item.stats === 'object' ? item.stats : {},
    top,
    examples,
    role: item.role,
    description: typeof item.description === 'string' ? item.description.slice(0, MAX_STRING) : undefined,
    direction: item.direction,
    effort: item.effort,
    range_low: item.range_low,
    range_high: item.range_high,
  };
}

export function strayDigits(template: string): boolean {
  const blanked = template.replace(/\{\{\s*[a-zA-Z0-9_.]+\s*\}\}/g, '');
  return /\d/.test(blanked);
}
