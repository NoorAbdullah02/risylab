import React from 'react';
import {
  Users, ClipboardList, CalendarDays, FileBadge, BookOpen, FlaskConical, Mail, Mailbox, Eye, ArrowUpRight, Globe, Plus, FileText, Settings,
} from 'lucide-react';
import { useAdminApi } from './api';
import { Link } from '../router';
import { PageTitle, Panel, Notice, Loading } from './ui';
import { CountUp } from '../components/ui';
import { formatDateTime } from '../lib/format';

export const Dashboard: React.FC = () => {
  const { data, loading, error } = useAdminApi<any>('/dashboard');
  // Visitor trend for the last fortnight; staff without analytics access simply do not see it.
  const traffic = useAdminApi<any>('/analytics?days=14');

  if (loading) return <Loading />;
  if (error) return <Notice tone="error">{error}</Notice>;

  const counts = data?.counts || {};
  const cards = [
    { label: 'Members', value: counts.members, hint: `${counts.activeMembers} active`, to: '/admin/members', Icon: Users, tone: 'from-[#4f46e5] to-[#312e81] text-white' },
    { label: 'Applications', value: counts.applications, hint: `${counts.submissionTotal} total`, to: '/admin/applications', Icon: ClipboardList },
    { label: 'Certificates', value: counts.certificates, hint: 'valid', to: '/admin/certificates', Icon: FileBadge },
    { label: 'Webinars', value: counts.webinars, hint: 'all sessions', to: '/admin/webinars', Icon: CalendarDays },
    { label: 'Projects', value: counts.projects, hint: 'published and draft', to: '/admin/projects', Icon: FlaskConical },
    { label: 'Publications', value: counts.publications, hint: 'records', to: '/admin/publications', Icon: BookOpen },
    { label: 'New messages', value: counts.messages, hint: 'contact form', to: '/admin/contacts', Icon: Mail },
    { label: 'Subscribers', value: counts.subscribers, hint: 'confirmed', to: '/admin/newsletter', Icon: Mailbox },
  ];

  const attention = [
    { n: counts.applications, label: 'applications to review', to: '/admin/applications' },
    { n: counts.pendingPayments, label: 'payments to verify', to: '/admin/registrations' },
    { n: counts.formPayments, label: 'form payments to verify', to: '/admin/applications' },
    { n: counts.messages, label: 'new messages', to: '/admin/contacts' },
    { n: data?.mail?.failed, label: 'failed emails', to: '/admin/outbox' },
  ].filter((item) => item.n > 0);

  const views: { day: string; views: number }[] = Array.from({ length: 14 }, (_, index) => {
    const day = new Date(Date.now() - (13 - index) * 86400000).toISOString().slice(0, 10);
    return { day, views: Number(traffic.data?.daily?.find((row: any) => row.day === day)?.views || 0) };
  });
  const peak = Math.max(1, ...views.map((item) => item.views));
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <PageTitle
        title={greeting}
        subtitle={`${today} · the state of the platform right now.`}
        actions={
          <>
            <Link to="/" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand/50 hover:text-brand">
              <Globe className="h-4 w-4" /> View site
            </Link>
            <Link to="/admin/webinars" className="inline-flex items-center gap-1.5 rounded-xl bg-brand-strong px-3.5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-14px_rgba(59,110,168,0.9)] transition hover:bg-brand">
              <Plus className="h-4 w-4" /> New webinar
            </Link>
          </>
        }
      />

      {data?.mail?.provider && !data.mail.provider.configured && (
        <div className="mb-5">
          <Notice tone="info">
            No email provider is connected. Messages are stored in the outbox with status “skipped”.
            Set <code className="rounded bg-white px-1">BREVO_API_KEY</code> and <code className="rounded bg-white px-1">MAIL_FROM</code> (Brevo), or <code className="rounded bg-white px-1">RESEND_API_KEY</code>, or <code className="rounded bg-white px-1">SMTP_HOST</code>, <code className="rounded bg-white px-1">SMTP_USER</code>, <code className="rounded bg-white px-1">SMTP_PASS</code>.
          </Notice>
        </div>
      )}

      <Panel className="mb-5 p-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Needs your attention</p>
        {attention.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {attention.map((item) => (
              <Link key={item.label} to={item.to}
                className="group inline-flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 py-2 pl-2 pr-3 text-sm font-semibold text-amber-800 transition hover:-translate-y-0.5 hover:shadow-sm">
                <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-white px-1.5 text-sm font-black tabular-nums">{item.n}</span>
                {item.label}
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60 transition group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">All clear. Nothing is waiting for you.</p>
        )}
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, hint, to, Icon, tone }) => (
          <Link key={label} to={to}
            className={`group relative overflow-hidden rounded-2xl border p-4 transition duration-300 hover:-translate-y-0.5 ${
              tone ? `border-transparent bg-gradient-to-br ${tone} shadow-[0_20px_44px_-24px_rgba(49,46,129,0.9)]` : 'shadow-soft border-slate-200/80 bg-white hover:border-[#4f46e5]/50 hover:shadow-soft-lg'
            }`}>
            <div className="relative flex items-center justify-between">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone ? 'bg-white/20 text-white' : 'bg-[#4f46e5]/10 text-[#4338ca]'}`}>
                <Icon className="h-4 w-4" />
              </span>
              <ArrowUpRight className={`h-3.5 w-3.5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${tone ? 'text-white/70' : 'text-slate-300'}`} />
            </div>
            <p className={`relative mt-3 text-[26px] font-black leading-none tabular-nums ${tone ? 'text-white' : 'text-slate-900'}`}>{typeof value === 'number' ? <CountUp value={value} /> : value ?? '—'}</p>
            <p className={`relative mt-1.5 text-xs font-bold uppercase tracking-wide ${tone ? 'text-white/90' : 'text-slate-600'}`}>{label}</p>
            <p className={`relative text-[11px] ${tone ? 'text-white/70' : 'text-slate-400'}`}>{hint}</p>
          </Link>
        ))}
      </div>

      {traffic.data && (
        <Panel className="mt-5 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Visitors, last 14 days</p>
            <p className="text-sm font-black tabular-nums text-slate-900">{views.reduce((sum, item) => sum + item.views, 0)} <span className="text-xs font-semibold text-slate-500">page views</span></p>
          </div>
          <div className="mt-4 flex h-28 items-end gap-1.5" role="img" aria-label="Daily page views">
            {views.map((item, index) => (
              <div key={item.day} className="group relative h-full flex-1" title={`${item.day}: ${item.views}`}>
                <span className={`spark-bar ${index === views.length - 1 ? 'spark-today' : ''}`} style={{ height: `${Math.max(3, (item.views / peak) * 100)}%`, animationDelay: `${index * 40}ms` }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-slate-400"><span>{views[0].day}</span><span>Today</span></div>
        </Panel>
      )}

      <Panel className="mt-5 flex flex-wrap items-center gap-2 p-3">
        <span className="px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Quick actions</span>
        {[
          { to: '/admin/webinars', label: 'New webinar', Icon: CalendarDays },
          { to: '/admin/members', label: 'Add member', Icon: Users },
          { to: '/admin/posts', label: 'Write a post', Icon: FileText },
          { to: '/admin/gallery', label: 'Upload photo', Icon: Globe },
          { to: '/admin/settings', label: 'Site settings', Icon: Settings },
        ].map(({ to, label, Icon }) => (
          <Link key={to} to={to}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:-translate-y-0.5 hover:border-brand/50 hover:text-brand-strong hover:shadow-sm">
            <Icon className="h-3.5 w-3.5" /> {label}
          </Link>
        ))}
      </Panel>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <div className="relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-brand-soft/40 p-5 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-white lg:col-span-1">
          <p className="relative text-[10px] font-bold uppercase tracking-[0.2em] text-brand-strong">Next webinar</p>
          {data?.nextWebinar ? (
            <>
              <p className="relative mt-2 text-lg font-black leading-snug">{data.nextWebinar.title}</p>
              <p className="relative mt-1 text-sm text-slate-500">{formatDateTime(data.nextWebinar.startsAt)}</p>
              <Link to="/admin/webinars" className="relative mt-4 inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-2 text-xs font-semibold text-brand-strong transition hover:bg-brand/15 hover:shadow-sm">
                Manage the session <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <p className="relative mt-2 text-sm text-slate-500">No published webinar is scheduled. Create one under Webinars.</p>
          )}
          <div className="relative mt-5 flex items-center gap-2 border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800">
            <Eye className="h-4 w-4 text-brand/60" /> {counts.viewsWeek ?? 0} page views in 7 days
          </div>
        </div>

        <Panel className="min-w-0 overflow-hidden p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Recent activity</p>
            <Link to="/admin/audit" className="text-xs font-semibold text-brand hover:underline">Full log</Link>
          </div>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {(data?.recentAudit || []).map((row: any) => (
              <li key={row.id} className="flex items-start justify-between gap-3 py-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/60" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-800">{String(row.action).replaceAll('.', ' · ')}</p>
                    <p className="truncate text-[11px] text-slate-500">{row.actorEmail}{row.detail ? ` · ${row.detail}` : ''}</p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">{formatDateTime(row.createdAt)}</span>
              </li>
            ))}
            {(!data?.recentAudit || data.recentAudit.length === 0) && <li className="py-3 text-slate-500">No activity yet.</li>}
          </ul>
        </Panel>
      </div>
    </>
  );
};
