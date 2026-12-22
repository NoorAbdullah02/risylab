import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, BarChart3, FileBadge, Users } from 'lucide-react';
import { login, Me } from './api';
const logo = '/icon-192.png';

const highlights = [
  { Icon: Users, title: 'Members and applications', text: 'Review applications, issue cards and keep profiles current.' },
  { Icon: FileBadge, title: 'Certificates', text: 'Issue, download and revoke certificates with QR checks.' },
  { Icon: BarChart3, title: 'Analytics', text: 'Page views, registrations and membership in one view.' },
];

export const AdminLogin: React.FC<{ onDone: (me: Me) => void }> = ({ onDone }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      onDone(await login(email.trim(), password));
    } catch (problem: any) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#f8f4ec] dark:bg-slate-950 lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden border-r border-slate-200 bg-gradient-to-br from-white via-brand-soft/30 to-white lg:flex lg:flex-col lg:justify-between lg:p-10 dark:border-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="relative flex items-center gap-3">
          <img src={logo} alt="RisyLab" className="h-11 w-11 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700" />
          <div>
            <p className="text-base font-black text-slate-900 dark:text-white">RisyLab</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Research &amp; Innovation Society for Youth</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-strong">Staff workspace</p>
          <h1 className="mt-3 text-3xl font-black leading-tight text-slate-900 xl:text-4xl dark:text-white">
            One place to run the research programme.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Members, applications, webinars, publications, certificates and analytics. Every action is checked against a permission and written to the audit log.
          </p>

          <ul className="mt-8 space-y-4">
            {highlights.map(({ Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-strong ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</p>
                  <p className="text-xs leading-relaxed text-slate-500">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center justify-between text-[11px] text-slate-400">
          <span>© {new Date().getFullYear()} RisyLab</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> Protected staff area</span>
        </div>
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm rise">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <img src={logo} alt="RisyLab" className="h-10 w-10 rounded-xl object-cover" />
            <div>
              <p className="font-black text-slate-900 dark:text-white">RisyLab</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Admin dashboard</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft sm:p-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">Sign in</h2>
                <p className="mt-1 text-xs text-slate-500">Use your staff account to continue.</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-700">
                <Lock className="h-3 w-3" /> Staff
              </span>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">Email address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-email" type="email" required autoComplete="username" autoFocus
                    value={email} onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@risylab.org"
                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 focus:ring-2 focus:ring-brand/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-password" type={show ? 'text' : 'password'} required autoComplete="current-password"
                    value={password} onChange={(event) => setPassword(event.target.value)}
                    placeholder="Your password"
                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 focus:ring-2 focus:ring-brand/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button type="button" onClick={() => setShow((value) => !value)} aria-label={show ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  {error}
                </div>
              )}

              <button type="submit" disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-strong px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand focus:outline-none focus:ring-2 focus:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <div className="mt-5 border-t border-slate-200 pt-4 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800">
              <p>Forgot your password? <a href="/forgot-password" className="font-semibold text-brand-strong hover:underline">Reset it here</a>.</p>
              <p className="mt-1">Sessions last 7 days and use an httpOnly cookie with CSRF protection.</p>
            </div>
          </div>

          <a href="/" className="mt-6 inline-flex items-center gap-1.5 text-xs text-slate-500 transition hover:text-brand-strong">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the public site
          </a>
        </div>
      </section>
    </div>
  );
};
