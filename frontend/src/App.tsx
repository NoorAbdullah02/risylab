import React, { useEffect, Suspense, lazy } from 'react';
import { RouterProvider, matches, useRouter } from './router';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { HomePage } from './pages/HomePage';
import { AboutPage, MissionPage, MembersPage, MemberPage, TeamsPage } from './pages/PeoplePages';
import { ResearchAreasPage, ProjectsPage, ProjectPage, PublicationsPage, PublicationPage, AgentsPage, AgentPage } from './pages/ResearchPages';
import { WebinarsPage, WebinarPage, WebinarRegisterPage, EventsPage, EventPage, ResourcesPage, GalleryPage } from './pages/CommunityPages';
import { PostsPage, PostPage } from './pages/ContentPages';
import { ContactPage, JoinPage, FormPage, NewsletterConfirmPage, FaqPage, VerifyPage, SearchPage, LegalPage, NotFoundPage, ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage, BkashResultPage } from './pages/MiscPages';
const AdminApp = lazy(() => import('./admin/AdminApp').then((m) => ({ default: m.AdminApp })));
const ChatWidget = lazy(() => import('./components/ChatWidget').then((m) => ({ default: m.ChatWidget })));

const LazyFallback = () => (
  <div className="flex min-h-[40vh] items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
  </div>
);

/** Kept for the legacy Navbar/Footer components. */
export type Page = 'home' | 'research' | 'team' | 'publication' | 'news';

type Route = { pattern: string; title: string; render: (params: Record<string, string>) => React.ReactNode };

const routes: Route[] = [
  { pattern: '/', title: 'RisyLab — Research and Innovation Society for Youth', render: () => <HomePage /> },
  { pattern: '/about', title: 'About', render: () => <AboutPage /> },
  { pattern: '/mission', title: 'Mission and vision', render: () => <MissionPage /> },
  { pattern: '/members', title: 'Members', render: () => <MembersPage /> },
  { pattern: '/members/:id', title: 'Member profile', render: (params) => <MemberPage id={params.id} /> },
  { pattern: '/leadership', title: 'Leadership', render: () => <TeamsPage leadership /> },
  { pattern: '/teams', title: 'Teams', render: () => <TeamsPage /> },
  { pattern: '/departments', title: 'Departments', render: () => <TeamsPage /> },

  { pattern: '/research', title: 'Research areas', render: () => <ResearchAreasPage /> },
  { pattern: '/research-areas', title: 'Research areas', render: () => <ResearchAreasPage /> },
  { pattern: '/projects', title: 'Projects', render: () => <ProjectsPage /> },
  { pattern: '/projects/:slug', title: 'Project', render: (params) => <ProjectPage slug={params.slug} /> },
  { pattern: '/publications', title: 'Publications', render: () => <PublicationsPage /> },
  { pattern: '/publication', title: 'Publications', render: () => <PublicationsPage /> },
  { pattern: '/publications/:slug', title: 'Publication', render: (params) => <PublicationPage slug={params.slug} /> },
  { pattern: '/agents', title: 'AI agents', render: () => <AgentsPage /> },
  { pattern: '/agents/:slug', title: 'AI agent', render: (params) => <AgentPage slug={params.slug} /> },

  { pattern: '/webinars', title: 'Webinars', render: () => <WebinarsPage /> },
  { pattern: '/webinars/:slug/register', title: 'Register for a webinar', render: (params) => <WebinarRegisterPage slug={params.slug} /> },
  { pattern: '/webinars/:slug', title: 'Webinar', render: (params) => <WebinarPage slug={params.slug} /> },
  { pattern: '/events', title: 'Events', render: () => <EventsPage /> },
  { pattern: '/events/:slug', title: 'Event', render: (params) => <EventPage slug={params.slug} /> },
  { pattern: '/workshops', title: 'Workshops', render: () => <EventsPage category="workshop" title="Workshops" /> },
  { pattern: '/competitions', title: 'Competitions', render: () => <EventsPage category="competition" title="Competitions" /> },
  { pattern: '/gallery', title: 'Gallery', render: () => <GalleryPage /> },
  { pattern: '/resources', title: 'Resources', render: () => <ResourcesPage /> },

  { pattern: '/news', title: 'News', render: () => <PostsPage type="news" eyebrow="Updates" title="News" subtitle="Announcements from RisyLab." /> },
  { pattern: '/news/:slug', title: 'News', render: (params) => <PostPage slug={params.slug} type="news" /> },
  { pattern: '/blog', title: 'Blog', render: () => <PostsPage type="blog" eyebrow="Writing" title="Blog" subtitle="Field notes, methods and lessons from our teams." /> },
  { pattern: '/blog/:slug', title: 'Blog', render: (params) => <PostPage slug={params.slug} type="blog" /> },
  { pattern: '/team', title: 'Teams', render: () => <TeamsPage /> },

  { pattern: '/contact', title: 'Contact', render: () => <ContactPage /> },
  { pattern: '/join', title: 'Join RisyLab', render: () => <JoinPage /> },
  { pattern: '/forms/:slug', title: 'Form', render: (params) => <FormPage slug={params.slug} /> },
  { pattern: '/newsletter/confirm', title: 'Newsletter', render: () => <NewsletterConfirmPage mode="confirm" /> },
  { pattern: '/newsletter/unsubscribe', title: 'Unsubscribe', render: () => <NewsletterConfirmPage mode="unsubscribe" /> },
  { pattern: '/faq', title: 'FAQ', render: () => <FaqPage /> },
  { pattern: '/search', title: 'Search', render: () => <SearchPage /> },
  { pattern: '/verify', title: 'Verify a document', render: () => <VerifyPage /> },
  { pattern: '/forgot-password', title: 'Forgot password', render: () => <ForgotPasswordPage /> },
  { pattern: '/reset-password', title: 'Reset password', render: () => <ResetPasswordPage /> },
  { pattern: '/verify-email', title: 'Verify email', render: () => <VerifyEmailPage /> },
  { pattern: '/bkash/result', title: 'Payment result', render: () => <BkashResultPage /> },
  { pattern: '/verify/card/:token', title: 'Verify membership', render: (params) => <VerifyPage preset={params.token} /> },
  { pattern: '/verify/certificate/:token', title: 'Verify certificate', render: (params) => <VerifyPage preset={params.token} /> },
  { pattern: '/privacy', title: 'Privacy policy', render: () => <LegalPage kind="privacy" /> },
  { pattern: '/terms', title: 'Terms', render: () => <LegalPage kind="terms" /> },
];

class PageBoundary extends React.Component<{ children: React.ReactNode; path: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(previous: { path: string }) {
    if (previous.path !== this.props.path && this.state.failed) this.setState({ failed: false });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-brand-strong">Problem</p>
        <h1 className="mt-2 text-2xl font-black text-slate-900 dark:text-white">This page could not load</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">The page hit an unexpected error. Reload it, or go back to the home page.</p>
        <div className="mt-5 flex justify-center gap-2">
          <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-brand-strong px-4 py-2.5 text-sm font-semibold text-white">Reload</button>
          <a href="/" className="rounded-full border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Home</a>
        </div>
      </div>
    );
  }
}

function resolve(path: string) {
  for (const route of routes) {
    const params = matches(route.pattern, path);
    if (params) return { route, params };
  }
  return null;
}

const Shell: React.FC = () => {
  const { path } = useRouter();
  const found = resolve(path);
  const title = path.startsWith('/admin') ? 'Admin dashboard' : found ? found.route.title : 'Page not found';

  useEffect(() => {
    document.title = title === 'RisyLab — Research and Innovation Society for Youth' ? title : `${title} · RisyLab`;
  }, [title]);

  useEffect(() => {
    if (path.startsWith('/admin')) return;
    fetch('/api/track', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path }),
      keepalive: true,
    }).catch(() => { /* analytics must never block the page */ });
  }, [path]);

  useEffect(() => {
    if (window.location.hash) {
      const id = window.location.hash.slice(1);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }, [path]);

  if (path.startsWith('/admin')) {
    return <PageBoundary path={path}><Suspense fallback={<LazyFallback />}><AdminApp /></Suspense></PageBoundary>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 selection:bg-brand selection:text-white dark:bg-slate-950 dark:text-slate-100">
      <SiteHeader />
      <main className="flex-1">
        <div key={path} className="page-enter">
          <PageBoundary path={path}>{found ? found.route.render(found.params) : <NotFoundPage />}</PageBoundary>
        </div>
      </main>
      <SiteFooter />
      <Suspense fallback={null}><ChatWidget /></Suspense>
    </div>
  );
};

export default function App() {
  return (
    <RouterProvider>
      <Shell />
    </RouterProvider>
  );
}
