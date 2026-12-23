import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, ArrowUpRight, BookOpen, CalendarDays, ChevronDown, FlaskConical, Mail, Menu, Moon, Sun, Users, Building2, X } from 'lucide-react';
import { openPalette } from './CommandPalette';
import { Container } from './ui';
import { Link, useRouter } from '../router';
const logo = '/icon-192.png';

/** Each mobile-menu block slides in just after the one above it. */
const menuChild = {
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const } },
};

type Item = [string, string];

type Primary = {
  label: string;
  to: string;
  match: string[];
  icon: React.ElementType;
  items: Item[];
};

const primary: Primary[] = [
  {
    label: 'About', to: '/about', icon: Building2,
    match: ['/about', '/mission'],
    items: [['About RisyLab', '/about'], ['Mission & vision', '/mission'], ['Leadership', '/leadership'], ['Teams', '/teams'], ['Members', '/members']],
  },
  {
    label: 'Research', to: '/research-areas', icon: FlaskConical,
    match: ['/research', '/research-areas', '/projects', '/publications'],
    items: [['Research areas', '/research-areas'], ['Projects', '/projects'], ['Publications', '/publications'], ['AI agents', '/agents'], ['Resources', '/resources']],
  },
  {
    label: 'Community', to: '/webinars', icon: CalendarDays,
    match: ['/webinars', '/events', '/workshops', '/competitions'],
    items: [['Webinars', '/webinars'], ['Events', '/events'], ['Workshops', '/workshops'], ['Competitions', '/competitions'], ['Gallery', '/gallery']],
  },
  {
    label: 'Directory', to: '/members', icon: Users,
    match: ['/members', '/teams', '/leadership', '/agents'],
    items: [['Members', '/members'], ['Teams', '/teams'], ['Leadership', '/leadership'], ['Verify a document', '/verify']],
  },
  {
    label: 'Resources', to: '/resources', icon: BookOpen,
    match: ['/resources', '/blog', '/news', '/gallery'],
    items: [['Resource library', '/resources'], ['News', '/news'], ['Blog', '/blog'], ['FAQ', '/faq'], ['Newsletter', '/newsletter']],
  },
  { label: 'Contact', to: '/contact', icon: Mail, match: ['/contact'], items: [] },
];

const groups = [
  { title: 'Organisation', icon: Building2, links: [['About RisyLab', '/about'], ['Mission & vision', '/mission'], ['Leadership', '/leadership'], ['Teams', '/teams'], ['Members', '/members'], ['Contact', '/contact']] },
  { title: 'Research', icon: FlaskConical, links: [['Research areas', '/research-areas'], ['Projects', '/projects'], ['Publications', '/publications'], ['AI agents', '/agents'], ['Resources', '/resources']] },
  { title: 'Programmes', icon: CalendarDays, links: [['Webinars', '/webinars'], ['Events', '/events'], ['Workshops', '/workshops'], ['Competitions', '/competitions'], ['Gallery', '/gallery']] },
  { title: 'More', icon: BookOpen, links: [['News', '/news'], ['Blog', '/blog'], ['FAQ', '/faq'], ['Verify a document', '/verify'], ['Join RisyLab', '/join']] },
];

const ThemeToggle: React.FC<{ tone?: 'light' | 'dark'; labeled?: boolean }> = ({ tone = 'light', labeled = false }) => {
  // Light is the default. Dark only applies when the visitor chooses it.
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('risy-theme') === 'dark'; } catch { return false; }
  });
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    try { localStorage.setItem('risy-theme', dark ? 'dark' : 'light'); } catch { /* private mode */ }
  }, [dark]);
  return (
    <button
      type="button"
      onClick={() => setDark((value) => !value)}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex h-11 shrink-0 items-center justify-center rounded-full border transition ${tone === 'dark' ? 'border-white/35 text-white hover:border-white/70' : 'border-slate-200 text-slate-600 hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-300'} ${labeled ? 'gap-1.5 px-3 text-xs font-semibold' : 'w-11'}`}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {labeled && <span>{dark ? 'Light' : 'Dark'}</span>}
    </button>
  );
};

export const SiteHeader: React.FC = () => {
  const { path } = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      const room = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(room > 0 ? Math.min(100, (window.scrollY / room) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => { setOpen(false); setMenu(null); }, [path]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenu(null);
      setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const isActive = (item: Primary) => item.match.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

  const openMenu = (label: string) => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setMenu(label);
  };
  const queueClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMenu(null), 140);
  };

  // The site uses light heroes now, so the bar is always a light solid surface.
  const overHero = false;

  return (
    <>
      <header
        className="safe-top fixed inset-x-0 top-0 z-40 border-b border-slate-200/70 bg-white/85 shadow-[0_10px_40px_-28px_rgba(15,23,42,0.35)] backdrop-blur-xl transition-all duration-300 dark:border-slate-800 dark:bg-slate-950/85"
      >

        <Container className={`flex items-center justify-between gap-4 transition-all duration-300 ${scrolled ? 'h-14' : 'h-16'}`}>
          <Link to="/" className="group flex shrink-0 items-center gap-2">
            <span className="relative">
              <img src={logo} alt="" className="h-9 w-9 rounded-xl object-cover ring-1 ring-black/5 transition duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:shadow-[0_8px_18px_-10px_rgba(59,110,168,0.9)] dark:ring-white/10" />
              <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/20" />
            </span>
            <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white">Risy<span className="text-[#3b6ea8] dark:text-[#8ec0f5]">Lab</span></span>
          </Link>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
            {primary.map((item) => {
              const active = isActive(item);
              const hasItems = item.items.length > 0;
              return (
                <div key={item.label} className="relative" onMouseEnter={() => hasItems && openMenu(item.label)} onMouseLeave={queueClose}>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    aria-haspopup={hasItems ? 'true' : undefined}
                    aria-expanded={menu === item.label ? 'true' : undefined}
                    onFocus={() => hasItems && openMenu(item.label)}
                    className={`nav-underline inline-flex items-center gap-1 rounded-full px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? overHero
                          ? 'bg-white/15 text-white'
                          : 'bg-brand/10 text-brand dark:bg-brand/20 dark:text-blue-300'
                        : overHero
                          ? 'text-white/85 hover:bg-white/10 hover:text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                    data-active={active ? 'true' : undefined}
                  >
                    {item.label}
                    {hasItems && <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${menu === item.label ? 'rotate-180' : ''}`} />}
                  </Link>

                  {hasItems && menu === item.label && (
                    <div className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2">
                      <div className="page-enter w-[360px] rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.45)] dark:border-slate-800 dark:bg-slate-900">
                        <p className="px-3 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-strong">{item.label}</p>
                        <div className="grid grid-cols-2 gap-0.5">
                          {item.items.map(([label, to]) => (
                            <Link key={to} to={to}
                              className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
                                path === to
                                  ? 'bg-brand/10 font-semibold text-brand'
                                  : 'text-slate-700 hover:bg-slate-50 hover:text-brand dark:text-slate-200 dark:hover:bg-slate-800'
                              }`}>
                              <span className="truncate">{label}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition group-hover:opacity-100" />
                            </Link>
                          ))}
                        </div>
                        <Link to={item.to} className="mt-1 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-brand dark:bg-slate-800/60 dark:text-slate-300">
                          Open {item.label.toLowerCase()} <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button type="button" onClick={openPalette} aria-label="Search (Ctrl+K)" title="Search (Ctrl+K)"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-full border border-slate-200 text-slate-600 transition hover:border-gold hover:text-brand-strong dark:border-slate-700 dark:text-slate-300">
              <Search className="h-4 w-4" />
            </button>
            <span className="hidden xl:inline-flex"><ThemeToggle tone={overHero ? 'dark' : 'light'} labeled /></span>
            <span className="xl:hidden"><ThemeToggle tone={overHero ? 'dark' : 'light'} /></span>
            <Link to="/join" className="conic-border hidden rounded-full shadow-[0_8px_22px_-6px_rgba(59,110,168,0.9)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-6px_rgba(59,110,168,1)] sm:inline-flex">
              <span className="cta-gradient inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-white">
                Join RisyLab <ArrowUpRight className="h-4 w-4" />
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full border lg:hidden ${overHero ? 'border-white/35 text-white' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </Container>

        {/* Reading progress: a thin brand line that shows how far down the page you are. */}
        <div className={`absolute inset-x-0 bottom-0 h-[2px] transition-opacity duration-300 ${scrolled ? 'opacity-100' : 'opacity-0'}`}>
          <div className="h-full bg-gradient-to-r from-brand via-blue-400 to-amber-400 transition-[width] duration-150" style={{ width: `${progress}%` }} />
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-slate-950 lg:hidden"
          >
            <div className="safe-top flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
              <span className="flex items-center gap-2">
                <img src={logo} alt="" className="h-8 w-8 rounded-lg object-cover" />
                <span className="text-lg font-black text-slate-900 dark:text-white">RisyLab</span>
              </span>
              <div className="flex items-center gap-2">
                <ThemeToggle labeled />
                <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <motion.div
              className="flex-1 overflow-y-auto p-5"
              initial="hidden"
              animate="shown"
              variants={{ shown: { transition: { staggerChildren: 0.04, delayChildren: 0.06 } } }}
            >
              <motion.div variants={menuChild} className="mb-5 grid grid-cols-2 gap-2">
                {primary.filter((item) => ['About', 'Research', 'Community', 'Resources'].includes(item.label)).map((item) => (
                  <Link key={item.label} to={item.to}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-800 transition active:scale-[0.98] hover:border-brand/40 hover:bg-brand/5 dark:border-slate-800 dark:text-slate-100 dark:hover:bg-slate-900">
                    <item.icon className="h-4 w-4 text-brand" /> {item.label}
                  </Link>
                ))}
              </motion.div>

              {groups.map((group) => (
                <motion.div key={group.title} variants={menuChild} className="mb-5">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-strong">
                    <group.icon className="h-3.5 w-3.5" /> {group.title}
                  </p>
                  <div className="grid grid-cols-1 gap-0.5">
                    {group.links.map(([label, to]) => (
                      <Link key={to} to={to}
                        className={`flex items-center justify-between rounded-lg px-3 py-3 text-sm font-medium transition ${
                          path === to ? 'bg-brand/10 text-brand' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}>
                        {label}
                        {path === to ? <span className="h-1.5 w-1.5 rounded-full bg-brand-strong" /> : <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />}
                      </Link>
                    ))}
                  </div>
                </motion.div>
              ))}

              <motion.div variants={menuChild} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">Talk to us</p>
                <a href="mailto:risylab.info@gmail.com" className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <Mail className="h-4 w-4 text-brand" /> risylab.info@gmail.com
                </a>
                <a href="https://wa.me/8801742299472" target="_blank" rel="noreferrer" className="mt-1.5 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  WhatsApp +880 1742 299472
                </a>
              </motion.div>

              <motion.div variants={menuChild}>
                <Link to="/join" className="mt-4 flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-brand-strong to-blue-500 px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_22px_-6px_rgba(59,110,168,0.8)]">
                  Join RisyLab <ArrowUpRight className="h-4 w-4" />
                </Link>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
