import { z } from 'zod';
import { choices } from '../../../content/request';

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  area: z.enum(choices).optional(),
});

const windowMs = 15 * 60 * 1000;
const limit = 5;
const requests = new Map<string, { count: number; until: number }>();
let sweepAfter = 0;

export async function POST(request: Request) {
  const now = Date.now();
  if (now >= sweepAfter) {
    for (const [key, entry] of requests) if (entry.until <= now) requests.delete(key);
    sweepAfter = now + windowMs;
  }
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const previous = requests.get(ip);
  const entry = previous && previous.until > now ? previous : { count: 0, until: now + windowMs };
  if (entry.count >= limit) {
    return Response.json({ error: 'Too many requests. Please try again in a few minutes.' }, {
      status: 429,
      headers: { 'Retry-After': String(Math.ceil((entry.until - now) / 1000)) },
    });
  }
  if (!requests.has(ip) && requests.size >= 10_000) {
    return Response.json({ error: 'Please try again in a few minutes.' }, { status: 503 });
  }
  entry.count += 1;
  requests.set(ip, entry);

  const body = requestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: 'Enter a valid email and choose an available area.' }, { status: 400 });

  const webhook = process.env.REQUEST_WEBHOOK_URL;
  if (webhook) {
    try {
      const result = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body.data),
        signal: AbortSignal.timeout(5000),
      });
      if (!result.ok) throw new Error('Webhook rejected request');
    } catch {
      console.error('Crash test request delivery failed.');
      return Response.json({ error: 'Could not send your request. Please try again.' }, { status: 502 });
    }
  } else {
    console.info('Crash test request', body.data);
  }
  return Response.json({ ok: true });
}
