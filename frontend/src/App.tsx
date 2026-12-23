import React, { useEffect, Suspense, lazy } from 'react';
import { RouterProvider, matches, useRouter } from './router';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { CommandPalette } from './components/CommandPalette';
import { BackToTop } from './components/ui';
// The home page is in the main bundle — it is the landing route and its code
// must not cost an extra round trip before the hero paints.
import { HomePage } from './pages/HomePage';
// Every other page group is split out, so a first visit downloads only what
// the route it opened needs.
const AboutPage = lazy(() => import('./pages/PeoplePages').then((m) => ({ default: m.AboutPage })));
const MissionPage = lazy(() => import('./pages/PeoplePages').then((m) => ({ default: m.MissionPage })));
const MembersPage = lazy(() => import('./pages/PeoplePages').then((m) => ({ default: m.MembersPage })));
const MemberPage = lazy(() => import('./pages/PeoplePages').then((m) => ({ default: m.MemberPage })));
const TeamsPage = lazy(() => import('./pages/PeoplePages').then((m) => ({ default: m.TeamsPage })));

const ResearchAreasPage = lazy(() => import('./pages/ResearchPages').then((m) => ({ default: m.ResearchAreasPage })));
const ProjectsPage = lazy(() => import('./pages/ResearchPages').then((m) => ({ default: m.ProjectsPage })));
const ProjectPage = lazy(() => import('./pages/ResearchPages').then((m) => ({ default: m.ProjectPage })));
const PublicationsPage = lazy(() => import('./pages/ResearchPages').then((m) => ({ default: m.PublicationsPage })));
const PublicationPage = lazy(() => import('./pages/ResearchPages').then((m) => ({ default: m.PublicationPage })));
const AgentsPage = lazy(() => import('./pages/ResearchPages').then((m) => ({ default: m.AgentsPage })));
const AgentPage = lazy(() => import('./pages/ResearchPages').then((m) => ({ default: m.AgentPage })));

const WebinarsPage = lazy(() => import('./pages/CommunityPages').then((m) => ({ default: m.WebinarsPage })));
const WebinarPage = lazy(() => import('./pages/CommunityPages').then((m) => ({ default: m.WebinarPage })));
const WebinarRegisterPage = lazy(() => import('./pages/CommunityPages').then((m) => ({ default: m.WebinarRegisterPage })));
const EventsPage = lazy(() => import('./pages/CommunityPages').then((m) => ({ default: m.EventsPage })));
const EventPage = lazy(() => import('./pages/CommunityPages').then((m) => ({ default: m.EventPage })));
const ResourcesPage = lazy(() => import('./pages/CommunityPages').then((m) => ({ default: m.ResourcesPage })));
const GalleryPage = lazy(() => import('./pages/CommunityPages').then((m) => ({ default: m.GalleryPage })));

const PostsPage = lazy(() => import('./pages/ContentPages').then((m) => ({ default: m.PostsPage })));
const PostPage = lazy(() => import('./pages/ContentPages').then((m) => ({ default: m.PostPage })));

const ContactPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.ContactPage })));
const JoinPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.JoinPage })));
const TicketPage = lazy(() => import('./pages/TicketPage').then((m) => ({ default: m.TicketPage })));
const FormPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.FormPage })));
const NewsletterConfirmPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.NewsletterConfirmPage })));
const FaqPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.FaqPage })));
const VerifyPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.VerifyPage })));
const SearchPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.SearchPage })));
const LegalPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.LegalPage })));
const NotFoundPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.NotFoundPage })));
const ForgotPasswordPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.ResetPasswordPage })));
const VerifyEmailPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.VerifyEmailPage })));
const BkashResultPage = lazy(() => import('./pages/MiscPages').then((m) => ({ default: m.BkashResultPage })));
const AdminApp = lazy(() => import('./admin/AdminApp').then((m) => ({ default: m.AdminApp })));
const ChatWidget = lazy(() => import('./components/ChatWidget').then((m) => ({ default: m.ChatWidget })));

const LazyFallback = () => (
  <div className="flex min-h-[40vh] items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
  </div>
);

/** Kept for the legacy Navbar/Footer components. */
export type Page = 'home' | 'research' | 'team' | 'publication' | 'news';

type Route = { pattern: string; title: string; description?: string; render: (params: Record<string, string>) => React.ReactNode };

const DEFAULT_DESCRIPTION = 'RisyLab is a youth-led research organisation in Bangladesh working on water, air, waste, materials and public health. Free membership, weekly webinars, projects and publications.';

const routes: Route[] = [
  { pattern: '/', title: 'RisyLab — Research and Innovation Society for Youth', render: () => <HomePage /> },
  { pattern: '/about', title: 'About', description: 'Who RisyLab is: a youth-led research organisation in Bangladesh.', render: () => <AboutPage /> },
  { pattern: '/mission', title: 'Mission and vision', description: 'The mission, vision and values behind RisyLab.', render: () => <MissionPage /> },
  { pattern: '/members', title: 'Members', description: 'Meet the RisyLab members: students, researchers and mentors across Bangladesh.', render: () => <MembersPage /> },
  { pattern: '/members/:id', title: 'Member profile', render: (params) => <MemberPage id={params.id} /> },
  { pattern: '/leadership', title: 'Leadership', render: () => <TeamsPage leadership /> },
  { pattern: '/teams', title: 'Teams', render: () => <TeamsPage /> },
  { pattern: '/departments', title: 'Departments', render: () => <TeamsPage /> },

  { pattern: '/research', title: 'Research areas', description: 'Research areas at RisyLab: water quality, air pollution, waste, materials and public health.', render: () => <ResearchAreasPage /> },
  { pattern: '/research-areas', title: 'Research areas', description: 'Research areas at RisyLab: water quality, air pollution, waste, materials and public health.', render: () => <ResearchAreasPage /> },
  { pattern: '/projects', title: 'Projects', description: 'Open and published research projects from RisyLab teams.', render: () => <ProjectsPage /> },
  { pattern: '/projects/:slug', title: 'Project', render: (params) => <ProjectPage slug={params.slug} /> },
  { pattern: '/publications', title: 'Publications', description: 'Papers and reports published by RisyLab.', render: () => <PublicationsPage /> },
  { pattern: '/publication', title: 'Publications', description: 'Papers and reports published by RisyLab.', render: () => <PublicationsPage /> },
  { pattern: '/publications/:slug', title: 'Publication', render: (params) => <PublicationPage slug={params.slug} /> },
  { pattern: '/agents', title: 'AI agents', description: 'AI agents built by RisyLab for research, data checks and outreach.', render: () => <AgentsPage /> },
  { pattern: '/agents/:slug', title: 'AI agent', render: (params) => <AgentPage slug={params.slug} /> },

  { pattern: '/webinars', title: 'Webinars', description: 'Free weekly research webinars and guest sessions from RisyLab. Register once; the join link arrives by email.', render: () => <WebinarsPage /> },
  { pattern: '/webinars/:slug/register', title: 'Register for a webinar', render: (params) => <WebinarRegisterPage slug={params.slug} /> },
  { pattern: '/webinars/:slug', title: 'Webinar', render: (params) => <WebinarPage slug={params.slug} /> },
  { pattern: '/events', title: 'Events', description: 'Workshops, competitions and events from RisyLab.', render: () => <EventsPage /> },
  { pattern: '/tickets/:code', title: 'Your ticket', render: (params) => <TicketPage code={params.code} /> },
  { pattern: '/events/:slug', title: 'Event', render: (params) => <EventPage slug={params.slug} /> },
  { pattern: '/workshops', title: 'Workshops', render: () => <EventsPage category="workshop" title="Workshops" /> },
  { pattern: '/competitions', title: 'Competitions', render: () => <EventsPage category="competition" title="Competitions" /> },
  { pattern: '/gallery', title: 'Gallery', render: () => <GalleryPage /> },
  { pattern: '/resources', title: 'Resources', description: 'Guides, templates and tools for student researchers, free to use.', render: () => <ResourcesPage /> },

  { pattern: '/news', title: 'News', description: 'Announcements and updates from RisyLab.', render: () => <PostsPage type="news" eyebrow="Updates" title="News" subtitle="Announcements from RisyLab." /> },
  { pattern: '/news/:slug', title: 'News', render: (params) => <PostPage slug={params.slug} type="news" /> },
  { pattern: '/blog', title: 'Blog', description: 'Field notes, methods and lessons from RisyLab teams.', render: () => <PostsPage type="blog" eyebrow="Writing" title="Blog" subtitle="Field notes, methods and lessons from our teams." /> },
  { pattern: '/blog/:slug', title: 'Blog', render: (params) => <PostPage slug={params.slug} type="blog" /> },
  { pattern: '/team', title: 'Teams', render: () => <TeamsPage /> },

  { pattern: '/contact', title: 'Contact', description: 'Contact the RisyLab team by email, WhatsApp or the contact form.', render: () => <ContactPage /> },
  { pattern: '/join', title: 'Join RisyLab', description: 'Join RisyLab as a member. Membership is free and open to students and young researchers.', render: () => <JoinPage /> },
  { pattern: '/forms/:slug', title: 'Form', render: (params) => <FormPage slug={params.slug} /> },
  { pattern: '/newsletter/confirm', title: 'Newsletter', render: () => <NewsletterConfirmPage mode="confirm" /> },
  { pattern: '/newsletter/unsubscribe', title: 'Unsubscribe', render: () => <NewsletterConfirmPage mode="unsubscribe" /> },
  { pattern: '/faq', title: 'FAQ', description: 'Answers to common questions about membership, webinars and certificates.', render: () => <FaqPage /> },
  { pattern: '/search', title: 'Search', render: () => <SearchPage /> },
  { pattern: '/verify', title: 'Verify a document', description: 'Check a RisyLab member card or certificate by its code.', render: () => <VerifyPage /> },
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

/** Writes a meta tag, adding it when the page does not have one yet. */
function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

/** Points the canonical link at the current address, for search engines. */
function setCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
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
    const fullTitle = title === 'RisyLab — Research and Innovation Society for Youth' ? title : `${title} · RisyLab`;
    document.title = fullTitle;
    if (path.startsWith('/admin')) return;
    const description = found?.route.description || DEFAULT_DESCRIPTION;
    const url = `${window.location.origin}${path}`;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setCanonical(url);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, path]);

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
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-brand-strong focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white">Skip to content</a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <div key={path} className="page-enter">
          <PageBoundary path={path}>
            <Suspense fallback={<LazyFallback />}>
              {found ? found.route.render(found.params) : <NotFoundPage />}
            </Suspense>
          </PageBoundary>
        </div>
      </main>
      <SiteFooter />
      <BackToTop />
      <CommandPalette />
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
