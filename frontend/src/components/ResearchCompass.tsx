import React, { useState } from 'react';
import { ArrowUpRight, BookOpen, Cpu, Droplets, FlaskConical, Leaf, Recycle } from 'lucide-react';
import { Container, Section, SectionHeading } from './ui';
import { Link } from '../router';

const problems = [
  { key: 'water', label: 'Unsafe water', Icon: Droplets, match: /water|heavy metal|river/i, method: 'We sample, test for contaminants and model the water quality.' },
  { key: 'waste', label: 'Industrial waste', Icon: Recycle, match: /waste|tannery|recycl|upcycl/i, method: 'We turn tannery solids, filters and banners back into useful material.' },
  { key: 'plastic', label: 'Plastic pollution', Icon: Leaf, match: /bio-?material|polymer|chitosan|plastic|composite/i, method: 'We make films and sheets from shell and crop waste.' },
  { key: 'data', label: 'Problems data can predict', Icon: Cpu, match: /machine learning|simulation|model/i, method: 'We train models that estimate risk before the damage is done.' },
];

/** Asks the visitor what they would fix, then answers with the lab's own records. */
const ResearchCompass: React.FC<{ projects: any[]; publications: any[] }> = ({ projects, publications }) => {
  const [active, setActive] = useState(problems[0].key);
  const problem = problems.find((item) => item.key === active) ?? problems[0];
  const hit = (item: any) => problem.match.test(`${item.title} ${item.domain || ''}`);
  const results = [
    ...projects.filter(hit).map((item) => ({ ...item, kind: 'Project', to: `/projects/${item.slug}`, Icon: FlaskConical })),
    ...publications.filter(hit).map((item) => ({ ...item, kind: 'Paper', to: `/publications/${item.slug}`, Icon: BookOpen })),
  ];
  const count = (kind: string) => results.filter((item) => item.kind === kind).length;

  return (
    <Section className="lab-grid bg-white dark:bg-slate-950">
      <Container>
        <SectionHeading kicker="Start with a problem" title="What would you fix first?"
          subtitle="Pick one. You will see the work our members have already done on it." />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label="Problems">
          {problems.map(({ key, label, Icon }) => {
            const on = key === active;
            return (
              <button key={key} type="button" aria-pressed={on} onClick={() => setActive(key)}
                className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left text-sm font-bold transition duration-200 sm:p-4 sm:text-base ${on
                  ? 'border-brand-strong bg-brand-strong text-white shadow-[6px_6px_0_0_#c9973f] -translate-x-0.5 -translate-y-0.5'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-brand dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100'}`}>
                <Icon className={`h-5 w-5 shrink-0 ${on ? 'text-amber-200' : 'text-brand'}`} />
                {label}
              </button>
            );
          })}
        </div>

        <div key={active} className="rise mt-8 grid gap-6 rounded-3xl border border-slate-200 bg-[#f9f5ec] p-5 sm:p-8 lg:grid-cols-[0.8fr_1.2fr] dark:border-slate-800 dark:bg-slate-900" aria-live="polite">
          <div className="flex flex-col items-start">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-strong">Our approach</p>
            <p className="mt-2 font-heading text-2xl font-semibold leading-snug text-slate-900 dark:text-white">{problem.method}</p>
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
              <strong className="tabular-nums">{count('Project')}</strong> {count('Project') === 1 ? 'project' : 'projects'} · <strong className="tabular-nums">{count('Paper')}</strong> {count('Paper') === 1 ? 'paper' : 'papers'}
            </p>
            <Link to={`/join?interest=${encodeURIComponent(problem.label)}`} className="btn-primary mt-6 lg:mt-auto">
              Work on this with us <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="space-y-2.5">
            {results.slice(0, 4).map(({ title, kind, to, Icon }) => (
              <li key={to}>
                <Link to={to} className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:-translate-y-0.5 hover:border-brand hover:shadow-soft dark:border-slate-700 dark:bg-slate-950">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">{kind}</span>
                    <span className="line-clamp-2 text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-brand" />
                </Link>
              </li>
            ))}
            {results.length === 0 && <li className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">Nothing published here yet. You could be the one who starts it.</li>}
          </ul>
        </div>
      </Container>
    </Section>
  );
};

export default ResearchCompass;
