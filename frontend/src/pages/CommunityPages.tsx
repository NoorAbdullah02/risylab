import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight,
  ArrowUpRight, Building2, CalendarClock, CalendarDays, CheckCircle2, ClipboardCheck, Clock, Download, ExternalLink, Globe, Heart, ImagePlus, Info, Loader2, Lock, Mail, MapPin, Phone, PlayCircle, Receipt, ShieldCheck, User, Users, X, Ticket } from 'lucide-react';
import { AddToCalendar, Container, Section, PageHero, Badge, Card, Loading, Empty, ErrorBox, Prose, ShareBar, CtaBand, Countdown } from '../components/ui';
import { Link } from '../router';
import { api, useApi, ListResponse } from '../lib/api';
import { formatDateTime, formatClock, countdown } from '../lib/format';
import { parseStoredTime } from '../lib/ics';

const pretty = (value: string) => String(value || '').replaceAll('_', ' ');
const tone = (status: string) => (status === 'registration_open' ? 'green' : status === 'live' ? 'red' : status === 'cancelled' ? 'red' : status === 'completed' ? 'gray' : 'brand');

type SignupProps = { endpoint: string; label: string; fee?: number };

const signupFields: { key: 'name' | 'email' | 'phone' | 'organization'; label: string; type: string; required: boolean; Icon: any; placeholder: string }[] = [
  { key: 'name', label: 'Full name', type: 'text', required: true, Icon: User, placeholder: 'Your name' },
  { key: 'email', label: 'Email address', type: 'email', required: true, Icon: Mail, placeholder: 'you@example.com' },
  { key: 'phone', label: 'Phone (optional)', type: 'tel', required: false, Icon: Phone, placeholder: '+880…' },
  { key: 'organization', label: 'Organisation (optional)', type: 'text', required: false, Icon: Building2, placeholder: 'University or company' },
];

const CopyChip: React.FC<{ value: string; label: string }> = ({ value, label }) => {
  const [done, setDone] = useState<'idle' | 'ok' | 'failed'>('idle');
  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(value);
      ok = true;
    } catch {
      // Older browsers and some mobile webviews block the clipboard API.
      try {
        const area = document.createElement('textarea');
        area.value = value;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        ok = document.execCommand('copy');
        area.remove();
      } catch { ok = false; }
    }
    setDone(ok ? 'ok' : 'failed');
    setTimeout(() => setDone('idle'), 2000);
  };
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 ring-1 ring-inset ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
      <span className="min-w-0">
        <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">{label}</span>
        <span className="block select-all truncate font-mono text-sm font-bold text-slate-900 dark:text-white">{value}</span>
      </span>
      <button type="button" onClick={copy}
        className={`shrink-0 rounded-lg border px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider transition ${
          done === 'ok'
            ? 'border-emerald-300 text-emerald-700 dark:border-emerald-500/40 dark:text-emerald-300'
            : 'border-slate-200 text-slate-600 hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-300'
        }`}>
        {done === 'ok' ? 'Copied' : done === 'failed' ? 'Press & hold' : 'Copy'}
      </button>
    </div>
  );
};

const SignupBox: React.FC<SignupProps> = ({ endpoint, label, fee = 0 }) => {
  const config = useApi<{ registrationFields: string[]; site: Record<string, string>; bkash?: { enabled: boolean } }>('/config');
  const allowed = config.data?.registrationFields?.length ? config.data.registrationFields : signupFields.map((field) => field.key);
  const price = Number(fee || 0);
  const bkash = config.data?.site?.payment_bkash || '';
  const nagad = config.data?.site?.payment_nagad || '';
  const payNote = config.data?.site?.payment_note || '';
  const bkashGatewayEnabled = !!config.data?.bkash?.enabled;
  const [form, setForm] = useState({ name: '', email: '', phone: '', organization: '' });
  const [paymentRef, setPaymentRef] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [bkashBusy, setBkashBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [ticket, setTicket] = useState('');
  const [details, setDetails] = useState<string[]>([]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState('busy');
    setDetails([]);
    try {
      const result = await api<{ message: string; ticket?: string }>(endpoint, { method: 'POST', body: JSON.stringify({ ...form, paymentRef }) });
      setMessage(result.message);
      setTicket(result.ticket || '');
      setState('done');
    } catch (problem: any) {
      setMessage(problem.message);
      setDetails(problem.details || []);
      setState('error');
    }
  };

  const payWithBkash = async () => {
    if (!form.name || !form.email) { setMessage('Please fill in your name and email first.'); setState('error'); return; }
    setBkashBusy(true);
    setMessage('');
    setDetails([]);
    try {
      const reg = await api<{ token: string; message: string }>(endpoint, { method: 'POST', body: JSON.stringify({ ...form, paymentMethod: 'bkash' }) });
      const token = reg.token;
      const created = await api<{ paymentID: string; bkashURL: string }>(`/bkash/create`, { method: 'POST', body: JSON.stringify({ amount: price, relatedType: 'webinar_registration', relatedId: token, payerReference: form.phone || form.email, merchantInvoiceNumber: token }) });
      if (created.bkashURL) {
        window.location.href = created.bkashURL;
      } else {
        throw new Error('Could not start bKash payment.');
      }
    } catch (problem: any) {
      setMessage(problem.message || 'bKash payment could not be started.');
      setDetails(problem.details || []);
      setState('error');
    } finally {
      setBkashBusy(false);
    }
  };

  if (state === 'done') {
    return (
      <Card className="overflow-hidden rise">
        <div className={`px-5 py-3 text-white ${price > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`}>
          <p className="flex items-center gap-2 text-sm font-bold">
            {price > 0 ? <><Receipt className="h-4 w-4" /> Payment under review</> : <><CheckCircle2 className="h-4 w-4" /> Seat confirmed</>}
          </p>
        </div>
        <div className="p-5">
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{message}</p>
          {ticket && <Link to={`/tickets/${ticket}`} className="btn-primary mt-3 w-full justify-center">Open your ticket (QR)</Link>}
          <div className="ticket-tear my-4 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">Ticket holder</p>
            <p className="mt-1 break-words font-heading text-xl font-semibold text-slate-900 dark:text-white">{form.name}</p>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-slate-500">
            {price > 0 && <li className="flex gap-2"><Receipt className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" /> We check your TrxID and confirm the seat by email.</li>}
            {endpoint.startsWith('/events/') ? (
              <li className="flex gap-2"><Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> Your ticket is in your email. Show its QR code at the entrance.</li>
            ) : (
              <>
                <li className="flex gap-2"><Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> The join link goes to your email before the session.</li>
                <li className="flex gap-2"><Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> Join 5 minutes early so we can let you in.</li>
              </>
            )}
          </ul>
        </div>
      </Card>
    );
  }

  const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm text-slate-900 transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white';

  return (
    <Card className="overflow-hidden rounded-2xl">
      <div className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-br from-[#f3f7fb] to-[#f8f4ec] px-5 py-5 text-slate-900 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950 dark:text-white">
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-strong dark:border-brand/30 dark:bg-slate-900">
              {price > 0 ? <><Receipt className="h-3 w-3" /> Paid seat</> : <><CheckCircle2 className="h-3 w-3" /> Free seat</>}
            </p>
            <p className="mt-2 text-lg font-black leading-tight text-slate-900 dark:text-white">{label}</p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{price > 0 ? 'Pay first, then send the TrxID.' : 'No payment needed. Takes about a minute.'}</p>
          </div>
          <span className="shrink-0 rounded-2xl border border-brand/20 bg-white px-3 py-2.5 text-base font-black tabular-nums leading-none text-brand-strong dark:border-brand/30 dark:bg-slate-900">
            {price > 0 ? `৳${price}` : 'Free'}
          </span>
        </div>
      </div>

      <div className="ticket-tear flex items-center justify-between gap-3 px-5 py-3" aria-hidden="true">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Admit one</p>
          <p className={`truncate font-heading text-lg font-semibold ${form.name ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-600'}`}>{form.name || 'Your name here'}</p>
        </div>
        <Ticket className="h-6 w-6 shrink-0 -rotate-12 text-gold" />
      </div>

      <form onSubmit={submit} className="space-y-4 p-5">

        <div className="grid gap-4 sm:grid-cols-2">
          {signupFields.filter((field) => allowed.includes(field.key)).map(({ key, label: fieldLabel, type, required, Icon, placeholder }) => (
            <div key={key} className={key === 'name' || key === 'email' ? 'sm:col-span-2' : ''}>
              <label htmlFor={`signup-${key}`} className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {fieldLabel}{required && <span className="text-brand"> *</span>}
              </label>
              <div className="relative">
                <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id={`signup-${key}`}
                  type={type}
                  required={required}
                  placeholder={placeholder}
                  value={form[key]}
                  onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                  className={fieldClass}
                />
              </div>
            </div>
          ))}
        </div>

        {price > 0 && (
          <div className="space-y-3">
            <button type="button" onClick={() => setPayOpen((v) => !v)} aria-expanded={payOpen} aria-controls="payment-details"
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/60 px-4 py-3 text-left shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md dark:border-amber-500/30 dark:from-amber-500/10 dark:to-orange-500/5">
              <span className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-200">
                <Receipt className="h-4 w-4" /> Pay ৳{price} first
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">Step 1</span>
                <span className={`text-amber-900 transition-transform duration-300 dark:text-amber-200 ${payOpen ? 'rotate-180' : ''}`}>▾</span>
              </span>
            </button>

            <div id="payment-details" aria-hidden={!payOpen}
              className={`overflow-hidden transition-all duration-300 ease-out ${payOpen ? 'max-h-[520px] opacity-100' : 'max-h-0 opacity-0'}`}>
              <div className="mt-3 rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/60 p-5 shadow-soft dark:border-amber-500/30 dark:from-amber-500/10 dark:to-orange-500/5">
                <div className="space-y-2">
                  {bkash && <CopyChip label="bKash (personal)" value={bkash} />}
                  {nagad && <CopyChip label="Nagad" value={nagad} />}
                  {!bkash && !nagad && <p className="text-xs text-amber-800 dark:text-amber-200">Payment numbers are not set yet. Contact the team before you send money.</p>}
                </div>
                {payNote && <p className="mt-2 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200/90">{payNote}</p>}
                <p className="mt-2 flex items-start gap-1.5 border-t border-amber-200/70 pt-2 text-[11px] font-semibold text-amber-900 dark:border-amber-500/30 dark:text-amber-200">
                  <ClipboardCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Step 2: send money, then paste the TrxID below.
                </p>
              </div>
            </div>
          </div>
        )}

        {price > 0 && (
          <div>
            <label htmlFor="signup-payment" className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Payment TrxID <span className="text-brand">*</span></span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Step 3</span>
            </label>
            <div className="relative">
              <Receipt className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="signup-payment"
                required
                value={paymentRef}
                onChange={(event) => setPaymentRef(event.target.value.toUpperCase())}
                placeholder="e.g. 9F7A2K1LQ3"
                className={`${fieldClass} font-mono uppercase tracking-widest`}
              />
            </div>
          </div>
        )}

        {state === 'error' && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            <p className="font-semibold">{message}</p>
            {details.length > 0 && <ul className="mt-1 list-disc pl-4">{details.map((detail) => <li key={detail}>{detail}</li>)}</ul>}
          </div>
        )}

        {bkashGatewayEnabled && price > 0 && (
          <button type="button" onClick={payWithBkash} disabled={bkashBusy || state === 'busy'}
            className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#e2136e] px-5 py-3 text-sm font-bold text-white shadow-[0_16px_34px_-18px_rgba(226,19,110,0.6)] transition hover:-translate-y-0.5 hover:bg-[#c91162] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60">
            {bkashBusy ? <><Loader2 className="h-4 w-4 animate-spin" /> Starting bKash…</> : <><Receipt className="h-4 w-4" /> Pay with bKash (auto) </>}
          </button>
        )}

        <button type="submit" disabled={state === 'busy'}
          className=" group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-brand-strong px-5 py-3 text-sm font-bold text-white shadow-[0_16px_34px_-18px_rgba(59,110,168,0.95)] transition hover:-translate-y-0.5 hover:bg-brand disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60">
          {state === 'busy' ? <><Loader2 className="h-4 w-4 animate-spin" /> Reserving…</> : <><CheckCircle2 className="h-4 w-4" /> {price > 0 ? `Submit and reserve my seat` : 'Reserve my seat'} <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></>}
        </button>

        <p className="text-center text-[11px] leading-relaxed text-slate-500">
          By submitting you agree to our <Link to={`/privacy?from=${encodeURIComponent(window.location.pathname)}`} className="font-semibold text-brand hover:underline">privacy policy</Link>.
        </p>
        <p className="flex items-start justify-center gap-1.5 text-[11px] leading-relaxed text-slate-500">
          <Lock className="mt-0.5 h-3 w-3 shrink-0" /> Your details are used for this session only.
        </p>
      </form>
    </Card>
  );
};

/* ------------------------------ webinars ---------------------------- */

export const WebinarsPage: React.FC = () => {
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const webinars = useApi<{ data: any[] }>(`/webinars?${tab === 'upcoming' ? 'upcoming=1' : 'past=1'}`);

  return (
    <>
      <PageHero eyebrow="Programme" title="Weekly webinars" subtitle="A weekly research hour, plus guest sessions. Register once; the join link arrives by email." />

      <div className="border-b border-slate-200 bg-[#f9f5ec] dark:border-slate-800 dark:bg-slate-900/40">
        <Container className="grid gap-5 py-6 sm:grid-cols-3">
          {[
            ['Every Saturday', '20:00 Asia/Dhaka', CalendarDays],
            ['60 minutes', 'Talk, questions, feedback', Clock],
            ['Free or paid', 'The fee is set for each session', Users],
          ].map(([title, text, Icon]: any) => (
            <div key={String(title)} className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
              <div><p className="text-sm font-bold text-slate-900 dark:text-white">{title}</p><p className="text-xs text-slate-500">{text}</p></div>
            </div>
          ))}
        </Container>
      </div>

      <Section>
        <Container className="max-w-5xl">
          <div className="mb-6 flex items-center gap-2">
            {(['upcoming', 'past'] as const).map((value) => (
              <button key={value} type="button" onClick={() => setTab(value)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold capitalize ${tab === value ? 'border-brand bg-brand-strong text-white' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>
                {value}
              </button>
            ))}
          </div>

          {webinars.loading && <Loading />}
          {webinars.error && <ErrorBox message={webinars.error} />}
          {!webinars.loading && (webinars.data?.data || []).length === 0 && (
            <Empty title={tab === 'upcoming' ? 'No published webinars yet' : 'No past webinars yet'}
              hint={tab === 'upcoming' ? 'The next weekly session will be announced here. Admins publish each session after the speaker and meeting link are confirmed.' : 'Recordings and past sessions will appear here.'} />
          )}
          <div className="space-y-4">
            {(webinars.data?.data || []).map((webinar, index) => {
              const date = parseStoredTime(webinar.startsAt) || new Date();
              const series = typeof webinar.series === 'string' ? webinar.series : webinar.series?.name;
              const seats = webinar.capacity > 0 ? Math.min(100, Math.round((webinar.registrationCount / webinar.capacity) * 100)) : 0;
              const dot = webinar.status === 'completed' ? 'bg-slate-400' : webinar.status === 'cancelled' ? 'bg-red-500' : 'bg-emerald-500';
              return (
                <Card key={webinar.id} style={{ animationDelay: `${index * 70}ms` }} className="rise lift glow-hover group relative overflow-hidden transition hover:border-brand/60">
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-brand to-blue-400 opacity-0 transition group-hover:opacity-100" />
                  <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-5">
                    <div className="flex h-[74px] w-[74px] shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-blue-700 text-white shadow-[0_12px_26px_-14px_rgba(59,110,168,0.9)]">
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/80">{date.toLocaleString('en-GB', { weekday: 'short', timeZone: 'UTC' })}</span>
                      <span className="text-[26px] font-black leading-none">{String(date.getUTCDate()).padStart(2, '0')}</span>
                      <span className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.16em]">{date.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })}</span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} /> {pretty(webinar.status)}
                        </span>
                        {series && <span className="truncate text-[11px] font-semibold text-brand">{series}</span>}
                      </div>
                      <Link to={`/webinars/${webinar.slug}`} className="mt-1.5 block text-lg font-bold leading-snug text-slate-900 transition group-hover:text-brand dark:text-white sm:text-xl">{webinar.title}</Link>
                      {webinar.topic && <p className="mt-0.5 line-clamp-1 text-[13px] text-slate-600 dark:text-slate-300">{webinar.topic}</p>}

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> {formatDateTime(webinar.startsAt, { bd: true })}</span>
                        <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {webinar.durationMin} min</span>
                        {webinar.status !== 'completed' && (
                          <Countdown value={webinar.startsAt} className="rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-bold text-brand" />
                        )}
                        {webinar.capacity > 0 && (
                          <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {webinar.registrationCount}/{webinar.capacity}
                            <span className="hidden h-1 w-14 overflow-hidden rounded-full bg-slate-200 sm:inline-block dark:bg-slate-700">
                              <span className="block h-full rounded-full bg-brand-strong" style={{ width: `${seats}%` }} />
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:items-end">
                      <Link to={`/webinars/${webinar.slug}`}
                        className=" inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-strong px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgba(59,110,168,0.85)] transition hover:bg-brand">
                        {webinar.status === 'registration_open' ? 'Register' : webinar.status === 'completed' ? 'Recording' : 'Details'}
                        <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="mt-10">
            <CtaBand title="Never miss a session" text="Join RisyLab to present your own work in the weekly research hour, or subscribe to get the schedule by email."
              primary={{ label: 'Join RisyLab', to: '/join' }} secondary={{ label: 'Contact us', to: '/contact' }} />
          </div>
        </Container>
      </Section>
    </>
  );
};

export const WebinarPage: React.FC<{ slug: string }> = ({ slug }) => {
  const [liked, setLiked] = useState(false);
  const webinar = useApi<{ data: any }>(`/webinars/${slug}`);
  const data = webinar.data?.data;
  const closed = data && !['registration_open', 'upcoming'].includes(data.status);
  const seriesName = typeof data?.series === 'string' ? data.series : data?.seriesInfo?.name || '';
  const seriesInfo = data?.seriesInfo || (typeof data?.series === 'object' ? data.series : null);
  const startsAtDate = parseStoredTime(data?.startsAt);

  return (
    <>
      {data ? (
        <header className="relative isolate overflow-hidden border-b border-slate-200 bg-[linear-gradient(160deg,#f3f7fb_0%,#faf7f0_100%)] pb-12 pt-28 dark:border-slate-800 dark:bg-[linear-gradient(160deg,#0f172a_0%,#020617_100%)] sm:pt-32">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(110%_90%_at_100%_0%,rgba(59,110,168,0.10),transparent_58%),radial-gradient(80%_80%_at_0%_100%,rgba(201,154,63,0.10),transparent_60%)]" />
          <Container className="relative grid items-center gap-8 lg:grid-cols-[1fr_380px]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-600">
                  <span className={`h-1.5 w-1.5 rounded-full ${data.status === 'registration_open' ? 'bg-emerald-500' : 'bg-slate-400'}`} /> {pretty(data.status)}
                </span>
                {seriesName && <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-strong dark:text-blue-300">{seriesName}</span>}
              </div>
              <div className="mt-4 flex items-start justify-between gap-3">
                <h1 className="max-w-2xl text-[2rem] font-black leading-[1.08] tracking-tight text-slate-900 sm:text-[2.7rem]">{data.title}</h1>
                <button type="button" onClick={() => setLiked((v) => !v)} aria-pressed={liked} aria-label={liked ? 'Unlike' : 'Like'}
                  className={`shrink-0 inline-flex h-11 w-11 items-center justify-center rounded-full border transition ${liked ? 'border-rose-300 bg-rose-50 text-rose-500 dark:border-rose-500/40 dark:bg-rose-500/10' : 'border-slate-200 bg-white text-slate-400 hover:border-rose-300 hover:text-rose-500 dark:border-slate-700 dark:bg-slate-900'}`}>
                  <Heart className={`h-5 w-5 ${liked ? 'fill-rose-500' : ''}`} />
                </button>
              </div>
              {data.topic && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-600">{data.topic}</p>}

              <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 text-slate-600"><CalendarDays className="h-3.5 w-3.5 text-brand-strong dark:text-blue-300" /> {formatDateTime(data.startsAt, { bd: true })}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 text-slate-600"><Clock className="h-3.5 w-3.5 text-brand-strong dark:text-blue-300" /> {data.durationMin} min</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 text-slate-600"><Globe className="h-3.5 w-3.5 text-brand-strong dark:text-blue-300" /> {data.timezone || 'Asia/Dhaka'}</span>
              </div>

              {!closed && (
                <div className="mt-5">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-strong">
                    <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" /> Starts in
                  </p>
                  <Countdown value={data.startsAt} tiles tone="light" />
                </div>
              )}
            </div>

            <div className="relative">
              {data.poster ? (
                <img loading="lazy" decoding="async" src={data.poster} alt={data.title} className="aspect-[4/3] w-full rounded-2xl object-cover shadow-soft ring-1 ring-slate-200 dark:ring-slate-800" />
              ) : (
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-soft dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-strong dark:text-blue-300">{['registration_open', 'upcoming'].includes(data.status) ? 'Upcoming session' : 'Session date'}</p>
                  <p className="mt-3 text-6xl font-black leading-none">
                    {startsAtDate ? String(startsAtDate.getUTCDate()).padStart(2, '0') : '—'}
                  </p>
                  <p className="mt-1 text-sm font-bold uppercase tracking-[0.2em] text-slate-600">
                    {startsAtDate
                      ? `${startsAtDate.toLocaleString('en-GB', { weekday: 'long', timeZone: 'UTC' })} · ${startsAtDate.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })}`
                      : 'Date to be announced'}
                  </p>
                  <div className="mt-5 flex items-center justify-center gap-2 border-t border-slate-200 pt-4 text-xs text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-brand-strong dark:text-blue-300" /> {data.timezone || 'Asia/Dhaka'} · {Number(data.fee || 0) > 0 ? `৳${data.fee}` : 'free to join'}
                  </div>
                </div>
              )}
            </div>
          </Container>
        </header>
      ) : (
        <PageHero eyebrow={seriesName || 'Webinar'} title={data?.title || 'Webinar'} subtitle={data?.topic} />
      )}
      <Section>
        <Container className="mb-2">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <Link to="/webinars" className="-my-2 inline-flex min-h-9 items-center py-2.5 hover:text-brand">← All webinars</Link>
            {seriesInfo?.name && <span className="hidden sm:inline">· {seriesInfo.name}</span>}
          </div>
        </Container>
        <Container className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div>
            {webinar.loading && <Loading />}
            {webinar.error && <ErrorBox message={webinar.error} />}
            {data && (
              <>
                {seriesInfo?.name && (
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    Part of the <strong>{seriesInfo.name}</strong> series — every {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][seriesInfo.weekday] || 'week'} at {formatClock(seriesInfo.startTime)} ({seriesInfo.timezone}).
                  </p>
                )}
                <Prose className="mt-5" text={data.description} />

                {data.speakers?.length > 0 && (
                  <div className="mt-8">
                    <div className="flex items-center gap-3">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">{data.speakers.length > 1 ? 'Speakers' : 'Speaker'}</h2>
                      <span className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent dark:from-slate-800" />
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {data.speakers.map((speaker: any) => {
                        const initials = String(speaker.name || 'S').split(/\s+/).filter(Boolean).slice(0, 2).map((part: string) => part[0]).join('').toUpperCase();
                        return (
                          <Card key={speaker.name} className="group relative overflow-hidden p-5 transition hover:border-brand/40">
                            <div className="relative flex items-start gap-4">
                              <span className="relative block h-[68px] w-[68px] shrink-0 rounded-full bg-gradient-to-br from-brand via-blue-500 to-blue-700 p-[2.5px] shadow-[0_8px_20px_-10px_rgba(59,110,168,0.8)]">
                                <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white text-sm font-black text-brand dark:bg-slate-900">
                                  {initials}
                                  {speaker.photo && (
                                    <img src={speaker.photo} alt={speaker.name} loading="lazy" decoding="async"
                                      onError={(event) => { event.currentTarget.style.display = 'none'; }}
                                      className="absolute inset-[2.5px] h-[62px] w-[62px] rounded-full object-cover object-[center_30%]" />
                                  )}
                                </span>
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-strong">Speaker</p>
                                <p className="mt-0.5 truncate font-bold leading-tight text-slate-900 dark:text-white">{speaker.name}</p>
                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{[speaker.title, speaker.organization].filter(Boolean).join(', ')}</p>
                              </div>
                            </div>
                            {speaker.bio && <p className="relative mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">{speaker.bio}</p>}
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                )}

                {data.recordingUrl && (
                  <a href={data.recordingUrl} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-slate-800 dark:ring-1 dark:ring-slate-500">
                    <PlayCircle className="h-4 w-4" /> Watch the recording
                  </a>
                )}
                <ShareBar className="mt-6" title={data.title} />
              </>
            )}
          </div>
          <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            {data && (
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[#f9f5ec] px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-600">
                    <Info className="h-3.5 w-3.5 text-brand" /> Key details
                  </p>
                  <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${data.status === 'registration_open' ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${data.status === 'registration_open' ? 'bg-emerald-500' : 'bg-slate-400'}`} /> {pretty(data.status)}
                  </span>
                </div>

                <div className="p-4">
                  <div className="flex items-start gap-3 rounded-xl bg-[#f9f5ec] p-3 dark:bg-slate-900/60">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand shadow-sm dark:bg-slate-800"><CalendarDays className="h-4 w-4" /></span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Date and time</p>
                      <p className="mt-0.5 text-sm font-bold leading-snug text-slate-900 dark:text-white">{formatDateTime(data.startsAt, { bd: true })}</p>
                      <p className="text-[11px] text-slate-600">{data.timezone || 'Asia/Dhaka'}</p>
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-2.5 dark:border-slate-800">
                      <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0"><p className="text-[11px] uppercase tracking-wider text-slate-600">Length</p><p className="text-xs font-bold text-slate-800 dark:text-slate-100">{data.durationMin} min</p></div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-2.5 dark:border-slate-800">
                      <Globe className="h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0"><p className="text-[11px] uppercase tracking-wider text-slate-600">Language</p><p className="text-xs font-bold text-slate-800 dark:text-slate-100">EN / BN</p></div>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2.5 dark:border-slate-800">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600"><Receipt className="h-3.5 w-3.5" /> Fee</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{Number(data.fee || 0) > 0 ? `৳${data.fee}` : 'Free'}</span>
                  </div>

                  <div className="mt-2 rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600"><Users className="h-3.5 w-3.5" /> Seats</span>
                      <span className="text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">{data.capacity > 0 ? `${data.registrationCount} / ${data.capacity}` : 'Open to all'}</span>
                    </div>
                    {data.capacity > 0 && (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div className="h-full rounded-full bg-gradient-to-r from-brand to-blue-400" style={{ width: `${Math.min(100, Math.round((data.registrationCount / data.capacity) * 100))}%` }} />
                      </div>
                    )}
                    <p className="mt-1.5 text-[11px] text-slate-600">
                      {data.capacity > 0 ? `${Math.max(0, data.capacity - data.registrationCount)} seats left` : 'Open to all'}
                      {Number(data.fee || 0) > 0 ? ` · ৳${data.fee} per seat` : ' · free to join'}
                    </p>
                  </div>

                  {data.registrationDeadline && parseStoredTime(data.registrationDeadline).getTime() < parseStoredTime(data.startsAt).getTime() && (
                    <div className="mt-2 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                      <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Registration closes {formatDateTime(data.registrationDeadline, { bd: true })}.
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 p-3 dark:border-slate-800">
                  <AddToCalendar
                    className="w-full justify-center"
                    title={data.title}
                    startsAt={data.startsAt}
                    durationMin={data.durationMin}
                    location={data.location || 'Online'}
                    description={data.topic}
                    url={typeof window !== 'undefined' ? window.location.href : undefined}
                  />
                </div>
              </Card>
            )}
            {data && !closed && (
              <Card className="overflow-hidden">
                <div className="relative border-b border-slate-200/70 bg-gradient-to-br from-[#f3f7fb] to-[#f8f4ec] px-5 py-4 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                  <div className="relative flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-strong">{Number(data.fee || 0) > 0 ? 'Paid seat' : 'Free seat'}</p>
                      <p className="mt-1 text-base font-black leading-tight text-slate-900 dark:text-white">Reserve your place</p>
                    </div>
                    <span className="shrink-0 rounded-full border border-brand/20 bg-white px-3 py-1 text-sm font-black tabular-nums text-brand-strong dark:border-brand/30 dark:bg-slate-900">
                      {Number(data.fee || 0) > 0 ? `৳${data.fee}` : 'Free'}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    The form opens on its own page. Fill it in, check the details, then confirm your seat.
                  </p>
                  <Link to={`/webinars/${data.slug}/register`}
                    className=" mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-strong px-4 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_-14px_rgba(59,110,168,0.9)] transition hover:-translate-y-0.5 hover:bg-brand">
                    Register for this webinar <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <p className="mt-2 text-center text-[11px] text-slate-600">Takes about a minute. No account needed.</p>
                </div>
              </Card>
            )}
            {data && closed && (
              <Card className="p-5 text-sm text-slate-600 dark:text-slate-300">
                <p className="font-semibold text-slate-900 dark:text-white">Registration is {pretty(data.status)}</p>
                <p className="mt-1">{data.status === 'completed' ? 'This session has finished. Check the recording or the next session.' : 'Registration is not open right now.'}</p>
              </Card>
            )}
            {data?.meetingUrl && ['live', 'registration_open'].includes(data.status) && (
              <a href={data.meetingUrl} target="_blank" rel="noreferrer" className="inline-flex w-full items-center justify-center gap-1 rounded-xl border border-brand px-4 py-3 text-sm font-semibold text-brand">Join meeting <ArrowUpRight className="h-4 w-4" /></a>
            )}
            {data && data.certificateEnabled && (
              <p className="rounded-xl border border-slate-200 bg-white p-3 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900">
                Attend the full session to receive a verifiable certificate with a QR check.
              </p>
            )}
          </div>
        </Container>
        <Container className="mt-10">
          <CtaBand title="Present your work at a weekly session" text="Members can present a work-in-progress and get feedback from the group. Tell us what you are working on."
            primary={{ label: 'Join RisyLab', to: '/join' }} secondary={{ label: 'See other events', to: '/events' }} />
        </Container>
      </Section>
    </>
  );
};

export const WebinarRegisterPage: React.FC<{ slug: string }> = ({ slug }) => {
  const webinar = useApi<{ data: any }>(`/webinars/${slug}`);
  const data = webinar.data?.data;
  const closed = data && !['registration_open', 'upcoming'].includes(data.status);
  const fee = Number(data?.fee || 0);

  return (
    <>
      <PageHero eyebrow="Registration" title={data?.title || 'Register for this webinar'}
        subtitle={data ? `${formatDateTime(data.startsAt, { bd: true })} · ${data.timezone || 'Asia/Dhaka'} · ${fee > 0 ? `৳${fee}` : 'Free'}` : undefined} />
      <Section className="pt-0">
        <Container className="max-w-3xl">
          <div className="mt-6 mb-6 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <Link to={`/webinars/${slug}`} className="-my-2 inline-flex min-h-9 items-center gap-1 py-2.5 font-semibold text-slate-600 hover:text-brand dark:text-slate-300">← Back to the session</Link>
            {data && <span className="hidden sm:inline">·</span>}
            {data && <span className="hidden sm:inline">{data.durationMin} min · {data.timezone || 'Asia/Dhaka'}</span>}
          </div>

          {webinar.loading && <Loading />}
          {webinar.error && <ErrorBox message={webinar.error} />}

          {data && (
            <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
              <div className="space-y-6">
                {closed ? (
                  <Card className="p-6 text-sm text-slate-600 dark:text-slate-300">
                    <p className="font-semibold text-slate-900 dark:text-white">Registration is {pretty(data.status)}</p>
                    <p className="mt-1">{data.status === 'completed' ? 'This session has finished. Check the recording or the next session.' : 'Registration is not open right now.'}</p>
                    <Link to="/webinars" className="mt-4 inline-flex rounded-full bg-brand-strong px-4 py-2.5 text-sm font-semibold text-white">See other webinars</Link>
                  </Card>
                ) : (
                  <SignupBox endpoint={`/webinars/${data.slug}/register`} label="Register for this webinar" fee={fee} />
                )}

                {data.description && (
                  <Card className="p-5">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">About this session</h2>
                    <Prose className="mt-2 text-sm" text={data.description} />
                  </Card>
                )}

                {data.speakers?.length > 0 && (
                  <Card className="p-5">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">{data.speakers.length > 1 ? 'Speakers' : 'Speaker'}</h2>
                    <div className="mt-3 space-y-3">
                      {data.speakers.map((speaker: any) => {
                        const initials = String(speaker.name || 'S').split(/\s+/).filter(Boolean).slice(0, 2).map((part: string) => part[0]).join('').toUpperCase();
                        return (
                          <div key={speaker.name} className="flex items-start gap-3">
                            <span className="relative block h-12 w-12 shrink-0 rounded-full bg-gradient-to-br from-brand via-blue-500 to-blue-700 p-[2px]">
                              <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white text-xs font-black text-brand dark:bg-slate-900">
                                {initials}
                                {speaker.photo && (
                                  <img src={speaker.photo} alt={speaker.name} loading="lazy" decoding="async"
                                    onError={(event) => { event.currentTarget.style.display = 'none'; }}
                                    className="absolute inset-[2px] h-[44px] w-[44px] rounded-full object-cover object-[center_30%]" />
                                )}
                              </span>
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold leading-tight text-slate-900 dark:text-white">{speaker.name}</p>
                              <p className="text-xs text-slate-500">{[speaker.title, speaker.organization].filter(Boolean).join(', ')}</p>
                              {speaker.bio && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{speaker.bio}</p>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                )}

                <Card className="rounded-2xl p-5">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">What you get</h2>
                  <ul className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2 dark:text-slate-300">
                    {[
                      `A live ${data.durationMin}-minute session with time for questions.`,
                      data.certificateEnabled ? 'A certificate after you attend.' : '',
                      'The join link by email before the session starts.',
                      data.recordingUrl ? 'A recording link after the session.' : '',
                      'A reminder email one day before.',
                    ].filter(Boolean).map((item: string) => (
                      <li key={item} className="flex items-start gap-2 rounded-xl bg-[#f9f5ec] px-3 py-2.5 text-xs leading-relaxed dark:bg-slate-800/50">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20"><CheckCircle2 className="h-3 w-3" /></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>

              <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
                <Card className="overflow-hidden rounded-2xl p-0">
                  <div className="relative border-b border-slate-200/70 bg-gradient-to-br from-[#f3f7fb] to-[#f8f4ec] px-4 py-3.5 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-strong">You are registering for</p>
                    <p className="mt-1 text-sm font-bold leading-snug text-slate-900 dark:text-white">{data.title}</p>
                  </div>

                  <dl className="space-y-2.5 p-4 text-xs">
                    {[
                      ['Date', formatDateTime(data.startsAt, { bd: true })],
                      ['Time zone', data.timezone || 'Asia/Dhaka'],
                      ['Length', `${data.durationMin} min`],
                    ].map(([term, value]) => (
                      <div key={term} className="flex items-center justify-between gap-2">
                        <dt className="text-slate-500">{term}</dt>
                        <dd className="text-right font-semibold text-slate-800 dark:text-slate-100">{value}</dd>
                      </div>
                    ))}
                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      <dt className="text-slate-500">Fee</dt>
                      <dd className={`rounded-full px-2 py-0.5 text-sm font-black ${fee > 0 ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'}`}>
                        {fee > 0 ? `৳${fee}` : 'Free'}
                      </dd>
                    </div>
                    {data.registrationDeadline && parseStoredTime(data.registrationDeadline).getTime() < parseStoredTime(data.startsAt).getTime() && (
                      <div className="flex items-start justify-between gap-2"><dt className="text-slate-500">Registration closes</dt><dd className="text-right font-semibold text-slate-800 dark:text-slate-100">{formatDateTime(data.registrationDeadline, { bd: true })}</dd></div>
                    )}
                  </dl>

                  {data.capacity > 0 && (() => {
                    const left = Math.max(0, data.capacity - data.registrationCount);
                    const percent = Math.round((left / data.capacity) * 100);
                    return (
                      <div className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span className="text-slate-500">Seats left</span>
                          <span className={left <= 10 ? 'text-amber-600' : 'text-slate-800 dark:text-slate-100'}>{left} of {data.capacity}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div className={`h-full rounded-full ${left <= 10 ? 'bg-amber-500' : 'bg-brand-strong'}`} style={{ width: `${percent}%` }} />
                        </div>
                        {left <= 10 && <p className="mt-1 text-[11px] font-semibold text-amber-600">Almost full. Reserve early.</p>}
                      </div>
                    );
                  })()}

                  <div className="p-4 pt-3">
                    <AddToCalendar className="w-full justify-center rounded-xl" title={data.title} startsAt={data.startsAt} durationMin={data.durationMin} description={data.description} />
                  </div>
                </Card>

                <p className="flex items-start gap-1.5 rounded-xl border border-slate-200 bg-white p-3 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> You get a confirmation email. The join link arrives before the session.
                </p>
              </div>
            </div>
          )}
        </Container>
      </Section>
    </>
  );
};

/* ------------------------------- events ----------------------------- */

export const EventsPage: React.FC<{ category?: string; title?: string }> = ({ category, title }) => {
  const events = useApi<{ data: any[] }>(`/events${category ? `?category=${category}` : ''}`);
  return (
    <>
      <PageHero eyebrow="Programme" title={title || 'Events'} subtitle="Workshops, seminars, competitions and community events." />
      <Section>
        <Container>
          {events.loading && <Loading />}
          {events.error && <ErrorBox message={events.error} />}
          {!events.loading && (events.data?.data || []).length === 0 && <Empty title="No published events yet" hint="Events will be listed here when an administrator publishes them." />}
          <div className="grid gap-5 md:grid-cols-2">
            {(events.data?.data || []).map((event, index) => (
              <Card key={event.id} style={{ animationDelay: `${index * 70}ms` }} className="rise lift group overflow-hidden transition hover:border-brand/40">
                <Link to={`/events/${event.slug}`}>
                  <div className="relative">
                    {event.poster ? <img src={event.poster} alt="" loading="lazy" decoding="async" className="h-48 w-full object-cover transition duration-700 group-hover:scale-[1.03]" /> : <div className="h-32 w-full bg-gradient-to-br from-brand/10 to-blue-50 dark:from-brand/20 dark:to-slate-800" />}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <Badge tone={tone(event.status) as any}>{pretty(event.status)}</Badge>
                      <Badge tone="gray">{event.category}</Badge>
                    </div>
                  </div>
                  <div className="p-5">
                    <h2 className="text-xl font-bold leading-snug text-slate-900 transition group-hover:text-brand dark:text-white">{event.title}</h2>
                    <p className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-brand" /> {formatDateTime(event.startsAt, { bd: true })}</span>
                      {event.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {event.location}</span>}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{event.description}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand transition group-hover:gap-2">View details <ArrowUpRight className="h-3 w-3" /></span>
                  </div>
                </Link>
              </Card>
            ))}
          </div>

          <div className="mt-10">
            <CtaBand title="Bring a workshop to your campus" text="We run laboratory workshops, research seminars and competitions with universities and clubs."
              primary={{ label: 'Talk to us', to: '/contact' }} secondary={{ label: 'See webinars', to: '/webinars' }} />
          </div>
        </Container>
      </Section>
    </>
  );
};

export const EventPage: React.FC<{ slug: string }> = ({ slug }) => {
  const event = useApi<{ data: any }>(`/events/${slug}`);
  const data = event.data?.data;
  const open = data && ['registration_open', 'upcoming'].includes(data.status);
  return (
    <>
      <PageHero eyebrow={data?.category || 'Event'} title={data?.title || 'Event'} subtitle={data?.location} />
      <Section>
        <Container className="grid gap-8 lg:grid-cols-[1.6fr_0.4fr]">
          <div>
            {event.loading && <Loading />}
            {event.error && <ErrorBox message={event.error} />}
            {data && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={tone(data.status) as any}>{pretty(data.status)}</Badge>
                  <span className="text-sm text-slate-600">{formatDateTime(data.startsAt, { bd: true })}</span>
                </div>
                {data.poster && <img loading="lazy" decoding="async" src={data.poster} alt="" className="mx-auto mt-4 block max-h-[560px] w-auto max-w-full rounded-2xl border border-slate-200 object-contain dark:border-slate-800" />}
                <Prose className="mt-5" text={data.description} />
                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  <Card className="p-4"><p className="text-xs uppercase tracking-wide text-slate-600">Where</p><p className="mt-1 text-sm font-semibold">{data.location || 'To be announced'}</p></Card>
                  <Card className="p-4"><p className="text-xs uppercase tracking-wide text-slate-600">Mode</p><p className="mt-1 text-sm font-semibold capitalize">{data.mode.replaceAll('_', ' ')}</p></Card>
                  <Card className="p-4"><p className="text-xs uppercase tracking-wide text-slate-600">Seats</p><p className="mt-1 text-sm font-semibold">{data.capacity > 0 ? `${data.registrationCount}/${data.capacity}` : 'Open'}</p></Card>
                </div>
                {data.gallery?.length > 0 && (
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {data.gallery.map((image: string) => <img loading="lazy" decoding="async" key={image} src={image} alt="" className="h-40 w-full rounded-xl object-cover" />)}
                  </div>
                )}
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <ShareBar title={data.title} />
                  <AddToCalendar
                    title={data.title}
                    startsAt={data.startsAt}
                    durationMin={data.durationMin}
                    location={data.location}
                    description={data.description}
                    url={typeof window !== 'undefined' ? window.location.href : undefined}
                  />
                </div>
              </>
            )}
          </div>
          <div>
            {data && open && <SignupBox endpoint={`/events/${data.slug}/register`} label="Register for this event" />}
            {data && !open && <Card className="p-5 text-sm">Registration is {pretty(data.status)}.</Card>}
          </div>
        </Container>
      </Section>
    </>
  );
};

/* ------------------------- resources & gallery ---------------------- */

export const ResourcesPage: React.FC = () => {
  const resources = useApi<{ data: any[] }>('/resources');
  return (
    <>
      <PageHero eyebrow="Knowledge" title="Resource library" subtitle="Documents, templates and learning material from our teams." />
      <Section>
        <Container>
          {resources.loading && <Loading />}
          {resources.error && <ErrorBox message={resources.error} />}
          {!resources.loading && (resources.data?.data || []).length === 0 && <Empty title="No resources published yet" hint="Files will appear here after an editor uploads and publishes them." />}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {(resources.data?.data || []).map((resource) => (
              <Card key={resource.id} className="group flex flex-col p-5 transition hover:-translate-y-1 hover:border-brand/40 hover:shadow-soft-lg">
                <Badge tone="gray">{resource.category}</Badge>
                <h2 className="mt-2 text-[17px] font-bold leading-snug text-slate-900 dark:text-white">{resource.title}</h2>
                <p className="mt-1 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">{resource.description}</p>
                <div className="mt-auto flex items-center justify-between pt-4 text-xs text-slate-500">
                  <span>{resource.size ? `${Math.round(resource.size / 1024)} kB` : 'Link'}</span>
                  {resource.externalUrl && <a href={resource.externalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand transition group-hover:gap-1.5"><ExternalLink className="h-3.5 w-3.5" /> Open</a>}
                  {!resource.externalUrl && <span className="inline-flex items-center gap-1 text-slate-400"><Download className="h-3.5 w-3.5" /> Members only</span>}
                </div>
              </Card>
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
};

export const GalleryPage: React.FC = () => {
  const gallery = useApi<{ data: any[] }>('/gallery');
  const [category, setCategory] = useState('');
  const [active, setActive] = useState<any | null>(null);
  const rows = (gallery.data?.data || []).filter((item) => !category || item.category === category);
  const categories = Array.from(new Set((gallery.data?.data || []).map((item) => item.category)));

  const step = (by: number) => setActive((current: any) => {
    const index = rows.findIndex((item) => item.id === current?.id);
    return index < 0 ? current : rows[(index + by + rows.length) % rows.length];
  });

  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActive(null);
      else if (event.key === 'ArrowRight') step(1);
      else if (event.key === 'ArrowLeft') step(-1);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [active]);

  const chip = (label: string, value: string) => {
    const on = category === value;
    return (
      <button
        key={value || 'all'}
        type="button"
        onClick={() => setCategory(value)}
        aria-pressed={on}
        className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition duration-200 ${
          on
            ? 'border-transparent bg-brand-strong text-white shadow-[0_8px_20px_-12px_rgba(59,110,168,0.9)]'
            : 'border-slate-200 bg-white text-slate-600 hover:-translate-y-0.5 hover:border-brand/50 hover:text-brand-strong dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-brand/50 dark:hover:text-blue-300'
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <>
      <PageHero eyebrow="Media" title="Gallery" subtitle="Laboratory practice, field work and community programmes." />
      <Section>
        <Container>
          <div className="mb-6 flex flex-wrap gap-1.5">
            {chip('All', '')}
            {categories.map((value) => chip(value, value))}
          </div>
          {gallery.loading && <Loading />}
          {gallery.error && <ErrorBox message={gallery.error} />}
          {!gallery.loading && rows.length === 0 && <Empty title="Nothing in this category yet" hint="Pick another category to see more photographs." />}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((item, index) => (
              <figure
                key={item.id}
                style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
                onClick={() => setActive(item)}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setActive(item); } }}
                tabIndex={0}
                role="button"
                aria-label={`View ${item.title}`}
                className="rise group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-soft-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="relative h-56 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img src={item.image} alt={item.title} loading="lazy" decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.08]" />
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/0 opacity-0 transition duration-300 group-hover:bg-slate-950/35 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-800 shadow-lg">
                      <ImagePlus className="h-3.5 w-3.5" /> View
                    </span>
                  </div>
                </div>
                <figcaption className="bg-white p-3 text-sm font-medium text-slate-700 dark:bg-slate-900 dark:text-slate-200">{item.title}</figcaption>
              </figure>
            ))}
          </div>
        </Container>
      </Section>

      {createPortal(
        <AnimatePresence>
          {active && (
            <motion.div
              key="lightbox"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[100] flex flex-col bg-slate-950/92 p-4 backdrop-blur-sm sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-label={active.title}
              onClick={() => setActive(null)}
            >
              <div className="flex shrink-0 items-start justify-between gap-4">
                <p className="max-w-xl text-sm font-semibold text-white sm:text-base">{active.title}</p>
                <button type="button" onClick={() => setActive(null)} aria-label="Close image"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white hover:text-slate-900">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <motion.img
                key={active.id}
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                src={active.image}
                alt={active.title}
                onClick={(event) => event.stopPropagation()}
                className="mx-auto my-auto min-h-0 max-h-full w-auto max-w-full rounded-xl object-contain shadow-2xl"
              />
              <div className="flex shrink-0 items-center justify-center gap-4 pt-3" onClick={(event) => event.stopPropagation()}>
                <button type="button" onClick={() => step(-1)} aria-label="Previous photograph" className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#e2bd74]/50 text-[#f1d9a5] transition hover:bg-[#e2bd74] hover:text-slate-900"><ChevronLeft className="h-5 w-5" /></button>
                <p className="min-w-16 text-center text-xs tabular-nums text-white/70">{rows.findIndex((item) => item.id === active.id) + 1} / {rows.length}</p>
                <button type="button" onClick={() => step(1)} aria-label="Next photograph" className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#e2bd74]/50 text-[#f1d9a5] transition hover:bg-[#e2bd74] hover:text-slate-900"><ChevronRight className="h-5 w-5" /></button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
};
