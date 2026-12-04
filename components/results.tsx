'use client';

import { useEffect, useRef, useState } from 'react';
import { firstCrashTest as result, runLabel } from '../content/results';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function useOnView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.15 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, visible };
}

function useProgress(active: boolean, delay = 0) {
  const [progress, setProgress] = useState(1);
  useEffect(() => {
    if (!active) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) return;
    let frame: number;
    const start = performance.now() + delay;
    function tick(time: number) {
      if (motion.matches) {
        setProgress(1);
        return;
      }
      const position = Math.max(0, Math.min(1, (time - start) / 1200));
      setProgress(position);
      if (position < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, delay]);
  return progress;
}

export function Figure({ value, suffix, digits = 0, animate = false, large = false }: {
  value: number; suffix: string; digits?: number; animate?: boolean; large?: boolean;
}) {
  const { ref, visible } = useOnView<HTMLSpanElement>();
  const progress = useProgress(animate && visible, 680);
  return <span ref={ref} tabIndex={0} className={`figure ${large ? 'figure-large' : ''}`} aria-live="off">
    <span className="sr-only">{value.toFixed(digits)}{suffix} · run · {runLabel}</span>
    <span aria-hidden="true">{(value * progress).toFixed(digits)}{suffix}</span>
    <span aria-hidden="true" className="run-tooltip">run · {runLabel}</span>
  </span>;
}

export function EngineExample() {
  const { ref, visible } = useOnView<HTMLDivElement>();
  const progress = useProgress(visible);
  const example = result.example;
  const lines = [
    { name: 'Savings', range: example.savings, format: (value: number) => money.format(value), color: 'amber' },
    { name: 'Card used', range: example.cardUsedPct, format: (value: number) => `${Math.round(value)}%`, color: 'amber' },
    { name: 'Risk score', range: example.riskScore, format: (value: number) => value.toFixed(3), color: 'teal' },
  ];
  return <div ref={ref} className="engine mono" aria-live="off">
    {lines.map(({ name, range: [before, after], format, color }) => <div key={name}>
      <span>{name}</span><span>{format(before)} → <b className={color}><span className="sr-only">{format(after)}</span><span aria-hidden="true">{format(before + (after - before) * progress)}</span></b></span>
    </div>)}
    <p className="pink-deep">Cost to fake {money.format(example.costToFake)} · {example.days} days</p>
    <strong className={progress === 1 ? 'pink-deep' : 'outcome-pending'}>→ {example.outcome}</strong>
  </div>;
}

const cellOrder = (() => {
  let seed = Number(result.run.seed);
  const order = Array.from({ length: result.sampledRejections }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const pick = seed % (index + 1);
    [order[index], order[pick]] = [order[pick], order[index]];
  }
  return order;
})();

const changed = Math.round(result.sampledRejections * result.gameablePct / 100);

export function RejectionGrid() {
  const { ref, visible } = useOnView<HTMLDivElement>();
  return <div ref={ref} className={`rejection-grid ${visible ? 'in-view' : ''}`} role="img" aria-label={`${changed} of ${result.sampledRejections} sampled rejections could be faked into a yes · ${runLabel}`}>
    {cellOrder.map((rank, index) => <span key={index} className={rank < changed ? 'changed' : ''} style={rank < changed ? { '--delay': `${rank * 1900 / changed}ms` } as React.CSSProperties : undefined} />)}
  </div>;
}

export function DecisionBars() {
  const { ref, visible } = useOnView<HTMLDivElement>();
  return <div ref={ref} className={`decision-bars ${visible ? 'in-view' : ''}`}>
    {(['approved', 'defaulted'] as const).map((group) => <div key={group} className="bar-group">
      <p className="mono">{group.toUpperCase()}</p>
      {(['cash', 'other'] as const).map((kind) => <div key={kind} className="bar-row">
        <span>{kind === 'cash' ? 'Paid in cash' : 'Other applicants'}</span>
        <span className="bar-track" aria-hidden="true"><span className={`bar-fill ${group}-${kind}`} style={{ width: `${result[group][kind]}%` }} /></span>
        <span className="mono">{result[group][kind].toFixed(1)}%</span>
      </div>)}
    </div>)}
  </div>;
}
