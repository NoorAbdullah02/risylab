import React, { useState } from 'react';
import { ArrowUpRight, FlaskConical, Gauge, Send } from 'lucide-react';
import { Link } from '../router';
import { Container } from './ui';

const STEPS = [
  { title: 'Measure', Icon: Gauge, line: 'Start with the problem as it is.', text: 'Field surveys and lab practice turn a concern about water, air or waste into something that can be checked.', to: '/research-areas', cta: 'Research areas' },
  { title: 'Test', Icon: FlaskConical, line: 'Try a solution, then question it.', text: 'Teams run experiments and models, compare the results, and keep what holds up.', to: '/projects', cta: 'See the projects' },
  { title: 'Publish', Icon: Send, line: 'Share what works.', text: 'Findings go out as papers and reports, so other people can read, check and build on them.', to: '/publications', cta: 'Read publications' },
];

/** The lab's method as three stages the visitor can walk through. */
export const MethodJourney: React.FC = () => {
  const [active, setActive] = useState(0);
  const step = STEPS[active];

  return (
    <section className="obsidian relative overflow-hidden py-16 text-white sm:py-24">
      <span data-drift className="hero-echo !z-0" aria-hidden="true">Method</span>
      <Container className="relative">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#e2bd74]">The method</p>
        <h2 className="mt-3 max-w-xl text-3xl leading-[1.1] text-white sm:text-5xl">From a question to a <span className="gold-text italic">published answer</span></h2>

        <div className="mt-10 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <ol data-rise className="relative space-y-3">
            {STEPS.map((item, index) => {
              const on = index === active;
              return (
                <li key={item.title}>
                  <button type="button" aria-pressed={on} onClick={() => setActive(index)} onMouseEnter={() => setActive(index)}
                    className={`group flex w-full items-center gap-4 rounded-2xl border px-4 py-4 text-left transition duration-300 ${on ? 'border-[#e2bd74]/60 bg-white/[0.07] shadow-[0_20px_50px_-30px_rgba(226,189,116,0.7)]' : 'border-white/10 hover:border-white/25'}`}>
                    <span className={`font-heading text-3xl tabular-nums transition ${on ? 'gold-text' : 'text-white/35'}`}>0{index + 1}</span>
                    <span className="min-w-0">
                      <span className="block font-heading text-xl">{item.title}</span>
                      <span className="block text-sm text-slate-300">{item.line}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="relative mx-auto aspect-square w-full max-w-[420px]">
            {/* The ring fills a third further at each stage. */}
            <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
              <circle cx="100" cy="100" r="92" fill="none" stroke="#e2bd74" strokeWidth="2.5" strokeLinecap="round" pathLength="3"
                strokeDasharray="3" strokeDashoffset={2 - active} className="transition-[stroke-dashoffset] duration-700 ease-out" />
              <circle cx="100" cy="100" r="80" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.6" strokeDasharray="1 5" className="orbit" />
            </svg>
            <div key={active} className="page-enter absolute inset-[13%] flex flex-col items-center justify-center text-center">
              <step.Icon className="h-9 w-9 text-[#e2bd74]" strokeWidth={1.4} />
              <p className="mt-4 text-sm leading-relaxed text-slate-200 sm:text-base">{step.text}</p>
              <Link to={step.to} className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#e2bd74]/50 px-4 py-2 text-sm font-semibold text-[#f1d9a5] transition hover:bg-[#e2bd74] hover:text-[#0b1224]">
                {step.cta} <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
};

export default MethodJourney;
