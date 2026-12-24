import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight, BarChart3, Bell, BookOpen, CalendarClock, CalendarDays, ClipboardList, FileBadge, FileText, FlaskConical, FolderOpen,
  CornerDownLeft, GalleryHorizontal, Globe, LayoutDashboard, LogOut, Mail, Mailbox, Menu, MessageSquare, Search, Settings,
  ShieldCheck, Sparkles, Users, UserSquare2, X, BookMarked, ListChecks, LifeBuoy,
} from 'lucide-react';
import { Link, useRouter } from '../router';
import { can, logout, Me, adminApi } from './api';
import { BrandMark } from '../components/BrandMark';

type NavItem = { to: string; label: string; icon: React.ComponentType<{ className?: string }>; permission: string };

const groups: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard.read' },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3, permission: 'analytics.read' },
      { to: '/admin/help', label: 'How to use this', icon: LifeBuoy, permission: '' },
    ],
  },
  {
    title: 'People',
    items: [
      { to: '/admin/applications', label: 'Applications', icon: ClipboardList, permission: 'applications.read' },
      { to: '/admin/members', label: 'Members', icon: Users, permission: 'members.read' },
      { to: '/admin/teams', label: 'Teams', icon: UserSquare2, permission: 'teams.read' },
      { to: '/admin/certificates', label: 'Certificates', icon: FileBadge, permission: 'certificates.read' },
    ],
  },
  {
    title: 'Programmes',
    items: [
      { to: '/admin/webinars', label: 'Webinars', icon: CalendarDays, permission: 'webinars.read' },
      { to: '/admin/series', label: 'Webinar series', icon: CalendarClock, permission: 'webinars.read' },
      { to: '/admin/events', label: 'Events', icon: Sparkles, permission: 'events.read' },
      { to: '/admin/registrations', label: 'Registrations', icon: ListChecks, permission: 'webinars.registrations' },
      { to: '/admin/forms', label: 'Forms', icon: FileText, permission: 'forms.read' },
      { to: '/admin/speakers', label: 'Speakers', icon: MessageSquare, permission: 'speakers.read' },
    ],
  },
  {
    title: 'Research',
    items: [
      { to: '/admin/projects', label: 'Projects', icon: FlaskConical, permission: 'projects.read' },
      { to: '/admin/publications', label: 'Publications', icon: BookOpen, permission: 'publications.read' },
      { to: '/admin/agents', label: 'AI agents', icon: Sparkles, permission: 'agents.read' },
    ],
  },
  {
    title: 'Content',
    items: [
      { to: '/admin/posts', label: 'News and blog', icon: FileText, permission: 'posts.read' },
      { to: '/admin/resources', label: 'Resources', icon: FolderOpen, permission: 'resources.read' },
      { to: '/admin/gallery', label: 'Gallery', icon: GalleryHorizontal, permission: 'gallery.read' },
      { to: '/admin/departments', label: 'Departments', icon: BookMarked, permission: 'teams.read' },
    ],
  },
  {
    title: 'Inbox',
    items: [
      { to: '/admin/contacts', label: 'Messages', icon: Mail, permission: 'contact.read' },
      { to: '/admin/newsletter', label: 'Newsletter', icon: Mailbox, permission: 'newsletter.read' },
      { to: '/admin/outbox', label: 'Email outbox', icon: Mailbox, permission: 'email.send' },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/admin/staff', label: 'Staff and roles', icon: ShieldCheck, permission: 'users.read' },
      { to: '/admin/settings', label: 'Site settings', icon: Settings, permission: 'settings.read' },
      { to: '/admin/audit', label: 'Audit log', icon: ListChecks, permission: 'audit.read' },
    ],
  },
];

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('') || 'RL';

export const AdminLayout: React.FC<{ me: Me; onSignOut: () => void; children: React.ReactNode }> = ({ me, onSignOut, children }) => {
  const { path, navigate } = useRouter();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const [find, setFind] = useState('');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const searchRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);

  // What is waiting for someone, shown beside the page that deals with it.
  useEffect(() => {
    if (!can(me, 'dashboard.read')) return;
    const load = () => adminApi<any>('/dashboard').then((res) => setCounts({
      '/admin/applications': res.counts?.applications || 0,
      '/admin/registrations': res.counts?.pendingPayments || 0,
      '/admin/contacts': res.counts?.messages || 0,
      '/admin/outbox': res.mail?.failed || 0,
    })).catch(() => {});
    load();
    const timer = window.setInterval(load, 60000);
    return () => window.clearInterval(timer);
  }, [me, path]);

  // Ctrl+K (or Cmd+K) jumps to any page by name.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      setOpen(true);
      window.setTimeout(() => searchRef.current?.focus(), 50);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
  }, [path]);

  const needle = find.trim().toLowerCase();
  const visible = groups
    .map((group) => ({ ...group, items: group.items.filter((item) => (!item.permission || can(me, item.permission)) && (!needle || `${item.label} ${group.title}`.toLowerCase().includes(needle))) }))
    .filter((group) => group.items.length);
  const jump = (event: React.FormEvent) => {
    event.preventDefault();
    const first = visible[0]?.items[0];
    if (!first) return;
    navigate(first.to);
    setFind('');
    setOpen(false);
    searchRef.current?.blur();
  };

  const loadNotifications = async () => {
    try {
      const res = await adminApi<{ data: any[]; unread: number }>('/notifications');
      setNotifications(res.data || []);
      setUnread(res.unread || 0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const markRead = async (n: any) => {
    if (!n.readAt) {
      try { await adminApi(`/notifications/${n.id}/read`, { method: 'PATCH' }); } catch {}
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, readAt: new Date().toISOString() } : x)));
      setUnread((u) => Math.max(0, u - 1));
    }
    if (n.link) navigate(n.link);
    setNotifOpen(false);
  };

  const markAllRead = async () => {
    try { await adminApi('/notifications/read-all', { method: 'POST' }); } catch {}
    setNotifications((prev) => prev.map((x) => ({ ...x, readAt: x.readAt || new Date().toISOString() })));
    setUnread(0);
  };

  // Close the phone drawer with Escape, and keep the page still while it is open.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  const signOut = async () => {
    await logout();
    onSignOut();
  };

  const currentLabel = groups
    .flatMap((group) => group.items)
    .filter((item) => (item.to === '/admin' ? path === '/admin' : path.startsWith(item.to)))
    .sort((a, b) => b.to.length - a.to.length)[0]?.label || 'Dashboard';

  return (
    <div className="admin-shell min-h-screen bg-[#f6f5f1] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {open && <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-sm lg:hidden" />}

      <aside
        className={`admin-side fixed inset-y-0 left-0 z-40 flex w-[272px] flex-col overflow-hidden border-r border-slate-200 bg-white text-slate-700 shadow-[0_0_40px_-28px_rgba(15,23,42,0.45)] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 transition-transform duration-300 ease-out lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="h-1 w-full bg-gradient-to-r from-[#4f46e5] via-[#06b6d4] to-[#10b981]" />
        <div className="relative shrink-0 px-4 pb-4 pt-5">
          <div className="relative flex items-center justify-between">
            <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2.5">
              <BrandMark size={40} className="rounded-2xl shadow-[0_8px_18px_-8px_rgba(37,99,235,0.6)] ring-1 ring-white/40" />
              <span>
                <span className="block font-heading text-base font-semibold tracking-tight text-slate-900">Risy<span className="bg-gradient-to-r from-[#4f46e5] to-[#0891b2] bg-clip-text text-transparent">Lab</span></span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Admin panel</span>
              </span>
            </Link>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"><X className="h-5 w-5" /></button>
          </div>
        </div>

        <form onSubmit={jump} role="search" className="shrink-0 px-3 pb-3">
          <label className="side-search">
            <Search className="h-3.5 w-3.5 shrink-0" />
            <input ref={searchRef} value={find} onChange={(event) => setFind(event.target.value)} aria-label="Find a page"
              onKeyDown={(event) => { if (event.key === 'Escape') { setFind(''); event.currentTarget.blur(); } }}
              placeholder="Find a page" />
            {needle ? <CornerDownLeft className="h-3.5 w-3.5 shrink-0" /> : <kbd>Ctrl K</kbd>}
          </label>
        </form>

        <nav ref={navRef} className="admin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-4">
          {!visible.length && <p className="px-3 py-4 text-xs text-slate-400">No page matches “{find}”.</p>}
          {visible.map((group) => (
            <div key={group.title} data-group={group.title}>
              <p className="side-heading">{group.title}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = path === item.to || (item.to !== '/admin' && path.startsWith(item.to));
                  const count = counts[item.to] || 0;
                  return (
                    <li key={item.to}>
                      <Link to={item.to} onClick={() => { setOpen(false); setFind(''); }}
                        aria-current={active ? 'page' : undefined} className="side-link">
                        <span className="side-icon"><item.icon className="h-4 w-4" /></span>
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {count > 0 && <span className="side-badge" title={`${count} waiting`}>{count > 99 ? '99+' : count}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 space-y-3 border-t border-slate-200 p-3 dark:border-slate-800">
          <Link to="/" onClick={() => setOpen(false)} className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-[#4338ca] dark:text-slate-300">
            <span className="flex items-center gap-2"><Globe className="h-3.5 w-3.5" /> View public site</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>

          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-strong to-brand text-[11px] font-bold text-white shadow-[0_4px_10px_-4px_rgba(37,99,235,0.7)]">{initials(me.name)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-slate-900 dark:text-white">{me.name}</span>
              <span className="block truncate text-[10px] uppercase tracking-wide text-slate-400">{me.role.replace('_', ' ')}</span>
            </span>
            <button type="button" onClick={signOut} title="Sign out" aria-label="Sign out" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 shadow-[0_1px_0_0_rgba(15,23,42,0.04)] backdrop-blur">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg border border-slate-200 p-2 lg:hidden"><Menu className="h-4 w-4" /></button>
            <p className="hidden min-w-0 items-center gap-1.5 text-xs text-slate-400 sm:flex">
              <span>Admin</span>
              <span className="text-slate-300">/</span>
              <span className="truncate font-semibold text-slate-700">{currentLabel}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button type="button" onClick={() => setNotifOpen((v) => !v)} aria-label="Notifications"
                className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-brand hover:text-brand">
                <Bell className="h-4 w-4" />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>
                )}
              </button>
              {notifOpen && (
                <>
                  <button type="button" aria-label="Close" onClick={() => setNotifOpen(false)} className="fixed inset-0 z-30" />
                  <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft-lg">
                    <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2.5">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-700">Notifications</p>
                      {unread > 0 && (
                        <button type="button" onClick={markAllRead} className="text-[11px] font-semibold text-brand hover:underline">Mark all read</button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 && <p className="px-3 py-6 text-center text-xs text-slate-500">No notifications yet.</p>}
                      {notifications.map((n) => (
                        <button key={n.id} type="button" onClick={() => markRead(n)}
                          className={`block w-full border-b border-slate-100 px-3 py-2.5 text-left transition hover:bg-slate-50 ${n.readAt ? 'opacity-60' : ''}`}>
                          <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                          {n.body && <p className="mt-0.5 text-[11px] text-slate-500">{n.body}</p>}
                          <p className="mt-1 text-[10px] text-slate-400">{n.createdAt}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            <Link to="/admin/settings" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-brand hover:text-brand">Settings</Link>
            <button type="button" onClick={signOut} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-strong px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </header>
        {/* Remounting on navigation replays the same gentle page entrance the
            public site uses, so the panel does not snap between screens. */}
        <main key={path} className="page-enter px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
};
