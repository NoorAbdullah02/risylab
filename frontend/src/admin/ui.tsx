import React from 'react';
import { createPortal } from 'react-dom';
import { Inbox, Loader2, X } from 'lucide-react';

/* A small coloured monogram so people are easy to tell apart in a long list. */
export const Person: React.FC<{ name?: string; photo?: string }> = ({ name, photo }) => {
  const text = String(name || '—');
  const letters = text.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
  const hue = [...text].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4;
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5 font-semibold text-slate-900">
      {photo ? <img src={photo} alt="" loading="lazy" className="monogram object-cover" /> : <span className={`monogram monogram-${hue}`} aria-hidden="true">{letters}</span>}
      <span className="truncate">{text}</span>
    </span>
  );
};

export const PageTitle: React.FC<{ title: string; subtitle?: string; actions?: React.ReactNode }> = ({ title, subtitle, actions }) => (
  <div className="dark obsidian relative mb-6 flex flex-wrap items-end justify-between gap-3 overflow-hidden rounded-3xl px-5 py-6 sm:px-7">
    <span className="pointer-events-none absolute -right-14 -top-24 h-60 w-60 rounded-full border border-[#e2bd74]/20" aria-hidden="true" />
    <span className="pointer-events-none absolute -right-28 -top-40 h-96 w-96 rounded-full border border-[#e2bd74]/10" aria-hidden="true" />
    <div className="relative min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#e2bd74]">Admin</p>
      <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-slate-300">{subtitle}</p>}
    </div>
    {actions && <div className="relative flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Panel: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`shadow-soft-lg rounded-2xl border border-slate-200/60 bg-white ring-1 ring-inset ring-slate-100/70 ${className}`}>{children}</div>
);

export const Btn: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'ghost' | 'danger'; busy?: boolean }> = ({
  children, tone = 'primary', busy, className = '', ...rest
}) => {
  const tones = {
    primary: 'bg-brand-strong text-white shadow-[0_10px_22px_-14px_rgba(59,110,168,0.9)] hover:bg-brand',
    ghost: 'border border-slate-200 bg-white text-slate-700 hover:border-brand/50 hover:text-brand',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-60 ${tones[tone]} ${className}`}>
      {busy && <Loader2 className="h-4 w-4 animate-spin" />} {children}
    </button>
  );
};

export const Tag: React.FC<{ tone?: 'green' | 'amber' | 'red' | 'blue' | 'gray'; children: React.ReactNode }> = ({ tone = 'gray', children }) => {
  const tones = {
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    blue: 'bg-[#eef2fb] text-[#1b2d52] border-[#c5d0e8]',
    gray: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  const dots = { green: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500', blue: 'bg-[#3b5ba8]', gray: 'bg-slate-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dots[tone]}`} />{children}
    </span>
  );
};

export const Notice: React.FC<{ tone?: 'error' | 'success' | 'info'; children: React.ReactNode }> = ({ tone = 'info', children }) => {
  const tones = {
    error: 'border-red-200 bg-red-50 text-red-700',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    info: 'border-slate-200 bg-slate-50 text-slate-600',
  };
  return <div className={`rounded-xl border p-3 text-sm ${tones[tone]}`}>{children}</div>;
};

export const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ title, onClose, children, wide }) => createPortal(
  <div className="admin-modal fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm sm:p-8">
    <div className={`shadow-soft-lg w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} overflow-hidden rounded-2xl border border-slate-200 bg-white`}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-5 py-3.5 backdrop-blur">
        <h2 className="text-sm font-bold tracking-tight text-slate-900">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"><X className="h-4 w-4" /></button>
      </div>
      <div className="px-5 py-4">{children}</div>
    </div>
  </div>,
  document.body,
);

export const Loading: React.FC = () => (
  <div className="flex items-center gap-2.5 px-4 py-10 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin text-brand" /> Loading…</div>
);

export const EmptyRow: React.FC<{ text: string }> = ({ text }) => (
  <div className="flex flex-col items-center gap-3 px-4 py-12 text-center text-sm text-slate-500">
    <span className="empty-orbit"><Inbox className="h-5 w-5" /></span>
    {text}
  </div>
);
