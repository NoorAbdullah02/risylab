import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Github, GraduationCap, Linkedin, Mail, MapPin, BadgeCheck, Search } from 'lucide-react';
import { Container, Section, PageHero, Badge, Card, Loading, Empty, ErrorBox, Prose, ShareBar, CtaBand, useTilt } from '../components/ui';
import FounderSpotlight from '../components/Founder/FounderSpotlight';
import { Link } from '../router';
import { useApi, ListResponse } from '../lib/api';
import { formatDate } from '../lib/format';

const categoryLabel: Record<string, string> = {
  founder: 'Founder', executive: 'Executive', researcher: 'Researcher', general: 'General member',
  volunteer: 'Volunteer', alumni: 'Alumni', advisor: 'Advisor',
};

const statusTone = (status: string) => (status === 'active' ? 'green' : status === 'alumni' ? 'gray' : status === 'suspended' ? 'red' : 'amber');

/* ------------------------------ About ------------------------------ */

export const AboutPage: React.FC = () => {
  const config = useApi<{ site: any }>('/config');
  const site = config.data?.site;

  return (
    <>
      <PageHero eyebrow="About" title="Research built by young people, for real problems"
        subtitle="RisyLab is a youth-led research organisation. We work on water, air, waste, materials and public health, and we train the next generation of researchers." />
      <Section>
        <Container className="grid gap-10 lg:grid-cols-[1.4fr_0.6fr]">
          <div>
            {config.loading && <Loading />}
            {config.error && <ErrorBox message={config.error} />}
            {site && <Prose text={site.about_text} />}

            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              <Card className="p-6 transition hover:border-brand/40">
                <p className="kicker">Mission</p>
                <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{site?.mission_text || '—'}</p>
              </Card>
              <Card className="p-6 transition hover:border-brand/40">
                <p className="kicker">Vision</p>
                <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{site?.vision_text || '—'}</p>
              </Card>
            </div>
          </div>

          <Card className="h-fit overflow-hidden p-0">
            <div className="border-b border-slate-200/70 bg-[#f9f5ec] px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-strong">At a glance</p>
            </div>
            <div className="p-6">
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 dark:border-slate-800"><dt className="text-slate-500">Founded</dt><dd className="font-semibold text-slate-800 dark:text-slate-100">{site?.founded_year || '—'}</dd></div>
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 dark:border-slate-800"><dt className="text-slate-500">Based in</dt><dd className="font-semibold text-slate-800 dark:text-slate-100">{site?.address || 'Dhaka, Bangladesh'}</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-slate-500">Email</dt><dd className="truncate font-semibold text-slate-800 dark:text-slate-100">{site?.contact_email || '—'}</dd></div>
            </dl>
            <Link to="/join" className="mt-5 inline-flex w-full items-center justify-center gap-1 rounded-xl bg-brand-strong px-4 py-3 text-sm font-semibold text-white hover:bg-brand">
              Join RisyLab <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link to="/leadership" className="mt-2 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:border-brand hover:text-brand dark:border-slate-700 dark:text-slate-200">
              Meet the leadership
            </Link>
            </div>
          </Card>
        </Container>
      </Section>
      <FounderSpotlight />
    </>
  );
};

export const MissionPage: React.FC = () => {
  const config = useApi<{ site: any }>('/config');
  return (
    <>
      <PageHero eyebrow="Mission" title="Mission and vision"
        subtitle="Why RisyLab exists, and what we are trying to build." />
      <Section className="bg-[#f9f5ec] dark:bg-slate-950">
        <Container className="max-w-3xl space-y-6">
          {config.loading && <Loading />}
          {config.error && <ErrorBox message={config.error} />}
          <Card className="p-6 sm:p-8">
            <h2 className="text-2xl font-bold leading-snug text-slate-900 dark:text-white">Our mission</h2>
            <Prose className="mt-3.5" text={config.data?.site?.mission_text || ''} />
          </Card>
          <Card className="p-6 sm:p-8">
            <h2 className="text-2xl font-bold leading-snug text-slate-900 dark:text-white">Our vision</h2>
            <Prose className="mt-3.5" text={config.data?.site?.vision_text || ''} />
          </Card>
          <Card className="p-6 sm:p-8">
            <h2 className="text-2xl font-bold leading-snug text-slate-900 dark:text-white">How we work</h2>
            <Prose className="mt-3.5" text={`Members join a research team and work on a live question. They learn laboratory practice, data handling and scientific writing with senior researchers. Findings are published, and community programmes carry the results to the people who need them.

We keep our records honest:                   every publication, project and certificate on this site is real, and every claim can be checked.`} />
          </Card>
        </Container>
      </Section>
    </>
  );
};

/* ------------------------------ Members ----------------------------- */

/** A member card that leans toward the cursor, with a passing gold sheen. */
const TiltCard: React.FC<{ delay: number; children: React.ReactNode }> = ({ delay, children }) => {
  const tilt = useTilt<HTMLDivElement>(7);
  return (
    <div className="rise" style={{ animationDelay: `${delay}ms` }}>
      <div ref={tilt.ref} onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave} className="tilt h-full">
        <Card className="holo group h-full overflow-hidden">{children}</Card>
      </div>
    </div>
  );
};

export const MembersPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const members = useApi<ListResponse<any>>(`/members?limit=200${category ? `&category=${category}` : ''}`);

  const shown = useMemo(() => {
    const rows = members.data?.data || [];
    if (!query.trim()) return rows;
    const term = query.toLowerCase();
    return rows.filter((member) => [member.name, member.position, member.institution, ...(member.skills || [])].join(' ').toLowerCase().includes(term));
  }, [members.data, query]);

  return (
    <>
      <PageHero eyebrow="Directory" title="Members" subtitle="Researchers, executives, volunteers and alumni of RisyLab." />
      <Section>
        <Container>
          <div className="mb-8 flex flex-col gap-3 rounded-2xl border border-slate-200/70 bg-[#f9f5ec] p-4 dark:border-slate-800 dark:bg-slate-900/40 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, skill, institution"
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10 dark:border-slate-700 dark:bg-slate-900" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['', 'founder', 'executive', 'researcher', 'general', 'volunteer', 'alumni', 'advisor'].map((value) => {
                const on = category === value;
                return (
                  <button key={value || 'all'} type="button" onClick={() => setCategory(value)} aria-pressed={on}
                    className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition duration-200 ${
                      on
                        ? 'border-transparent bg-brand-strong text-white shadow-[0_8px_20px_-12px_rgba(59,110,168,0.9)]'
                        : 'border-slate-200 bg-white text-slate-600 hover:-translate-y-0.5 hover:border-brand/50 hover:text-brand-strong dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-brand/50 dark:hover:text-blue-300'
                    }`}>
                    {value ? categoryLabel[value] : 'All'}
                  </button>
                );
              })}
            </div>
          </div>

          {members.loading && <Loading label="Loading members" />}
          {members.error && <ErrorBox message={members.error} />}
          {!members.loading && shown.length === 0 && <Empty title="No members found" hint="Change the filter or search text." />}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {shown.map((member, index) => (
              <TiltCard key={member.id} delay={Math.min(index, 8) * 60}>
                <Link to={`/members/${member.id}`} className="block">
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    {member.photo ? (
                      <img src={member.photo} alt={member.name} loading="eager" decoding="async" className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-[1.04]" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-5xl font-black text-slate-300 dark:text-slate-600">{member.name?.slice(0, 1)}</div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-transparent opacity-90" />
                    <span className="absolute left-3 top-3 rounded-full bg-black/30 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur">
                      {categoryLabel[member.category] || member.category}
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                      <p className="truncate text-[15px] font-bold leading-tight">{member.name}</p>
                      <p className="mt-0.5 truncate text-xs font-medium text-blue-200">{member.position}</p>
                      <p className="mt-1 line-clamp-1 text-[11px] text-slate-300">{member.institution || member.department}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 text-[11px]">
                    <span className="font-mono text-slate-400">{member.memberNo}</span>
                    <span className="inline-flex items-center gap-0.5 font-semibold text-brand transition group-hover:gap-1.5">View profile <ArrowUpRight className="h-3 w-3" /></span>
                  </div>
                </Link>
              </TiltCard>
            ))}
          </div>

          <div className="mt-10">
            <CtaBand title="Become part of the network" text="Members join a research team, learn laboratory and data practice, and publish real work."
              primary={{ label: 'Apply to join', to: '/join' }} secondary={{ label: 'Read about RisyLab', to: '/about' }} />
          </div>
        </Container>
      </Section>
    </>
  );
};

export const MemberPage: React.FC<{ id: string }> = ({ id }) => {
  const member = useApi<{ data: any }>(`/members/${id}`);
  const data = member.data?.data;

  return (
    <>
      <PageHero eyebrow="Member profile" title={data?.name || 'Member'} subtitle={data?.position || ''} />
      <Section>
        <Container>
          {member.loading && <Loading />}
          {member.error && <ErrorBox message={member.error} />}
          {data && (
            <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
              <div>
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                  {data.photo ? <img loading="lazy" decoding="async" src={data.photo} alt={data.name} className="aspect-[4/5] w-full object-cover object-top" /> : null}
                </div>
                <Card className="mt-4 p-5">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-600">Membership</p>
                  <div className="mt-2 space-y-2 text-sm">
                    <p className="flex items-center justify-between"><span className="text-slate-600">ID</span><span className="font-semibold">{data.memberNo}</span></p>
                    <p className="flex items-center justify-between"><span className="text-slate-600">Category</span><Badge tone="gray">{categoryLabel[data.category] || data.category}</Badge></p>
                    <p className="flex items-center justify-between"><span className="text-slate-600">Status</span><Badge tone={statusTone(data.status) as any}>{data.status}</Badge></p>
                    <p className="flex items-center justify-between"><span className="text-slate-600">Joined</span><span className="font-semibold">{formatDate(data.joinedOn)}</span></p>
                  </div>
                  <Link to="/verify" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verify this membership
                  </Link>
                </Card>
                <div className="mt-4 hidden lg:block">
                  <ShareBar title={`${data.name} — RisyLab`} />
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">{data.name}</h2>
                <p className="text-brand">{data.position}</p>
                <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                  {data.institution && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {data.institution}</span>}
                  {data.email && <a className="inline-flex items-center gap-1 text-brand hover:underline" href={`mailto:${data.email}`}><Mail className="h-3.5 w-3.5" /> {data.email}</a>}
                </p>

                {data.bio && <Prose className="mt-5" text={data.bio} />}

                {(data.skills?.length > 0 || data.interests?.length > 0) && (
                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    {data.skills?.length > 0 && (
                      <div><p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-600">Skills</p>
                        <div className="flex flex-wrap gap-1.5">{data.skills.map((skill: string) => <span key={skill} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">{skill}</span>)}</div>
                      </div>
                    )}
                    {data.interests?.length > 0 && (
                      <div><p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-600">Research interests</p>
                        <div className="flex flex-wrap gap-1.5">{data.interests.map((interest: string) => <span key={interest} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs text-brand-strong dark:bg-blue-500/10 dark:text-blue-300">{interest}</span>)}</div>
                      </div>
                    )}
                  </div>
                )}

                {(data.teams?.length > 0 || data.projects?.length > 0) && (
                  <div className="mt-8 grid gap-5 sm:grid-cols-2">
                    {data.teams?.length > 0 && (
                      <Card className="p-5">
                        <p className="text-xs font-bold uppercase tracking-widest text-slate-600">Teams</p>
                        <ul className="mt-2 space-y-1 text-sm">
                          {data.teams.map((team: any) => <li key={team.slug}><Link className="text-slate-700 hover:text-brand dark:text-slate-200" to="/teams">{team.name}</Link> <span className="text-xs text-slate-600">· {team.role}</span></li>)}
                        </ul>
                      </Card>
                    )}
                    {data.projects?.length > 0 && (
                      <Card className="p-5">
                        <p className="text-xs font-bold uppercase tracking-widest text-slate-600">Projects</p>
                        <ul className="mt-2 space-y-1 text-sm">
                          {data.projects.map((project: any) => <li key={project.slug}><Link className="text-slate-700 hover:text-brand dark:text-slate-200" to={`/projects/${project.slug}`}>{project.title}</Link></li>)}
                        </ul>
                      </Card>
                    )}
                  </div>
                )}

                <div className="mt-8 flex gap-2">
                  {data.social?.linkedin && <a href={data.social.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm hover:border-brand hover:text-brand dark:border-slate-700"><Linkedin className="h-4 w-4" /> LinkedIn</a>}
                  {data.social?.github && <a href={data.social.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm hover:border-brand hover:text-brand dark:border-slate-700"><Github className="h-4 w-4" /> GitHub</a>}
                  {data.social?.scholar && <a href={data.social.scholar} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm hover:border-brand hover:text-brand dark:border-slate-700"><GraduationCap className="h-4 w-4" /> Scholar</a>}
                </div>
                <div className="mt-8 lg:hidden">
                  <ShareBar title={`${data.name} — RisyLab`} />
                </div>
              </div>
            </div>
          )}
        </Container>
      </Section>
    </>
  );
};

/* ------------------------------- Teams ------------------------------ */

export const TeamsPage: React.FC<{ leadership?: boolean }> = ({ leadership }) => {
  const teams = useApi<{ data: any[] }>('/teams');

  return (
    <>
      <PageHero eyebrow="Our people" title={leadership ? 'Leadership' : 'Teams'}
        subtitle={leadership ? 'The founder, executives and advisors who guide RisyLab.' : 'Departments and research teams that run the work.'} />
      {leadership && <FounderSpotlight />}
      <Section className="bg-[#f9f5ec] dark:bg-slate-950">
        <Container className="space-y-12">
          {teams.loading && <Loading />}
          {teams.error && <ErrorBox message={teams.error} />}
          {(teams.data?.data || [])
            .filter((team) => (leadership ? team.kind === 'leadership' : true))
            .map((team) => (
              <div key={team.id}>
                <div className="mb-4 flex flex-wrap items-baseline gap-3">
                  <h2 className="text-2xl font-bold leading-snug text-slate-900 dark:text-white">{team.name}</h2>
                  <Badge tone="gray">{team.kind}</Badge>
                </div>
                <p className="mb-6 max-w-2xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{team.description}</p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {team.members.map((member: any) => (
                    <Card key={member.id} className="group overflow-hidden p-0 transition hover:border-brand/40">
                      <Link to={`/members/${member.id}`} className="flex items-center gap-3 p-4">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-brand/20 to-blue-100 ring-2 ring-white dark:from-slate-700 dark:to-slate-800 dark:ring-slate-900">
                          {member.photo ? <img loading="lazy" decoding="async" src={member.photo} alt={member.name} className="h-full w-full object-cover transition group-hover:scale-105" /> : <span className="flex h-full w-full items-center justify-center text-sm font-black text-brand">{String(member.name || '?').slice(0,1)}</span>}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-semibold text-slate-900 transition group-hover:text-brand dark:text-white">{member.name}</p>
                          <p className="truncate text-xs text-slate-600">{member.teamRole || member.position}</p>
                        </div>
                      </Link>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
        </Container>
      </Section>
    </>
  );
};
