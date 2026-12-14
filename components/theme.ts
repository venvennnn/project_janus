export type ThemeName = 'dark' | 'light';

export type Palette = {
  bg: string;
  bgStory: string;
  sky: string;
  surface: string;
  surfaceC: string;
  surfaceD: string;
  surfaceG: string;
  text: string;
  text2: string;
  text3: string;
  mute: string;
  dim: string;
  quiet: string;
  faint: string;
  pink: string;
  teal: string;
  blue: string;
  amber: string;
  ink: string;
  line: string;
  lineB: string;
  lineC: string;
  line2: string;
  line3: string;
  cell: string;
  cellLine: string;
  well: string;
  pinkRgb: string;
  tealRgb: string;
  blueRgb: string;
  amberRgb: string;
  overlayRgb: string;
  muteRgb: string;
  quietRgb: string;
  surfaceRgb: string;
  plateRgb: string;
  particleRgb: string;
};

const KEYS: [keyof Palette, string][] = [
  ['bg', '--bg'],
  ['bgStory', '--bg-story'],
  ['sky', '--sky'],
  ['surface', '--surface'],
  ['surfaceC', '--surface-c'],
  ['surfaceD', '--surface-d'],
  ['surfaceG', '--surface-g'],
  ['text', '--text'],
  ['text2', '--text-2'],
  ['text3', '--text-3'],
  ['mute', '--mute'],
  ['dim', '--dim'],
  ['quiet', '--quiet'],
  ['faint', '--faint'],
  ['pink', '--pink'],
  ['teal', '--teal'],
  ['blue', '--blue'],
  ['amber', '--amber'],
  ['ink', '--ink'],
  ['line', '--line'],
  ['lineB', '--line-b'],
  ['lineC', '--line-c'],
  ['line2', '--line-2'],
  ['line3', '--line-3'],
  ['cell', '--cell'],
  ['cellLine', '--cell-line'],
  ['well', '--well'],
  ['pinkRgb', '--pink-rgb'],
  ['tealRgb', '--teal-rgb'],
  ['blueRgb', '--blue-rgb'],
  ['amberRgb', '--amber-rgb'],
  ['overlayRgb', '--overlay-rgb'],
  ['muteRgb', '--mute-rgb'],
  ['quietRgb', '--quiet-rgb'],
  ['surfaceRgb', '--surface-rgb'],
  ['plateRgb', '--plate-rgb'],
  ['particleRgb', '--particle-rgb'],
];

let cache: Palette | null = null;

export function refreshPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim();
  const next = {} as Palette;
  KEYS.forEach(([key, token]) => {
    next[key] = read(token);
  });
  cache = next;
  return next;
}

export function palette(): Palette {
  return cache ?? refreshPalette();
}

export function readStoredTheme(): ThemeName | null {
  try {
    const stored = localStorage.getItem('janus-theme');
    return stored === 'light' || stored === 'dark' ? stored : null;
  } catch {
    return null;
  }
}

export function systemTheme(): ThemeName {
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function applyTheme(theme: ThemeName, persist: boolean) {
  document.documentElement.setAttribute('data-theme', theme);
  if (persist) {
    try {
      localStorage.setItem('janus-theme', theme);
    } catch {
      /* storage can be blocked; the attribute still switches the page */
    }
  }
  refreshPalette();
  const redraw = (window as Window & { __janusRedraw?: () => void }).__janusRedraw;
  redraw?.();
}

export function themeToggleScript() {
  return `(function(){try{var t=localStorage.getItem('janus-theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;
}
