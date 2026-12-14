import React from 'react';
import { ArrowUpRight, BookOpen, GraduationCap, Radio, Sparkles } from 'lucide-react';
import { Container } from '../ui';
import { Link } from '../../router';

const points = [
  { icon: GraduationCap, title: 'Youth-led', text: 'Students plan the work and run the experiments.' },
  { icon: BookOpen, title: 'Evidence first', text: 'Every claim comes from data we collected.' },
  { icon: Sparkles, title: 'Open to all', text: 'Membership is free for students and volunteers.' },
];

export const Mission: React.FC = () => {
  return (
    <section id="mission" className="relative overflow-hidden bg-white py-14 sm:py-20 dark:bg-slate-950">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-strong">Our mission</p>
            <h2 className="mt-2 text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-3xl md:text-4xl dark:text-white">
              Young people build the science their communities need.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              RisyLab builds its own capacity for environmental, health and economic solutions. It is the
              intersection of research and youth development. We believe young people and their knowledge
              are best placed to find those solutions. By training young researchers today, we build the
              minds that will make a resilient world tomorrow.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {points.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl border border-slate-200 bg-white/70 p-3.5 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
                  <Icon className="h-4 w-4 text-brand" />
                  <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{text}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/about" className="inline-flex items-center gap-1.5 rounded-full bg-brand-strong px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200">
                About RisyLab <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link to="/mission" className="text-sm font-semibold text-brand-strong hover:underline">Read mission &amp; vision</Link>
            </div>
          </div>

          <div className="relative">
            <div className="premium-card relative overflow-hidden rounded-3xl">
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-brand-soft px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-strong">Free for members</p>
                  <p className="mt-0.5 text-base font-black text-slate-900 dark:text-white">Skills that travel</p>
                </div>
                <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-strong ring-1 ring-inset ring-slate-200 dark:bg-slate-950 dark:ring-slate-700">No fee</span>
              </div>

              <div className="space-y-3 p-5">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">English test preparation</p>
                  <p className="mt-0.5 text-xs text-slate-500">IELTS · TOEFL · GRE · GMAT</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {['IELTS', 'TOEFL', 'GRE', 'GMAT'].map((tag) => (
                      <span key={tag} className="rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand-strong">{tag}</span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    <Radio className="h-3.5 w-3.5 text-brand" /> Weekly podcast
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">Get the update link on Facebook</p>
                  <a href="https://www.facebook.com/risylab/" target="_blank" rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-strong hover:underline">
                    Follow RisyLab <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                <Link to="/join" className=" flex items-center justify-center gap-1.5 rounded-xl bg-brand-strong px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand">
                  Become a member <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
};

export default Mission;
