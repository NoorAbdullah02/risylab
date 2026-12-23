import React, { useEffect, useRef } from 'react';

/**
 * A slowly turning lattice of linked points with two orbits: the hero's "research globe".
 * Three.js is loaded only on wide screens that allow motion, so phones never download it.
 */
export const HeroScene: React.FC<{ className?: string }> = ({ className = '' }) => {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = host.current;
    if (!node || !window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches) return;
    let cancelled = false;
    let dispose = () => {};

    import('../lib/heroGlobe')
      .then(({ mountGlobe }) => { if (!cancelled) dispose = mountGlobe(node); })
      .catch(() => { /* no WebGL or the chunk failed: the photo alone is a fine hero */ });

    return () => { cancelled = true; dispose(); };
  }, []);

  return <div ref={host} aria-hidden="true" className={`pointer-events-none ${className}`} />;
};

export default HeroScene;
