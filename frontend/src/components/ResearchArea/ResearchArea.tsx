import React from 'react';
import { Container, SectionHeading, Aurora, Stagger } from '../ui';

import ResearchCard from './ResearchCard';
import { researchAreasData } from '../../data/research';

interface ResearchAreaProps {
  onOpenVolunteerModal?: () => void;
}

export const ResearchArea: React.FC<ResearchAreaProps> = () => {
  return (
    <section id="research" className="relative overflow-hidden border-y border-slate-200 bg-[#f9f5ec] py-14 sm:py-20 dark:border-slate-800 dark:bg-slate-900/40">
      <Aurora colors={['rgba(59,110,168,0.15)', 'rgba(96,165,250,0.13)']} />
      <Container className="relative">
        <SectionHeading
          kicker="Where we work"
          title="Activity area"
          subtitle="Five areas, one method: measure the problem, test a solution, publish what works."
        />

        <ul className="hidden h-[26rem] gap-3 lg:flex">
          {researchAreasData.map((item, idx) => (
            <li key={item.id} tabIndex={0}
              className="group relative min-w-0 flex-1 overflow-hidden rounded-3xl bg-slate-900 transition-[flex-grow] duration-500 ease-out hover:flex-[3.2] focus-visible:flex-[3.2] motion-reduce:transition-none">
              <img src={item.imageUrl} alt="" loading="lazy" decoding="async" style={{ objectPosition: item.imagePosition }}
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/30 to-transparent" />
              <span className="absolute left-4 top-4 font-heading text-4xl font-semibold text-white/90 drop-shadow">{String(idx + 1).padStart(2, '0')}</span>
              <div className="absolute inset-x-0 bottom-0 p-4">
                <h3 className="text-lg font-semibold leading-snug text-white">{item.title}</h3>
                <div className="grid grid-rows-[0fr] opacity-0 transition-all duration-500 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-visible:grid-rows-[1fr] group-focus-visible:opacity-100">
                  <ul className="flex min-h-0 flex-wrap gap-1.5 overflow-hidden">
                    {item.description.split(',').map((word) => (
                      <li key={word} className="mt-3 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">{word.trim()}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <Stagger className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:hidden">
          {researchAreasData.map((item, idx) => (
            <ResearchCard key={item.id} research={item} index={idx} />
          ))}
        </Stagger>
      </Container>
    </section>
  );
};

export default ResearchArea;
