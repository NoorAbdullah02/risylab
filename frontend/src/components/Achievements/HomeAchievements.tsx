import React from 'react';
import { Container } from '../ui';
import AchievementCard from './AchievementCard';
import { achievementsData } from '../../data/achievements';

/** Home page Achievements section. Uses its own data and card, fully separate from the News page. */
export const HomeAchievements: React.FC = () => {
  return (
    <section id="achievements" className="border-t border-slate-200 bg-white py-14 sm:py-16 dark:border-slate-800 dark:bg-slate-950">
      <Container>
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-strong">Results</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl md:text-4xl dark:text-white">
            Achievements
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Findings from our labs and field sites that reached a journal or an industry partner.
          </p>
        </div>
        <div className="flex flex-col gap-6">
          {achievementsData.map((item, idx) => (
            <AchievementCard key={item.id} item={item} reverse={idx % 2 === 1} />
          ))}
        </div>
      </Container>
    </section>
  );
};

export default HomeAchievements;
