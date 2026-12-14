import React from 'react';
import { Container } from '../ui';

import ResearchCard from './ResearchCard';
import { researchAreasData } from '../../data/research';

interface ResearchAreaProps {
  onOpenVolunteerModal?: () => void;
}

export const ResearchArea: React.FC<ResearchAreaProps> = () => {
  return (
    <section id="research" className="relative border-y border-slate-200 bg-slate-50/80 py-14 sm:py-16 dark:border-slate-800 dark:bg-slate-900/40">
      <Container>
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-strong">Where we work</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl md:text-4xl dark:text-white">
            Activity area
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Five areas, one method: measure the problem, test a solution, publish what works.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {researchAreasData.map((item, idx) => (
            <ResearchCard key={item.id} research={item} index={idx} />
          ))}
        </div>
      </Container>
    </section>
  );
};

export default ResearchArea;
