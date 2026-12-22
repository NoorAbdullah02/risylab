import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Handshake } from 'lucide-react';
import { Container, SectionHeading, Aurora } from '../ui';
import CollaborationCard from './CollaborationCard';
import { partnersData } from '../../data/partners';
import Button from '../Common/Button';

interface CollaborationProps {
  onOpenVolunteerModal?: () => void;
}

export const Collaboration: React.FC<CollaborationProps> = ({ onOpenVolunteerModal }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);

  // Auto-advance the partner strip on small screens, so it moves on its own.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const track = trackRef.current;
    if (!track) return;
    // Only animate on mobile, where the strip scrolls.
    if (!window.matchMedia('(max-width: 767px)').matches) return;

    const step = () => {
      const el = trackRef.current;
      if (!el || pausedRef.current) return;
      const item = el.children[0] as HTMLElement | undefined;
      const distance = item ? item.getBoundingClientRect().width + 8 : el.clientWidth * 0.33;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: distance, behavior: 'smooth' });
      }
    };
    const id = window.setInterval(step, 2600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section id="collaboration" className="relative scroll-mt-20 overflow-hidden border-t border-slate-200 bg-slate-50/80 py-16 sm:py-24 dark:border-slate-800 dark:bg-slate-900/40">
      <Aurora colors={['rgba(201,154,63,0.18)', 'rgba(59,110,168,0.16)']} />
      <Container className="relative">
        <SectionHeading
          kicker="Together"
          title="Collaboration"
          subtitle="Universities and industry partners who share their labs, data and people with our members."
        />


        {/* Phones and small tablets: swipeable slider. Computers (md and up): 6-column grid. */}
        <div
          ref={trackRef}
          onMouseEnter={() => { pausedRef.current = true; }}
          onMouseLeave={() => { pausedRef.current = false; }}
          onTouchStart={() => { pausedRef.current = true; }}
          onTouchEnd={() => { pausedRef.current = false; }}
          className="flex md:grid md:grid-cols-7 gap-2 md:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-px-4 md:scroll-px-0 -mx-4 px-4 md:mx-0 md:px-0 pb-3 md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {partnersData.map((partner, idx) => (
            <CollaborationCard key={partner.id} partner={partner} index={idx} />
          ))}
        </div>
        <p className="md:hidden mt-1 text-center text-xs text-slate-600 dark:text-slate-400">It moves on its own. Swipe to pause.</p>

        <div className="flex justify-center mt-8 md:mt-10">
          <Button
            variant="primary"
            size="md"
            icon={<Handshake className="w-5 h-5" />}
            iconPosition="left"
            onClick={() =>
              window.open(
                'https://docs.google.com/forms/d/e/1FAIpQLSfcdaC-Eknm0eMO61_WwyOcX99y5sXQYiD4_Y3GOfbxSEksVQ/viewform?usp=sharing&ouid=10279378077306022104',
                '_blank',
                'noopener,noreferrer'
              )
            }
          >
            Collaborate With Us
          </Button>
        </div>

      </Container>
    </section>
  );
};

export default Collaboration;
