export function Logo({ href }: { href?: string }) {
  const content = <><i aria-hidden="true" />Janus</>;
  if (!href) return <span className="logo">{content}</span>;
  return <a className="logo" href={href}>{content}</a>;
}

export function FlagMY() {
  return <svg className="flag" role="img" aria-label="Malaysia" width="30" height="15" viewBox="0 0 112 56">
    {Array.from({ length: 14 }, (_, index) => <rect key={index} y={index * 4} width="112" height="4" fill={index % 2 ? '#fff' : '#CC0001'} />)}
    <rect width="56" height="32" fill="#010066" />
    <circle cx="22" cy="16" r="12" fill="#FFCC00" />
    <circle cx="26" cy="16" r="10.2" fill="#010066" />
    <polygon points="46.0,6.0 46.9,11.9 50.3,7.0 48.6,12.7 53.8,9.8 49.8,14.2 55.7,13.8 50.2,16.0 55.7,18.2 49.8,17.8 53.8,22.2 48.6,19.3 50.3,25.0 46.9,20.1 46.0,26.0 45.1,20.1 41.7,25.0 43.4,19.3 38.2,22.2 42.2,17.8 36.3,18.2 41.8,16.0 36.3,13.8 42.2,14.2 38.2,9.8 43.4,12.7 41.7,7.0 45.1,11.9" fill="#FFCC00" />
  </svg>;
}

export function FlagIN() {
  return <svg className="flag" role="img" aria-label="India" width="23" height="15" viewBox="0 0 63 42">
    <rect width="63" height="14" fill="#FF9933" />
    <rect y="14" width="63" height="14" fill="#fff" />
    <rect y="28" width="63" height="14" fill="#138808" />
    <g transform="translate(31.5,21)" stroke="#000080" strokeWidth="0.5">
      <circle r="6" fill="none" />
      {Array.from({ length: 24 }, (_, index) => {
        const angle = (index / 24) * Math.PI * 2;
        return <line key={index} x1="0" y1="0" x2={Math.cos(angle) * 6} y2={Math.sin(angle) * 6} />;
      })}
    </g>
  </svg>;
}
