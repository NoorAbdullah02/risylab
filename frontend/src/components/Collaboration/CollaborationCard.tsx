import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Partner } from '../../types/partner';
import { useSpotlight } from '../ui';

interface CollaborationCardProps {
  partner: Partner;
  index: number;
}

export const CollaborationCard: React.FC<CollaborationCardProps> = ({ partner, index }) => {
  const [failed, setFailed] = useState(false);
  const initial = String(partner.name || '?').charAt(0).toUpperCase();
  const spot = useSpotlight<HTMLDivElement>();

  return (
    <motion.div
      ref={spot.ref}
      onPointerMove={spot.onPointerMove}
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      whileHover={{ scale: 1.02 }}
      className="spotlight shrink-0 w-[calc((100%-1rem)/3)] md:w-auto snap-start bg-white rounded-2xl p-1.5 md:p-3 border border-slate-100 shadow-sm hover:border-brand/30 hover:shadow-lg transition-all duration-300 flex flex-col items-center justify-center gap-2 text-center group cursor-pointer"
    >
      <div className="w-full h-20 shrink-0 flex items-center justify-center">
        {!failed && partner.logoUrl ? (
          <img
            src={partner.logoUrl}
            alt={partner.name}
            loading="eager"
            decoding="async"
            onError={() => setFailed(true)}
            className="w-full h-full object-contain opacity-85 saturate-[0.85] transition duration-500 group-hover:scale-105 group-hover:opacity-100 group-hover:saturate-100"
          />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand/10 text-2xl font-black text-brand transition duration-500 group-hover:bg-brand group-hover:text-white" aria-label={partner.name}>
            {initial}
          </span>
        )}
      </div>

      <h3 className="text-sm sm:text-base font-heading text-slate-900 leading-snug min-h-[2.5rem] flex items-center">
        {partner.name}
      </h3>
    </motion.div>
  );
};

export default CollaborationCard;

