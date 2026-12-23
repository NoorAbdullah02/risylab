import { useEffect, useRef } from 'react';

/**
 * Scroll-linked motion with GSAP, loaded after the page is up.
 * `[data-rise]` items tip up into place; `[data-drift]` moves against the scroll.
 */
export function useScrollFx<T extends HTMLElement>() {
  const root = useRef<T>(null);
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    let cancelled = false;
    let revert = () => {};
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled || !root.current) return;
      gsap.registerPlugin(ScrollTrigger);
      const context = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>('[data-rise]').forEach((group) => {
          // Content is visible by default; it only moves once it is about to be seen.
          gsap.fromTo(group.children,
            { y: 48, rotateX: -18, transformPerspective: 800 },
            { y: 0, rotateX: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, clearProps: 'transform', scrollTrigger: { trigger: group, start: 'top 88%', once: true } });
        });
        gsap.utils.toArray<HTMLElement>('[data-drift]').forEach((item) => {
          gsap.fromTo(item, { xPercent: 6 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: item, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
        });
      }, root.current);
      revert = () => context.revert();
    }).catch(() => { /* the page works without the motion */ });
    return () => { cancelled = true; revert(); };
  }, []);
  return root;
}
