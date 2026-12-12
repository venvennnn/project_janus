import { ImageResponse } from 'next/og';
import { firstCrashTest as result, runLabel } from '../content/results';

export const alt = 'Janus — Screen your AI before it screens people';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 80, backgroundColor: '#050608', color: '#ffffff' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, fontWeight: 700 }}>
        <div style={{ display: 'flex', position: 'relative', width: 52, height: 34 }}>
          <div style={{ position: 'absolute', width: 34, height: 34, borderRadius: 34, backgroundColor: '#2DD4BF' }} />
          <div style={{ position: 'absolute', left: 18, width: 34, height: 34, borderRadius: 34, backgroundColor: '#FF4F93' }} />
        </div>Janus
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 34, fontSize: 78, fontWeight: 400, lineHeight: 1.02, letterSpacing: -3 }}>
        <span>Screen your AI before it</span><span style={{ color: '#FF4F93' }}>screens people.</span>
      </div>
      <div style={{ display: 'flex', marginTop: 42, fontFamily: 'monospace', fontSize: 23, color: '#9AA3B5' }}>{result.gameablePct}% gameable · {result.approvalRatio}× fewer approvals · synthetic loan portfolio</div>
      <div style={{ display: 'flex', marginTop: 10, fontFamily: 'monospace', fontSize: 16, color: '#6B7385' }}>{result.portfolio} · {runLabel}</div>
    </div>, size,
  );
}
