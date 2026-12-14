import React, { useState } from 'react';
import { Facebook, Instagram, Linkedin, Youtube, ArrowUp, Loader2, MapPin, Send } from 'lucide-react';
import { Container } from './ui';
import { Link } from '../router';
import { api } from '../lib/api';
const logo = '/icon-192.png';
import founderPhoto from '../../assets/img/team/mitul.webp';

const columns = [
  { title: 'Organisation', links: [['About', '/about'], ['Mission & vision', '/mission'], ['Leadership', '/leadership'], ['Teams', '/teams'], ['Members', '/members'], ['Join RisyLab', '/join']] },
  { title: 'Research', links: [['Research areas', '/research-areas'], ['Projects', '/projects'], ['Publications', '/publications'], ['AI agents', '/agents'], ['Resources', '/resources']] },
  { title: 'Programmes', links: [['Webinars', '/webinars'], ['Events', '/events'], ['Workshops', '/workshops'], ['Competitions', '/competitions'], ['Gallery', '/gallery'], ['News', '/news']] },
];

const socials = [
  ['Facebook', 'https://www.facebook.com/sabbirhmitul', Facebook],
  ['Instagram', 'https://www.instagram.com/sabbirhmitul/', Instagram],
  ['YouTube', 'https://www.youtube.com/@sabbirhmitul', Youtube],
  ['LinkedIn', 'https://www.linkedin.com/in/sabbirhmitul/', Linkedin],
] as const;

export const SiteFooter: React.FC = () => {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    setState('busy');
    try {
      const result = await api<{ message: string }>('/newsletter/subscribe', { method: 'POST', body: JSON.stringify({ email }) });
      setMessage(result.message);
      setState('done');
      setEmail('');
    } catch (problem: any) {
      setMessage(problem.message);
      setState('error');
    }
  };

  return (
    <footer className="safe-bottom relative mt-8 overflow-hidden border-t border-slate-200 bg-[#f8f4ec] text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/40 to-transparent" />
      <span className="pointer-events-none absolute -bottom-6 right-2 select-none text-[5.5rem] font-black leading-none tracking-tighter text-slate-900/[0.04] sm:text-[8rem] dark:text-white/[0.04]">RisyLab</span>

      <Container className="relative">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-200 py-5 sm:flex-row sm:items-center dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl ring-1 ring-slate-200 sm:h-16 sm:w-16 dark:ring-slate-700">
              <img src={founderPhoto} alt="Sabbir H. Mitul, founder of RisyLab" loading="eager" decoding="async" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-strong">Founder</p>
              <p className="text-sm font-black text-slate-900 sm:text-base dark:text-white">Sabbir H. Mitul</p>
              <p className="text-[11px] italic text-slate-500">“Empowering youth to make a green world.”</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/contact" className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white/70 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-brand hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">Contact us</Link>
            <Link to="/join" className="inline-flex items-center gap-1.5 rounded-full bg-brand-strong px-3.5 py-3 text-xs font-semibold text-white transition hover:bg-brand">Join RisyLab</Link>
          </div>
        </div>

        <div className="py-6 sm:py-9">
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="sm:col-span-2 lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <img src={logo} alt="" className="h-10 w-10 rounded-xl object-cover ring-1 ring-slate-200" />
              <div className="min-w-0">
                <p className="text-base font-black leading-tight tracking-tight text-slate-900 dark:text-white">Risy<span className="text-[#3b6ea8]">Lab</span></p>
                <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">Research &amp; Innovation Society for Youth</p>
              </div>
            </div>
            <p className="mt-2 max-w-xs text-xs leading-snug text-slate-600 dark:text-slate-400">
              Youth-led research on water, air, waste, materials and public health.
            </p>
            <div className="mt-1 space-y-0.5 text-xs">
              <p><span className="font-semibold text-brand-strong">Mail:</span> <a className="inline-flex min-h-[44px] items-center text-slate-700 hover:text-brand-strong dark:text-slate-300 dark:hover:text-white" href="mailto:risylab.info@gmail.com">risylab.info@gmail.com</a></p>
              <p><span className="font-semibold text-brand-strong">WhatsApp:</span> <a className="inline-flex min-h-[44px] items-center text-slate-700 hover:text-brand-strong dark:text-slate-300 dark:hover:text-white" href="https://wa.me/8801742299472">+880 1742 299472</a></p>
            </div>
            <div className="mt-3 flex gap-1.5">
              {socials.map(([label, href, Icon]) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label}
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:-translate-y-0.5 hover:border-brand/60 hover:text-brand-strong dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white">
                  <Icon className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:col-span-1 sm:grid-cols-3 lg:col-span-5">
            {columns.map((column) => (
              <div key={column.title}>
                <p className="mb-1.5 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                  {column.title}<span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </p>
                <ul className="space-y-0">
                  {column.links.map(([label, to]) => (
                    <li key={to}>
                      <Link to={to} className="inline-flex min-h-[44px] items-center text-[11px] text-slate-500 transition hover:text-brand-strong sm:text-xs dark:text-slate-400 dark:hover:text-white">{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-soft sm:col-span-1 lg:col-span-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-brand/10 blur-3xl" />
            <div className="relative">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#3b82f6] to-[#1d4ed8] text-white shadow-[0_1px_0_rgba(255,255,255,0.35)_inset,0_8px_18px_-8px_rgba(29,78,216,0.9)]">
                  <Send className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-brand-strong">Newsletter</p>
                  <p className="text-[13px] font-bold leading-tight text-slate-900 dark:text-white">Monthly update</p>
                </div>
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                New sessions, fresh research and open calls. One email a month.
              </p>
              <form onSubmit={subscribe} className="mt-3 space-y-2">
                <div className="relative">
                  <Send className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    aria-label="Email address"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-base text-slate-900 placeholder:text-slate-400 transition focus:border-brand/60 focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <button type="submit" disabled={state === 'busy'}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] px-3 py-3 text-xs font-bold text-white shadow-[0_1px_0_rgba(255,255,255,0.4)_inset,0_10px_22px_-12px_rgba(29,78,216,0.9)] transition hover:-translate-y-0.5 disabled:opacity-60">
                  {state === 'busy' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} Subscribe
                </button>
                <p className="text-center text-[9px] text-slate-400">No spam. Unsubscribe anytime.</p>
                {message && <p className={`text-center text-[10px] ${state === 'error' ? 'text-red-500' : 'text-emerald-600'}`}>{message}</p>}
              </form>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-1.5 border-t border-slate-200 py-3 text-[10px] text-slate-500 sm:flex-row sm:items-center dark:border-slate-800 dark:text-slate-400">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>© {new Date().getFullYear()} RisyLab. All rights reserved.</span>
            <span className="inline-flex items-center gap-1 text-slate-500"><MapPin className="h-2.5 w-2.5" /> Dhaka, Bangladesh</span>
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/privacy" className="inline-flex min-h-[44px] items-center hover:text-brand-strong">Privacy</Link>
            <Link to="/terms" className="inline-flex min-h-[44px] items-center hover:text-brand-strong">Terms</Link>
            <Link to="/faq" className="inline-flex min-h-[44px] items-center hover:text-brand-strong">FAQ</Link>
            <Link to="/verify" className="inline-flex min-h-[44px] items-center hover:text-brand-strong">Verify</Link>
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 text-slate-500 hover:border-brand hover:text-brand-strong dark:border-slate-700 dark:text-slate-400">
              <ArrowUp className="h-3 w-3" />
            </button>
          </div>
        </div>
        </div>
      </Container>
    </footer>
  );
};
