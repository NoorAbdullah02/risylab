import React from 'react';
import { Container, SectionHeading, Aurora, Stagger } from '../ui';

import ResearchCard from './ResearchCard';
import { researchAreasData } from '../../data/research';

interface ResearchAreaProps {
  onOpenVolunteerModal?: () => void;
}

export const ResearchArea: React.FC<ResearchAreaProps> = () => {
  return (
    <section id="research" className="relative overflow-hidden border-y border-slate-200 bg-slate-50/80 py-16 sm:py-24 dark:border-slate-800 dark:bg-slate-900/40">
      <Aurora colors={['rgba(59,110,168,0.15)', 'rgba(96,165,250,0.13)']} />
      <Container className="relative">
        <SectionHeading
          kicker="Where we work"
          title="Activity area"
          subtitle="Five areas, one method: measure the problem, test a solution, publish what works."
        />

        <Stagger className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {researchAreasData.map((item, idx) => (
            <ResearchCard key={item.id} research={item} index={idx} />
          ))}
        </Stagger>
      </Container>
    </section>
  );
};

export default ResearchArea;
