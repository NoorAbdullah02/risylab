import React from 'react';
import { Container, SectionHeading } from '../ui';
import AchievementCard from './AchievementCard';
import { achievementsData } from '../../data/achievements';

/** Home page Achievements section. Uses its own data and card, fully separate from the News page. */
export const HomeAchievements: React.FC = () => {
  return (
    <section id="achievements" className="border-t border-slate-200 bg-gradient-to-b from-white via-white to-slate-50/70 py-16 sm:py-24 dark:border-slate-800 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900/40">
      <Container>
        <SectionHeading
          kicker="Results"
          title="Achievements"
          subtitle="Findings from our labs and field sites that reached a journal or an industry partner."
        />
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
