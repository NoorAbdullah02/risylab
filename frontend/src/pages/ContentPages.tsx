import React from 'react';
import { ArrowLeft, CalendarDays, User } from 'lucide-react';
import { Container, Section, PageHero, Badge, Card, Loading, Empty, ErrorBox, Prose, ShareBar, CtaBand } from '../components/ui';
import { Link } from '../router';
import { useApi, ListResponse } from '../lib/api';
import { formatDate } from '../lib/format';

export const PostsPage: React.FC<{ type: 'news' | 'blog'; title: string; eyebrow: string; subtitle: string }> = ({ type, title, eyebrow, subtitle }) => {
  const posts = useApi<ListResponse<any>>(`/posts?type=${type}&limit=40`);
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} subtitle={subtitle} />
      <Section>
        <Container>
          {posts.loading && <Loading />}
          {posts.error && <ErrorBox message={posts.error} />}
          {!posts.loading && (posts.data?.data || []).length === 0 && (
            <Empty title={`No ${type} published yet`} hint="Posts appear here after an editor publishes them." />
          )}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {(posts.data?.data || []).map((post) => (
              <Card key={post.id} className="group overflow-hidden transition hover:-translate-y-1 hover:border-brand/40 hover:shadow-soft-lg">
                <Link to={`${type === 'blog' ? '/blog' : '/news'}/${post.slug}`}>
                  {post.cover && (
                    <div className="h-44 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <img src={post.cover} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]" />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-center gap-2">
                      <Badge tone="gray">{post.category || type}</Badge>
                      <span className="text-xs text-slate-500">{formatDate(post.publishedAt)}</span>
                    </div>
                    <h2 className="mt-2 line-clamp-2 font-bold text-slate-900 dark:text-white">{post.title}</h2>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{post.excerpt}</p>
                    <span className="mt-3 inline-block text-sm font-semibold text-brand transition group-hover:translate-x-1">Read more →</span>
                  </div>
                </Link>
              </Card>
            ))}
          </div>

          <div className="mt-10">
            <CtaBand title="Get the next update first" text="Join the newsletter, or apply to become a member and write with our teams."
              primary={{ label: 'Join RisyLab', to: '/join' }} secondary={{ label: 'Contact us', to: '/contact' }} />
          </div>
        </Container>
      </Section>
    </>
  );
};

export const PostPage: React.FC<{ slug: string; type: 'news' | 'blog' }> = ({ slug, type }) => {
  const post = useApi<{ data: any; related: any[] }>(`/posts/${slug}`);
  const data = post.data?.data;

  return (
    <>
      <PageHero eyebrow={data?.category || type} title={data?.title || 'Article'} subtitle={data?.excerpt} />
      <Section>
        <Container className="max-w-3xl">
          <Link to={type === 'blog' ? '/blog' : '/news'} className="mb-6 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand">
            <ArrowLeft className="h-4 w-4" /> Back to {type}
          </Link>
          {post.loading && <Loading />}
          {post.error && <ErrorBox message={post.error} />}
          {data && (
            <article>
              <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {formatDate(data.publishedAt)}</span>
                {data.author && <span className="inline-flex items-center gap-1"><User className="h-3.5 w-3.5" /> {data.author}</span>}
              </div>
              {data.cover && <img loading="lazy" decoding="async" src={data.cover} alt="" className="mb-6 max-h-96 w-full rounded-2xl object-cover" />}
              <Prose text={data.body || data.excerpt} />
              {data.tags?.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-1.5">{data.tags.map((tag: string) => <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs dark:bg-slate-800">#{tag}</span>)}</div>
              )}
              <ShareBar className="mt-8" title={data.title} />
              {post.data?.related?.length > 0 && (
                <div className="mt-10">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Related</h2>
                  <ul className="mt-3 space-y-2">
                    {post.data.related.map((item) => (
                      <li key={item.id}>
                        <Link to={`${type === 'blog' ? '/blog' : '/news'}/${item.slug}`} className="text-sm font-medium text-slate-700 hover:text-brand dark:text-slate-200">{item.title}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          )}
        </Container>
      </Section>
    </>
  );
};
