import React, { useEffect, useState } from 'react';
import { useRouter } from '../router';
import { loadMe, Me } from './api';
import { AdminLayout } from './AdminLayout';
import { AdminLogin } from './AdminLogin';
import { Dashboard } from './Dashboard';
import { ResourcePage } from './ResourcePage';
import { CheckIn } from './CheckIn';
import { Help } from './Help';
import { FormFields } from './FormFields';
import { RESOURCES } from './resources';
import {
  Analytics, Applications, Audit, Certificates, Contacts, Newsletter, Outbox, Registrations, SettingsPage, Staff,
} from './SpecialPages';

export const AdminApp: React.FC = () => {
  const { path } = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadMe()
      .then((user) => setMe(user && user.role !== 'member' ? user : null))
      .finally(() => setReady(true));
  }, []);

  // The admin panel is built for light surfaces, so it ignores the public dark theme.
  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains('dark');
    root.classList.remove('dark');
    return () => { if (wasDark) root.classList.add('dark'); };
  }, []);

  if (!ready) {
    return <div className="grid min-h-screen place-items-center bg-[#f8f4ec] text-sm text-slate-600 dark:bg-slate-950 dark:text-slate-300">Loading the dashboard…</div>;
  }

  if (!me) {
    return (
      <AdminLogin
        onDone={(user) => {
          setMe(user);
          if (path === '/admin/login') window.history.replaceState({}, '', '/admin');
        }}
      />
    );
  }

  const parts = path.replace(/^\/admin\/?/, '').split('/').filter(Boolean);
  const slug = parts[0] || '';
  let page: React.ReactNode;

  if (!slug) page = <Dashboard />;
  else if (slug === 'forms' && parts[2] === 'fields' && parts[1]) page = <FormFields key={parts[1]} formId={parts[1]} />;
  else if (slug === 'events' && parts[2] === 'checkin' && parts[1]) page = <CheckIn key={parts[1]} eventId={parts[1]} />;
  else if (slug === 'help') page = <Help />;
  else if (slug === 'analytics') page = <Analytics />;
  else if (slug === 'applications') page = <Applications me={me} />;
  else if (slug === 'certificates') page = <Certificates me={me} />;
  else if (slug === 'registrations') page = <Registrations />;
  else if (slug === 'contacts') page = <Contacts />;
  else if (slug === 'newsletter') page = <Newsletter />;
  else if (slug === 'outbox') page = <Outbox />;
  else if (slug === 'staff') page = <Staff me={me} />;
  else if (slug === 'settings') page = <SettingsPage />;
  else if (slug === 'audit') page = <Audit />;
  else if (RESOURCES[slug]) page = <ResourcePage resource={RESOURCES[slug]} />;
  else page = <p className="text-sm text-slate-500">This admin page does not exist.</p>;

  return <AdminLayout me={me} onSignOut={() => setMe(null)}>{page}</AdminLayout>;
};

export default AdminApp;
