import { Router } from 'express';
import { and, asc, count, desc, eq, gte, inArray } from 'drizzle-orm';
import { rateLimit } from '../lib/auth.js';
import { wrap, text } from '../lib/util.js';
import { db, schema } from '../db/index.js';
import { getDataVersion } from '../lib/dataVersion.js';

const router = Router();
const { webinars, events, members, projects, publications, departments, agents, posts, resources, galleryItems } = schema;

/**
 * The assistant answers from two sources:
 * 1. Live site data (next webinar, next event, counts) — always true.
 * 2. A small fact sheet — change it when the programme changes.
 * Without an AI key the rule replies answer common questions; the widget
 * only ever shows what is written here.
 */

const site = () => ({
  email: process.env.CONTACT_EMAIL || 'risylab.info@gmail.com',
  phone: process.env.CONTACT_PHONE || '+880 1742 299472',
});

const when = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(date) + ' (Dhaka)';
};

const nextUp = async () => {
  const nowIso = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const webinar = (await db.select().from(webinars)
    .where(and(eq(webinars.publish, true), inArray(webinars.status, ['registration_open', 'upcoming']), gte(webinars.startsAt, nowIso)))
    .orderBy(asc(webinars.startsAt)))[0];
  const event = (await db.select().from(events)
    .where(and(eq(events.publish, true), inArray(events.status, ['registration_open', 'upcoming']), gte(events.startsAt, nowIso)))
    .orderBy(asc(events.startsAt)))[0];
  return { webinar, event };
};

const webinarLine = (row) => {
  if (!row) return 'No webinar is open for registration right now. New sessions are posted on /webinars.';
  const fee = Number(row.fee || 0) > 0 ? `Fee ৳${row.fee}.` : 'It is free.';
  return `Next session: ${row.title} on ${when(row.startsAt)}. ${fee} Register here: /webinars/${row.slug}/register`;
};

const eventLine = (row) => {
  if (!row) return 'No event is open for registration now. Open events appear on /events.';
  return `Next event: ${row.title} on ${when(row.startsAt)}. Details: /events/${row.slug}`;
};

const short = (value, limit = 120) => {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text.length <= limit ? text : text.slice(0, limit - 1).trim() + '…';
};

const counts = async () => {
  const run = async (fn) => { try { return await fn(); } catch (error) { console.error('[chat]', error && error.message ? error.message : error); return [{ n: 0 }]; } };
  const [m, p, pub, w, e, r, a, post, g, d] = await Promise.all([
    db.select({ n: count() }).from(members),
    db.select({ n: count() }).from(projects).where(eq(projects.publish, true)),
    db.select({ n: count() }).from(publications).where(eq(publications.publish, true)),
    db.select({ n: count() }).from(webinars).where(eq(webinars.publish, true)),
    db.select({ n: count() }).from(events).where(eq(events.publish, true)),
    db.select({ n: count() }).from(resources).where(eq(resources.publish, true)),
    db.select({ n: count() }).from(agents).where(eq(agents.published, true)),
    db.select({ n: count() }).from(posts).where(eq(posts.status, 'published')),
    db.select({ n: count() }).from(galleryItems),
    db.select({ n: count() }).from(departments),
  ]);
  return { members: m[0].n, projects: p[0].n, publications: pub[0].n, webinars: w[0].n, events: e[0].n, resources: r[0].n, agents: a[0].n, posts: post[0].n, gallery: g[0].n, departments: d[0].n };
};

const _factsCache = new Map();
const facts = async (page = '') => {
  const key = `${getDataVersion()}::${page || ''}`;
  const cached = _factsCache.get(key);
  if (cached && Date.now() - cached.at < 60_000) return cached.value;
  const value = await _buildFacts(page);
  _factsCache.set(key, { at: Date.now(), value });
  return value;
};
const _buildFacts = async (page = '') => { try {
  const { webinar, event } = await nextUp();
  const { email, phone } = site();
  const c = await counts();

  const projectRows = await db.select({ title: projects.title, domain: projects.domain, status: projects.status, summary: projects.summary })
    .from(projects).where(eq(projects.publish, true)).orderBy(asc(projects.sortOrder)).limit(15);
  const publicationRows = await db.select({ title: publications.title, venue: publications.venue, publishedOn: publications.publishedOn, domain: publications.domain })
    .from(publications).where(eq(publications.publish, true)).orderBy(asc(publications.sortOrder)).limit(15);
  const eventRows = await db.select({ title: events.title, status: events.status, startsAt: events.startsAt, location: events.location })
    .from(events).where(eq(events.publish, true)).orderBy(asc(events.startsAt)).limit(10);
  const webinarRows = await db.select({ title: webinars.title, status: webinars.status, startsAt: webinars.startsAt, fee: webinars.fee })
    .from(webinars).where(eq(webinars.publish, true)).orderBy(asc(webinars.startsAt)).limit(10);
  const resourceRows = await db.select({ title: resources.title, category: resources.category, description: resources.description })
    .from(resources).where(eq(resources.publish, true)).orderBy(asc(resources.createdAt)).limit(10);
  const memberRows = await db.select({ name: members.fullName, category: members.category, position: members.position, institution: members.institution })
    .from(members).orderBy(asc(members.fullName)).limit(20);
  const departmentRows = await db.select({ name: departments.name }).from(departments).orderBy(asc(departments.name)).limit(40);
  const agentRows = await db.select({ name: agents.name, description: agents.description, category: agents.category })
    .from(agents).where(eq(agents.published, true)).limit(10);
  const postRows = await db.select({ title: posts.title, type: posts.type, excerpt: posts.excerpt, publishedAt: posts.publishAt })
    .from(posts).where(eq(posts.status, 'published')).orderBy(desc(posts.publishAt)).limit(10);

  const list = (rows, fn) => rows.map(fn).filter(Boolean).join('\n');

  const projectLines = list(projectRows, (r) => `- ${r.title}${r.domain ? ` (${r.domain})` : ''}${r.status ? ` [${r.status}]` : ''}${r.summary ? `: ${short(r.summary, 60)}` : ''}`);
  const publicationLines = list(publicationRows, (r) => `- ${r.title}${r.venue ? ` — ${r.venue}` : ''}${r.publishedOn ? ` (${String(r.publishedOn).slice(0, 4)})` : ''}${r.domain ? ` [${r.domain}]` : ''}`);
  const eventLines = list(eventRows, (r) => `- ${r.title}${r.startsAt ? ` on ${when(r.startsAt)}` : ''}${r.status ? ` [${r.status}]` : ''}${r.location ? ` @ ${r.location}` : ''}`);
  const webinarLines = list(webinarRows, (r) => `- ${r.title}${r.startsAt ? ` on ${when(r.startsAt)}` : ''}${Number(r.fee || 0) > 0 ? ` (fee ৳${r.fee})` : ' (free)'}${r.status ? ` [${r.status}]` : ''}`);
  const resourceLines = list(resourceRows, (r) => `- ${r.title}${r.category ? ` [${r.category}]` : ''}${r.description ? `: ${short(r.description, 60)}` : ''}`);
  const memberLines = list(memberRows, (r) => `- ${r.name}${r.category ? ` (${r.category})` : ''}${r.position ? ` — ${r.position}` : ''}${r.institution ? `, ${r.institution}` : ''}`);
  const departmentLines = departmentRows.map((r) => r.name).filter(Boolean).join(', ');
  const agentLines = list(agentRows, (r) => `- ${r.name}${r.category ? ` [${r.category}]` : ''}${r.description ? `: ${short(r.description, 60)}` : ''}`);
  const postLines = list(postRows, (r) => `- ${r.title}${r.type ? ` [${r.type}]` : ''}${r.publishedAt ? ` (${String(r.publishedAt).slice(0, 10)})` : ''}${r.excerpt ? `: ${short(r.excerpt, 60)}` : ''}`);

  const pageLine = page ? `The visitor is currently on: ${page}.` : '';
  return `
RisyLab = Research and Innovation Society for Youth. A youth-led research organisation in Bangladesh.
Work areas: water, air, waste, materials, public health, and youth skills.
Membership is free. Students, researchers, executives, volunteers and alumni can apply. An admin reviews each application; a person becomes a member only after that approval.
Weekly Research Hour: an online webinar every Saturday at 20:00 Asia/Dhaka for 60 minutes.
${webinarLine(webinar)}
${eventLine(event)}
Numbers: ${c.members} members, ${c.projects} published projects, ${c.publications} publications, ${c.webinars} webinars, ${c.events} events, ${c.resources} resources, ${c.agents} AI agents, ${c.posts} posts, ${c.gallery} gallery items, ${c.departments} departments.
Verification: every member card and certificate has a code that anyone can check at /verify.
Contact: ${email}, WhatsApp ${phone}.
Pages: /join, /webinars, /events, /members, /projects, /publications, /resources, /verify, /contact, /faq, /newsletter.
${pageLine}

--- DEPARTMENTS ---
${departmentLines || '(none)'}

--- PUBLISHED PROJECTS ---
${projectLines || '(none)'}

--- PUBLICATIONS ---
${publicationLines || '(none)'}

--- EVENTS ---
${eventLines || '(none)'}

--- WEBINARS ---
${webinarLines || '(none)'}

--- RESOURCES ---
${resourceLines || '(none)'}

--- AI AGENTS ---
${agentLines || '(none)'}

--- POSTS (NEWS/BLOG) ---
${postLines || '(none)'}

--- MEMBERS (sample) ---
${memberLines || '(none)'}
`.trim();
} catch (error) { console.error('[chat]', error && error.message ? error.message : error); return 'RisyLab data temporarily unavailable.'; }
};

const SYSTEM_PROMPT = async (page = '') => `You are the RisyLab website assistant. Answer in the language of the user (Bangla or English), short and friendly.

You have two kinds of knowledge:
1. RisyLab data (below) — the source of truth for anything about RisyLab. Use it for members, projects, publications, events, webinars, resources, agents, posts, departments and counts. Never invent RisyLab-specific details (dates, prices, names, counts, titles). If a RisyLab fact is not in the data, say you do not know and point to /contact.
2. Your own general knowledge — use it freely for general questions (science, technology, research methods, writing, etc.) that are not about RisyLab.

RisyLab data:
${await facts(page)}
Rules:
- For joining, explain that an admin approves the application, then point to /join.
- For a document check, point to /verify.
- Keep answers under 120 words. Use at most two links. Write links as plain paths like /join.`;

const PROVIDERS = () => ({
  key: process.env.AI_API_KEY || process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY || '',
  base: (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
  model: process.env.AI_MODEL || 'gpt-4o-mini',
});

const chips = (...items) => items.map(([label, text]) => ({ label, text }));

/** Live answers without an AI key. Each returns text and follow-up chips. */
const RULES = [
  {
    match: /\b(hi|hello|hey|salam|assalam)\b|হাই|হ্যালো|সালাম/i,
    reply: () => ({
      reply: `Hello! I can help with membership, the next webinar, events and document checks.\n\nWhat do you want to do?`,
      suggestions: chips(
        ['How do I join?', 'How do I join RisyLab?'],
        ['Next webinar', 'When is the next webinar?'],
        ['Verify a document', 'How can I verify a member card?'],
      ),
    }),
  },
  {
    match: /(thanks|thank you|ধন্যবাদ)/i,
    reply: () => ({
      reply: 'Happy to help. If you need a person, the team answers at /contact.',
      suggestions: chips(['Contact the team', 'How do I contact the team?']),
    }),
  },
  {
    match: /(who are you|what is risylab|about risylab|risylab ki|কে তুমি|কে আপনি|সম্পর্কে)/i,
    reply: () => ({
      reply: 'RisyLab is a youth-led research organisation in Bangladesh. We work on water, air, waste, materials and public health.\n\nSee the work: /projects and /publications',
      suggestions: chips(['How do I join?', 'How do I join RisyLab?'], ['Next webinar', 'When is the next webinar?']),
    }),
  },
  {
    match: /(join|apply|application|membership|member|fee|free|সদস্য|জয়েন|যোগ|ফি)/i,
    reply: () => ({
      reply: `Membership is free.\n\n1. Fill the form on /join.\n2. An admin reviews it.\n3. After approval you get a member ID and a verifiable card.\n\nYou are not a member until the admin approves.`,
      suggestions: chips(['Open the join form', 'Take me to the join page'], ['Read the FAQ', 'Show me the FAQ']),
    }),
  },
  {
    match: /(webinar|session|weekly|research hour|class|ওয়েবিনার|সেশন)/i,
    reply: async () => {
      const { webinar } = await nextUp();
      return {
        reply: webinarLine(webinar),
        suggestions: webinar
          ? chips(['Register now', 'Register me for the next webinar'], ['All webinars', 'Show me all webinars'])
          : chips(['All webinars', 'Show me all webinars']),
      };
    },
  },
  {
    match: /(event|workshop|competition|seminar|ইভেন্ট|ওয়ার্কশপ|প্রতিযোগিতা)/i,
    reply: async () => {
      const { event } = await nextUp();
      return {
        reply: eventLine(event),
        suggestions: chips(['All events', 'Show me all events']),
      };
    },
  },
  {
    match: /(certificate|verify|card|check|সার্টিফিকেট|যাচাই)/i,
    reply: () => ({
      reply: 'Every member card and certificate has a code. Anyone can check it, no login needed.\n\nOpen /verify and type the code.',
      suggestions: chips(['Verify now', 'Take me to the verify page'], ['I lost my code', 'How do I contact the team?']),
    }),
  },
  {
    match: /(contact|email|phone|whatsapp|talk|human|person|যোগাযোগ)/i,
    reply: () => {
      const { email, phone } = site();
      return {
        reply: `Write to the team at ${email} or on WhatsApp at ${phone}.\n\nThe form on /contact reaches the same inbox.`,
        suggestions: chips(['Open the contact form', 'Take me to the contact page']),
      };
    },
  },
  {
    match: /(research|project|publication|paper|গবেষণা|প্রকল্প)/i,
    reply: () => ({
      reply: 'Our work covers water, air, waste, materials and public health.\n\nResearch areas: /research-areas\nProjects: /projects\nPublications: /publications',
      suggestions: chips(['See projects', 'Show me the projects'], ['See publications', 'Show me the publications']),
    }),
  },
  {
    match: /(resource|download|template|guide|রিসোর্স)/i,
    reply: () => ({
      reply: 'Templates, guides and learning material are in the resource library: /resources',
      suggestions: chips(['Open resources', 'Take me to the resources page']),
    }),
  },
  {
    match: /(newsletter|news|subscribe|খবর)/i,
    reply: () => ({
      reply: 'We send one short email a month: new sessions and field notes.\n\nSubscribe on /newsletter. You can unsubscribe from any mail.',
      suggestions: chips(['Subscribe', 'Take me to the newsletter page']),
    }),
  },
  {
    match: /(faq|question|help|সাহায্য)/i,
    reply: () => ({
      reply: 'The FAQ answers the common questions about joining, webinars and certificates: /faq',
      suggestions: chips(['Open the FAQ', 'Take me to the FAQ']),
    }),
  },
];

/** Commands like "Take me to the join page" go straight to a page. */
const NAVIGATE = [
  { match: /join page|join form/i, to: '/join', label: 'Join page' },
  { match: /verify/i, to: '/verify', label: 'Verify page' },
  { match: /contact/i, to: '/contact', label: 'Contact page' },
  { match: /webinar/i, to: '/webinars', label: 'Webinars page' },
  { match: /event/i, to: '/events', label: 'Events page' },
  { match: /faq/i, to: '/faq', label: 'FAQ' },
  { match: /newsletter/i, to: '/newsletter', label: 'Newsletter' },
  { match: /project/i, to: '/projects', label: 'Projects' },
  { match: /publication/i, to: '/publications', label: 'Publications' },
  { match: /resource/i, to: '/resources', label: 'Resources' },
];

const DEFAULT_SUGGESTIONS = chips(
  ['How do I join?', 'How do I join RisyLab?'],
  ['Next webinar', 'When is the next webinar?'],
  ['Contact the team', 'How do I contact the team?'],
);

const NAV_VERB = /^(take me|open|go to|show me|link me|navigate|bring me)/i;

const fallback = async (message) => {
  const nav = NAV_VERB.test(message.trim()) ? NAVIGATE.find((item) => item.match.test(message)) : undefined;
  if (nav) {
    return {
      reply: `Here is the ${nav.label}: ${nav.to}`,
      suggestions: DEFAULT_SUGGESTIONS.slice(0, 2),
    };
  }
  const rule = RULES.find((item) => item.match.test(message));
  if (rule) return await rule.reply();
  return {
    reply: 'I can help with membership, the next webinar, events, certificates and contact details.\n\nFor anything else, write to the team here: /contact',
    suggestions: DEFAULT_SUGGESTIONS,
  };
};

/** Keeps the conversation small and safe before it reaches the model. */
const cleanHistory = (value) => {
  const list = Array.isArray(value) ? value : [];
  return list
    .filter((item) => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
    .slice(-10)
    .map((item) => ({ role: item.role, content: item.content.slice(0, 1200) }));
};

async function askModel(messages, page = '') {
  const { key, base, model } = PROVIDERS();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 320,
        messages: [{ role: 'system', content: await SYSTEM_PROMPT(page) }, ...messages],
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Model replied ${response.status}: ${detail.slice(0, 200)}`);
    }
    const payload = await response.json();
    const reply = payload?.choices?.[0]?.message?.content;
    return typeof reply === 'string' ? reply.trim() : '';
  } finally {
    clearTimeout(timer);
  }
}

router.get('/chat/status', async (_req, res) => {
  const { webinar } = await nextUp();
  res.json({ ai: !!PROVIDERS().key, nextWebinar: webinar ? { title: webinar.title, startsAt: webinar.startsAt } : null });
});

router.post(
  '/chat',
  rateLimit({ windowMs: 60_000, max: 20, message: 'Too many messages. Please wait a minute.' }),
  wrap(async (req, res) => {
    const message = text(req.body?.message, { max: 800, field: 'Message', required: true });
    const page = text(req.body?.page, { max: 200, field: 'Page' });
    const history = cleanHistory(req.body?.history);
    const messages = [...history, { role: 'user', content: message }];

    if (!PROVIDERS().key) {
      const answer = await fallback(message);
      return res.json({ ...answer, source: 'rules' });
    }

    try {
      const reply = await askModel(messages, page);
      if (!reply) {
        const answer = await fallback(message);
        return res.json({ ...answer, source: 'rules' });
      }
      const rule = RULES.find((item) => item.match.test(message));
      const suggestions = rule ? (await rule.reply()).suggestions : DEFAULT_SUGGESTIONS;
      return res.json({ reply, suggestions, source: 'ai' });
    } catch (error) {
      console.error('[chat]', error && error.message ? error.message : error);
      const answer = await fallback(message);
      return res.json({ ...answer, source: 'rules' });
    }
  }),
);

export default router;
