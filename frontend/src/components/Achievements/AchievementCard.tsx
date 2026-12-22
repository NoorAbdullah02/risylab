import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, CalendarDays } from 'lucide-react';
import { AchievementItem } from '../../types/achievement';
import { useSpotlight } from '../ui';

interface AchievementCardProps {
  item: AchievementItem;
  reverse?: boolean;
}

/** Home page Achievements card. A separate copy of the News card, so each can be styled on its own. */
export const AchievementCard: React.FC<AchievementCardProps> = ({ item, reverse = false }) => {
  const spot = useSpotlight<HTMLDivElement>();
  return (
    <motion.div
      ref={spot.ref}
      onPointerMove={spot.onPointerMove}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.6 }}
      className={`spotlight group grid grid-cols-1 lg:grid-cols-2 rounded-[32px] overflow-hidden border border-slate-100 shadow-xl bg-white transition-all duration-500 hover:-translate-y-1.5 hover:border-brand/20 hover:shadow-[0_36px_70px_-42px_rgba(15,23,42,0.55)] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand/40`}
    >
      {/* 50% Image */}
      <div
        className={`h-72 min-h-[320px] overflow-hidden bg-slate-100 ${item.imageHeight ? 'lg:h-[var(--img-h)] lg:min-h-0' : 'lg:h-full'} ${reverse ? 'lg:order-2' : 'lg:order-1'}`}
        style={item.imageHeight ? ({ '--img-h': `${item.imageHeight}px` } as React.CSSProperties) : undefined}
      >
        {item.youtubeId ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}?rel=0`}
            title={item.title}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <img src={item.imageUrl} alt={item.title} loading="eager" decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
        )}
      </div>

      {/* 50% Content */}
      <div className={`p-8 sm:p-10 ${item.imageHeight ? 'lg:px-12 lg:py-6' : 'lg:p-12'} flex flex-col justify-center gap-4 ${reverse ? 'lg:order-1' : 'lg:order-2'}`}>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/30">
            {item.category}
          </span>
          <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <CalendarDays className="w-3.5 h-3.5" />
            {item.date}
          </span>
        </div>

        <h2 className="text-[1.65rem] font-bold font-heading text-slate-900 leading-[1.12] sm:text-[2rem] dark:text-white">
          {item.title}
        </h2>

        <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">{item.excerpt}</p>

        {item.publications && item.publications.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-slate-800 dark:text-slate-200">Read publications:</span>
            {item.publications.map((pub) => (
              <a
                key={pub.url}
                href={pub.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-brand-strong hover:bg-brand text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
              >
                {pub.label}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        )}

        {item.pendingPublications && item.pendingPublications.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-slate-800 dark:text-slate-200">Pending publication:</span>
            {item.pendingPublications.map((name) => (
              <span
                key={name}
                className="inline-flex items-center px-3 py-2 rounded-lg bg-brand-strong text-white text-xs sm:text-sm font-semibold shadow-sm"
              >
                {name}
              </span>
            ))}
          </div>
        )}

        {item.collaborators && item.collaborators.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-slate-800 dark:text-slate-200">Collaboration:</span>
            {item.collaborators.map((name) => (
              <span
                key={name}
                className="rounded-lg border border-slate-300 px-2.5 py-0.5 text-xs sm:text-sm font-medium text-slate-500 dark:border-slate-700 dark:text-slate-300"
              >
                {name}
              </span>
            ))}
          </div>
        )}

        {item.thanks && item.thanks.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-slate-800 dark:text-slate-200">Thanks &amp; follow:</span>
            {item.thanks.map((t) => (
              <a
                key={t.url}
                href={t.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-0.5 text-xs sm:text-sm font-semibold text-blue-600 hover:bg-blue-50 transition-colors"
              >
                {t.label}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        )}

        {item.link && item.link !== '#' && (
        <a
          href={item.link}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 mt-2 w-fit px-5 py-3 rounded-xl bg-brand-strong hover:bg-brand text-white text-sm font-semibold shadow-[0_4px_14px_rgba(59,110,168,0.35)] transition-all duration-300"
        >
          Read Full Story
          <ArrowUpRight className="w-4 h-4" />
        </a>
        )}
      </div>
    </motion.div>
  );
};

export default AchievementCard;
