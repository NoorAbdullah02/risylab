import React from 'react';
import { AlertCircle, CalendarPlus, Check, Copy, Facebook, Instagram, Linkedin, Loader2, Mail, MessageCircle, Send, Share2 } from 'lucide-react';
import { countdown, countdownParts } from '../lib/format';
import { downloadIcs, parseStoredTime } from '../lib/ics';


export const Container: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>
);

export const Section: React.FC<{ children: React.ReactNode; className?: string; id?: string }> = ({ children, className = '', id }) => (
  <section id={id} className={`py-14 sm:py-24 ${className}`}>{children}</section>
);


export const PageHero: React.FC<{ eyebrow?: string; title: string; subtitle?: string; children?: React.ReactNode; accent?: 'brand' | 'violet' }> = ({
  eyebrow, title, subtitle, children, accent = 'brand',
}) => {
  const violet = accent === 'violet';
  return (
    <header className={`relative isolate overflow-hidden border-b border-slate-200/70 pt-28 pb-14 sm:pt-32 sm:pb-16 ${violet ? 'bg-[linear-gradient(160deg,#f4f1ff_0%,#faf7f0_100%)] dark:bg-[linear-gradient(160deg,#1e1b2e_0%,#0f0d1a_100%)]' : 'bg-[linear-gradient(160deg,#f3f7fb_0%,#faf7f0_100%)] dark:bg-[linear-gradient(160deg,#0f172a_0%,#020617_100%)]'}`}>
      <div className={`pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_100%_at_100%_0%,${violet ? 'rgba(124,58,237,0.12)' : 'rgba(59,110,168,0.10)'},transparent_55%),radial-gradient(90%_90%_at_0%_100%,rgba(201,154,63,0.10),transparent_60%)]`} />
      <Container className="relative">
        {eyebrow && (
          <p className={`mb-3 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] ${violet ? 'text-[#6d28d9]' : 'text-brand-strong'}`}>
            <span className={`h-px w-5 ${violet ? 'bg-[#7c3aed]/60' : 'bg-brand/60'}`} /> {eyebrow}
          </p>
        )}
        <h1 className="max-w-4xl text-[1.85rem] font-black leading-[1.06] tracking-tight text-slate-900 sm:text-4xl lg:text-[3.2rem] dark:text-white">{title}</h1>
        {subtitle && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">{subtitle}</p>}
        <div className="mt-6 flex items-center gap-2">
          <span className={`h-1 w-14 rounded-full bg-gradient-to-r ${violet ? 'from-[#7c3aed] to-[#a78bfa]' : 'from-brand to-gold'}`} />
          <span className="h-1 w-1.5 rounded-full bg-slate-300" />
        </div>
        {children}
      </Container>
    </header>
  );
};

export const Badge: React.FC<{ children: React.ReactNode; tone?: 'brand' | 'green' | 'gray' | 'amber' | 'red' }> = ({ children, tone = 'brand' }) => {
  const tones: Record<string, string> = {
    brand: 'bg-blue-50 text-brand-strong border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30 dark:text-blue-300',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300',
    red: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300',
    gray: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] ${tones[tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {children}
    </span>
  );
};

export const Card: React.FC<{ children: React.ReactNode; className?: string; style?: React.CSSProperties }> = ({ children, className = '', style }) => (
  <div style={style} className={`premium-card ${className}`}>{children}</div>
);

export const Reveal: React.FC<{ children: React.ReactNode; className?: string; delay?: number }> = ({ children, className = '', delay = 0 }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} className={`transition-all duration-700 ease-out motion-reduce:transition-none ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'} ${className}`}
      style={{ transitionDelay: visible ? `${delay}ms` : '0ms' }}>
      {children}
    </div>
  );
};

export const Loading: React.FC<{ label?: string }> = ({ label = 'Loading' }) => (
  <div className="flex items-center gap-2.5 py-12 text-sm text-slate-500 dark:text-slate-400">
    <Loader2 className="h-4 w-4 animate-spin text-brand" /> {label}…
  </div>
);

export const ErrorBox: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {message}
  </div>
);

export const Empty: React.FC<{ title: string; hint?: string; children?: React.ReactNode }> = ({ title, hint, children }) => (
  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/40">
    <p className="text-base font-semibold text-slate-700 dark:text-slate-200">{title}</p>
    {hint && <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">{hint}</p>}
    {children && <div className="mt-5">{children}</div>}
  </div>
);

export const Prose: React.FC<{ text: string; className?: string }> = ({ text, className = '' }) => (
  <div className={`prose-lite text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 ${className}`}>
    {text.split(/\n{2,}/).map((block, index) => (
      <p key={index}>{block.split('\n').map((line, i) => <React.Fragment key={i}>{i > 0 && <br />}{line}</React.Fragment>)}</p>
    ))}
  </div>
);

export const ShareBar: React.FC<{ title: string; className?: string }> = ({ title, className = '' }) => {
  const [copied, setCopied] = React.useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const links = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`, Icon: MessageCircle },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, Icon: Facebook },
    { label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, Icon: Linkedin },
    { label: 'Telegram', href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`, Icon: Send },
    { label: 'Email', href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`, Icon: Mail },
  ];
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {links.map(({ label, href, Icon }) => (
        <a key={label} href={href} target="_blank" rel="noreferrer" title={`Share on ${label}`} aria-label={`Share on ${label}`}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-300 sm:h-9 sm:w-9">
          <Icon className="h-4 w-4" />
        </a>
      ))}
      {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
        <button type="button" title="Share" aria-label="Share"
          onClick={() => { navigator.share({ title, url }).catch(() => { /* user closed the sheet */ }); }}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-300 sm:h-9 sm:w-9">
          <Share2 className="h-4 w-4" />
        </button>
      )}
      <button type="button" title="Copy link" aria-label="Copy link"
        onClick={async () => {
          const fallback = () => {
            try {
              const box = Object.assign(document.createElement('textarea'), { value: url });
              box.style.cssText = 'position:fixed;opacity:0';
              document.body.appendChild(box);
              box.select();
              document.execCommand('copy');
              box.remove();
              return true;
            } catch { return false; }
          };
          let ok = false;
          try { await navigator.clipboard.writeText(url); ok = true; } catch { ok = fallback(); }
          if (ok) { setCopied(true); setTimeout(() => setCopied(false), 1800); }
        }}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-300">
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
  );
};

/** "Add to calendar" button. Makes an .ics file that Google, Apple and Outlook calendars open. */
export const AddToCalendar: React.FC<{
  title: string;
  startsAt?: string | null;
  endsAt?: string | null;
  durationMin?: number | null;
  location?: string | null;
  description?: string | null;
  url?: string | null;
  label?: string;
  className?: string;
}> = ({ title, startsAt, endsAt, durationMin, location, description, url, label = 'Add to calendar', className = '' }) => {
  if (!parseStoredTime(startsAt)) return null;
  return (
    <button
      type="button"
      onClick={() => downloadIcs({ title, startsAt, endsAt, durationMin, location, description, url: url || window.location.href })}
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-300 ${className}`}
    >
      <CalendarPlus className="h-3.5 w-3.5" /> {label}
    </button>
  );
};

/** Live countdown. Updates every second and respects reduced motion. */
export const Countdown: React.FC<{ value?: string | null; className?: string; dot?: boolean; tiles?: boolean; tone?: 'light' | 'dark' }> = ({
  value, className = '', dot = true, tiles = false, tone = 'light',
}) => {
  const [text, setText] = React.useState(() => countdown(value));
  const [parts, setParts] = React.useState(() => countdownParts(value));

  React.useEffect(() => {
    if (!value) return;
    const tick = () => {
      setText(countdown(value));
      setParts(countdownParts(value));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [value]);

  if (!value) return null;

  if (tiles) {
    if (parts.started) {
      return (
        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${className}`}>
          <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-brand-strong" aria-hidden="true" /> Started
        </span>
      );
    }
    const units = [
      { key: 'd', label: 'days', value: parts.days, show: parts.days > 0 },
      { key: 'h', label: 'hrs', value: parts.hours, show: true },
      { key: 'm', label: 'min', value: parts.minutes, show: true },
      { key: 's', label: 'sec', value: parts.seconds, show: true },
    ].filter((unit) => unit.show);
    const dark = tone === 'dark';
    return (
      <div className={`flex items-end gap-2 ${className}`} role="timer" aria-label={text}>
        {units.map((unit) => (
          <div key={unit.key}
            className={`count-tile relative min-w-[62px] overflow-hidden rounded-2xl border px-3 py-2.5 text-center transition-all duration-300 hover:-translate-y-0.5 ${
              dark
                ? 'border-white/20 bg-white/10 shadow-[0_10px_28px_-14px_rgba(0,0,0,0.6)] backdrop-blur'
                : 'border-slate-200/80 bg-gradient-to-b from-white to-slate-50 shadow-[0_10px_28px_-16px_rgba(15,23,42,0.35)] dark:border-slate-700 dark:from-slate-900 dark:to-slate-950'
            } ${unit.key === 's' ? (dark ? 'shadow-[0_0_22px_-4px_rgba(37,99,235,0.7)]' : 'shadow-[0_0_22px_-4px_rgba(37,99,235,0.45)]') : ''}`}>
            <span className={`pointer-events-none absolute inset-x-0 top-0 h-px ${dark ? 'bg-gradient-to-r from-transparent via-white/50 to-transparent' : 'bg-gradient-to-r from-transparent via-brand/50 to-transparent'}`} />
            <span className={`block text-2xl font-black leading-none tabular-nums ${dark ? 'text-white' : 'text-slate-900 dark:text-white'}`}>{String(unit.value).padStart(2, '0')}</span>
            <span className={`mt-1.5 block text-[9px] font-bold uppercase tracking-[0.18em] ${dark ? 'text-white/60' : 'text-slate-400'}`}>{unit.label}</span>
          </div>
        ))}
        <span className={`pb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] ${dark ? 'text-white/60' : 'text-slate-400'}`}>left</span>
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 tabular-nums ${className}`}>
      {dot && text !== 'Started' && <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-brand-strong" aria-hidden="true" />}
      <span className="tabular-nums">{text}</span>
    </span>
  );
};

export const CtaBand: React.FC<{ title: string; text: string; primary?: { label: string; to: string }; secondary?: { label: string; to: string } }> = ({ title, text, primary, secondary }) => (
  <div className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-gradient-to-br from-white to-[#f6f4ee] px-6 py-8 text-slate-900 shadow-soft sm:px-10 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950 dark:text-white">
    <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-brand/10 blur-3xl" />
    <div className="pointer-events-none absolute -bottom-20 left-1/4 h-40 w-40 rounded-full bg-gold/15 blur-3xl" />
    <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div className="max-w-xl">
        <h2 className="text-xl font-black sm:text-2xl">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{text}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {primary && <a href={primary.to} className="btn-primary">{primary.label}</a>}
        {secondary && <a href={secondary.to} className="btn-outline">{secondary.label}</a>}
      </div>
    </div>
  </div>
);

export const Stat: React.FC<{ value: React.ReactNode; label: string }> = ({ value, label }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center dark:border-slate-800 dark:bg-slate-900">
    <div className="text-2xl font-black text-brand">{value}</div>
    <div className="mt-1 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
  </div>
);

export const InstagramIcon = Instagram;
