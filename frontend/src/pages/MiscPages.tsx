import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, BadgeCheck, Camera, CheckCircle2, ChevronDown, Clock, ExternalLink, ImagePlus, Loader2, Mail, MapPin, Phone, Search as SearchIcon, ShieldCheck, Trash2 } from 'lucide-react';
import { Container, Section, PageHero, Badge, Card, Loading, Empty, ErrorBox, Prose, ShareBar } from '../components/ui';
import { Link } from '../router';
import { api, useApi, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import joinHero from '../../assets/img/activity/join-hero.webp';

/* ------------------------------- contact ---------------------------- */

export const ContactPage: React.FC = () => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '', honeypot: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState('');
  const site = useApi<{ site: Record<string, string> }>('/config');

  const mail = site.data?.site?.contact_email || 'risylab.info@gmail.com';
  const phone = site.data?.site?.contact_phone || '+880 1742 299472';
  const place = site.data?.site?.address || 'Dhaka, Bangladesh';
  const whatsapp = `https://wa.me/${phone.replace(/[^0-9]/g, '')}`;
  // Show a stored number in a readable shape: 8801742299472 -> +880 1742 299472.
  const prettyPhone = (() => {
    const digits = phone.replace(/[^0-9]/g, '');
    return digits.startsWith('880') && digits.length === 13 ? `+880 ${digits.slice(3, 7)} ${digits.slice(7)}` : phone;
  })();

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      setTimeout(() => setCopied(''), 1600);
    } catch {
      setCopied('');
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState('busy');
    try {
      const result = await api<{ message: string }>('/contact', { method: 'POST', body: JSON.stringify(form) });
      setMessage(result.message);
      setState('done');
      setForm({ name: '', email: '', subject: '', message: '', honeypot: '' });
    } catch (problem: any) {
      setMessage(problem.message);
      setState('error');
    }
  };

  const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 transition focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 dark:border-slate-500 dark:bg-slate-900 dark:text-white';

  return (
    <>
      <PageHero eyebrow="Contact" title="Talk to RisyLab" subtitle="Questions about research, membership, collaboration or a webinar? Write to us." />
      <Section>
        <Container>
          <div className="page-enter -mt-6 mb-8 grid gap-3 sm:grid-cols-3">
            {[
              { Icon: Mail, label: 'Email', value: mail, href: `mailto:${mail}` },
              { Icon: Phone, label: 'WhatsApp', value: prettyPhone, href: whatsapp },
              { Icon: MapPin, label: 'Based in', value: place, href: '' },
            ].map(({ Icon, label, value, href }) => {
              const content = (
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand transition duration-300 group-hover:bg-brand group-hover:text-white"><Icon className="h-4 w-4" /></span>
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">{label}</span>
                  </span>
                  <span className="mt-1.5 block break-words text-sm font-semibold leading-snug text-slate-900 dark:text-white">{value}</span>
                </span>
              );
              return href ? (
                <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer"
                  className="group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-[#f9f5ec] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/60">
                  {content}
                </a>
              ) : (
                <div key={label} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-[#f9f5ec] p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">{content}</div>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
            <Card className="overflow-hidden p-0">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 bg-[#f9f5ec] px-6 py-5 dark:border-slate-800 dark:bg-slate-900/60">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand">Send a message</p>
                  <p className="mt-1 text-xl font-bold leading-snug text-slate-900 dark:text-white">Tell us what you need</p>
                  <p className="mt-0.5 text-xs text-slate-500">We answer in 1–2 working days.</p>
                </div>
                <span className="hidden rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200 sm:inline-block dark:bg-slate-900 dark:text-emerald-400 dark:ring-emerald-500/30">Replies by email</span>
              </div>

              <div className="p-6">
                {state === 'done' ? (
                  <div className="py-10 text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10"><CheckCircle2 className="h-7 w-7" /></span>
                    <p className="mt-3 text-lg font-black text-slate-900 dark:text-white">Message sent</p>
                    <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-300">{message}</p>
                    <button type="button" onClick={() => { setState('idle'); setMessage(''); }}
                      className="mt-5 rounded-full border border-brand px-5 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand hover:text-white">Send another message</button>
                  </div>
                ) : (
                  <form onSubmit={submit} className="space-y-4">
                    <input type="text" tabIndex={-1} autoComplete="off" value={form.honeypot} onChange={(event) => setForm({ ...form, honeypot: event.target.value })} className="hidden" aria-hidden="true" />

                    <div className="grid gap-4 sm:grid-cols-2">
                      {[['name', 'Your name', 'text', true, 'e.g. Ayesha Rahman'], ['email', 'Email address', 'email', true, 'you@example.com']].map(([key, label, type, required, hint]) => (
                        <div key={key as string}>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300" htmlFor={`contact-${key}`}>{label as string}</label>
                          <input id={`contact-${key}`} type={type as string} required={required as boolean} placeholder={hint as string}
                            value={(form as any)[key as string]}
                            onChange={(event) => setForm({ ...form, [key as string]: event.target.value })}
                            className={fieldClass} />
                        </div>
                      ))}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300" htmlFor="contact-subject">Subject</label>
                      <input id="contact-subject" value={form.subject} placeholder="Membership, research, webinar…"
                        onChange={(event) => setForm({ ...form, subject: event.target.value })} className={fieldClass} />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {['Membership', 'Research collaboration', 'Webinar', 'Certificate'].map((topic) => (
                          <button key={topic} type="button" onClick={() => setForm({ ...form, subject: topic })}
                            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${form.subject === topic ? 'border-brand bg-brand-strong text-white' : 'border-slate-200 text-slate-600 hover:border-brand/50 hover:text-brand dark:border-slate-500 dark:text-slate-300'}`}>
                            {topic}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300" htmlFor="contact-message">Message</label>
                        <span className={`text-[11px] ${form.message.length > 1800 ? 'text-amber-600' : 'text-slate-400'}`}>{form.message.length}/2000</span>
                      </div>
                      <textarea id="contact-message" required rows={6} maxLength={2000} value={form.message} placeholder="Write your question or idea…"
                        onChange={(event) => setForm({ ...form, message: event.target.value })} className={fieldClass} />
                    </div>

                    {state === 'error' && <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{message}</p>}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-[11px] text-slate-500">
                        We use your details only to reply. <Link to="/privacy?from=/contact" className="font-semibold text-brand hover:underline">Privacy policy</Link>
                      </p>
                      <button type="submit" disabled={state === 'busy'}
                        className=" inline-flex items-center gap-2 rounded-xl bg-brand-strong px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(59,110,168,0.9)] transition hover:-translate-y-0.5 hover:bg-brand disabled:translate-y-0 disabled:opacity-60">
                        {state === 'busy' ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending…</> : 'Send message'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </Card>

            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-[#f9f5ec] p-6 text-slate-900 shadow-soft dark:border-slate-800 dark:bg-slate-900/60 dark:text-white">
                <p className="relative text-[11px] font-bold uppercase tracking-[0.2em] text-brand-strong">Direct contact</p>
                <p className="relative mt-1 text-xl font-bold leading-snug">Prefer email or WhatsApp?</p>
                <p className="relative mt-1 text-xs text-slate-600 dark:text-slate-400">Reach the team directly. We read every message.</p>

                <div className="relative mt-4 space-y-2">
                  <div className="flex items-center gap-2 rounded-xl bg-white/85 px-3 py-3 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/60 dark:ring-slate-700">
                    <Mail className="h-4 w-4 shrink-0 text-brand-strong" />
                    <a href={`mailto:${mail}`} className="min-w-0 flex-1 truncate text-sm font-semibold hover:underline">{mail}</a>
                    <button type="button" onClick={() => copy(mail)} className="min-h-[36px] shrink-0 rounded-lg bg-brand-soft px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-brand-strong hover:bg-brand-soft/70 dark:bg-slate-900 dark:text-slate-300">
                      {copied === mail ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-white/85 px-3 py-3 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/60 dark:ring-slate-700">
                    <Phone className="h-4 w-4 shrink-0 text-brand-strong" />
                    <a href={whatsapp} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sm font-semibold hover:underline">{prettyPhone}</a>
                    <button type="button" onClick={() => copy(phone)} className="min-h-[36px] shrink-0 rounded-lg bg-brand-soft px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-brand-strong hover:bg-brand-soft/70 dark:bg-slate-900 dark:text-slate-300">
                      {copied === phone ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <a href={whatsapp} target="_blank" rel="noreferrer"
                  className=" relative mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-slate-900 dark:text-black transition hover:-translate-y-0.5">
                  Chat on WhatsApp
                </a>
                <p className="relative mt-2 text-center text-[11px] text-slate-500">Usually replies within a day.</p>
              </div>

              <Card className="p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">Other ways</p>
                <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
                  {[
                    { to: '/join', label: 'Apply to join RisyLab', hint: 'Membership form' },
                    { to: '/faq', label: 'Read the FAQ', hint: 'Answers to common questions' },
                    { to: '/verify', label: 'Verify a card or certificate', hint: 'Check an ID number' },
                  ].map((item) => (
                    <Link key={item.to} to={item.to} className="group flex items-center justify-between gap-3 py-3 transition hover:text-brand">
                      <span>
                        <span className="block text-sm font-semibold text-slate-800 group-hover:text-brand dark:text-slate-100">{item.label}</span>
                        <span className="block text-[11px] text-slate-500">{item.hint}</span>
                      </span>
                      <span className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand">→</span>
                    </Link>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
};

/* -------------------------------- join ------------------------------ */

/** Shrinks a photo in the browser so the upload stays small and fast. */
async function shrinkImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 900;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg', 0.82);
}

const PhotoField: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const take = async (file?: File | null) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) { setError('Use a JPG, PNG or WebP image.'); return; }
    if (file.size > 8_000_000) { setError('That image is too large. Use one under 8 MB.'); return; }
    setError('');
    setBusy(true);
    try { onChange(await shrinkImage(file)); }
    catch { setError('That image could not be read. Try another file.'); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
        onChange={(event) => { take(event.target.files?.[0]); event.target.value = ''; }} />

      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#f9f5ec] p-3 dark:border-slate-500 dark:bg-slate-900/50">
          <img loading="lazy" decoding="async" src={value} alt="Your photo" className="h-16 w-16 rounded-lg object-cover ring-1 ring-black/5" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Photo added</p>
            <p className="text-[11px] text-slate-500">It is resized before sending, so the form stays quick.</p>
          </div>
          <button type="button" onClick={() => inputRef.current?.click()} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-brand hover:text-brand dark:border-slate-500" aria-label="Change photo"><Camera className="h-4 w-4" /></button>
          <button type="button" onClick={() => onChange('')} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-300 hover:text-red-600 dark:border-slate-500" aria-label="Remove photo"><Trash2 className="h-4 w-4" /></button>
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => { event.preventDefault(); setOver(false); take(event.dataTransfer.files?.[0]); }}
          className={`flex w-full items-center gap-3 rounded-xl border-2 border-dashed px-4 py-4 text-left transition ${over ? 'border-brand bg-brand/5' : 'border-slate-200 hover:border-brand/50 hover:bg-[#f9f5ec] dark:border-slate-500 dark:hover:bg-slate-900/50'}`}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{busy ? 'Preparing the photo…' : 'Add a photo'}</span>
            <span className="block text-[11px] text-slate-500">Drag a file here or tap to choose. JPG, PNG or WebP.</span>
          </span>
        </button>
      )}
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
};

export const JoinPage: React.FC = () => {
  const form = useApi<{ data: any }>('/forms/join-risylab');
  const siteInfo = useApi<{ site: any }>('/config');
  const config = form.data?.data;
  const photo = siteInfo.data?.site?.join_photo_url || joinHero;
  const photoCredit = siteInfo.data?.site?.join_photo_credit || '';
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [result, setResult] = useState<{ title: string; message: string; code: string } | null>(null);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<string[]>([]);

  const set = (name: string, value: any) => setAnswers((current) => ({ ...current, [name]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState('busy');
    setDetails([]);
    try {
      const response = await api<{ code: string; title: string; message: string }>(`/forms/${config.slug}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      setResult(response);
      setState('done');
    } catch (problem: any) {
      setError(problem.message);
      setDetails(problem instanceof ApiError ? problem.details || [] : []);
      setState('error');
    }
  };

  if (form.loading) return <Section><Container><Loading label="Loading the form" /></Container></Section>;
  if (form.error) return <Section><Container><ErrorBox message={form.error} /></Container></Section>;

  if (result) {
    return (
      <Section>
        <Container className="max-w-2xl">
          <Card className="overflow-hidden">
            <div className="relative overflow-hidden bg-emerald-700 px-6 py-7 text-center text-white">
              <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <h1 className="relative mt-3 text-2xl font-black">{result.title}</h1>
              <p className="relative mx-auto mt-1.5 max-w-md text-sm text-emerald-50">{result.message}</p>
            </div>
            <div className="p-6">
              <div className="rounded-xl border border-dashed border-slate-300 bg-[#f9f5ec] p-4 text-center dark:border-slate-700 dark:bg-slate-900/60">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">Reference number</p>
                <p className="mt-1 font-mono text-lg font-bold tracking-wide text-slate-900 dark:text-white">{result.code}</p>
              </div>
              <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100">
                You are not a member yet. An admin reviews this application. You become a member only after the admin approves it.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <li className="flex gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> The membership team reads your form, usually within a week.</li>
                <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> We email you when the review is done, or if we need one more detail.</li>
                <li className="flex gap-2"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> If an admin approves you, you get a member ID and a verifiable card.</li>
              </ul>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Link to="/" className="rounded-full bg-brand-strong px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand">Back to home</Link>
                <Link to="/faq" className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-300">Read the FAQ</Link>
              </div>
            </div>
          </Card>
        </Container>
      </Section>
    );
  }

  if (!config?.open) {
    return (
      <>
        <PageHero eyebrow="Membership" title="Join RisyLab" subtitle="Applications are reviewed by the membership team." />
        <Section><Container className="max-w-2xl"><Empty title="This form is not open" hint={config?.closedReason || 'Please try again later.'} /></Container></Section>
      </>
    );
  }

  const sections = Array.from(new Set(config.fields.map((field: any) => field.section)));
  const requiredFields = (config.fields as any[]).filter((field) => field.required);
  const done = requiredFields.filter((field) => {
    const value = answers[field.name];
    if (field.type === 'consent') return value === true;
    if (field.type === 'checkbox') return Array.isArray(value) && value.length > 0;
    return typeof value === 'string' ? value.trim().length > 0 : value !== undefined && value !== null && value !== '';
  }).length;
  const progress = requiredFields.length ? Math.round((done / requiredFields.length) * 100) : 0;

  return (
    <>
      <PageHero eyebrow="Membership" title={config.title} subtitle={config.description} />
      <Section className="pt-0">
        <Container className="max-w-4xl">
          <div className="page-enter relative -mt-10 overflow-hidden rounded-3xl border border-slate-200 bg-slate-900 shadow-xl dark:border-slate-800">
            <img src={photo} alt="A RisyLab researcher working in the laboratory" width={1600} height={900}
              loading="eager" decoding="async" fetchPriority="high"
              className="h-52 w-full object-cover object-center sm:h-64 lg:h-80" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/10" />
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-4 sm:p-6">
              <div className="max-w-lg text-white">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-blue-200 sm:text-[11px]">Applications open</p>
                <p className="mt-1 text-base font-black leading-snug drop-shadow-[0_2px_8px_rgba(2,6,23,0.65)] sm:text-xl">Work on real research with a team that replies.</p>
              </div>
              {photoCredit && <span className="text-[11px] text-white/70">{photoCredit}</span>}
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              ['1', 'Send the form', 'It takes about five minutes. No fee. Attach nothing at this step.'],
              ['2', 'An admin reviews it', 'The membership team reads every application and may ask one question by email. You are not a member at this step.'],
              ['3', 'Admin approves', 'Only after approval do you become a member: you get a member ID and a verifiable digital card.'],
            ].map(([step, title, text]) => (
              <div key={step} className="rise rounded-2xl border border-slate-200/80 bg-[#f9f5ec] p-5 dark:border-slate-800 dark:bg-slate-900/60">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-black text-brand-strong ring-1 ring-slate-200 dark:bg-slate-800 dark:text-blue-300 dark:ring-slate-700">{step}</span>
                <p className="mt-3 text-[15px] font-bold text-slate-900 dark:text-white">{title}</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">{text}</p>
              </div>
            ))}
          </div>

          <Card className="mt-8 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 bg-[#f9f5ec] px-5 py-4 sm:px-8 dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-strong">Application form</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">All fields marked * are needed</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div className="h-full rounded-full bg-brand-strong transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-xs font-semibold tabular-nums text-slate-500">{done}/{requiredFields.length || 0}</span>
            </div>
          </div>
          <form onSubmit={submit} className="space-y-9 p-5 sm:p-8">
            {sections.map((section, index) => (
              <div key={section as string}>
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-black text-brand">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h2 className="text-lg font-bold leading-snug text-slate-900 dark:text-white">{section as string}</h2>
                  <span className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent dark:from-slate-800" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {config.fields.filter((field: any) => field.section === section).map((field: any) => {
                    const value = answers[field.name] ?? '';
                    const base = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 shadow-[inset_0_1px_1px_rgba(15,23,42,0.03)] transition placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-slate-500 dark:bg-slate-900 dark:text-white';
                    const wide = ['textarea', 'consent', 'checkbox', 'photo'].includes(field.type);
                    return (
                      <div key={field.id} className={wide ? 'sm:col-span-2' : ''}>
                        {field.type !== 'consent' && (
                          <label htmlFor={`field-${field.name}`} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                            {field.label} {field.required ? <span className="text-brand">*</span> : null}
                          </label>
                        )}
                        {['text', 'email', 'phone', 'number', 'date'].includes(field.type) && (
                          <input id={`field-${field.name}`} type={field.type === 'phone' ? 'tel' : field.type} required={field.required}
                            placeholder={field.placeholder} value={value} onChange={(event) => set(field.name, event.target.value)} className={base} />
                        )}
                        {field.type === 'textarea' && (
                          <textarea id={`field-${field.name}`} required={field.required} rows={4} placeholder={field.placeholder}
                            value={value} onChange={(event) => set(field.name, event.target.value)} className={base} />
                        )}
                        {field.type === 'select' && (
                          <div className="relative">
                            <select id={`field-${field.name}`} required={field.required} value={value} onChange={(event) => set(field.name, event.target.value)}
                              className={`${base} appearance-none pr-10 ${value ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                              <option value="">Choose…</option>
                              {(field.options || []).map((option: string) => <option key={option} value={option}>{option}</option>)}
                            </select>
                            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          </div>
                        )}
                        {field.type === 'photo' && (
                          <PhotoField value={typeof value === 'string' ? value : ''} onChange={(next) => set(field.name, next)} />
                        )}
                        {field.type === 'radio' && (
                          <div className="flex flex-wrap gap-2">
                            {(field.options || []).map((option: string) => {
                              const active = value === option;
                              return (
                                <label key={option}
                                  className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${active ? 'border-brand bg-brand/5 text-brand ring-1 ring-brand/30' : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-500 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                                  <input type="radio" name={field.name} required={field.required} checked={active} onChange={() => set(field.name, option)} className="sr-only" /> {option}
                                </label>
                              );
                            })}
                          </div>
                        )}
                        {field.type === 'checkbox' && (
                          <div className="flex flex-wrap gap-3">
                            {(field.options || []).map((option: string) => {
                              const list: string[] = Array.isArray(value) ? value : [];
                              const active = list.includes(option);
                              return (
                                <label key={option}
                                  className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${active ? 'border-brand bg-brand/5 text-brand ring-1 ring-brand/30' : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-500 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                                  <input type="checkbox" checked={active}
                                    onChange={(event) => set(field.name, event.target.checked ? [...list, option] : list.filter((item) => item !== option))} className="sr-only" /> {option}
                                </label>
                              );
                            })}
                          </div>
                        )}
                        {field.type === 'consent' && (
                          <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition ${value === true ? 'border-brand bg-brand/5' : 'border-slate-200 hover:border-slate-300 dark:border-slate-500'}`}>
                            <input type="checkbox" required checked={value === true} onChange={(event) => set(field.name, event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#3b6ea8] dark:border-slate-500 dark:bg-slate-900" />
                            <span className="text-slate-600 dark:text-slate-300">{field.label}{field.help ? ` — ${field.help}` : ''}</span>
                          </label>
                        )}
                        {field.help && field.type !== 'consent' && <p className="mt-1 text-xs text-slate-500">{field.help}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {state === 'error' && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                <p className="font-semibold">{error}</p>
                {details.length > 0 && <ul className="mt-2 list-disc pl-5">{details.map((detail) => <li key={detail}>{detail}</li>)}</ul>}
              </div>
            )}

            <div className="rounded-2xl border border-slate-200/80 bg-[#f9f5ec] p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  {progress === 100 ? 'All required fields are filled. Ready to send.' : `${requiredFields.length - done} required ${requiredFields.length - done === 1 ? 'field' : 'fields'} left.`}
                </p>
                <button type="submit" disabled={state === 'busy'}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-strong px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_-14px_rgba(59,110,168,0.9)] transition hover:-translate-y-0.5 hover:bg-brand disabled:translate-y-0 disabled:opacity-60">
                  {state === 'busy' && <Loader2 className="h-4 w-4 animate-spin" />}
                  {state === 'busy' ? 'Submitting…' : 'Submit application'}
                </button>
              </div>
              <p className="mt-3 text-center text-[11px] text-slate-500 sm:text-left">By submitting you agree to our <Link to="/privacy?from=/join" className="font-semibold text-brand hover:underline">privacy policy</Link>. You can ask us to delete your data at any time.</p>
            </div>
          </form>
          </Card>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already a member? Read the <Link to="/faq" className="font-semibold text-brand hover:underline">FAQ</Link> or <Link to="/contact" className="font-semibold text-brand hover:underline">contact the team</Link>.
          </p>
        </Container>
      </Section>
    </>
  );
};

/* --------------------------------- faq ------------------------------ */

export const FaqPage: React.FC = () => {
  const faq = useApi<{ data: { question: string; answer: string }[] }>('/faq');
  return (
    <>
      <PageHero eyebrow="Help" title="Frequently asked questions" subtitle="Short answers about membership, webinars, cards and verification." />
      <Section>
        <Container className="max-w-3xl">
          {faq.loading && <Loading />}
          {faq.error && <ErrorBox message={faq.error} />}
          <div className="space-y-3">
            {(faq.data?.data || []).map((item, index) => (
              <details key={item.question} className="faq-item group overflow-hidden rounded-2xl border border-slate-200/80 bg-[#f9f5ec] transition hover:border-brand/40 dark:border-slate-800 dark:bg-slate-900/50">
                <summary className="flex cursor-pointer list-none items-start gap-3 px-5 py-4 text-[15px] font-semibold text-slate-900 outline-none transition hover:text-brand-strong focus-visible:ring-2 focus-visible:ring-brand/40 dark:text-white dark:hover:text-blue-300">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-black tabular-nums text-brand-strong ring-1 ring-slate-200 transition duration-300 group-open:bg-brand-strong group-open:text-white dark:bg-slate-800 dark:ring-slate-700">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="flex-1">{item.question}</span>
                  <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 transition duration-300 group-open:rotate-180 group-open:text-brand-strong" />
                </summary>
                <div className="faq-answer px-5 pb-5 pl-14">
                  <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
};

/* ------------------------------- verify ----------------------------- */

type VerifyResult = { valid: boolean; type: 'member' | 'certificate'; reason: string; member?: any; certificate?: any };

async function verify(value: string): Promise<VerifyResult> {
  const member = await api<VerifyResult>(`/verify/card/${encodeURIComponent(value)}`).catch(() => null);
  if (member?.member) return member;
  return api<VerifyResult>(`/verify/certificate/${encodeURIComponent(value)}`);
}

export const VerifyPage: React.FC<{ preset?: string; presetType?: 'card' | 'certificate' }> = ({ preset }) => {
  const [value, setValue] = useState(preset || '');
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle');
  const [error, setError] = useState('');

  const run = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!value.trim()) return;
    setState('busy');
    setError('');
    try {
      setResult(await verify(value.trim()));
      setState('idle');
    } catch (problem: any) {
      setResult(null);
      setError(problem.message);
      setState('error');
    }
  };

  useEffect(() => {
    if (preset) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  return (
    <>
      <PageHero eyebrow="Verification" title="Verify a document" subtitle="Enter a member ID, a card code or a certificate ID. The QR code on a card opens this check automatically." />
      <Section>
        <Container className="max-w-2xl">
          <Card className="p-5 sm:p-6">
            <p className="kicker">Document ID</p>
            <form onSubmit={run} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input value={value} onChange={(event) => setValue(event.target.value)} placeholder="RISY-M-2026-0001 or RISY-CERT-2026-0001" aria-label="Document ID"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 dark:border-slate-500 dark:bg-slate-900 dark:text-white" />
              <button type="submit" disabled={state === 'busy'} className="rounded-xl bg-brand-strong px-6 py-3.5 text-sm font-semibold text-white hover:bg-brand disabled:opacity-60">
                {state === 'busy' ? 'Checking…' : 'Check'}
              </button>
            </form>
          </Card>

          {state === 'error' && <div className="mt-4"><ErrorBox message={error || 'Could not check this code.'} /></div>}

          {result && (
            <Card className="mt-6 overflow-hidden">
              <div className={`flex items-center gap-2 px-5 py-4 text-sm font-semibold ${result.valid ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'}`}>
                {result.valid ? <BadgeCheck className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
                {result.valid ? 'Valid' : 'Not valid'} — {result.reason}
              </div>
              <div className="p-5">
                {result.member && (
                  <div className="flex gap-4">
                    {result.member.photo && <img loading="lazy" decoding="async" src={result.member.photo} alt="" className="h-24 w-20 rounded-lg object-cover" />}
                    <dl className="text-sm">
                      <p className="text-xl font-bold text-slate-900 dark:text-white">{result.member.name}</p>
                      <p className="text-brand">{result.member.position}</p>
                      <p className="text-slate-500">{result.member.institution}</p>
                      <p className="mt-2 text-xs text-slate-500">Member ID: {result.member.memberNo} · Status: {result.member.status}</p>
                      <p className="text-xs text-slate-500">Valid until: {result.member.expiresOn || 'No expiry'}</p>
                    </dl>
                  </div>
                )}
                {result.certificate && (
                  <dl className="text-sm">
                    <p className="text-xl font-bold text-slate-900 dark:text-white">{result.certificate.recipientName}</p>
                    <p className="text-slate-600 dark:text-slate-300">{result.certificate.title}</p>
                    <p className="mt-2 text-xs text-slate-500">Certificate ID: {result.certificate.certNo}</p>
                    <p className="text-xs text-slate-500">Issued: {result.certificate.issuedOn} · {result.certificate.event}</p>
                    <p className="text-xs text-slate-500">Signed by: {result.certificate.signatory} ({result.certificate.signatoryTitle})</p>
                  </dl>
                )}
                <ShareBar className="mt-4" title={`Verified: ${result.member?.name || result.certificate?.recipientName || 'RisyLab document'}`} />
              </div>
            </Card>
          )}

          <div className="mt-6 rounded-2xl border border-slate-200/80 bg-[#f9f5ec] p-5 text-[13px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200"><ShieldCheck className="h-4 w-4 text-brand-strong" /> How verification works</p>
            <p className="mt-1.5">The check reads the live database. A revoked card or certificate returns “not valid” immediately. No personal contact data is shown.</p>
          </div>
        </Container>
      </Section>
    </>
  );
};

/* ------------------------------- search ----------------------------- */

export const SearchPage: React.FC = () => {
  const initial = new URLSearchParams(window.location.search).get('q') || '';
  const [query, setQuery] = useState(initial);
  const [results, setResults] = useState<any[]>([]);
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle');
  const [error, setError] = useState('');

  const run = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (query.trim().length < 2) return;
    setState('busy');
    try {
      const response = await api<{ data: any[] }>(`/search?q=${encodeURIComponent(query.trim())}`);
      setResults(response.data);
      setState('idle');
    } catch (problem: any) {
      setError(problem.message);
      setState('error');
    }
  };

  useEffect(() => { if (initial) run(); /* eslint-disable-next-line */ }, []);

  return (
    <>
      <PageHero eyebrow="Search" title="Search RisyLab" subtitle="Members, projects, publications, agents, webinars, events, posts and resources." />
      <Section>
        <Container className="max-w-3xl">
          <form onSubmit={run} className="flex gap-2">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Type at least two characters"
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 dark:border-slate-700 dark:bg-slate-900" />
            </div>
            <button type="submit" className="rounded-xl bg-brand-strong px-5 py-3 text-sm font-semibold text-white">Search</button>
          </form>
          {state === 'busy' && <Loading />}
          {state === 'error' && <div className="mt-4"><ErrorBox message={error} /></div>}
          {state === 'idle' && results.length === 0 && query.length >= 2 && <div className="mt-6"><Empty title="No results" hint="Try a different word." /></div>}
          <div className="mt-6 space-y-2">
            {results.map((item, index) => (
              <Link key={`${item.url}-${index}`} to={item.url} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-brand dark:border-slate-800 dark:bg-slate-900">
                {item.image ? <img loading="lazy" decoding="async" src={item.image} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div className="h-12 w-12 rounded-lg bg-slate-100 dark:bg-slate-800" />}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="truncate text-xs text-slate-500"><span className="uppercase tracking-wide text-brand">{item.type}</span> · {item.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
};

/* -------------------------------- legal ----------------------------- */

export const LegalPage: React.FC<{ kind: 'privacy' | 'terms' }> = ({ kind }) => {
  const privacy = `What we collect
We store the information you give us: name, email, phone, institution, skills and research interests. For applications we also store your answers and any file you attach. We record page views without your name, and we keep security logs for administrator actions.

Why we store it
To review applications, manage memberships, run webinars and events, issue certificates and send the messages you asked for.

Who can see it
Your public profile shows only what you allow: name, photo, position, institution, skills and research interests. Your email is hidden unless you switch it on. Administrators see member records only for their work.

Email
We send transactional mail (registration, certificates, application status) and, if you subscribe, a newsletter. You can unsubscribe from any newsletter with the link in the mail.

Your choices
Write to risylab.info@gmail.com to correct or delete your data. If you leave RisyLab we keep the minimum record needed for certificates and audit, or delete it on request.

Cookies
We use one session cookie after sign-in and one security cookie for form protection. We do not use advertising cookies.`;

  const terms = `Using this site
You may read and share our public content. Do not copy research data without permission, and do not attempt to break into accounts or upload harmful files.

Membership
Membership is free. Applications are reviewed by the membership team, and a decision can take a few days. Members must give correct information and follow the research ethics rules of their project.

Cards and certificates
A member card or certificate is valid only while it appears as valid on the verification page. We can suspend a membership or revoke a certificate after misuse or a data correction.

Events and webinars
Registration is personal. Places are limited and can be closed early. We may cancel a session; registered people are informed by email.

Research content
Publications and project pages describe real work. Links to publishers are provided for reading the record. We do not claim ownership of third-party papers.

Liability
The site is provided as it is. We work to keep it available and correct, but we do not promise uninterrupted service.

Contact
Questions about these terms: risylab.info@gmail.com`;

  // Forms link here with ?from=/join, so the reader can go straight back.
  const from = new URLSearchParams(window.location.search).get('from') || '';
  const backTo = from.startsWith('/') && !from.startsWith('//') ? from : '';
  const backLabel = backTo.startsWith('/webinars') ? 'Back to the registration form'
    : backTo === '/join' ? 'Back to the join form'
      : backTo.startsWith('/forms') ? 'Back to the form'
        : 'Back to the previous page';

  return (
    <>
      <PageHero eyebrow="Legal" title={kind === 'privacy' ? 'Privacy policy' : 'Terms and conditions'} subtitle="Last updated: December 2026" />
      <Section>
        <Container className="max-w-3xl">
          {backTo && (
            <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-brand/25 bg-brand/5 px-4 py-3">
              <Link to={backTo} className=" inline-flex items-center gap-1.5 rounded-full bg-brand-strong px-4 py-2.5 text-sm font-semibold text-white">← {backLabel}</Link>
              <span className="text-xs text-slate-600 dark:text-slate-200">Your answers stay on that page.</span>
            </div>
          )}
          <Prose text={kind === 'privacy' ? privacy : terms} />
          {backTo && (
            <div className="mt-8 border-t border-slate-200 pt-5 dark:border-slate-800">
              <Link to={backTo} className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-200">← {backLabel}</Link>
            </div>
          )}
        </Container>
      </Section>
    </>
  );
};

/* ------------------------------ newsletter --------------------------- */

export const NewsletterConfirmPage: React.FC<{ mode: 'confirm' | 'unsubscribe' }> = ({ mode }) => {
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const [state, setState] = useState<'busy' | 'done' | 'error'>('busy');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) { setState('error'); setMessage('This link has no token. Open the link from your email again.'); return; }
    api<{ message: string }>(`/newsletter/${mode}?token=${encodeURIComponent(token)}`)
      .then((result) => { setMessage(result.message); setState('done'); })
      .catch((problem: any) => { setMessage(problem.message); setState('error'); });
  }, [mode, token]);

  const title = mode === 'confirm' ? 'Newsletter subscription' : 'Unsubscribe';

  return (
    <>
      <PageHero eyebrow="Newsletter" title={title} subtitle="RisyLab sends one short email a month." />
      <Section className="pt-0">
        <Container className="max-w-xl">
          <Card className="p-6 text-center">
            {state === 'busy' && <p className="flex items-center justify-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Working…</p>}
            {state === 'done' && (
              <>
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-6 w-6" /></span>
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">{message}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {mode === 'confirm' ? 'You will get the next session reminder.' : 'You will not get any more newsletter email.'}
                </p>
              </>
            )}
            {state === 'error' && (
              <>
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600"><AlertTriangle className="h-6 w-6" /></span>
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">{message}</p>
              </>
            )}
            <Link to="/" className="mt-5 inline-flex rounded-full bg-brand-strong px-5 py-3 text-sm font-semibold text-white">Back to the home page</Link>
          </Card>
        </Container>
      </Section>
    </>
  );
};

/* ------------------------------ custom form -------------------------- */

export const FormPage: React.FC<{ slug: string }> = ({ slug }) => {
  const config = useApi<any>(`/forms/${slug}`);
  const form = config.data?.data;
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [details, setDetails] = useState<string[]>([]);

  const set = (name: string, value: any) => setAnswers((current) => ({ ...current, [name]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState('busy');
    setDetails([]);
    try {
      const result = await api<{ message: string }>(`/forms/${slug}/submit`, { method: 'POST', body: JSON.stringify({ answers }) });
      setMessage(result.message || 'Thank you.');
      setState('done');
    } catch (problem: any) {
      setMessage(problem.message);
      setDetails(problem.details || []);
      setState('error');
    }
  };

  if (config.loading) return <Section className="pt-36"><Container className="max-w-2xl"><Loading /></Container></Section>;
  if (config.error) return <Section className="pt-36"><Container className="max-w-2xl"><ErrorBox message={config.error} /></Container></Section>;
  if (!form) return null;

  if (state === 'done') {
    return (
      <>
        <PageHero eyebrow="Form" title={form.confirmationTitle || 'Thank you'} subtitle={form.title} />
        <Section className="pt-0">
          <Container className="max-w-xl">
            <Card className="p-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-6 w-6" /></span>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{form.confirmationMessage || message}</p>
              <Link to="/" className="mt-5 inline-flex rounded-full bg-brand-strong px-5 py-3 text-sm font-semibold text-white">Back to the home page</Link>
            </Card>
          </Container>
        </Section>
      </>
    );
  }

  if (!form.open) {
    return (
      <>
        <PageHero eyebrow="Form" title={form.title} subtitle={form.description} />
        <Section className="pt-0"><Container className="max-w-2xl"><Empty title="This form is closed" hint={form.closedReason || 'Please try again later.'} /></Container></Section>
      </>
    );
  }

  const fields: any[] = form.fields || [];
  const sections = Array.from(new Set(fields.map((field) => field.section || 'Details')));
  const base = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 shadow-[inset_0_1px_1px_rgba(15,23,42,0.03)] transition placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white';

  return (
    <>
      <PageHero eyebrow={form.category === 'custom' ? 'Form' : form.category} title={form.title} subtitle={form.description} />
      <Section className="pt-0">
        <Container className="max-w-3xl">
          <Card className="overflow-hidden">
            <form onSubmit={submit} className="space-y-8 p-5 sm:p-8">
              {sections.map((section, index) => (
                <div key={String(section)}>
                  <div className="mb-4 flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-black text-brand">{String(index + 1).padStart(2, '0')}</span>
                    <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">{String(section)}</h2>
                    <span className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent dark:from-slate-800" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {fields.filter((field) => (field.section || 'Details') === section).map((field) => {
                      const value = answers[field.name] ?? '';
                      const wide = ['textarea', 'consent', 'checkbox', 'photo'].includes(field.type);
                      return (
                        <div key={field.id} className={wide ? 'sm:col-span-2' : ''}>
                          {field.type !== 'consent' && (
                            <label htmlFor={`field-${field.name}`} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                              {field.label} {field.required ? <span className="text-brand">*</span> : null}
                            </label>
                          )}
                          {['text', 'email', 'phone', 'number', 'date'].includes(field.type) && (
                            <input id={`field-${field.name}`} type={field.type === 'phone' ? 'tel' : field.type} required={field.required}
                              placeholder={field.placeholder} value={value} onChange={(event) => set(field.name, event.target.value)} className={base} />
                          )}
                          {field.type === 'textarea' && (
                            <textarea id={`field-${field.name}`} required={field.required} rows={4} placeholder={field.placeholder}
                              value={value} onChange={(event) => set(field.name, event.target.value)} className={base} />
                          )}
                          {field.type === 'select' && (
                            <div className="relative">
                              <select id={`field-${field.name}`} required={field.required} value={value} onChange={(event) => set(field.name, event.target.value)}
                                className={`${base} appearance-none pr-10 ${value ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                                <option value="">Choose…</option>
                                {(field.options || []).map((option: string) => <option key={option} value={option}>{option}</option>)}
                              </select>
                              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            </div>
                          )}
                          {field.type === 'photo' && (
                            <PhotoField value={typeof value === 'string' ? value : ''} onChange={(next) => set(field.name, next)} />
                          )}
                          {field.type === 'radio' && (
                            <div className="flex flex-wrap gap-2">
                              {(field.options || []).map((option: string) => {
                                const active = value === option;
                                return (
                                  <label key={option}
                                    className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${active ? 'border-brand bg-brand/5 text-brand ring-1 ring-brand/30' : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'}`}>
                                    <input type="radio" name={field.name} required={field.required} checked={active} onChange={() => set(field.name, option)} className="sr-only" /> {option}
                                  </label>
                                );
                              })}
                            </div>
                          )}
                          {field.type === 'checkbox' && (
                            <div className="flex flex-wrap gap-3">
                              {(field.options || []).map((option: string) => {
                                const list: string[] = Array.isArray(value) ? value : [];
                                const active = list.includes(option);
                                return (
                                  <label key={option}
                                    className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${active ? 'border-brand bg-brand/5 text-brand ring-1 ring-brand/30' : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'}`}>
                                    <input type="checkbox" checked={active}
                                      onChange={(event) => set(field.name, event.target.checked ? [...list, option] : list.filter((item) => item !== option))} className="sr-only" /> {option}
                                  </label>
                                );
                              })}
                            </div>
                          )}
                          {field.type === 'consent' && (
                            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition ${value === true ? 'border-brand bg-brand/5' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'}`}>
                              <input type="checkbox" required checked={value === true} onChange={(event) => set(field.name, event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#3b6ea8]" />
                              <span className="text-slate-600 dark:text-slate-300">{field.label}{field.help ? ` — ${field.help}` : ''}</span>
                            </label>
                          )}
                          {field.help && field.type !== 'consent' && <p className="mt-1 text-xs text-slate-500">{field.help}</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {state === 'error' && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  <p className="font-semibold">{message}</p>
                  {details.length > 0 && <ul className="mt-2 list-disc pl-5">{details.map((detail) => <li key={detail}>{detail}</li>)}</ul>}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <p className="text-xs text-slate-500">
                  {form.deadline ? `Closes ${formatDateTime(form.deadline)}.` : 'All fields marked * are needed.'}
                </p>
                <button type="submit" disabled={state === 'busy'}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-strong px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_-14px_rgba(59,110,168,0.9)] transition hover:-translate-y-0.5 hover:bg-brand disabled:translate-y-0 disabled:opacity-60">
                  {state === 'busy' && <Loader2 className="h-4 w-4 animate-spin" />}
                  {state === 'busy' ? 'Sending…' : 'Submit'}
                </button>
              </div>
            </form>
          </Card>
        </Container>
      </Section>
    </>
  );
};

/* -------------------------- forgot password ------------------------ */
export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState('busy');
    try {
      const res = await api<{ ok: boolean; message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      setMessage(res.message);
      setState('done');
    } catch (problem: any) {
      setMessage(problem.message || 'Something went wrong.');
      setState('error');
    }
  };
  return (
    <Section className="bg-white dark:bg-slate-950"><Container className="max-w-md">
      <PageHero title="Forgot password" subtitle="Enter your email and we will send a reset link." />
      {state === 'done' ? (
        <Card className="p-6 text-center"><p className="text-sm text-slate-600 dark:text-slate-300">{message}</p><Link to="/login" className="mt-4 inline-block text-sm font-semibold text-brand-strong hover:underline">Back to sign in</Link></Card>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-900" />
          <button type="submit" disabled={state === 'busy'} className="btn-primary w-full">{state === 'busy' ? 'Sending…' : 'Send reset link'}</button>
          {state === 'error' && <p className="text-sm text-red-600">{message}</p>}
        </form>
      )}
    </Container></Section>
  );
};

/* --------------------------- reset password ------------------------- */
export const ResetPasswordPage: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token') || '';
  const emailParam = params.get('email') || '';
  const [password, setPassword] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setState('busy');
    try {
      const res = await api<{ ok: boolean; message: string }>('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email: emailParam, token, newPassword: password }) });
      setMessage(res.message);
      setState('done');
    } catch (problem: any) {
      setMessage(problem.message || 'Something went wrong.');
      setState('error');
    }
  };
  return (
    <Section className="bg-white dark:bg-slate-950"><Container className="max-w-md">
      <PageHero title="Reset password" subtitle="Choose a new password for your account." />
      {state === 'done' ? (
        <Card className="p-6 text-center"><p className="text-sm text-slate-600 dark:text-slate-300">{message}</p><Link to="/login" className="mt-4 inline-block text-sm font-semibold text-brand-strong hover:underline">Sign in</Link></Card>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <input type="password" required minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password (min 10 chars)"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-900" />
          <button type="submit" disabled={state === 'busy' || !token} className="btn-primary w-full">{state === 'busy' ? 'Saving…' : 'Reset password'}</button>
          {state === 'error' && <p className="text-sm text-red-600">{message}</p>}
          {!token && <p className="text-sm text-red-600">Missing reset token.</p>}
        </form>
      )}
    </Container></Section>
  );
};

/* --------------------------- verify email --------------------------- */
export const BkashResultPage: React.FC = () => {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const status = params.get('status') || '';
  const paymentID = params.get('paymentID') || '';
  const trxID = params.get('trxID') || '';
  const ok = status === 'success';
  return (
    <>
      <PageHero eyebrow="Payment" title={ok ? 'Payment successful' : 'Payment not completed'} subtitle={ok ? 'Your bKash payment went through.' : 'The payment did not complete. You can try again.'} />
      <Section>
        <Container className="max-w-xl">
          <Card className="p-6">
            <p className={`text-sm font-bold ${ok ? 'text-emerald-700' : 'text-red-700'}`}>{ok ? 'Confirmed' : 'Not confirmed'}</p>
            {paymentID && <p className="mt-2 font-mono text-xs text-slate-500">Payment ID: {paymentID}</p>}
            {trxID && <p className="mt-1 font-mono text-xs text-slate-500">TrxID: {trxID}</p>}
            <p className="mt-4 text-sm text-slate-600">{ok ? 'Your seat is confirmed. The join link will arrive by email before the session.' : 'If money was deducted, contact the team with the payment ID above.'}</p>
            <div className="mt-5 flex gap-2">
              <Link to="/webinars" className="rounded-full bg-brand-strong px-4 py-2.5 text-sm font-semibold text-white">Back to webinars</Link>
              <Link to="/" className="rounded-full border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">Home</Link>
            </div>
          </Card>
        </Container>
      </Section>
    </>
  );
};

export const VerifyEmailPage: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token') || '';
  const emailParam = params.get('email') || '';
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!token || !emailParam) { setMessage('Missing verification link.'); setState('error'); return; }
    setState('busy');
    api<{ ok: boolean; message: string }>('/auth/verify-email-token', { method: 'POST', body: JSON.stringify({ email: emailParam, token }) })
      .then((res) => { setMessage(res.message); setState('done'); })
      .catch((problem: any) => { setMessage(problem.message || 'Verification failed.'); setState('error'); });
  }, [token, emailParam]);
  return (
    <Section className="bg-white dark:bg-slate-950"><Container className="max-w-md text-center">
      <PageHero title="Email verification" />
      {state === 'busy' && <Loading label="Verifying" />}
      {state === 'done' && <Card className="p-6"><p className="text-sm text-emerald-700">{message}</p><Link to="/" className="mt-4 inline-block text-sm font-semibold text-brand-strong hover:underline">Home</Link></Card>}
      {state === 'error' && <Card className="p-6"><p className="text-sm text-red-600">{message}</p></Card>}
    </Container></Section>
  );
};

export const NotFoundPage: React.FC = () => (
  <Section className="pt-36">
    <Container className="max-w-xl text-center">
      <p className="text-7xl font-black text-brand">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">This page does not exist</h1>
      <p className="mt-2 text-sm text-slate-500">The link may be old, or the page was moved.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Link to="/" className="rounded-full bg-brand-strong px-5 py-3 text-sm font-semibold text-white">Home</Link>
        <Link to="/members" className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Members</Link>
        <Link to="/search" className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Search</Link>
      </div>
    </Container>
  </Section>
);
