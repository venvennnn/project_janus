export function Logo() {
  return <a href="/" className="logo" aria-label="Janus home"><span className="logo-mark" aria-hidden="true" />Janus</a>;
}

export function Check() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>;
}

export function Stamp({ pass = false, small = false }: { pass?: boolean; small?: boolean }) {
  return <span className={`stamp ${pass ? 'pass' : 'fail'} ${small ? 'stamp-small' : ''}`}>{pass && <Check />}{pass ? 'PASSED' : 'FAIL'}</span>;
}

export function FlagMY() {
  const star = Array.from({ length: 28 }, (_, index) => {
    const angle = index * Math.PI / 14;
    const radius = index % 2 ? 2.8 : 5.6;
    return `${18 + Math.cos(angle) * radius},${8 + Math.sin(angle) * radius}`;
  }).join(' ');
  return <svg className="flag" viewBox="0 0 32 16" role="img" aria-label="Malaysia">
    <path fill="#fff" d="M0 0h32v16H0z"/>
    {Array.from({ length: 7 }, (_, index) => <rect key={index} y={index * 16 / 7} width="32" height={8 / 7} fill="#CC0001" />)}
    <path fill="#010066" d="M0 0h24v64H0z" transform="scale(1 .1785714)"/>
    <circle cx="9" cy="6" r="4.7" fill="#FFCC00"/><circle cx="10.7" cy="5.6" r="4.2" fill="#010066"/>
    <polygon points={star} fill="#FFCC00" transform="translate(4.2 .25) scale(.72)" />
  </svg>;
}

export function FlagIN() {
  return <svg className="flag" viewBox="0 0 30 20" role="img" aria-label="India">
    <path fill="#FF9933" d="M0 0h30v20H0z"/><path fill="#fff" d="M0 6.667h30v6.666H0z"/><path fill="#138808" d="M0 13.333h30V20H0z"/>
    <g stroke="#000080" strokeWidth=".32">
      <circle cx="15" cy="10" r="2.85" fill="none"/>
      {Array.from({ length: 24 }, (_, index) => <path key={index} transform={`rotate(${index * 15} 15 10)`} d="M15 10v-2.85"/>)}
    </g>
  </svg>;
}
