import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { Container, Countdown, CountUp, Kinetic, Aurora, useSpotlight, useTilt } from '../ui';
import SocialIcons from './SocialIcons';
import MoleculeField from '../MoleculeField';
import HeroScene from '../HeroScene';
import { Link } from '../../router';
import { formatDateTime } from '../../lib/format';
import heroImg from '../../../assets/img/Home--Banner-2.webp';
import teamLabImg from '../../../assets/img/home-banner-team-lab.webp';

interface NextWebinar {
  title?: string;
  slug?: string;
  startsAt?: string | null;
}

interface HeroProps {
  onOpenVolunteerModal: () => void;
  nextWebinar?: NextWebinar | null;
  stats?: { value: React.ReactNode; label: string }[];
}

const slides: { image: string; title: string; tagline: string; accent?: string; position?: string; shiftUp?: number }[] = [
  {
    image: teamLabImg,
    title: 'Research that young people lead',
    tagline: 'Laboratory work, field studies and clean technology — built by students in Bangladesh.',
    accent: 'lead',
    position: 'center top',
  },
  {
    image: heroImg,
    title: 'Evidence into action',
    tagline: 'We turn water, air, waste and public health data into work that communities can use.',
    accent: 'action',
    shiftUp: 40,
  },
];

/** Numeric stat that counts up; non-numeric values render as-is. */
const StatValue: React.FC<{ value: React.ReactNode }> = ({ value }) => {
  const numeric = typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value));
  if (numeric) return <CountUp value={value as number} />;
  return <>{value ?? '—'}</>;
};

export const Hero: React.FC<HeroProps> = ({ onOpenVolunteerModal, nextWebinar, stats = [] }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const webinarSpot = useSpotlight<HTMLDivElement>();
  const webinarTilt = useTilt<HTMLDivElement>(3);
  // The card wants both pointer effects at once: the light pool and the lean.
  // Spreading the tilt hook would overwrite the spotlight handler, so they are
  // called together here instead.
  const onWebinarMove = (event: React.PointerEvent<HTMLDivElement>) => {
    webinarSpot.onPointerMove(event);
    webinarTilt.onPointerMove(event);
  };
  // One element, two hooks: both need a handle on it.
  const setWebinarRef = (element: HTMLDivElement | null) => {
    webinarSpot.ref.current = element;
    webinarTilt.ref.current = element;
  };

  // Parallax: the photo drifts slower than the page as you scroll past it.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '26%']);
  const fadeOut = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  // Counts how many times the carousel has advanced: it keys the dot progress
  // bar so the countdown restarts with every slide.
  const [slideRun, setSlideRun] = useState(0);

  useEffect(() => {
    // Respect the OS "reduce motion" setting: no automatic carousel.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (paused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
      setSlideRun((run) => run + 1);
    }, 7000);
    return () => clearInterval(timer);
  }, [paused]);

  // Manual navigation restarts the countdown too.
  const goToSlide = (index: number) => {
    setCurrentSlide(index);
    setSlideRun((run) => run + 1);
  };

  const nextSlide = () => { setCurrentSlide((prev) => (prev + 1) % slides.length); setSlideRun((run) => run + 1); };
  const prevSlide = () => { setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length); setSlideRun((run) => run + 1); };

  // The sheen layer follows the pointer across the photo.
  const onSectionMove = (event: React.PointerEvent<HTMLElement>) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--hx', `${event.clientX - rect.left}px`);
    el.style.setProperty('--hy', `${event.clientY - rect.top}px`);
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      onMouseMove={onSectionMove}
      className="relative flex min-h-[600px] w-full items-end overflow-hidden bg-slate-950 pt-24 sm:min-h-[660px] md:min-h-[730px]"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.1, ease: [0.25, 1, 0.5, 1] }}
          className="absolute inset-0 z-0"
          style={{ y: imageY }}
        >
          <img
            src={slides[currentSlide].image}
            alt=""
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center md:brightness-90"
            style={{
              ...(slides[currentSlide].position ? { objectPosition: slides[currentSlide].position } : {}),
              ...(slides[currentSlide].shiftUp
                ? { height: `calc(100% + ${slides[currentSlide].shiftUp}px)`, marginTop: `-${slides[currentSlide].shiftUp}px` }
                : {}),
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Cinematic readability layers: deep navy at the bottom, soft veil on the left. */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-slate-950 via-slate-950/70 to-transparent" />
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-slate-950/90 via-slate-950/45 to-transparent" />
      <Aurora className="z-10 opacity-60" />
      {/* Pointer-following sheen: a gentle highlight that tracks the cursor. */}
      <div className="hero-sheen pointer-events-none absolute inset-0 z-10" aria-hidden="true" />
      {/* Faint lab-paper grid over the photo, a signature of the new identity. */}
      <div className="hero-grid pointer-events-none absolute inset-0 z-10" aria-hidden="true" />
      {/* Soft vignette so the photo settles into the page instead of ending abruptly. */}
      <div className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_0_120px_rgba(15,23,42,0.16)] dark:shadow-[inset_0_0_140px_rgba(0,0,0,0.5)]" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 top-1/4 z-10 h-72 w-72 rounded-full bg-blue-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 bottom-10 z-10 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />

      <MoleculeField rgb="186,215,255" className="z-10 [mask-image:linear-gradient(to_right,transparent_20%,#000_75%)]" />

      <HeroScene className="absolute -right-10 top-10 z-10 hidden h-[520px] w-[520px] opacity-80 lg:block" />

      <motion.div
        className="relative z-20 w-full"
        style={{ y: contentY, opacity: fadeOut }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false); }}
      >
        <Container className="pb-12 pt-10 sm:pb-16">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="max-w-2xl text-white">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="flex flex-wrap items-center gap-x-3 gap-y-2"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90 shadow-sm backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.6)]" />
                Research &amp; Innovation Society for Youth
              </span>
              <span className="hidden items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/60 sm:inline-flex">
                <span className="h-1.5 w-1.5 rotate-45 rounded-[1px] bg-gold" aria-hidden="true" />
                Dhaka · 23.81° N, 90.41° E
              </span>
            </motion.div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.55 }}
              >
                <h1 className="mt-4 text-3xl font-black leading-[1.06] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(2,6,23,0.45)] sm:text-4xl md:text-5xl lg:text-[3.6rem]">
                  {/* Visible text stays in the DOM for screen readers; the
                      decorative copy is hidden from them. */}
                  <span className="sr-only">{slides[currentSlide].title}</span>
                  <Kinetic key={`k-${currentSlide}`} text={slides[currentSlide].title} accent={slides[currentSlide].accent} />
                </h1>
                <span key={`r-${currentSlide}`} className="rule-grow mt-4 block h-1 w-16 rounded-full bg-gradient-to-r from-brand via-blue-400 to-gold" />
                <p className="mt-3.5 max-w-xl text-base font-medium leading-relaxed text-slate-200 sm:text-lg">
                  {slides[currentSlide].tagline}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button type="button" onClick={onOpenVolunteerModal}
                className="conic-border group inline-flex rounded-full shadow-[0_14px_30px_-16px_rgba(169,117,42,0.95)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(169,117,42,1)] active:scale-95">
                <span className="cta-fill inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors duration-200">
                  Join RisyLab <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </button>
              <Link to="/research-areas"
                className="group inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/15 hover:shadow-soft">
                Explore research <ArrowUpRight className="h-4 w-4 opacity-0 transition-all duration-200 group-hover:opacity-100" />
              </Link>
              <Link to="/webinars" className="group inline-flex items-center gap-1.5 px-2 py-3 text-sm font-semibold text-slate-200 transition hover:text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/30 transition group-hover:border-white group-hover:text-white"><Play className="h-3 w-3" /></span>
                Weekly webinars
              </Link>
            </div>

            {/* Glass stat bar: floats over the photo, counts up on load. */}
            <div className="glass mt-7 inline-flex max-w-full flex-wrap items-center gap-x-7 gap-y-4 rounded-2xl border border-white/70 px-5 py-4 shadow-[0_18px_44px_-26px_rgba(15,23,42,0.5)] dark:border-white/10">
              <dl className="flex items-center gap-6">
                {stats.map(({ value, label }) => (
                  <div key={label} className="relative">
                    <dt className="text-2xl font-black tabular-nums text-slate-900 sm:text-3xl dark:text-white">
                      <StatValue value={value} />
                    </dt>
                    <dd className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400">{label}</dd>
                  </div>
                ))}
              </dl>
              <span className="hidden h-9 w-px bg-slate-300/80 sm:block dark:bg-slate-600" />
              <SocialIcons variant="dark" className="hidden sm:flex" />
            </div>

          </div>
            {nextWebinar?.startsAt && (
              <div
                ref={setWebinarRef}
                onPointerMove={onWebinarMove}
                onPointerLeave={webinarTilt.onPointerLeave}
                className="spotlight tilt w-full max-w-xl rounded-3xl border border-white/60 bg-white/95 p-5 shadow-[0_30px_60px_-24px_rgba(2,6,23,0.75)] lg:rotate-2 lg:justify-self-end dark:border-slate-700 dark:bg-slate-900/90"
              >
                <div className="flex flex-col items-start gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-600 dark:text-slate-400">
                      <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-brand-strong" aria-hidden="true" />
                      Next webinar
                    </p>
                    <p className="mt-2 font-heading text-xl font-semibold leading-snug text-slate-900 dark:text-white">{nextWebinar.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{formatDateTime(nextWebinar.startsAt)}</p>
                  </div>
                  <Link to={`/webinars/${nextWebinar.slug}`}
                    className="group inline-flex shrink-0 items-center gap-1.5 rounded-full cta-gradient px-4 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5">
                    Register <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </div>
                <div className="ticket-tear -mx-5 mt-4 px-5 pt-4">
                  <Countdown value={nextWebinar.startsAt} tiles tone="light" className="text-slate-900" />
                </div>
              </div>
            )}
          </div>
        </Container>
      </motion.div>

      <div className="absolute inset-x-0 bottom-3 z-20" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <Container className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => goToSlide(idx)}
                className="flex h-9 w-9 items-center justify-center"
                aria-label={`Go to slide ${idx + 1}`}
                aria-current={currentSlide === idx ? 'true' : undefined}
              >
                {/* Active dot doubles as the 7s countdown for the next slide. */}
                <span className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-500 ${
                  currentSlide === idx
                    ? 'w-16 bg-white/30 ring-1 ring-white/40 dark:bg-white/15'
                    : 'w-1.5 bg-white/55 hover:bg-white/85 dark:bg-white/30'
                }`}>
                  {currentSlide === idx && (
                    <span
                      key={`fill-${slideRun}`}
                      className="dot-fill absolute inset-y-0 left-0 w-full rounded-full bg-gradient-to-r from-brand-strong via-blue-400 to-amber-300"
                      style={{ animationPlayState: paused ? 'paused' : 'running' }}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={prevSlide} aria-label="Previous slide"
              className="rounded-full border border-white/20 bg-white/10 p-2.5 text-white backdrop-blur transition hover:bg-white/20">
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button onClick={nextSlide} aria-label="Next slide"
              className="rounded-full border border-white/20 bg-white/10 p-2.5 text-white backdrop-blur transition hover:bg-white/20">
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </Container>
      </div>
    </section>
  );
};

export default Hero;
