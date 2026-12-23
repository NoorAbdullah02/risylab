import React from 'react';
import { AlertCircle, ArrowUp, CalendarPlus, Check, Copy, Facebook, Instagram, Linkedin, Loader2, Mail, MessageCircle, Search, Send, Share2 } from 'lucide-react';
import { countdown, countdownParts } from '../lib/format';
import { downloadIcs, parseStoredTime } from '../lib/ics';
import { Link } from '../router';
import MoleculeField from './MoleculeField';


export const Container: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => {
  // A caller can narrow the container with a max-w-* class; do not let max-w-7xl win.
  const narrow = className.split(/\s+/).some((name) => name.startsWith('max-w-') || name.includes(':max-w-'));
  return <div className={`mx-auto w-full ${narrow ? '' : 'max-w-7xl'} px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
};

export const Section: React.FC<{ children: React.ReactNode; className?: string; id?: string }> = ({ children, className = '', id }) => (
  <section id={id} className={`py-14 sm:py-20 ${className}`}>{children}</section>
);

/** Tracks the pointer inside an element and writes normalised --mx/--my.
 *  Powers the `.spotlight` glow. Returns a ref to attach. */
export const useSpotlight = <T extends HTMLElement>() => {
  const ref = React.useRef<T>(null);
  const onMove = React.useCallback((event: React.PointerEvent<T>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    el.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }, []);
  return { ref, onPointerMove: onMove };
};

/** Leans a card toward the cursor with a 3D tilt. Attach to a `.tilt` element. */
export const useTilt = <T extends HTMLElement>(max = 6) => {
  const ref = React.useRef<T>(null);
  const onMove = React.useCallback((event: React.PointerEvent<T>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty('--ry', `${px * max * 2}deg`);
    el.style.setProperty('--rx', `${-py * max * 2}deg`);
  }, [max]);
  const onLeave = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--rx', '0deg');
  }, []);
  return { ref, onPointerMove: onMove, onPointerLeave: onLeave };
};

/** Adds `.in` when the element scrolls into view, once. */
export const useInView = (threshold = 0.2) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const [inView, setInView] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { setInView(true); obs.disconnect(); }
      });
    }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
};

/** Staggered reveal for a row of children. Set `--i` on each child. */
export const Stagger: React.FC<{ children: React.ReactNode; className?: string; threshold?: number }> = ({
  children, className = '', threshold = 0.15,
}) => {
  const { ref, inView } = useInView(threshold);
  return (
    <div ref={ref} data-stagger="" className={`${inView ? 'in' : ''} ${className}`}>
      {children}
    </div>
  );
};

/** Counts a number up the first time it enters the viewport. */
export const CountUp: React.FC<{
  value: number | string;
  duration?: number;
  className?: string;
  suffix?: string;
}> = ({ value, duration = 1400, className = '', suffix = '' }) => {
  const target = typeof value === 'number' ? value : Number(String(value).replace(/[^\d.]/g, ''));
  const { ref, inView } = useInView(0.4);
  // Start at the real value so numbers are correct before they animate.
  const [shown, setShown] = React.useState(() => (Number.isFinite(target) && target > 0 ? target : 0));

  React.useEffect(() => {
    if (!inView || !Number.isFinite(target) || target <= 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(target); return; }
    setShown(0);
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(target * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, target, duration]);

  if (!Number.isFinite(target) || target <= 0) {
    return <span ref={ref} className={className}>{value}{suffix}</span>;
  }
  return <span ref={ref} className={className}>{shown.toLocaleString()}{suffix}</span>;
};

/** Splits text into words that rise in sequence. Purely decorative.
 *  `accent` wraps one word in the moving gradient for emphasis. */
export const Kinetic: React.FC<{ text: string; accent?: string; className?: string }> = ({ text, accent, className = '' }) => (
  <span className={`kinetic ${className}`} aria-hidden="true">
    {text.split(' ').map((word, index) => (
      <React.Fragment key={`${word}-${index}`}>
        <span style={{ ['--i' as string]: index } as React.CSSProperties}>
          {accent && word.replace(/[^a-z]/gi, '').toLowerCase() === accent.toLowerCase() ? (
            <span className="gradient-text">{word}</span>
          ) : (
            word
          )}
        </span>{' '}
      </React.Fragment>
    ))}
  </span>
);

/** Drifting blurred blobs behind a section. Decorative only. */
export const Aurora: React.FC<{ colors?: string[]; className?: string }> = ({
  colors = ['rgba(59,110,168,0.5)', 'rgba(201,154,63,0.42)', 'rgba(96,165,250,0.4)'],
  className = '',
}) => (
  <div className={`aurora ${className}`} aria-hidden="true">
    {colors.map((color, index) => (
      <span
        key={color}
        style={{
          background: color,
          width: `${46 + index * 16}%`,
          aspectRatio: '1',
          left: `${index * 26 - 8}%`,
          top: `${index % 2 === 0 ? -18 : 34}%`,
          animationDelay: `${index * -6}s`,
        }}
      />
    ))}
  </div>
);

/** Infinite marquee. Pass `items` twice the visible set for a seamless loop. */
export const Marquee: React.FC<{
  children: React.ReactNode;
  className?: string;
  slow?: boolean;
}> = ({ children, className = '', slow = false }) => (
  <div
    className={`marquee relative overflow-hidden ${className}`}
    style={{ maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)' }}
  >
    <div className={`marquee-track ${slow ? 'marquee-slow' : ''}`}>
      <div className="flex shrink-0 items-center">{children}</div>
      <div className="flex shrink-0 items-center" aria-hidden="true">{children}</div>
    </div>
  </div>
);

/** Floating "back to top" control with a scroll-progress ring. Sits on the
 *  left so it never collides with the assistant bubble on the right. It only
 *  appears when its round footprint is free of page content, so on phones it
 *  stays out of the way and the footer button remains the way back up. The
 *  ring is written straight to the DOM, so scrolling costs no re-render. */
export const BackToTop: React.FC = () => {
  const [visible, setVisible] = React.useState(false);
  const ringRef = React.useRef<SVGCircleElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    const circumference = 2 * Math.PI * 18;
    const INTERACTIVE = 'a, button, input, textarea, select, summary, label, img, picture, video, canvas';
    const TEXT_TAGS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'DT', 'DD', 'SPAN', 'STRONG', 'EM', 'SMALL', 'BLOCKQUOTE', 'FIGCAPTION', 'TD', 'TH', 'CODE', 'PRE']);
    const isContent = (node: Element) => {
      if (node.matches(INTERACTIVE) || !!node.closest('a, button, label, summary')) return true;
      if (TEXT_TAGS.has(node.tagName) && (node.textContent || '').trim()) return true;
      return [...node.childNodes].some((child) => child.nodeType === 3 && (child.textContent || '').trim());
    };
    let frame = 0;
    let settle = 0;

    // The full button sits at left-4 / bottom-5 and is 48px wide. Look at what
    // is under that spot; if any text, link, button or image is there, stay hidden.
    const spotIsFree = () => {
      const size = 48;
      const left = 16;
      const top = window.innerHeight - 20 - size;
      // Dense grid, same as the chat launcher: sample close to every edge so a
      // text line or control that only clips the footprint still counts.
      for (const fx of [0.05, 0.25, 0.5, 0.75, 0.95]) {
        for (const fy of [0.06, 0.25, 0.5, 0.75, 0.94]) {
          const stack = document.elementsFromPoint(left + size * fx, top + size * fy);
          if (stack.some((node) => !(buttonRef.current && buttonRef.current.contains(node)) && isContent(node))) return false;
        }
      }
      // A line box can still sit just inside an edge without touching a sample
      // point. Check the exact text line boxes and controls under the button.
      const overlap = (r: DOMRect | { left: number; right: number; top: number; bottom: number; width: number; height: number }) =>
        r.width > 1 && r.height > 1 &&
        r.right > left + 0.5 && r.left < left + size - 0.5 &&
        r.bottom > top + 0.5 && r.top < top + size - 0.5;
      const skipNode = (el: Element) => !!el.closest('.sr-only, [aria-hidden="true"], .select-none, script, style, noscript, .chat-launcher') || !!(buttonRef.current && buttonRef.current.contains(el));
      for (const el of document.querySelectorAll(INTERACTIVE)) {
        if (skipNode(el)) continue;
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || style.position === 'fixed') continue;
        if (overlap(el.getBoundingClientRect())) return false;
      }
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        if (!(node.textContent || '').trim()) continue;
        const parent = node.parentElement;
        if (!parent || skipNode(parent)) continue;
        const style = getComputedStyle(parent);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const line of Array.from(range.getClientRects())) {
          if (overlap(line)) return false;
        }
      }
      return true;
    };

    const drawRing = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(circumference * (1 - ratio));
      return max;
    };

    const check = () => {
      settle = 0;
      const max = drawRing();
      // Hide near the bottom: the footer carries its own control, and a fixed
      // button would sit on top of the footer text.
      const atBottom = max - window.scrollY < 260;
      const eligible = window.scrollY > 700 && !atBottom;
      setVisible(eligible && spotIsFree());
    };

    const onScroll = () => {
      // Hide while the page moves, then show again once it stops on a clear spot.
      setVisible(false);
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; drawRing(); });
      window.clearTimeout(settle);
      settle = window.setTimeout(check, 140);
    };

    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', onScroll);
    return () => {
      window.clearTimeout(settle);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('load', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  if (!visible) return null;

  const toTop = () => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={toTop}
      aria-label="Back to top"
      title="Back to top"
      className="group fixed bottom-5 left-4 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-600 shadow-[0_16px_34px_-20px_rgba(15,23,42,0.7)] backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:border-brand/40 hover:text-brand-strong dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:border-brand/50 dark:hover:text-white"
    >
      <svg viewBox="0 0 44 44" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="back-to-top-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3b6ea8" />
            <stop offset="100%" stopColor="#c9a63f" />
          </linearGradient>
        </defs>
        <circle
          ref={ringRef}
          cx="22" cy="22" r="18"
          fill="none"
          stroke="url(#back-to-top-ring)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * 18}
          strokeDashoffset={2 * Math.PI * 18}
        />
      </svg>
      <ArrowUp className="relative h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5" />
    </button>
  );
};

/** One heading style for every section: kicker, title, subtitle. */
export const SectionHeading: React.FC<{
  kicker: string;
  title: React.ReactNode;
  subtitle?: string;
  align?: 'center' | 'left';
  /** `none` when the heading sits inside a flex row that already provides the gap. */
  gap?: 'default' | 'none';
  className?: string;
}> = ({ kicker, title, subtitle, align = 'center', gap = 'default', className = '' }) => {
  const { ref, inView } = useInView(0.3);
  return (
  <div
    ref={ref}
    className={`${align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'} ${gap === 'default' ? 'mb-9 sm:mb-12' : ''} ${inView ? 'in' : ''} ${className}`}
  >
    <p className={`kicker ${align === 'center' ? 'justify-center' : ''}`}>{kicker}</p>
    <h2 className="mt-3 text-[1.85rem] font-black leading-[1.08] tracking-tight text-slate-900 sm:text-[2.15rem] md:text-[2.65rem] dark:text-white">
      {title}
    </h2>
    {subtitle && (
      <p className="mt-4 text-[15px] leading-relaxed text-slate-600 sm:text-[1.05rem] dark:text-slate-300">{subtitle}</p>
    )}
    {align === 'center' && (
      <span className="draw-rule mt-5 inline-block h-1 w-16 rounded-full bg-gradient-to-r from-brand via-blue-400 to-gold" aria-hidden="true" />
    )}
  </div>
  );
};

export const PageHero: React.FC<{ eyebrow?: string; title: string; subtitle?: string; children?: React.ReactNode; accent?: 'brand' | 'violet' }> = ({
  eyebrow, title, subtitle, children, accent = 'brand',
}) => {
  const violet = accent === 'violet';
  return (
    // Carries its own "dark" class, so anything placed inside reads on the ink surface.
    <header className="dark obsidian relative isolate overflow-hidden pt-24 pb-12 text-white sm:pt-32 sm:pb-16">
      <div className="dots-grid pointer-events-none absolute inset-0 -z-10 opacity-30" aria-hidden="true" />
      <MoleculeField rgb={violet ? '167,139,250' : '226,189,116'} className="-z-10 [mask-image:linear-gradient(to_right,transparent_35%,#000_90%)]" />
      <span className="pointer-events-none absolute -bottom-24 -right-16 -z-10 h-72 w-72 rounded-full border border-[#e2bd74]/20" aria-hidden="true" />
      <span className="pointer-events-none absolute -bottom-36 -right-28 -z-10 h-[26rem] w-[26rem] rounded-full border border-[#e2bd74]/10" aria-hidden="true" />
      {eyebrow && <span className="hero-echo" aria-hidden="true">{eyebrow}</span>}
      <Container className="relative">
        {eyebrow && (
          <p className={`mb-4 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.3em] ${violet ? 'text-violet-300' : 'text-[#e2bd74]'}`}>
            <span className="h-px w-8 bg-current opacity-60" /> {eyebrow}
          </p>
        )}
        <h1 className="max-w-4xl text-[1.9rem] font-black leading-[1.08] tracking-tight text-slate-900 sm:text-4xl md:text-[2.75rem] lg:text-[3.1rem] dark:text-white">
          <span className="sr-only">{title}</span>
          <Kinetic key={title} text={title} />
        </h1>
        {subtitle && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">{subtitle}</p>}
        <div className="mt-6 flex items-center gap-2">
          <span className={`h-1 w-14 rounded-full bg-gradient-to-r ${violet ? 'from-[#7c3aed] to-[#a78bfa]' : 'from-[#f6e3b4] to-[#c9973f]'}`} />
          <span className="h-1 w-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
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
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${tones[tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {children}
    </span>
  );
};

export const Card: React.FC<{ children: React.ReactNode; className?: string; style?: React.CSSProperties }> = ({ children, className = '', style }) => (
  <div style={style} className={`premium-card ${className}`}
    onPointerMove={(event) => {
      const box = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`);
      event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`);
    }}>{children}</div>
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
    }, { threshold: 0.05, rootMargin: '0px 0px -10% 0px' });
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
  <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-[#f9f5ec] px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900/40">
    <span className="empty-rings" aria-hidden="true"><Search className="h-5 w-5" /></span>
    <p className="relative mt-7 text-base font-semibold text-slate-800 dark:text-slate-100">{title}</p>
    {hint && <p className="relative mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">{hint}</p>}
    {children && <div className="relative mt-5">{children}</div>}
    <div className="relative mt-6 flex flex-wrap justify-center gap-2 text-xs font-semibold">
      {[['Webinars', '/webinars'], ['Projects', '/projects'], ['Contact us', '/contact']].map(([label, to]) => (
        <Link key={to} to={to} className="rounded-full border border-[#e2bd74]/50 bg-white px-4 py-2.5 text-slate-700 transition hover:-translate-y-0.5 hover:border-[#c9973f] hover:text-[#8a601c] dark:bg-slate-900 dark:text-slate-200">{label}</Link>
      ))}
    </div>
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
            <span className={`mt-1.5 block text-[11px] font-bold uppercase tracking-[0.16em] ${dark ? 'text-white/70' : 'text-slate-600 dark:text-slate-400'}`}>{unit.label}</span>
          </div>
        ))}
        <span className={`pb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] ${dark ? 'text-white/70' : 'text-slate-600 dark:text-slate-400'}`}>left</span>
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
  <div className="group relative overflow-hidden rounded-3xl border border-brand/20 bg-gradient-to-br from-brand-soft via-white to-[#faf7f0] px-6 py-8 text-slate-900 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-soft-lg sm:px-10 dark:border-brand/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 dark:text-white">
    <span className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-brand-strong via-brand to-gold" />
    <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-brand/10 blur-3xl transition duration-700 group-hover:bg-brand/25" />
    <div className="pointer-events-none absolute -bottom-20 left-1/4 h-40 w-40 rounded-full bg-gold/15 blur-3xl transition duration-700 group-hover:bg-gold/25" />
    <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div className="max-w-xl">
        <h2 className="text-xl font-black sm:text-2xl">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{text}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {primary && <Link to={primary.to} className="btn-primary">{primary.label}</Link>}
        {secondary && <Link to={secondary.to} className="btn-outline">{secondary.label}</Link>}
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
