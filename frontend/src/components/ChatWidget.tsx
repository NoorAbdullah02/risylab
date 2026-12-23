import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Bot, Check, Copy, MessageSquare, Mic, MicOff, RotateCcw, Sparkles, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { api } from '../lib/api';
import { Link, useRouter } from '../router';

type Chip = { label: string; text: string };
type Message = {
  role: 'user' | 'assistant';
  content: string;
  suggestions?: Chip[];
  timestamp?: number;
  /** Where the answer came from: live site rules, or the AI model. */
  source?: 'ai' | 'rules';
  /** Section names the answer drew on, so the reader can check them. */
  sources?: string[];
  rated?: 'up' | 'down';
};
type Reply = { reply: string; suggestions?: Chip[]; source?: 'ai' | 'rules'; sources?: string[]; to?: string };

const GREETING: Message = {
  role: 'assistant',
  content: 'Hi! I am the RisyLab assistant. Ask me about membership, webinars, events or document checks.',
  timestamp: Date.now(),
  source: 'rules',
};

/** The data block sections, mapped to the page that shows them. */
const SECTION_LINKS: { match: string; to: string; label: string }[] = [
  { match: 'PUBLISHED PROJECTS', to: '/projects', label: 'Projects' },
  { match: 'PUBLICATIONS', to: '/publications', label: 'Publications' },
  { match: 'WEBINARS', to: '/webinars', label: 'Webinars' },
  { match: 'EVENTS', to: '/events', label: 'Events' },
  { match: 'RESOURCES', to: '/resources', label: 'Resources' },
  { match: 'AI AGENTS', to: '/agents', label: 'AI agents' },
  { match: 'POSTS', to: '/news', label: 'News' },
  { match: 'MEMBERS', to: '/members', label: 'Members' },
  { match: 'DEPARTMENTS', to: '/teams', label: 'Teams' },
];

const sectionLinks = (sources: string[] = []) =>
  sources
    .map((source) => SECTION_LINKS.find((item) => source.toUpperCase().includes(item.match)))
    .filter((item, index, list): item is NonNullable<typeof item> => !!item && list.indexOf(item) === index);

const SUGGESTIONS = [
  { label: 'How do I join?', text: 'How do I join RisyLab?' },
  { label: 'Next webinar', text: 'When is the next webinar?' },
  { label: 'Verify a document', text: 'How can I verify a member card or certificate?' },
  { label: 'Contact the team', text: 'How do I contact the team?' },
];


/** Turns plain paths like /join into clickable links, so the bot can guide people. */
const renderText = (text: string) => {
  return text.split(/\n/).map((line, lineIndex) => {
    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    // Match bold, inline code, a markdown link, or a bare site path in one pass.
    const combined = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(\/[a-z0-9/_-]*\)|\/[a-z0-9-]+(?:\/[a-z0-9-]+)*)/g;
    let match: RegExpExecArray | null;
    while ((match = combined.exec(line))) {
      const start = match.index;
      if (start > cursor) nodes.push(line.slice(cursor, start));
      const token = match[0];
      const markdownLink = token.match(/^\[([^\]]+)\]\((\/[a-z0-9/_-]*)\)$/i);
      if (token.startsWith('**')) {
        nodes.push(<strong key={`b-${start}`} className="font-semibold text-slate-900 dark:text-white">{token.slice(2, -2)}</strong>);
      } else if (token.startsWith('`')) {
        nodes.push(<code key={`c-${start}`} className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px] font-mono text-slate-700 dark:bg-slate-700 dark:text-slate-200">{token.slice(1, -1)}</code>);
      } else if (markdownLink) {
        nodes.push(<Link key={`m-${start}`} to={markdownLink[2]} className="font-semibold text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand">{markdownLink[1]}</Link>);
      } else {
        nodes.push(<Link key={`l-${start}`} to={token} className="font-semibold text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand">{token}</Link>);
      }
      cursor = start + token.length;
    }
    if (cursor < line.length) nodes.push(line.slice(cursor));
    return <p key={lineIndex} className={lineIndex > 0 ? 'mt-1.5' : ''}>{nodes}</p>;
  });
};

const MessageBubble: React.FC<{
  message: Message;
  index: number;
  /** Only answers to a real question can be rated; the greeting cannot. */
  rateable: boolean;
  onCopy: (index: number, content: string) => void;
  onRate: (index: number, rating: 'up' | 'down') => void;
  copiedIndex: number | null;
}> = ({ message, index, rateable, onCopy, onRate, copiedIndex }) => {
  const links = message.role === 'assistant' ? sectionLinks(message.sources) : [];
  return (
    <div className={`group flex items-end gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
      {message.role === 'assistant' && (
        <span className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft ring-1 ring-brand/20">
          <Bot className="h-4 w-4 text-brand-strong" />
        </span>
      )}
      <div className="flex max-w-[85%] flex-col gap-1">
        <div
          className={`msg-in rounded-2xl px-3.5 py-3 text-[13px] leading-relaxed ${
            message.role === 'user'
              ? 'rounded-br-md bg-gradient-to-br from-brand-strong to-brand text-white shadow-sm'
              : 'rounded-bl-md border border-slate-200 bg-white text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200'
          }`}
        >
          {renderText(message.content)}
        </div>

        {/* Where the answer came from, and the pages that prove it. */}
        {message.role === 'assistant' && (message.source || links.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 px-1">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                message.source === 'ai'
                  ? 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
              }`}
              title={message.source === 'ai' ? 'Written by the AI model from the site data block' : 'Answered straight from live site data'}
            >
              {message.source === 'ai' ? 'AI answer' : 'Live site data'}
            </span>
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 transition hover:bg-brand hover:text-white dark:bg-slate-800 dark:text-slate-300"
              >
                {link.label} ↗
              </Link>
            ))}
          </div>
        )}

        <div className={`flex items-center gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          <span>{new Date(message.timestamp ?? Date.now()).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
          {message.role === 'assistant' && (
            <>
              <button
                type="button"
                onClick={() => onCopy(index, message.content)}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                aria-label="Copy message"
              >
                {copiedIndex === index ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedIndex === index ? 'Copied' : 'Copy'}
              </button>
              {!message.rated && rateable && (
                <>
                  <button
                    type="button"
                    onClick={() => onRate(index, 'up')}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-slate-100 hover:text-emerald-600 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
                    aria-label="This answer was helpful"
                    title="Helpful"
                  >
                    <ThumbsUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRate(index, 'down')}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800 dark:hover:text-rose-400"
                    aria-label="This answer was not helpful"
                    title="Not helpful"
                  >
                    <ThumbsDown className="h-3 w-3" />
                  </button>
                </>
              )}
              {message.rated && (
                <span className={message.rated === 'up' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                  Thanks — noted
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const ChatWidget: React.FC = () => {
  const { path, navigate } = useRouter();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = sessionStorage.getItem('risy-chat');
      return saved ? (JSON.parse(saved) as Message[]) : [GREETING];
    } catch { return [GREETING]; }
  });
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [typing, setTyping] = useState(false);
  const [atBottom, setAtBottom] = useState(false);
  // True when the full bubble would cover real content: it shrinks to an edge tab.
  const [docked, setDocked] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Near the page end the bubble would sit on the footer, so it steps aside.
  useEffect(() => {
    const check = () => {
      const room = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
      setAtBottom(room < 90);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);

  // The floating bubble must never sit on top of page content. Before it shows
  // at full size, look at what is under the spot it would occupy. If any text,
  // link, button or image is there, it docks as a slim tab on the right edge.
  // It re-checks after scrolling stops, so it expands again over empty space.
  useEffect(() => {
    if (open || typing || atBottom) return;
    let idle = 0;
    const INTERACTIVE = 'a, button, input, textarea, select, summary, label, img, picture, video, canvas';
    const TEXT_TAGS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'DT', 'DD', 'SPAN', 'STRONG', 'EM', 'SMALL', 'BLOCKQUOTE', 'FIGCAPTION', 'TD', 'TH', 'CODE', 'PRE']);
    const isContent = (node: Element) => {
      if (node.matches(INTERACTIVE) || !!node.closest('a, button, label, summary')) return true;
      if (TEXT_TAGS.has(node.tagName) && (node.textContent || '').trim()) return true;
      // A plain div or dd that holds its own text (not only child elements).
      return [...node.childNodes].some((child) => child.nodeType === 3 && (child.textContent || '').trim());
    };
    const check = () => {
      idle = 0;
      // Fixed elements sit inside the layout viewport, which on desktop excludes
      // the scrollbar; use its width so the footprint matches the bubble.
      const vw = document.documentElement.clientWidth;
      const wide = vw >= 640;
      const right = wide ? 24 : 16;
      const bottom = wide ? 24 : 20;
      const width = wide ? 140 : 58;
      const height = 56;
      const left = vw - right - width;
      const top = window.innerHeight - bottom - height;
      let hit = false;
      // Sample a dense grid, including near the edges, so a text line that only
      // clips the bottom or side of the bubble still counts as a hit.
      for (const fx of [0.05, 0.25, 0.5, 0.75, 0.95]) {
        for (const fy of [0.06, 0.25, 0.5, 0.75, 0.94]) {
          const stack = document.elementsFromPoint(left + width * fx, top + height * fy);
          if (stack.some((node) => !node.closest('.chat-launcher') && isContent(node))) { hit = true; break; }
        }
        if (hit) break;
      }
      setDocked(hit);
    };
    const onScroll = () => {
      // Step aside while the page moves, then re-check once it settles.
      setDocked(true);
      window.clearTimeout(idle);
      idle = window.setTimeout(check, 140);
    };
    check();
    const timers = [window.setTimeout(check, 800), window.setTimeout(check, 2200)];
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', onScroll);
    return () => {
      window.clearTimeout(idle);
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('load', onScroll);
    };
  }, [open, typing, atBottom, path]);

  useEffect(() => {
    try { sessionStorage.setItem('risy-chat', JSON.stringify(messages.slice(-20))); } catch { /* private mode */ }
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open, busy]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Step out of the way while someone is filling in a form field.
  useEffect(() => {
    const inField = (node: EventTarget | null) => node instanceof HTMLElement && !!node.closest('input, textarea, select');
    const onFocus = (event: FocusEvent) => setTyping(inField(event.target));
    const onBlur = () => setTyping(false);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onBlur);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', onBlur);
    };
  }, []);

  // A small dot invites the first visit, then stays quiet.
  useEffect(() => {
    if (sessionStorage.getItem('risy-chat-seen')) return;
    const timer = window.setTimeout(() => setNudge(true), 4000);
    return () => window.clearTimeout(timer);
  }, []);

  const reset = () => {
    setMessages([GREETING]);
    setValue('');
    try { sessionStorage.removeItem('risy-chat'); } catch { /* private mode */ }
    window.setTimeout(() => inputRef.current?.focus(), 120);
  };

  const toggle = () => {
    setOpen((state) => !state);
    setNudge(false);
    try { sessionStorage.setItem('risy-chat-seen', '1'); } catch { /* private mode */ }
    window.setTimeout(() => inputRef.current?.focus(), 120);
  };

  const copyMessage = (index: number, content: string) => {
    navigator.clipboard?.writeText(content).then(() => {
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex((current) => (current === index ? null : current)), 1500);
    });
  };

  /** Rates the answer and tells the team which questions miss. */
  const rateMessage = (index: number, rating: 'up' | 'down') => {
    const question = messages.slice(0, index).reverse().find((item) => item.role === 'user')?.content || '';
    setMessages((list) => list.map((item, position) => (position === index ? { ...item, rated: rating } : item)));
    api('/chat/feedback', { method: 'POST', body: JSON.stringify({ rating, question }) }).catch(() => {
      /* a failed rating must never interrupt the conversation */
    });
  };

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    if (listening && recognitionRef.current) { recognitionRef.current.stop(); setListening(false); return; }
    const rec = new SR();
    rec.lang = 'bn-BD';
    rec.interimResults = true;
    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results).map((r: any) => r[0].transcript).join('');
      setValue(transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const send = async (raw?: string) => {
    const message = (raw ?? value).trim();
    if (!message || busy) return;
    setValue('');
    const history = messages.filter((item) => item.role === 'user' || item.role === 'assistant').slice(-8).map(({ role, content }) => ({ role, content }));
    setMessages((list) => [...list, { role: 'user', content: message, timestamp: Date.now() }]);
    setBusy(true);
    try {
      const result = await api<Reply>('/chat', { method: 'POST', body: JSON.stringify({ message, history, page: path }) });
      setMessages((list) => [...list, { role: 'assistant', content: result.reply, suggestions: result.suggestions, source: result.source, sources: result.sources, timestamp: Date.now() }]);
      // A command such as "take me to the join page" opens that page.
      if (result.to?.startsWith('/')) {
        window.setTimeout(() => {
          navigate(result.to!);
          // On a phone the panel covers the page, so it steps aside.
          if (window.innerWidth < 640) setOpen(false);
        }, 700);
      }
    } catch (problem: any) {
      setMessages((list) => [...list, { role: 'assistant', content: problem?.status === 429 ? 'Too many messages just now. Please wait a minute and try again.' : 'I could not answer that. Please use the contact page: /contact', timestamp: Date.now() }]);
    } finally {
      setBusy(false);
    }
  };

  // The application form needs the space, so the bubble stays away from it.
  // Keep the floating button away from long forms: it can cover the submit button.
  if (path === '/join' || path.startsWith('/forms/') || path.endsWith('/register')) return null;

  return (
    <>
      {!open && !typing && !atBottom && !docked && (
        <button
          ref={launcherRef}
          type="button"
          onClick={toggle}
          aria-label="Ask RisyLab, the website assistant"
          title="Ask RisyLab"
          className="chat-launcher group launcher fixed bottom-5 right-4 z-30 inline-flex items-center gap-2 rounded-full bg-brand-strong py-3 pl-3.5 pr-4 text-sm font-semibold text-white shadow-[0_18px_40px_-16px_rgba(37,99,235,0.7)] transition hover:-translate-y-0.5 hover:bg-brand sm:bottom-6 sm:right-6"
        >
          <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
            <MessageSquare className="h-4 w-4" />
            {nudge && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-brand" />}
          </span>
          <span className="hidden sm:inline">Ask RisyLab</span>
        </button>
      )}

      {!open && !typing && !atBottom && docked && (
        <button
          ref={launcherRef}
          type="button"
          onClick={toggle}
          aria-label="Ask RisyLab, the website assistant"
          title="Ask RisyLab"
          className="chat-launcher group launcher fixed bottom-5 right-3 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#e2bd74]/50 bg-brand-strong text-white shadow-[0_14px_30px_-16px_rgba(37,99,235,0.85)] transition hover:bg-brand sm:bottom-6"
        >
          <span className="relative flex h-5 w-5 items-center justify-center">
            <MessageSquare className="h-4 w-4" />
            {nudge && <span className="absolute -right-0.5 -top-1 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-brand" />}
          </span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-end sm:items-end sm:justify-end sm:p-6">
          <button type="button" aria-label="Close the assistant" onClick={() => setOpen(false)} className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm sm:hidden" />
          <section
            role="dialog"
            aria-label="RisyLab assistant"
            className="chat-panel relative flex h-[86dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-soft-lg sm:h-[560px] sm:w-[390px] sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
          >
            <header className="relative flex items-center gap-3 overflow-hidden border-b border-slate-200 bg-gradient-to-r from-white via-white to-brand/5 px-4 py-3.5 text-slate-900 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-brand/15 dark:text-white">
              <span className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-brand/15 blur-2xl" aria-hidden="true" />
              <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft ring-1 ring-brand/20">
                <Bot className="h-5 w-5 text-brand-strong" />
              </span>
              <div className="relative min-w-0 flex-1">
                <p className="text-sm font-bold leading-tight">RisyLab assistant</p>
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online · answers in Bangla or English
                </p>
              </div>
              <button type="button" onClick={reset} aria-label="Start a new chat" title="Start a new chat"
                className="relative rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white">
                <RotateCcw className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="relative rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </header>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
              {messages.map((message, index) => (
                <MessageBubble key={index} message={message} index={index} rateable={index > 0 && messages[index - 1]?.role === 'user'} onCopy={copyMessage} onRate={rateMessage} copiedIndex={copiedIndex} />
              ))}

              {busy && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-md border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-800/60">
                    {[0, 1, 2].map((dot) => (
                      <span key={dot} className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${dot * 120}ms` }} />
                    ))}
                  </div>
                </div>
              )}

              {messages.length === 1 && !busy && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {SUGGESTIONS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => send(item.text)}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 transition hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-300"
                    >
                      <Sparkles className="h-3 w-3" /> {item.label}
                    </button>
                  ))}
                </div>
              )}

              {!busy && messages.length > 1 && messages[messages.length - 1]?.suggestions?.length ? (
                <div className="flex flex-wrap gap-1.5 pl-1 pt-1">
                  {messages[messages.length - 1].suggestions!.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => send(item.text)}
                      className="inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand/[0.06] px-3 py-2 text-[11px] font-semibold text-brand transition hover:bg-brand hover:text-white"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <form
              onSubmit={(event) => { event.preventDefault(); send(); }}
              className="border-t border-slate-200 p-3 dark:border-slate-800"
            >
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 dark:border-slate-700 dark:bg-slate-950">
                <input
                  ref={inputRef}
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  placeholder="Type your question…"
                  maxLength={800}
                  aria-label="Your message"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
                {((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) && (
                  <button
                    type="button"
                    onClick={startVoice}
                    aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${listening ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'}`}
                  >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={busy || !value.trim()}
                  aria-label="Send message"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-strong text-white transition hover:bg-brand disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">The assistant can be wrong. Check important details on the page or contact the team.</p>
            </form>
          </section>
        </div>
      )}
    </>
  );
};
