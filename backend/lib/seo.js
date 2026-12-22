import { Router } from 'express';
import { and, eq, sql } from 'drizzle-orm';
import { db, schema } from '../db/index.js';

const { projects, publications, webinars, events, agents, posts } = schema;

/** Pages that always exist. Detail pages are added from the database below. */
const STATIC_PATHS = [
  '/', '/about', '/mission', '/leadership', '/teams', '/members',
  '/research-areas', '/projects', '/publications', '/agents',
  '/webinars', '/events', '/workshops', '/competitions', '/gallery', '/resources',
  '/news', '/blog', '/contact', '/join', '/faq', '/verify', '/privacy', '/terms',
];

const xml = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Serves robots.txt and sitemap.xml with the live host, so both stay correct
 *  on any domain. The sitemap lists static pages plus every published item. */
export const seoRoutes = Router();

seoRoutes.get('/robots.txt', (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\n\n# Admin area is not for crawlers.\nDisallow: /admin\n\nSitemap: ${base}/sitemap.xml\n`,
  );
});

seoRoutes.get('/sitemap.xml', async (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  const paths = [...STATIC_PATHS];
  try {
    const [projectRows, publicationRows, webinarRows, eventRows, agentRows, postRows] = await Promise.all([
      db.select({ slug: projects.slug }).from(projects).where(eq(projects.publish, true)),
      db.select({ slug: publications.slug }).from(publications).where(eq(publications.publish, true)),
      db.select({ slug: webinars.slug }).from(webinars).where(and(eq(webinars.publish, true), sql`${webinars.status} != 'draft'`)),
      db.select({ slug: events.slug }).from(events).where(and(eq(events.publish, true), sql`${events.status} != 'draft'`)),
      db.select({ slug: agents.slug }).from(agents).where(eq(agents.published, true)),
      db.select({ slug: posts.slug, type: posts.type }).from(posts)
        .where(and(eq(posts.status, 'published'), sql`(${posts.publishAt} IS NULL OR ${posts.publishAt} <= now()::text)`)),
    ]);
    paths.push(...projectRows.map((row) => `/projects/${row.slug}`));
    paths.push(...publicationRows.map((row) => `/publications/${row.slug}`));
    paths.push(...webinarRows.map((row) => `/webinars/${row.slug}`));
    paths.push(...eventRows.map((row) => `/events/${row.slug}`));
    paths.push(...agentRows.map((row) => `/agents/${row.slug}`));
    paths.push(...postRows.map((row) => `/${row.type === 'blog' ? 'blog' : 'news'}/${row.slug}`));
  } catch (error) {
    // The static pages still make a useful sitemap if the database is busy.
    console.error('[sitemap] item lookup failed:', error.message);
  }
  const body = paths
    .map((path) => `  <url><loc>${xml(`${base}${path}`)}</loc></url>`)
    .join('\n');
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
  );
});
