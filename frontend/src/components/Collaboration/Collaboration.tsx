import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Handshake } from 'lucide-react';
import { Container } from '../ui';
import SectionTitle from '../Common/SectionTitle';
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
    <section id="collaboration" className="relative scroll-mt-20 overflow-hidden border-t border-slate-200 bg-slate-50/80 py-14 sm:py-16 dark:border-slate-800 dark:bg-slate-900/40">
      <Container>
        <div className="mx-auto mb-7 max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-strong">Together</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl md:text-4xl dark:text-white">
            Collaboration
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Universities and industry partners who share their labs, data and people with our members.
          </p>
        </div>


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
        <p className="md:hidden mt-1 text-center text-xs text-slate-500">It moves on its own. Swipe to pause.</p>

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
