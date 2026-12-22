import { Router } from 'express';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { db, schema } from '../db/index.js';

const { projects, publications, webinars, events, agents, posts, members, settings } = schema;

/** Pages that always exist. Detail pages are added from the database below. */
const STATIC_PATHS = [
  '/', '/about', '/mission', '/leadership', '/teams', '/members',
  '/research-areas', '/projects', '/publications', '/agents',
  '/webinars', '/events', '/workshops', '/competitions', '/gallery', '/resources',
  '/news', '/blog', '/contact', '/join', '/faq', '/verify', '/privacy', '/terms',
];

const xml = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Timestamps are stored as text in a few shapes (“2026-12-14 12:38:53” or
 *  ISO). Keep the date part, which is a valid sitemap lastmod value. */
const day = (value) => {
  const text = String(value || '').trim();
  const match = text.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

/** Newest valid date in a list of rows, or '' when there is none. */
const latest = (rows) => rows.reduce((best, row) => {
  const value = day(row.updatedAt);
  return value > best ? value : best;
}, '');

/** Serves robots.txt and sitemap.xml with the live host, so both stay correct
 *  on any domain. The sitemap lists static pages plus every published item,
 *  each with the date it last changed. */
export const seoRoutes = Router();

seoRoutes.get('/robots.txt', (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\n\n# Admin area is not for crawlers.\nDisallow: /admin\n\nSitemap: ${base}/sitemap.xml\n`,
  );
});

seoRoutes.get('/sitemap.xml', async (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  const itemEntries = [];
  const collectionDates = {};
  let siteDate = '';
  try {
    const [projectRows, publicationRows, webinarRows, eventRows, agentRows, postRows, memberRows, settingRows] = await Promise.all([
      db.select({ slug: projects.slug, updatedAt: projects.updatedAt }).from(projects).where(eq(projects.publish, true)),
      db.select({ slug: publications.slug, updatedAt: publications.updatedAt }).from(publications).where(eq(publications.publish, true)),
      db.select({ slug: webinars.slug, updatedAt: webinars.updatedAt }).from(webinars).where(and(eq(webinars.publish, true), sql`${webinars.status} != 'draft'`)),
      db.select({ slug: events.slug, updatedAt: events.updatedAt }).from(events).where(and(eq(events.publish, true), sql`${events.status} != 'draft'`)),
      db.select({ slug: agents.slug, updatedAt: agents.updatedAt }).from(agents).where(eq(agents.published, true)),
      db.select({ slug: posts.slug, type: posts.type, updatedAt: posts.updatedAt }).from(posts)
        .where(and(eq(posts.status, 'published'), sql`(${posts.publishAt} IS NULL OR ${posts.publishAt} <= now()::text)`)),
      // Public member profiles: not hidden and shown on the members page.
      db.select({ id: members.id, updatedAt: members.updatedAt }).from(members)
        .where(and(eq(members.hidden, false), inArray(members.status, ['active', 'alumni']))),
      db.select({ updatedAt: settings.updatedAt }).from(settings),
    ]);

    const add = (path, updatedAt) => itemEntries.push({ path, lastmod: day(updatedAt) });
    projectRows.forEach((row) => add(`/projects/${row.slug}`, row.updatedAt));
    publicationRows.forEach((row) => add(`/publications/${row.slug}`, row.updatedAt));
    webinarRows.forEach((row) => add(`/webinars/${row.slug}`, row.updatedAt));
    eventRows.forEach((row) => add(`/events/${row.slug}`, row.updatedAt));
    agentRows.forEach((row) => add(`/agents/${row.slug}`, row.updatedAt));
    postRows.forEach((row) => add(`/${row.type === 'blog' ? 'blog' : 'news'}/${row.slug}`, row.updatedAt));
    memberRows.forEach((row) => add(`/members/${row.id}`, row.updatedAt));

    // Listing pages carry the newest date in their collection.
    collectionDates['/projects'] = latest(projectRows);
    collectionDates['/publications'] = latest(publicationRows);
    collectionDates['/webinars'] = latest(webinarRows);
    collectionDates['/events'] = latest(eventRows);
    collectionDates['/workshops'] = collectionDates['/events'];
    collectionDates['/competitions'] = collectionDates['/events'];
    collectionDates['/agents'] = latest(agentRows);
    collectionDates['/news'] = latest(postRows);
    collectionDates['/blog'] = collectionDates['/news'];
    collectionDates['/members'] = latest(memberRows);

    // Every other fixed page takes the newest update across the whole site.
    siteDate = [latest(projectRows), latest(publicationRows), latest(webinarRows), latest(eventRows), latest(agentRows), latest(postRows), latest(memberRows), latest(settingRows)]
      .sort()
      .pop() || '';
  } catch (error) {
    // The static pages still make a useful sitemap if the database is busy.
    console.error('[sitemap] item lookup failed:', error.message);
  }

  const entries = [
    ...STATIC_PATHS.map((path) => ({ path, lastmod: collectionDates[path] || siteDate })),
    ...itemEntries,
  ];
  const body = entries
    .map(({ path, lastmod }) => `  <url><loc>${xml(`${base}${path}`)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`)
    .join('\n');
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
  );
});
