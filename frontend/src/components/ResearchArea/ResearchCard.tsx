import React from 'react';
import { motion } from 'motion/react';
import { ResearchArea } from '../../types/research';
import { useSpotlight } from '../ui';

interface ResearchCardProps {
  research: ResearchArea;
  index: number;
  onSelect?: (research: ResearchArea) => void;
}

export const ResearchCard: React.FC<ResearchCardProps> = ({ research, index }) => {
  const keywords = research.description
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const spot = useSpotlight<HTMLDivElement>();

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: index * 0.07 }}
      ref={spot.ref}
      onPointerMove={spot.onPointerMove}
      className="spotlight group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_22px_45px_-30px_rgba(15,23,42,0.6)] dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="relative h-40 w-full overflow-hidden bg-slate-900">
        {research.imageUrl ? (
          <img
            src={research.imageUrl}
            alt={research.title}
            loading="lazy"
            decoding="async"
            style={research.imagePosition ? { objectPosition: research.imagePosition } : undefined}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.08]"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-slate-700 to-slate-900" aria-hidden="true" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent" />
        <span className="index-badge absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-black tabular-nums text-slate-700">
          {String(index + 1).padStart(2, '0')}
        </span>
        <h3 className="absolute inset-x-2.5 bottom-2 text-sm font-bold leading-snug text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)]">
          {research.title}
        </h3>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 px-3.5 py-3.5">
        <div className="flex flex-wrap gap-1.5">
          {keywords.map((keyword) => (
            <span key={keyword} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition group-hover:bg-brand/10 group-hover:text-brand-strong dark:bg-slate-800 dark:text-slate-300">
              {keyword}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default ResearchCard;
