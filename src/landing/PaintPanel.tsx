/**
 * The painted amber field behind the hero product: soft bands of highlighter colour,
 * pulled into brush strokes by an SVG turbulence displacement. Static, original to
 * this site, and the same under reduced motion. Colours come from the theme tokens.
 */
export function PaintPanel() {
  return (
    <svg className="paint" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="paint-base" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--paint-1)" }} />
          <stop offset="0.45" style={{ stopColor: "var(--paint-2)" }} />
          <stop offset="0.75" style={{ stopColor: "var(--paint-3)" }} />
          <stop offset="1" style={{ stopColor: "var(--paint-1)" }} />
        </linearGradient>
        <filter id="paint-brush" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.0018 0.03" numOctaves="3" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="150" xChannelSelector="R" yChannelSelector="G" result="moved" />
          <feGaussianBlur in="moved" stdDeviation="2.5" />
        </filter>
      </defs>
      <rect width="1200" height="760" style={{ fill: "url(#paint-base)" }} />
      <g filter="url(#paint-brush)" transform="rotate(-8 600 380)">
        <rect x="-300" y="-60" width="1800" height="80" style={{ fill: "var(--paint-3)" }} opacity="0.55" />
        <rect x="-300" y="60" width="1800" height="60" style={{ fill: "var(--paint-5)" }} opacity="0.8" />
        <rect x="-300" y="160" width="1800" height="120" style={{ fill: "var(--paint-2)" }} opacity="0.7" />
        <rect x="-300" y="310" width="1800" height="50" style={{ fill: "var(--paint-5)" }} opacity="0.75" />
        <rect x="-300" y="400" width="1800" height="140" style={{ fill: "var(--paint-4)" }} opacity="0.4" />
        <rect x="-300" y="570" width="1800" height="60" style={{ fill: "var(--paint-5)" }} opacity="0.7" />
        <rect x="-300" y="660" width="1800" height="130" style={{ fill: "var(--paint-3)" }} opacity="0.5" />
      </g>
    </svg>
  );
}
