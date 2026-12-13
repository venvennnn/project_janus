'use client';

import { useState } from 'react';
import { Logo } from './marks';
import { useCompact } from './use-compact';

const links = [
  ['how', 'How it works'],
  ['proof', 'Crash tests'],
  ['areas', 'Areas'],
  ['who', "Who it's for"],
  ['team', 'Team'],
];

export function Navigation() {
  const [open, setOpen] = useState(false);
  const compact = useCompact();
  const close = () => setOpen(false);
  const href = (id: string) => `#${compact ? `m-${id}` : id}`;

  return <nav className="top" aria-label="Main">
    <div className="wrap">
      <Logo href="#intro" />
      <div id="navigation" className={open ? 'links open' : 'links'} onKeyDown={(event) => { if (event.key === 'Escape') close(); }}>
        {links.map(([id, label]) => <a href={href(id)} key={id} onClick={close}>{label}</a>)}
        <a href="/app" onClick={close}>Crash-test your own data</a>
      </div>
      <button type="button" className="nav-toggle" aria-expanded={open} aria-controls="navigation" onClick={() => setOpen(!open)}>
        {open ? 'Close' : 'Menu'}
      </button>
      <a className="btn w nav-cta" href={href('start')} onClick={close}>Request a crash test</a>
    </div>
  </nav>;
}
