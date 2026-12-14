import { AgentError, completeTask } from '../../../../lib/agent/openai';
import { guardPayload, trimProfile } from '../../../../lib/agent/guard';
import { addTokens, clientIp, takeSlot } from '../../../../lib/agent/limit';
import { TASKS, enforceRoleRules, type TaskName } from '../../../../lib/agent/schemas';

export async function POST(request: Request, context: { params: Promise<{ task: string }> }) {
  const { task } = await context.params;
  if (!TASKS.includes(task as TaskName)) {
    return Response.json({ detail: 'Unknown agent task.' }, { status: 404 });
  }
  const ip = clientIp(request);
  const slot = takeSlot(ip);
  if (slot.ok === false) {
    return Response.json({ detail: 'Too many agent requests. Please try again shortly.' }, {
      status: 429,
      headers: { 'retry-after': String(slot.retry) },
    });
  }
  const raw = await request.text();
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ detail: 'The agent payload must be JSON.' }, { status: 400 });
  }
  const guarded = guardPayload(body);
  if (guarded.ok === false) return Response.json({ detail: guarded.error }, { status: 400 });
  const payload = trimProfile(guarded.payload);
  try {
    const result = await completeTask(task as TaskName, payload);
    addTokens(ip, result.usage.input_tokens + result.usage.output_tokens);
    let data = result.data;
    if (task === 'schema' && data && typeof data === 'object' && Array.isArray((data as { columns?: unknown }).columns)) {
      const draft = data as { columns: Array<{ name: string; role: string }>; summary: string };
      data = { ...draft, columns: enforceRoleRules(draft.columns) };
    }
    console.info(JSON.stringify({
      task,
      model: result.model,
      input_tokens: result.usage.input_tokens,
      output_tokens: result.usage.output_tokens,
      latency_ms: result.usage.latency_ms,
      cached: result.usage.cached,
    }));
    return Response.json({
      task,
      model: result.model,
      usage: result.usage,
      data,
    });
  } catch (error) {
    const status = error instanceof AgentError ? error.status : 502;
    const detail = error instanceof Error ? error.message : 'The agent failed.';
    console.info(JSON.stringify({ task, error: detail }));
    return Response.json({ detail }, { status });
  }
}
