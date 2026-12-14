'use client';

import { useEffect, useState } from 'react';
import { Logo } from './marks';
import { applyTheme, readStoredTheme, systemTheme, type ThemeName } from './theme';
import { useCompact } from './use-compact';

const links = [
  ['how', 'How it works'],
  ['proof', 'Crash tests'],
  ['areas', 'Areas'],
  ['who', "Who it's for"],
  ['team', 'Team'],
];

function SunIcon() {
  return <svg className="sun" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 2.5v2.2M12 19.3v2.2M4.8 4.8l1.6 1.6M17.6 17.6l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.8 19.2l1.6-1.6M17.6 6.4l1.6-1.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>;
}

function MoonIcon() {
  return <svg className="moon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export function Navigation() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeName>('dark');
  const compact = useCompact();
  const close = () => setOpen(false);
  const href = (id: string) => `#${compact ? `m-${id}` : id}`;

  useEffect(() => {
    const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    setTheme(current);
    const media = matchMedia('(prefers-color-scheme: light)');
    const onSystem = () => {
      if (readStoredTheme()) return;
      const next = systemTheme();
      applyTheme(next, false);
      setTheme(next);
    };
    media.addEventListener('change', onSystem);
    return () => media.removeEventListener('change', onSystem);
  }, []);

  const toggleTheme = () => {
    const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const next: ThemeName = current === 'light' ? 'dark' : 'light';
    applyTheme(next, true);
    setTheme(next);
  };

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
      <button type="button" className="theme-toggle" aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} onClick={toggleTheme}>
        <SunIcon />
        <MoonIcon />
      </button>
      <a className="btn w nav-cta" href={href('start')} onClick={close}>Request a crash test</a>
    </div>
  </nav>;
}
