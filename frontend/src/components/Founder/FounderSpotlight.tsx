import React from 'react';
import { ArrowUpRight, Linkedin, Quote } from 'lucide-react';
import { Container, Section, Aurora } from '../ui';
import { Link } from '../../router';
import { useApi, ListResponse } from '../../lib/api';

/** Founder card: photo, role, short bio and the founder's message. */
const FounderSpotlight: React.FC = () => {
  const members = useApi<ListResponse<any>>('/members?category=founder&limit=1');
  const founder = members.data?.data?.[0];

  if (members.loading || members.error || !founder) return null;

  const photo = founder.photo || founder.photoUrl;

  return (
    <Section className="relative overflow-hidden bg-slate-50 dark:bg-slate-950">
      <Aurora colors={['rgba(59,110,168,0.16)', 'rgba(201,154,63,0.14)']} />
      <Container className="relative">
        <div className="premium-card relative overflow-hidden rounded-3xl p-5 sm:p-8">
          <div className="relative grid items-center gap-7 sm:grid-cols-[190px_1fr] lg:grid-cols-[230px_1fr] lg:gap-10">
            <div className="mx-auto w-full max-w-[230px] sm:mx-0">
              <div className="relative">
                <div className="absolute -inset-1.5 rounded-[1.9rem] bg-gradient-to-br from-brand via-blue-400 to-amber-300 opacity-25 blur-sm" />
                <div className="relative aspect-[4/5] overflow-hidden rounded-[1.6rem] bg-slate-100 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                  {photo
                    ? <img src={photo} alt={founder.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-out hover:scale-105" />
                    : <div className="flex h-full items-center justify-center text-4xl font-black text-slate-300">{String(founder.name || 'R').charAt(0)}</div>}
                </div>
              </div>
              <p className="mt-3 rounded-xl bg-brand-soft px-3 py-2.5 text-center text-sm font-bold text-brand-strong ring-1 ring-inset ring-brand/15 dark:bg-slate-900 dark:text-blue-200">{founder.name}</p>
              <p className="mt-1 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-brand">{founder.position}</p>
            </div>

            <div className="min-w-0">
              <h2 className="text-[1.7rem] font-black leading-[1.08] tracking-tight text-slate-900 sm:text-[2.1rem] dark:text-white">
                A word from our founder
              </h2>
              <blockquote className="relative mt-4 rounded-2xl border-l-2 border-brand bg-brand-soft/60 px-4 py-3 text-[15px] font-semibold leading-relaxed text-slate-700 dark:bg-brand/10 dark:text-slate-200">
                <Quote className="mb-1 h-4 w-4 text-brand" />
                Empowering youth to make a green world: research that leaves the lab and helps the community.
              </blockquote>
              {founder.bio && <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{founder.bio}</p>}

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Link to={'/members/' + founder.id} className="btn-primary ">
                  Full profile <ArrowUpRight className="h-4 w-4" />
                </Link>
                {founder.social?.linkedin && (
                  <a href={founder.social.linkedin} target="_blank" rel="noreferrer" className="btn-outline">
                    <Linkedin className="h-4 w-4" /> LinkedIn
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
};

export default FounderSpotlight;
