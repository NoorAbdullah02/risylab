import 'dotenv/config';

import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { migrateDatabase, ROOT, STORAGE_DIR } from './db/index.js';
import { loadUser, csrfCheck } from './lib/auth.js';
import chatRoutes from './routes/chat.js';
import { seoRoutes } from './lib/seo.js';
import { ensureStaffAccounts, ensureSuperAdmin, seed } from './seed.js';
import { HttpError } from './lib/util.js';
import { automationStatus, startAutomation } from './lib/automation.js';
import { mailerStatus, retryFailedEmails } from './lib/mail.js';

import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import publicRoutes from './routes/public.js';
import bkashRoutes from './routes/bkash.js';

await migrateDatabase();
const seedResult = await seed();
const adminResult = seedResult.skipped ? await ensureSuperAdmin() : { created: false, updated: false };
const staffResult = await ensureStaffAccounts();

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || (isProd ? 3000 : 8787);
const HOST = process.env.HOST || (isProd ? '0.0.0.0' : '127.0.0.1');

const app = express();
app.set('trust proxy', process.env.TRUST_PROXY ? (process.env.TRUST_PROXY === '1' ? 1 : process.env.TRUST_PROXY) : (isProd ? 1 : false));
app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: isProd
      ? {
          useDefaults: true,
          directives: {
            'default-src': ["'self'"],
            'script-src': ["'self'"],
            'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
            'img-src': ["'self'", 'data:', 'blob:', 'https:'],
            'connect-src': ["'self'"],
            'object-src': ["'none'"],
            'frame-ancestors': ["'none'"],
            'base-uri': ["'self'"],
            'form-action': ["'self'"],
          },
        }
      : false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    hsts: isProd ? { maxAge: 31536000, includeSubDomains: true } : false,
  }),
);

// Small cookie parser (no extra dependency).
app.use((req, _res, next) => {
  req.cookies = {};
  const header = req.headers.cookie;
  if (header) {
    for (const part of header.split(';')) {
      const index = part.indexOf('=');
      if (index < 0) continue;
      const key = part.slice(0, index).trim();
      const value = part.slice(index + 1).trim();
      if (key) {
        try {
          req.cookies[key] = decodeURIComponent(value);
        } catch {
          req.cookies[key] = value;
        }
      }
    }
  }
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '200kb' }));

app.use((req, res, next) => {
  const started = Date.now();
  res.on('finish', () => {
    if (req.path.startsWith('/api') && !req.path.startsWith('/api/track')) {
      console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`);
    }
  });
  next();
});

// loadUser returns the user (it is also used directly in routes); wrap it as middleware.
app.use(async (req, _res, next) => {
  try {
    const user = await loadUser(req);
    if (user) req.user = user;
    next();
  } catch (error) {
    next(error);
  }
});
app.use(csrfCheck);

// Public uploads (posters, gallery, seeded photos). Private files go through API routes.
app.use(
  '/media',
  express.static(join(STORAGE_DIR, 'public'), {
    maxAge: isProd ? '7d' : 0,
    index: false,
    dotfiles: 'deny',
    setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
  }),
);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'risylab-api',
    time: new Date().toISOString(),
    emailConfigured: !!(process.env.BREVO_API_KEY || process.env.SMTP_USER || process.env.RESEND_API_KEY),
    automation: automationStatus(),
    mediaProvider: process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET ? 'cloudinary' : 'local',
  });
});

app.use(seoRoutes);

app.use('/api/auth', authRoutes);
app.use('/api', chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);
app.use('/api', bkashRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }));

// Production: serve the built frontend from the same origin.
const dist = join(ROOT, 'frontend', 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist, {
    maxAge: '1h',
    index: false,
    // Hashed files never change, so they can stay cached for a year. Fonts keep
    // fixed names, so they get a month instead.
    setHeaders: (res, filePath) => {
      if (filePath.includes(`${join(dist, 'assets')}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      else if (filePath.includes(`${join(dist, 'fonts')}`)) res.setHeader('Cache-Control', 'public, max-age=2592000');
    },
  }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/media/')) return next();
    res.set('Cache-Control', 'no-cache');
    res.sendFile(join(dist, 'index.html'));
  });
}

app.use((error, req, res, _next) => {
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message, details: error.details });
  if (error?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File is too large.' });
  if (error?.name === 'MulterError') return res.status(400).json({ error: error.message });
  console.error('[api]', req.method, req.originalUrl, error);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

const server = app.listen(PORT, HOST, () => {
  console.log(`[risylab] API on http://${HOST}:${PORT}`);
  startAutomation(10);
  if (mailerStatus().configured) {
    retryFailedEmails()
      .then((r) => { if (r.total) console.log(`[mail] auto-retry: ${r.sent}/${r.total} sent`); })
      .catch((e) => console.error('[mail] auto-retry failed', e.message));
  }
  if (!seedResult.skipped) {
    console.log(`[risylab] database seeded (${seedResult.images} images copied)`);
    if (seedResult.generatedPassword) console.log('[risylab] admin password written to data/admin-credentials.txt');
  }
  if (adminResult.created) console.log('[risylab] super admin created from ADMIN_EMAIL / ADMIN_PASSWORD');
  if (adminResult.updated) console.log('[risylab] super admin sign-in updated from .env');
  if (staffResult.total) console.log(`[risylab] member logins from .env: ${staffResult.created} created, ${staffResult.updated} updated (${staffResult.total} listed)`);
});

export { app, server };
