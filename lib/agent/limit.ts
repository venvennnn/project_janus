const windowMs = 15 * 60 * 1000;
const maxCalls = 30;
const maxTokens = 80_000;
const buckets = new Map<string, { count: number; tokens: number; until: number }>();

export function takeSlot(ip: string, tokens = 0): { ok: true } | { ok: false; retry: number } {
  const now = Date.now();
  const previous = buckets.get(ip);
  const entry = previous && previous.until > now ? previous : { count: 0, tokens: 0, until: now + windowMs };
  if (entry.count >= maxCalls || entry.tokens >= maxTokens) {
    return { ok: false, retry: Math.ceil((entry.until - now) / 1000) };
  }
  entry.count += 1;
  entry.tokens += tokens;
  buckets.set(ip, entry);
  return { ok: true };
}

export function addTokens(ip: string, tokens: number) {
  const entry = buckets.get(ip);
  if (entry) entry.tokens += tokens;
}

export function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}
