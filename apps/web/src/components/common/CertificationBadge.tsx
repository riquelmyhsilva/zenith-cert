import React, { useState, useEffect } from 'react';

export type CertificationTier = 'fundamentals' | 'associate';

export interface CertificationBadgeProps {
  code: string;
  tier?: CertificationTier;
  size?: 'sm' | 'md' | 'hero';
  className?: string;
}

function inferTierFromCode(code: string): CertificationTier {
  const normalized = code.trim().toUpperCase();
  if (normalized.endsWith('-900') || normalized.endsWith('-901')) {
    return 'fundamentals';
  }
  return 'associate';
}

export const CertificationBadge: React.FC<CertificationBadgeProps> = ({
  code,
  tier,
  size = 'md',
  className = '',
}) => {
  const normalizedCode = code.trim().toLowerCase();
  const resolvedTier = tier ?? inferTierFromCode(code);
  const isAssociate = resolvedTier === 'associate';

  // Tries .svg -> .png -> flat vector SVG fallback
  const [stage, setStage] = useState<'svg' | 'png' | 'fallback'>('svg');

  useEffect(() => {
    setStage('svg');
  }, [normalizedCode]);

  const pixelSize = size === 'sm' ? 24 : size === 'hero' ? 96 : 48;
  const dimensionClass =
    className && /\b(w-|h-)/.test(className)
      ? ''
      : size === 'sm'
      ? 'w-6 h-6'
      : size === 'hero'
      ? 'w-20 h-20 sm:w-24 sm:h-24'
      : 'w-12 h-12';
  const accentVar = isAssociate ? 'var(--warning-text)' : 'var(--primary-text)';
  const outerStroke = size === 'hero' ? '1.15' : '1.5';
  const innerStroke = size === 'hero' ? '0.9' : '1.25';

  if (stage !== 'fallback') {
    const src = `/badges/${normalizedCode}.${stage}`;
    return (
      <img
        src={src}
        alt={`Emblema ${code.toUpperCase()}`}
        width={pixelSize}
        height={pixelSize}
        loading="lazy"
        decoding="async"
        onError={() => setStage((prev) => (prev === 'svg' ? 'png' : 'fallback'))}
        className={`${dimensionClass} object-contain shrink-0 select-none ${className}`}
      />
    );
  }

  // Flat minimalist SVG shield fallback (no shadows, no gradients)
  return (
    <svg
      viewBox="0 0 40 44"
      width={pixelSize}
      height={pixelSize}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`Emblema ${code.toUpperCase()}`}
      className={`${dimensionClass} shrink-0 select-none ${className}`}
    >
      <path
        d="M20 2L5 8.5V21C5 30.8 11.4 39.1 20 42C28.6 39.1 35 30.8 35 21V8.5L20 2Z"
        fill="var(--surface-subtle)"
        stroke="var(--outline-strong)"
        strokeWidth={outerStroke}
        strokeLinejoin="round"
      />
      <path
        d="M20 6L9 10.8V20.8C9 27.6 13.4 33.4 20 35.8C26.6 33.4 31 27.6 31 20.8V10.8L20 6Z"
        fill="none"
        stroke={accentVar}
        strokeWidth={innerStroke}
        strokeLinejoin="round"
      />
      {size !== 'sm' && (
        <text
          x="20"
          y="21.5"
          textAnchor="middle"
          fontFamily="'Spline Sans Mono', monospace"
          fontSize="7.2"
          fontWeight="700"
          fill="var(--text-primary)"
        >
          {code.toUpperCase()}
        </text>
      )}
      {isAssociate ? (
        <g fill={accentVar}>
          <circle cx="16.5" cy={size !== 'sm' ? '28.5' : '22'} r={size !== 'sm' ? '2' : '2.6'} />
          <circle cx="23.5" cy={size !== 'sm' ? '28.5' : '22'} r={size !== 'sm' ? '2' : '2.6'} />
        </g>
      ) : (
        <circle
          cx="20"
          cy={size !== 'sm' ? '28.5' : '22'}
          r={size !== 'sm' ? '2.2' : '2.8'}
          fill={accentVar}
        />
      )}
    </svg>
  );
};
