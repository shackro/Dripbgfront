import { useId } from 'react';

const sizes = {
  small: {
    wrapper: 'gap-0',
    drip: 'text-[22px] leading-none',
    burgers: 'text-[7px] tracking-[0.32em]',
    graphic: '-mt-1 h-auto',
    width: 'w-[72px]',
  },
  large: {
    wrapper: 'gap-0',
    drip: 'text-6xl leading-none sm:text-7xl md:text-8xl',
    burgers: 'text-xs tracking-[0.42em] sm:text-sm',
    graphic: '-mt-2 h-auto',
    width: 'w-48 sm:w-56',
  },
  footer: {
    wrapper: 'gap-0',
    drip: 'text-4xl leading-none sm:text-5xl',
    burgers: 'text-[9px] tracking-[0.42em]',
    graphic: '-mt-1 h-auto',
    width: 'w-36 sm:w-40',
  },
};

export default function DripBrandLogo({ size = 'small', className = '' }) {
  const gradientId = `drip-cheese-${useId().replace(/:/g, '')}`;
  const styles = sizes[size] || sizes.small;
  const isHero = size === 'large' || size === 'footer';
  const drips = [
    { center: 60, delay: 0.4, scale: 0.78 },
    { center: 112, delay: 3.2, scale: 0.94 },
    { center: 204, delay: 5.7, scale: 0.72 },
  ];
  const compactDrip = 'M -8 4 C -7 8 -6 11 -5 13 C -4 15 -2 15 -1 15 C -1 16 -1 16 0 16 C 1 16 1 15 1 15 C 3 15 5 12 6 10 C 7 8 8 6 8 4 C 3 6 -3 6 -8 4 Z';

  return (
    <span
      className={`drip-brand-logo ${isHero ? 'drip-brand-logo--hero' : 'drip-brand-logo--navbar'} ${size === 'footer' ? 'drip-brand-logo--footer' : ''} ${styles.wrapper} ${styles.width} ${className}`}
      aria-label="Drip Burgers"
    >
      <span className={`drip-brand-logo__word-stage ${isHero ? 'drip-brand-logo__word-stage--hero' : ''}`}>
        <span className="drip-brand-logo__word-anchor">
          <span className={`drip-brand-logo__word ${styles.drip}`}>DRIP</span>
          <svg
            aria-hidden="true"
            viewBox={isHero ? '0 0 260 100' : '0 0 260 54'}
            className={`drip-brand-logo__graphic ${styles.graphic} ${isHero ? 'drip-brand-logo__graphic--hero' : ''}`}
            fill="none"
            role="presentation"
          >
            <defs>
              <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <filter id={`${gradientId}-goo`} x="-40%" y="-15%" width="180%" height="160%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="1.25" result="softened" />
                <feColorMatrix
                  in="softened"
                  type="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
                  result="merged"
                />
              </filter>
            </defs>
            <g filter={isHero ? `url(#${gradientId}-goo)` : undefined}>
              <path
                fill={`url(#${gradientId})`}
                d="M20 2 C32 2 38 0 49 2 C61 4 67 4 78 2 C90 0 98 3 109 2 C121 1 129 0 140 2 C152 4 161 5 173 2 C185 0 194 2 205 2 C218 3 229 1 240 2 L240 5 C232 6 226 7 218 5 C210 3 207 11 200 13 C193 15 189 8 182 7 C174 6 169 9 163 11 C156 13 151 15 145 13 C139 11 137 6 130 6 C122 6 118 10 110 10 C102 10 98 6 91 5 C82 4 78 10 70 10 C62 10 59 6 52 6 C43 6 39 9 32 7 C26 6 23 5 20 6 Z"
              />
              {drips.map(({ center, delay, scale }) => (
                <g key={center} transform={`translate(${center} 0) scale(${scale} 1)`}>
                  <path
                    className={isHero ? 'drip-brand-logo__stream' : undefined}
                    d={compactDrip}
                    fill={`url(#${gradientId})`}
                    style={isHero ? { animationDelay: `${delay}s` } : undefined}
                  />
                  {isHero && (
                    <g
                      className="drip-brand-logo__bead"
                      style={{ animationDelay: `${delay}s` }}
                    >
                      <circle cx="0" cy="82" r="4" fill={`url(#${gradientId})`} />
                      <ellipse cx="-1" cy="80.5" rx="1" ry="1.6" fill="#FFFBEB" opacity="0.9" />
                    </g>
                  )}
                </g>
              ))}
            </g>
            {isHero && drips.map(({ center, delay, scale }) => (
              <path
                key={`shine-${center}`}
                className="drip-brand-logo__shine"
                d="M -3 8 C -2 10 -1 11 0 11"
                transform={`translate(${center} 0) scale(${scale} 1)`}
                style={{ animationDelay: `${delay}s` }}
                fill="none"
                stroke="#FFFBEB"
                strokeLinecap="round"
                strokeWidth="1.1"
              />
            ))}
            <path
              d="M45 5c2 1 4 1 6 0M130 5c2 1 4 1 6 0M214 4c1 1 3 1 4 0"
              stroke="#FEF08A"
              strokeLinecap="round"
              strokeWidth="1.6"
              opacity="0.65"
            />
          </svg>
        </span>
      </span>
      <span className={`drip-brand-logo__subtitle ${styles.burgers}`}>BURGERS</span>
    </span>
  );
}
