import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Bot, Check, Copy, MessageSquare, Mic, MicOff, RotateCcw, Sparkles, X } from 'lucide-react';
import { api } from '../lib/api';
import { Link, useRouter } from '../router';

type Chip = { label: string; text: string };
type Message = { role: 'user' | 'assistant'; content: string; suggestions?: Chip[]; timestamp?: number };
type Reply = { reply: string; suggestions?: Chip[] };

const GREETING: Message = {
  role: 'assistant',
  content: 'Hi! I am the RisyLab assistant. Ask me about membership, webinars, events or document checks.',
  timestamp: Date.now(),
};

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
    // Match bold, inline code, or a site path in one pass.
    const combined = /(\*\*[^*]+\*\*|`[^`]+`|\/[a-z0-9-]+(?:\/[a-z0-9-]+)*)/g;
    let match: RegExpExecArray | null;
    while ((match = combined.exec(line))) {
      const start = match.index;
      if (start > cursor) nodes.push(line.slice(cursor, start));
      const token = match[0];
      if (token.startsWith('**')) {
        nodes.push(<strong key={`b-${start}`} className="font-semibold text-slate-900 dark:text-white">{token.slice(2, -2)}</strong>);
      } else if (token.startsWith('`')) {
        nodes.push(<code key={`c-${start}`} className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px] font-mono text-slate-700 dark:bg-slate-700 dark:text-slate-200">{token.slice(1, -1)}</code>);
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
  onCopy: (index: number, content: string) => void;
  copiedIndex: number | null;
}> = ({ message, index, onCopy, copiedIndex }) => (
  <div className={`group flex items-end gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
    {message.role === 'assistant' && (
      <span className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft ring-1 ring-brand/20">
        <Bot className="h-4 w-4 text-brand-strong" />
      </span>
    )}
    <div className="flex max-w-[85%] flex-col gap-1">
      <div
        className={`rounded-2xl px-3.5 py-3 text-[13px] leading-relaxed ${
          message.role === 'user'
            ? 'rounded-br-md bg-gradient-to-br from-brand-strong to-brand text-white shadow-sm'
            : 'rounded-bl-md border border-slate-200 bg-white text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200'
        }`}
      >
        {renderText(message.content)}
      </div>
      <div className={`flex items-center gap-2 px-1 text-[10px] text-slate-400 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
        <span>{new Date(message.timestamp ?? Date.now()).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
        {message.role === 'assistant' && (
          <button
            type="button"
            onClick={() => onCopy(index, message.content)}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            aria-label="Copy message"
          >
            {copiedIndex === index ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copiedIndex === index ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>
    </div>
  </div>
);

export const ChatWidget: React.FC = () => {
  const { path } = useRouter();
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
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);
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
    sessionStorage.setItem('risy-chat-seen', '1');
    window.setTimeout(() => inputRef.current?.focus(), 120);
  };

  const copyMessage = (index: number, content: string) => {
    navigator.clipboard?.writeText(content).then(() => {
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex((current) => (current === index ? null : current)), 1500);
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
      setMessages((list) => [...list, { role: 'assistant', content: result.reply, suggestions: result.suggestions, timestamp: Date.now() }]);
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
      {!open && !typing && !atBottom && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Open the RisyLab assistant"
          className="group fixed bottom-5 right-4 z-30 inline-flex items-center gap-2 rounded-full bg-brand-strong py-3 pl-3.5 pr-4 text-sm font-semibold text-white shadow-[0_18px_40px_-16px_rgba(37,99,235,0.7)] transition hover:-translate-y-0.5 hover:bg-brand sm:bottom-6 sm:right-6"
        >
          <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
            <MessageSquare className="h-4 w-4" />
            {nudge && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-brand" />}
          </span>
          <span className="hidden sm:inline">Ask RisyLab</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-end sm:items-end sm:justify-end sm:p-6">
          <button type="button" aria-label="Close the assistant" onClick={() => setOpen(false)} className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm sm:hidden" />
          <section
            role="dialog"
            aria-label="RisyLab assistant"
            className="relative flex h-[86dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-soft-lg sm:h-[560px] sm:w-[390px] sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
          >
            <header className="relative flex items-center gap-3 overflow-hidden border-b border-slate-200 bg-white px-4 py-3.5 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-white">
              
              <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft ring-1 ring-brand/20">
                <Bot className="h-5 w-5 text-brand-strong" />
              </span>
              <div className="relative min-w-0 flex-1">
                <p className="text-sm font-bold leading-tight">RisyLab assistant</p>
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" /> Online · answers in Bangla or English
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
                <MessageBubble key={index} message={message} index={index} onCopy={copyMessage} copiedIndex={copiedIndex} />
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
              <p className="mt-2 text-center text-[10px] text-slate-400">The assistant can be wrong. Check important details on the page or contact the team.</p>
            </form>
          </section>
        </div>
      )}
    </>
  );
};
