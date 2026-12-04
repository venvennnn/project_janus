'use client';

import { useState } from 'react';
import { Logo } from './marks';

export function Navigation() {
  const [open, setOpen] = useState(false);
  return <header className="site-header">
    <div className="container nav">
      <Logo />
      <button type="button" className="menu button outline" aria-expanded={open} aria-controls="navigation" onClick={() => setOpen(!open)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={open ? 'm5 5 14 14M19 5 5 19' : 'M3 6h18M3 12h18M3 18h18'}/></svg>
        Menu
      </button>
      <nav id="navigation" aria-label="Main navigation" className={open ? 'nav-links open' : 'nav-links'} onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}>
        <a href="#how" onClick={() => setOpen(false)}>How it works</a>
        <a href="#crash" onClick={() => setOpen(false)}>First crash test</a>
        <a href="#areas" onClick={() => setOpen(false)}>Areas</a>
        <a href="#team" onClick={() => setOpen(false)}>Team</a>
        <a className="button dark-button" href="#start" onClick={() => setOpen(false)}>Request a crash test</a>
      </nav>
    </div>
  </header>;
}
