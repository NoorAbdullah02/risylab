import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BadgeCheck, BookOpen, CalendarDays, CornerDownLeft, FlaskConical, Mail, Search, UserPlus, Users } from 'lucide-react';
import { navigate } from '../router';

type Item = { title: string; hint: string; url: string; Icon?: React.ElementType };

const QUICK: Item[] = [
  { title: 'Join RisyLab', hint: 'Free membership', url: '/join', Icon: UserPlus },
  { title: 'Webinars', hint: 'Schedule and registration', url: '/webinars', Icon: CalendarDays },
  { title: 'Projects', hint: 'What teams are working on', url: '/projects', Icon: FlaskConical },
  { title: 'Publications', hint: 'Papers and reports', url: '/publications', Icon: BookOpen },
  { title: 'Members', hint: 'The people', url: '/members', Icon: Users },
  { title: 'Verify a document', hint: 'Member card or certificate', url: '/verify', Icon: BadgeCheck },
  { title: 'Contact', hint: 'Email the team', url: '/contact', Icon: Mail },
];

/** Any button can open the palette without sharing state. */
export const openPalette = () => window.dispatchEvent(new Event('risy:palette'));

/** Ctrl/⌘ + K: jump to any page, or search the whole site. */
export const CommandPalette: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('risy:palette', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('risy:palette', onOpen);
    };
  }, []);

  // Focus moves into the dialog, the page stays still, and focus returns on close.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setQuery('');
    input.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  const term = query.trim();
  useEffect(() => {
    setActive(0);
    setFound([]);
    if (term.length < 2) { setBusy(false); return; }
    setBusy(true);
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        const payload = await response.json();
        setFound((payload.data || []).slice(0, 12).map((row: any) => ({ title: row.title, hint: row.type, url: row.url })));
        setBusy(false);
      } catch {
        if (!controller.signal.aborted) setBusy(false);
      }
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [term]);

  if (!open) return null;

  const pages = QUICK.filter((item) => `${item.title} ${item.hint}`.toLowerCase().includes(term.toLowerCase()));
  const items = [...pages, ...found];

  const go = (item?: Item) => {
    if (!item) return;
    setOpen(false);
    navigate(item.url);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') setOpen(false);
    else if (event.key === 'Tab') event.preventDefault();
    else if (event.key === 'ArrowDown') { event.preventDefault(); setActive((i) => (items.length ? (i + 1) % items.length : 0)); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActive((i) => (items.length ? (i - 1 + items.length) % items.length : 0)); }
    else if (event.key === 'Enter') { event.preventDefault(); go(items[active]); }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/60 p-4 pt-[12vh] backdrop-blur-md" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <div role="dialog" aria-modal="true" aria-label="Search RisyLab" onKeyDown={onKeyDown}
        className="page-enter w-full max-w-xl overflow-hidden rounded-3xl border border-gold/30 bg-[#0b1224] text-white shadow-[0_40px_90px_-30px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-3 border-b border-white/10 px-5">
          <Search className="h-4 w-4 shrink-0 text-gold" />
          <input ref={input} value={query} onChange={(event) => setQuery(event.target.value)}
            role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={items[active] ? `palette-${active}` : undefined}
            placeholder="Search projects, people, webinars…"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-white !outline-none !ring-0 !shadow-none placeholder:text-slate-400" />
          <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-white/15 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">ESC</button>
        </div>
        <ul id="palette-list" role="listbox" className="max-h-[52vh] overflow-y-auto p-2">
          {items.map((item, index) => {
            const Icon = item.Icon || ArrowRight;
            const on = index === active;
            return (
              <li key={`${item.url}-${item.title}`} id={`palette-${index}`} role="option" aria-selected={on}>
                <button type="button" tabIndex={-1} onMouseMove={() => setActive(index)} onClick={() => go(item)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${on ? 'bg-white/10' : ''}`}>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${on ? 'border-gold/60 text-gold' : 'border-white/10 text-slate-300'}`}><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{item.title}</span>
                    <span className="block truncate text-xs capitalize text-slate-400">{item.hint}</span>
                  </span>
                  {on && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-gold" />}
                </button>
              </li>
            );
          })}
          {!items.length && <li className="px-3 py-8 text-center text-sm text-slate-400">{busy ? 'Searching…' : `Nothing found for “${term}”.`}</li>}
        </ul>
      </div>
    </div>
  );
};
