import React from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Clock, FlaskConical, Users } from 'lucide-react';
import Hero from '../components/Hero/Hero';
import Mission from '../components/Mission/Mission';
import ResearchArea from '../components/ResearchArea/ResearchArea';
import HomeAchievements from '../components/Achievements/HomeAchievements';
import Collaboration from '../components/Collaboration/Collaboration';
import FounderSpotlight from '../components/Founder/FounderSpotlight';
import ResearchCompass from '../components/ResearchCompass';
import MethodJourney from '../components/MethodJourney';
import { Container, Section, Badge, Empty, Loading, Countdown, Reveal, SectionHeading, Marquee, useSpotlight, CountUp } from '../components/ui';
import { Link, navigate } from '../router';
import { useApi, ListResponse } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { useScrollFx } from '../lib/useScrollFx';
import { ColumnChart } from '../components/charts';

const goJoin = () => navigate('/join');

/** Research keywords that scroll in an endless band under the hero. */
const tickerWords = [
  'Water quality', 'Air pollution', 'Waste to value', 'Bio-plastics', 'Public health',
  'Machine learning', 'Climate adaptation', 'Green skills', 'Field surveys', 'Environmental analysis',
  'Youth research', 'Clean technology',
];

const Ticker: React.FC = () => (
  <div className="lab-grid relative border-y border-slate-200/70 bg-[#fbf7f0] py-4 dark:border-slate-800 dark:bg-slate-950/70">
    <Marquee>
      {tickerWords.map((word) => (
        <span key={word} className="mx-5 inline-flex items-center gap-5 text-xs font-bold uppercase tracking-[0.2em] text-slate-700 transition-colors duration-300 hover:text-brand-strong dark:text-slate-300 dark:hover:text-blue-300 sm:text-[13px]">
          {word}
          <span className="h-1 w-1 rounded-full bg-gold" aria-hidden="true" />
        </span>
      ))}
    </Marquee>
  </div>
);

/** Stat tile that counts up and lights up under the cursor. */
const StatTile: React.FC<{
  to: string;
  icon: React.ElementType;
  value: React.ReactNode;
  label: string;
  index: number;
}> = ({ to, icon: Icon, value, label, index }) => {
  const spot = useSpotlight<HTMLDivElement>();
  const numeric = typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value));
  // The wrapper carries the surface so the spotlight glow paints above its
  // background and below the label, matching the research cards.
  return (
    <div
      ref={spot.ref}
      onPointerMove={spot.onPointerMove}
      style={{ ['--i' as string]: index } as React.CSSProperties}
      className="spotlight rounded-2xl border border-slate-200/70 bg-white/80 p-4 transition hover:-translate-y-1 hover:border-brand/40 hover:shadow-soft dark:border-slate-800 dark:bg-slate-900/70"
    >
      <Link to={to} className="group flex items-center gap-3 sm:block">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand sm:h-auto sm:w-auto sm:bg-transparent">
          <Icon className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-black leading-none tabular-nums text-slate-900 sm:mt-3 sm:text-3xl dark:text-white">
            {numeric ? <CountUp value={value as number} /> : value}
          </p>
          <p className="mt-1 text-[11px] font-bold uppercase leading-snug tracking-[0.14em] text-slate-500 dark:text-slate-400">{label}</p>
        </div>
      </Link>
    </div>
  );
};

const dayOf = (iso: string) => {
  const date = new Date(iso);
  return {
    day: Number.isNaN(date.getTime()) ? '—' : String(date.getDate()).padStart(2, '0'),
    month: Number.isNaN(date.getTime()) ? '' : date.toLocaleString('en', { month: 'short' }),
  };
};

export const HomePage: React.FC = () => {
  const motionRoot = useScrollFx<HTMLDivElement>();
  const webinars = useApi<ListResponse<any>>('/webinars?upcoming=1');
  const publications = useApi<{ data: any[] }>('/publications');
  const members = useApi<ListResponse<any>>('/members?limit=1');
  const projects = useApi<ListResponse<any>>('/projects?limit=100');

  const upcoming = (webinars.data?.data || []).slice(0, 2);
  const allPublications = publications.data?.data || [];
  const latest = allPublications[0];
  const memberTotal = members.data?.pagination?.total ?? '—';
  const projectTotal = projects.data?.data?.length ?? '—';

  // Publications per year, from the records themselves. Drawn only when there is a trend to show.
  const byYear = React.useMemo(() => {
    const counts = new Map<number, number>();
    for (const item of allPublications) {
      const year = new Date(item.publishedOn).getFullYear();
      if (Number.isFinite(year)) counts.set(year, (counts.get(year) || 0) + 1);
    }
    const years = [...counts.keys()].sort((a, b) => a - b);
    if (years.length < 2) return [];
    return Array.from({ length: years[years.length - 1] - years[0] + 1 }, (_, i) => ({ label: String(years[0] + i), value: counts.get(years[0] + i) || 0 }));
  }, [allPublications]);

  const stats = [
    { icon: Users, value: memberTotal, label: 'Members', to: '/members' },
    { icon: FlaskConical, value: projectTotal, label: 'Research projects', to: '/projects' },
    { icon: BookOpen, value: allPublications.length || '—', label: 'Publications', to: '/publications' },
  ];

  return (
    <div ref={motionRoot} className="overflow-x-clip">
      <Hero
        onOpenVolunteerModal={goJoin}
        nextWebinar={upcoming[0] ?? null}
        stats={[
          { value: memberTotal, label: 'Members' },
          { value: projectTotal, label: 'Projects' },
          { value: allPublications.length || '—', label: 'Publications' },
        ]}
      />
      <Ticker />
      <ResearchCompass projects={projects.data?.data || []} publications={allPublications} />
      <Reveal><Mission /></Reveal>
      <MethodJourney />
      <Reveal delay={80}><FounderSpotlight /></Reveal>
      <Reveal delay={120}><ResearchArea onOpenVolunteerModal={goJoin} /></Reveal>
      <Reveal delay={160}><HomeAchievements /></Reveal>
      <Reveal delay={200}><Collaboration onOpenVolunteerModal={goJoin} /></Reveal>

      {/* ---------------------------- webinars ---------------------------- */}
      <Section className="bg-gradient-to-b from-white via-white to-brand-soft/40 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
        <Container>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              align="left"
              gap="none"
              kicker="Weekly programme"
              title="Upcoming webinars"
              subtitle="One hour, online, free. Register and the join link comes by email."
            />
            <Link to="/webinars" className="btn-outline shrink-0">
              All webinars <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {webinars.loading && <Loading label="Loading the schedule" />}
          {webinars.error && <Empty title="The schedule could not load" hint={webinars.error} />}
          {!webinars.loading && !webinars.error && upcoming.length === 0 && (
            <Empty title="No published webinars yet" hint="The next session of the weekly series will be announced here." />
          )}

          <div data-rise className="grid gap-4 md:grid-cols-2">
            {upcoming.map((webinar) => {
              const { day, month } = dayOf(webinar.startsAt);
              return (
                <article key={webinar.id}
                  className="group relative flex gap-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-brand-soft/40 p-4 transition-all hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-[0_24px_48px_-28px_rgba(37,99,235,0.45)] dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
                  <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-brand-strong via-brand to-gold" />
                  <div className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl text-white shadow-[0_8px_18px_-8px_rgba(37,99,235,0.6)] ${webinar.status === 'registration_open' ? 'bg-gradient-to-br from-brand-strong to-brand' : 'bg-slate-700'}`}>
                    <span className="text-xl font-black leading-none tabular-nums">{day}</span>
                    <span className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-white/80">{month}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={webinar.status === 'registration_open' ? 'green' : 'brand'}>{webinar.status.replaceAll('_', ' ')}</Badge>
                      {Number(webinar.fee) > 0 && <Badge tone="amber">Paid · ৳{webinar.fee}</Badge>}
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand"><Clock className="h-3 w-3" /> <Countdown value={webinar.startsAt} className="text-[11px] font-semibold text-brand" /></span>
                    </div>
                    <h3 className="mt-1.5 truncate text-base font-bold text-slate-900 dark:text-white">{webinar.title}</h3>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <CalendarDays className="h-3.5 w-3.5" /> {formatDateTime(webinar.startsAt, { bd: true })} · {webinar.timezone}
                    </p>
                    <p className="mt-1 line-clamp-1 text-sm text-slate-600 dark:text-slate-300">{webinar.topic || webinar.description}</p>
                    <Link to={`/webinars/${webinar.slug}`} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-strong hover:underline">
                      Details and registration <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  {webinar.poster && (
                    <div className="hidden h-20 w-28 shrink-0 overflow-hidden rounded-xl sm:block">
                      <img src={webinar.poster} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* ------------------------- impact + latest ------------------------ */}
      <Section className="border-y border-slate-200/70 bg-white dark:border-slate-800 dark:bg-slate-950">
        <Container>
          <div className="grid items-stretch gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-br from-white to-[#f4f8fb] p-6 shadow-soft sm:p-9 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
              <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand/10 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-gold/15 blur-3xl" aria-hidden="true" />
              <p className="kicker relative">By the numbers</p>
              <h2 className="relative mt-3 text-[1.7rem] font-black leading-[1.12] tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                A small team with a <span className="title-shine">measurable</span> output.
              </h2>
              <p className="relative mt-3.5 max-w-md text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                Every number below comes from work our members did: papers, projects and people.
              </p>
              <div data-rise className="relative mt-7 grid gap-3 sm:grid-cols-3">
                {stats.map(({ icon: Icon, value, label, to }, index) => (
                  <StatTile key={label} to={to} icon={Icon} value={value} label={label} index={index} />
                ))}
              </div>
              {byYear.length > 1 && (
                <div className="relative mt-6 rounded-2xl border border-slate-200/70 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Publications by year</p>
                  <ColumnChart className="mt-3" tone="navy" unit="publications" highlight="max" height={118} items={byYear} />
                </div>
              )}
            </div>

            <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-brand-soft via-white to-[#faf7f0] p-6 shadow-soft sm:p-9 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
              <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-brand/10 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-gold/15 blur-3xl" />
              <div className="relative">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-strong">Latest publication</p>
                {latest ? (
                  <>
                    <h3 className="mt-3 text-xl font-black leading-snug text-slate-900 sm:text-2xl dark:text-white">{latest.title}</h3>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                      {latest.venue}{latest.publishedOn ? ` · ${formatDateTime(latest.publishedOn).split(',')[0]}` : ''}
                    </p>
                  </>
                ) : (
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">Our first paper is on its way.</p>
                )}
              </div>
              {latest && (
                <Link to={`/publications/${latest.slug}`}
                  className="relative mt-6 inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-strong px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand">
                  Read the record <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>

          <div className="relative mt-6 flex flex-col items-center justify-between gap-4 overflow-hidden rounded-3xl border border-brand/20 bg-gradient-to-r from-brand-soft via-white to-[#faf7f0] px-6 py-6 text-center shadow-soft sm:flex-row sm:text-left dark:border-brand/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
            <div className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full bg-brand/15 blur-3xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-16 right-10 h-36 w-36 rounded-full bg-gold/20 blur-3xl" aria-hidden="true" />
            <div className="relative">
              <p className="text-base font-bold text-slate-900 dark:text-white">Want to do research with us?</p>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">Membership is free. An admin reviews each application.</p>
            </div>
            <Link to="/join" className="btn-primary relative">
              Join RisyLab <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </Container>
      </Section>
    </div>
  );
};

export default HomePage;
