'use client';

import { useCompact } from './use-compact';

export function CtaLinks() {
  const compact = useCompact();
  const href = (id: string) => `#${compact ? `m-${id}` : id}`;
  return <div className="cta" style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 34 }}>
    <a className="btn w" href={href('start')}>Crash-test your model →</a>
    <a className="btn o" href={href('how')} style={{ background: 'rgba(var(--story-rgb), .5)' }}>See how it works</a>
  </div>;
}
