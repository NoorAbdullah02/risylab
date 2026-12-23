import React, { useState } from 'react';
import { ArrowUpRight, BookOpen, CalendarDays, ExternalLink, FileText, Github, Layers, Search, ShieldCheck, Terminal } from 'lucide-react';
import { Container, Section, PageHero, Badge, Card, Loading, Empty, ErrorBox, Prose, ShareBar, CtaBand } from '../components/ui';
import { Link } from '../router';
import { useApi, ListResponse } from '../lib/api';
import { formatDate } from '../lib/format';

const statusTone = (status: string) => (['operational', 'completed'].includes(status) ? 'green' : ['beta', 'ongoing'].includes(status) ? 'amber' : ['planned', 'development'].includes(status) ? 'gray' : 'red');
const pretty = (value: string) => String(value || '').replaceAll('_', ' ');

/* --------------------------- research areas ------------------------- */

export const ResearchAreasPage: React.FC = () => {
  const gallery = useApi<{ data: any[] }>('/gallery');
  const projects = useApi<{ data: any[] }>('/projects');

  return (
    <>
      <PageHero eyebrow="Research" title="Research areas"
        subtitle="Engineering and laboratory practice, simulation and AI, robotics, public health and youth programmes." />
      <Section>
        <Container>
          <div className="mb-8 max-w-3xl">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">Where we work</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Each area has a lead researcher and a small team. Work starts in the laboratory or in the field, and ends as a publication, a working prototype or a community programme.
            </p>
          </div>

          {gallery.loading && <Loading />}
          {gallery.error && <ErrorBox message={gallery.error} />}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(gallery.data?.data || [])
              .filter((item) => /research/i.test(item.category))
              .map((item) => (
                <Card key={item.id} className="group overflow-hidden">
                  <div className="h-44 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img src={item.image} alt={item.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]" />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-bold uppercase tracking-widest text-brand">{item.category}</p>
                    <h3 className="mt-1 font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  </div>
                </Card>
              ))}
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            <Link to="/projects" className="rounded-2xl border border-slate-200 p-5 hover:border-brand dark:border-slate-800">
              <Layers className="h-5 w-5 text-brand" /><p className="mt-2 font-bold text-slate-900 dark:text-white">Projects</p>
              <p className="text-sm text-slate-500">{(projects.data?.data || []).length} active and planned projects</p>
            </Link>
            <Link to="/publications" className="rounded-2xl border border-slate-200 p-5 hover:border-brand dark:border-slate-800">
              <BookOpen className="h-5 w-5 text-brand" /><p className="mt-2 font-bold text-slate-900 dark:text-white">Publications</p>
              <p className="text-sm text-slate-500">Peer-reviewed records with DOI links</p>
            </Link>
            <Link to="/agents" className="rounded-2xl border border-slate-200 p-5 hover:border-[#7c3aed] dark:border-slate-800">
              <Terminal className="h-5 w-5 text-[#7c3aed]" /><p className="mt-2 font-bold text-slate-900 dark:text-white">AI agents</p>
              <p className="text-sm text-slate-500">Tools, with honest development status</p>
            </Link>
          </div>
        </Container>
      </Section>
    </>
  );
};

/* ------------------------------ projects ---------------------------- */

export const ProjectsPage: React.FC = () => {
  const projects = useApi<{ data: any[] }>('/projects');
  return (
    <>
      <PageHero eyebrow="Research" title="Projects" subtitle="Live, completed and planned work at RisyLab." />
      <Section>
        <Container>
          {projects.loading && <Loading />}
          {projects.error && <ErrorBox message={projects.error} />}
          {!projects.loading && (projects.data?.data || []).length === 0 && <Empty title="No projects published yet" hint="Projects appear here once an administrator publishes them." />}
          <div className="grid gap-6 md:grid-cols-2">
            {(projects.data?.data || []).map((project) => (
              <Card key={project.id} className="group overflow-hidden">
                <Link to={`/projects/${project.slug}`}>
                  {project.image && (
                    <div className="h-52 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <img src={project.image} alt={project.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
                    </div>
                  )}
                  <div className="p-6">
                    <div className="flex items-center gap-2">
                      <Badge tone={statusTone(project.status) as any}>{pretty(project.status)}</Badge>
                      <span className="text-xs text-slate-500">{project.domain}</span>
                    </div>
                    <h2 className="mt-3 text-xl font-bold leading-snug text-slate-900 dark:text-white">{project.title}</h2>
                    <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">{project.summary}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">Open project <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5" /></span>
                  </div>
                </Link>
              </Card>
            ))}
          </div>

          <div className="mt-10">
            <CtaBand title="Bring a problem to our teams" text="We take on applied research questions with a partner organisation, a laboratory and a student team."
              primary={{ label: 'Start a collaboration', to: '/contact' }} secondary={{ label: 'Meet the teams', to: '/teams' }} />
          </div>
        </Container>
      </Section>
    </>
  );
};

export const ProjectPage: React.FC<{ slug: string }> = ({ slug }) => {
  const project = useApi<{ data: any }>(`/projects/${slug}`);
  const data = project.data?.data;
  return (
    <>
      <PageHero eyebrow={data?.domain || 'Project'} title={data?.title || 'Project'} subtitle={data?.summary} />
      <Section>
        <Container>
          {project.loading && <Loading />}
          {project.error && <ErrorBox message={project.error} />}
          {data && (
            <div className="grid gap-10 lg:grid-cols-[1.5fr_0.5fr]">
              <div>
                {data.image && <img loading="lazy" decoding="async" src={data.image} alt={data.title} className="mx-auto mb-6 block max-h-[640px] w-auto max-w-full rounded-2xl border border-slate-200 object-contain dark:border-slate-800" />}
                <Prose text={data.description || data.summary} />
                {data.gallery?.length > 0 && (
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {data.gallery.map((image: string) => <img loading="lazy" decoding="async" key={image} src={image} alt="" className="h-40 w-full rounded-xl object-cover" />)}
                  </div>
                )}
                {(data.members || []).length > 0 && (
                  <div className="mt-8">
                    <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-600">Team</p>
                    <div className="flex flex-wrap gap-2">
                      {(data.members || []).map((member: any) => (
                        <Link key={member.id} to={`/members/${member.id}`} className="rounded-full border border-slate-200 px-3 py-2 text-sm hover:border-brand hover:text-brand dark:border-slate-700 dark:hover:text-blue-300">
                          {member.name} <span className="text-xs text-slate-600">· {member.role}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="space-y-4">
                <Card className="p-5">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-600">Details</p>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between gap-3"><dt className="text-slate-600">Status</dt><dd><Badge tone={statusTone(data.status) as any}>{pretty(data.status)}</Badge></dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-slate-600">Lead</dt><dd className="text-right font-semibold">{data.lead || '—'}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-slate-600">Domain</dt><dd className="text-right">{data.domain}</dd></div>
                  </dl>
                  {data.technologies?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">{data.technologies.map((tech: string) => <span key={tech} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs dark:bg-slate-800">{tech}</span>)}</div>
                  )}
                  <div className="mt-4 flex flex-col gap-2">
                    {data.githubUrl && <a href={data.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-brand"><Github className="h-4 w-4" /> Repository</a>}
                    {data.demoUrl && <a href={data.demoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-brand"><ExternalLink className="h-4 w-4" /> Live demo</a>}
                  </div>
                </Card>
                <ShareBar title={data.title} />
              </div>
            </div>
          )}
        </Container>
      </Section>
    </>
  );
};

/* ---------------------------- publications -------------------------- */

export const PublicationsPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const publications = useApi<ListResponse<any>>('/publications');
  const rows = (publications.data?.data || []).filter((item) => !query || `${item.title} ${item.venue} ${item.doi}`.toLowerCase().includes(query.toLowerCase()));
  const yearOf = (item: any) => String(item.publishedOn || '').slice(0, 4) || 'Undated';
  const years = Array.from(new Set(rows.map(yearOf))).sort().reverse();

  return (
    <>
      <PageHero eyebrow="Research" title="Publications" subtitle="Peer-reviewed work from RisyLab researchers. Each record links to the publisher." />
      <Section>
        <Container className="max-w-4xl">
          <div className="relative mb-8 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, journal or DOI"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 dark:border-slate-700 dark:bg-slate-900" />
          </div>
          {publications.loading && <Loading />}
          {publications.error && <ErrorBox message={publications.error} />}
          {!publications.loading && rows.length === 0 && <Empty title="No publications match" hint="Try another search." />}
          {years.map((year) => (
            <section key={year} className="relative grid gap-4 pb-10 sm:grid-cols-[5.5rem_minmax(0,1fr)]" aria-label={`Published ${year}`}>
              <h2 className="self-start font-heading text-3xl font-semibold tabular-nums text-brand-strong sm:sticky sm:top-24 dark:text-blue-300">{year}</h2>
              <div className="space-y-5 border-l-2 border-dashed border-slate-300 pl-4 sm:pl-6 dark:border-slate-700">
            {rows.filter((item) => yearOf(item) === year).map((item) => (
              <div key={item.id} className="relative">
                <span className="absolute -left-[23px] top-7 h-3 w-3 rotate-45 bg-gold sm:-left-[31px]" aria-hidden="true" />
              <Card className="group p-5 transition hover:-translate-y-1 hover:border-brand/40 hover:shadow-soft-lg sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row">
                  {item.image && <img src={item.image} alt="" loading="lazy" decoding="async" className="h-24 w-32 shrink-0 rounded-lg object-contain" />}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="gray">{item.domain}</Badge>
                      <span className="text-xs text-slate-500">{formatDate(item.publishedOn)}</span>
                    </div>
                    <Link to={`/publications/${item.slug}`} className="mt-2 block text-[17px] font-bold leading-snug text-slate-900 hover:text-brand dark:text-white sm:text-lg">{item.title}</Link>
                    <p className="mt-1 text-sm text-slate-500">{item.venue}</p>
                    <div className="mt-3 flex flex-wrap gap-3 text-xs">
                      {item.doi && <span className="inline-flex items-center gap-1 text-slate-500"><FileText className="h-3.5 w-3.5" /> DOI: {item.doi}</span>}
                      {item.externalUrl && <a href={item.externalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand">Publisher <ExternalLink className="h-3.5 w-3.5" /></a>}
                    </div>
                  </div>
                </div>
              </Card>
              </div>
            ))}
              </div>
            </section>
          ))}

          <div className="mt-10">
            <CtaBand title="Read the work, then join it" text="Students and early-career researchers can join a project and work toward a publication."
              primary={{ label: 'Join RisyLab', to: '/join' }} secondary={{ label: 'See projects', to: '/projects' }} />
          </div>
        </Container>
      </Section>
    </>
  );
};

export const PublicationPage: React.FC<{ slug: string }> = ({ slug }) => {
  const publication = useApi<{ data: any }>(`/publications/${slug}`);
  const data = publication.data?.data;
  return (
    <>
      <PageHero eyebrow={data?.domain || 'Publication'} title={data?.title || 'Publication'} subtitle={data?.venue} />
      <Section>
        <Container className="max-w-3xl">
          {publication.loading && <Loading />}
          {publication.error && <ErrorBox message={publication.error} />}
          {data && (
            <>
              <div className="mb-5 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" /> {formatDate(data.publishedOn)}</span>
                {data.doi && <span>DOI: {data.doi}</span>}
              </div>
              {data.image && <img loading="lazy" decoding="async" src={data.image} alt="" className="mb-6 max-h-80 w-full rounded-2xl border border-slate-200 object-contain dark:border-slate-800" />}
              <Prose text={data.abstract || 'The abstract is not available on this record. Use the publisher link to read the paper.'} />
              {data.authors && <p className="mt-5 text-sm text-slate-600">Authors: {data.authors}</p>}
              {data.citation && (
                <div className="mt-6 rounded-xl border border-slate-200 bg-[#f9f5ec] p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
                  <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-600">How to cite</p>
                  <p className="text-slate-700 dark:text-slate-200">{data.citation}</p>
                </div>
              )}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {data.externalUrl && <a href={data.externalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-brand-strong px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand">Read the paper <ExternalLink className="h-4 w-4" /></a>}
                {data.pdfUrl && <a href={data.pdfUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:border-brand hover:text-brand dark:border-slate-700">PDF</a>}
              </div>
              <ShareBar className="mt-6" title={data.title} />
            </>
          )}
        </Container>
      </Section>
    </>
  );
};

/* ------------------------------- agents ----------------------------- */

export const AgentsPage: React.FC = () => {
  const [category, setCategory] = useState('');
  const agents = useApi<{ data: any[] }>('/agents');
  const rows = (agents.data?.data || []).filter((agent) => !category || agent.category === category);
  const categories = ['research', 'education', 'productivity', 'healthcare', 'computer-vision', 'nlp', 'data-science', 'automation', 'other'];

  return (
    <>
      <PageHero accent="violet" eyebrow="AI" title="AI agent directory" subtitle="Internal research tools, their status and their documentation. Only agents marked operational have a working public interface." />
      <Section>
        <Container>
          <div className="mb-6 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setCategory('')} className={`rounded-full border px-3 py-2 text-xs font-semibold ${!category ? 'border-[#7c3aed] bg-[#7c3aed] text-white' : 'border-slate-200 text-slate-600 hover:border-[#7c3aed] dark:border-slate-700 dark:text-slate-300'}`}>All</button>
            {categories.map((value) => (
              <button key={value} type="button" onClick={() => setCategory(value)}
                className={`rounded-full border px-3 py-2 text-xs font-semibold ${category === value ? 'border-[#7c3aed] bg-[#7c3aed] text-white' : 'border-slate-200 text-slate-600 hover:border-[#7c3aed] dark:border-slate-700 dark:text-slate-300'}`}>
                {value.replaceAll('-', ' ')}
              </button>
            ))}
          </div>
          {agents.loading && <Loading />}
          {agents.error && <ErrorBox message={agents.error} />}
          {!agents.loading && rows.length === 0 && <Empty title="No agents in this category" hint="Agents appear here when an administrator publishes them." />}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {rows.map((agent) => (
              <Card key={agent.id} className="flex flex-col p-6">
                <div className="flex items-center justify-between">
                  <Badge tone={statusTone(agent.status) as any}>{pretty(agent.status)}</Badge>
                  <span className="text-[11px] uppercase tracking-wider text-slate-400">{agent.code}</span>
                </div>
                <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{agent.name}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{agent.tagline}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {agent.capabilities.slice(0, 3).map((capability: string) => <span key={capability} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] dark:bg-slate-800">{capability}</span>)}
                </div>
                <div className="mt-auto flex items-center justify-between pt-5 text-xs text-slate-500">
                  <span>v{agent.version}</span>
                  <Link to={`/agents/${agent.slug}`} className="font-semibold text-[#6d28d9] hover:underline dark:text-violet-300">Open profile →</Link>
                </div>
              </Card>
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
};

export const AgentPage: React.FC<{ slug: string }> = ({ slug }) => {
  const agent = useApi<{ data: any }>(`/agents/${slug}`);
  const data = agent.data?.data;
  const operational = data?.status === 'operational';
  return (
    <>
      <PageHero accent="violet" eyebrow={`AI agent · ${data?.code || ''}`} title={data?.name || 'AI agent'} subtitle={data?.tagline} />
      <Section>
        <Container className="grid gap-10 lg:grid-cols-[1.5fr_0.5fr]">
          <div>
            {agent.loading && <Loading />}
            {agent.error && <ErrorBox message={agent.error} />}
            {data && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={statusTone(data.status) as any}>{pretty(data.status)}</Badge>
                  <Badge tone="gray">v{data.version}</Badge>
                  <Badge tone={data.integrationStatus === 'connected' ? 'green' : 'gray'}>API: {pretty(data.integrationStatus)}</Badge>
                </div>
                <Prose className="mt-5" text={data.description} />
                {data.docs && <div className="mt-6 rounded-xl border border-slate-200 bg-[#f9f5ec] p-4 text-sm dark:border-slate-800 dark:bg-slate-900"><p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-600">Documentation</p><p className="text-slate-700 dark:text-slate-200">{data.docs}</p></div>}
                {data.docsUrl && <a href={data.docsUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#6d28d9] hover:underline dark:text-violet-300">Read the documentation <ExternalLink className="h-4 w-4" /></a>}

                {data.versions?.length > 0 && (
                  <div className="mt-8">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">Changelog</h2>
                    <ol className="mt-3 space-y-3 border-l border-slate-200 pl-4 dark:border-slate-800">
                      {data.versions.map((version: any, index: number) => (
                        <li key={index} className="relative">
                          <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-[#7c3aed]" />
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">v{version.version} <span className="ml-2 text-xs font-normal text-slate-600">{formatDate(version.releasedOn)}</span></p>
                          <p className="text-sm text-slate-600 dark:text-slate-300">{version.notes}</p>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="space-y-4">
            <Card className="p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-600">Availability</p>
              {operational && data.accessUrl ? (
                <a href={data.accessUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#7c3aed] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#6d28d9]">Open agent <ArrowUpRight className="h-4 w-4" /></a>
              ) : (
                <>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">There is no public interface for this agent yet.</p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400"><ShieldCheck className="h-4 w-4" /> Status: {pretty(data?.status || 'planned')}</p>
                </>
              )}
            </Card>
            <Card className="p-5 text-sm">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-600">Owner</p>
              <p className="mt-2 text-slate-700 dark:text-slate-200">{data?.developer || '—'}</p>
              <p className="text-xs text-slate-600">Maintainer: {data?.maintainer || '—'}</p>
            </Card>
            <ShareBar title={data?.name || 'RisyLab AI agent'} />
          </div>
        </Container>
      </Section>
    </>
  );
};
