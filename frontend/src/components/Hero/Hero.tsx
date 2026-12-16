import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { Container, Countdown } from '../ui';
import SocialIcons from './SocialIcons';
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

const slides: { image: string; title: string; tagline: string; position?: string; shiftUp?: number }[] = [
  {
    image: teamLabImg,
    title: 'Research that young people lead',
    tagline: 'Laboratory work, field studies and clean technology — built by students in Bangladesh.',
    position: 'center top',
  },
  {
    image: heroImg,
    title: 'Evidence into action',
    tagline: 'We turn water, air, waste and public health data into work that communities can use.',
    shiftUp: 40,
  },
];

export const Hero: React.FC<HeroProps> = ({ onOpenVolunteerModal, nextWebinar, stats = [] }) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setCurrentSlide((prev) => (prev + 1) % slides.length), 7000);
    return () => clearInterval(timer);
  }, []);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  return (
    <section id="home" className="relative flex min-h-[600px] w-full items-end overflow-hidden bg-[#f8f4ec] pt-24 sm:min-h-[660px] md:min-h-[730px] dark:bg-slate-950">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.1, ease: [0.25, 1, 0.5, 1] }}
          className="absolute inset-0 z-0"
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

      {/* Light readability layers: warm cream at the bottom, soft veil on the left. */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#faf6ef] via-[#faf6ef]/55 to-transparent dark:from-slate-950 dark:via-slate-950/55" />
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#faf6ef]/85 via-[#faf6ef]/40 to-transparent dark:from-slate-950/85 dark:via-slate-950/40" />
      <div className="pointer-events-none absolute -left-24 top-1/4 z-10 h-72 w-72 rounded-full bg-brand/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 bottom-10 z-10 h-56 w-56 rounded-full bg-gold/10 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 z-10 hidden bg-slate-900/15 md:block" />

      <Container className="relative z-20 pb-12 pt-10 sm:pb-16">
        <div className="max-w-2xl text-slate-900">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-700 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.6)]" />
            Research &amp; Innovation Society for Youth
          </motion.p>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.55 }}
            >
              <h1 className="mt-4 text-3xl font-black leading-[1.02] tracking-tight text-slate-900 [text-shadow:0_1px_2px_rgba(255,255,255,0.6)] sm:text-4xl md:text-5xl lg:text-[3.6rem] dark:text-white">
                {slides[currentSlide].title}
              </h1>
              <span className="mt-4 block h-1 w-16 rounded-full bg-gradient-to-r from-brand via-blue-400 to-gold" />
              <p className="mt-3 max-w-xl text-sm font-medium leading-relaxed text-slate-800 sm:text-base dark:text-slate-200">
                {slides[currentSlide].tagline}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={onOpenVolunteerModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-strong px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_-16px_rgba(59,110,168,0.95)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand hover:shadow-[0_18px_36px_-16px_rgba(59,110,168,1)] active:scale-95">
              Join RisyLab <ArrowUpRight className="h-4 w-4" />
            </button>
            <Link to="/research-areas"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white/85 px-5 py-3 text-sm font-semibold text-slate-800 backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/50 hover:bg-white hover:shadow-soft dark:border-slate-600 dark:bg-slate-900/70 dark:text-slate-100">
              Explore research
            </Link>
            <Link to="/webinars" className="inline-flex items-center gap-1.5 px-2 py-3 text-sm font-semibold text-slate-700 transition hover:text-brand-strong">
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-300 transition hover:border-brand hover:text-brand"><Play className="h-3 w-3" /></span>
              Weekly webinars
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-5">
            <dl className="flex items-center gap-5">
              {stats.map(({ value, label }) => (
                <div key={label}>
                  <dt className="text-xl font-black tabular-nums text-slate-900 sm:text-2xl dark:text-white">{value ?? '—'}</dt>
                  <dd className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</dd>
                </div>
              ))}
            </dl>
            <span className="hidden h-8 w-px bg-slate-300 sm:block" />
            <SocialIcons variant="dark" className="hidden sm:flex" />
          </div>

          {nextWebinar?.startsAt && (
            <div className="mt-6 max-w-xl rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-soft backdrop-blur dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Next webinar</p>
                  <p className="mt-1 truncate text-sm font-bold text-slate-900 sm:text-base dark:text-white">{nextWebinar.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{formatDateTime(nextWebinar.startsAt)}</p>
                </div>
                <Link to={`/webinars/${nextWebinar.slug}`}
                  className=" inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-strong px-4 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-brand">
                  Register <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-3">
                <Countdown value={nextWebinar.startsAt} tiles tone="light" className="text-slate-900" />
              </div>
            </div>
          )}
        </div>
      </Container>

      <div className="absolute inset-x-0 bottom-3 z-20">
        <Container className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                className="flex h-9 w-9 items-center justify-center"
                aria-label={`Go to slide ${idx + 1}`}
              >
                <span className={`h-1.5 rounded-full transition-all duration-300 ${currentSlide === idx ? 'w-7 bg-brand-strong' : 'w-1.5 bg-slate-400/50 hover:bg-slate-500/70'}`} />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={prevSlide} aria-label="Previous slide"
              className="rounded-full border border-slate-200 bg-white/85 p-2.5 text-slate-700 backdrop-blur transition hover:bg-white dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-900">
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button onClick={nextSlide} aria-label="Next slide"
              className="rounded-full border border-slate-200 bg-white/85 p-2.5 text-slate-700 backdrop-blur transition hover:bg-white dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-900">
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </Container>
      </div>
    </section>
  );
};

export default Hero;
