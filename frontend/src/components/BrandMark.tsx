import React from 'react';

/**
 * The RisyLab mark: a navy tile holding the pinched hourglass and brass node
 * the society has always used, redrawn as clean geometry with a measured brass
 * ring. One source of truth — the header, the footer and the generated app
 * icons are all rendered from this path set.
 *
 * `idle` leaves out the animated glow (used when rasterising to PNG).
 */
export const BrandMark: React.FC<{ size?: number; className?: string; idle?: boolean }> = ({ size = 40, className = '', idle = false }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      role="img"
      aria-label="RisyLab"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`${uid}-tile`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b5a88" />
          <stop offset="1" stopColor="#1a3a5e" />
        </linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dde7f2" />
        </linearGradient>
        <radialGradient id={`${uid}-node`} cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#f3d79b" />
          <stop offset="0.55" stopColor="#cf9c45" />
          <stop offset="1" stopColor="#a8761f" />
        </radialGradient>
        <radialGradient id={`${uid}-sheen`} cx="0.3" cy="0.16" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Navy tile with a soft sheen and a fine brass ring. */}
      <rect x="0" y="0" width="48" height="48" rx="12" fill={`url(#${uid}-tile)`} />
      <rect x="0" y="0" width="48" height="48" rx="12" fill={`url(#${uid}-sheen)`} />
      <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="9.5" fill="none" stroke="#c9973f" strokeOpacity="0.5" strokeWidth="1" />

      {/* The pinched hourglass: evidence narrowing to a point, then opening into action. */}
      <path d="M14 13 H34 L24.9 23.1 H23.1 Z" fill={`url(#${uid}-glass)`} />
      <path d="M23.1 24.9 H24.9 L34 35 H14 Z" fill={`url(#${uid}-glass)`} />

      {/* Brass node at the waist, with a quiet glow. */}
      {!idle && <circle cx="24" cy="24" r="5.4" fill="none" stroke="#e7c175" strokeOpacity="0.4" strokeWidth="1.1" className="brand-node-ring" />}
      <circle cx="24" cy="24" r="3.5" fill={`url(#${uid}-node)`} />
      <circle cx="22.9" cy="22.9" r="1" fill="#fff" fillOpacity="0.65" />
    </svg>
  );
};

export default BrandMark;
