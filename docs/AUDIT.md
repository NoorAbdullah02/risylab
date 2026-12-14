# RisyLab — Project Audit (Phase A)

Date: 12 December 2026. Scope: the project at `/home/noor/RISYLab`.

## 1. What exists today

| Area | Finding |
| --- | --- |
| Framework | Vite 6 + React 19 (TypeScript), single entry `index.html` → `src/main.tsx` |
| Styling | Tailwind CSS v4 through `@tailwindcss/vite`, tokens in `src/index.css` (`--color-primary: #EC4899`, Poppins headings, Inter body) |
| Routing | Hand-written history-API router in `src/App.tsx`; 5 pages only: `home`, `research`, `team`, `publication`, `news`; unknown paths fall back to home |
| Components | 28 files under `src/components`, grouped by section (Hero, Mission, Team, News, Publication, Research, Achievements, Collaboration, CurrentProjects, Navbar, Footer, VolunteerModal) |
| Data | Static TypeScript arrays in `src/data` (team 12, publications 9, projects 3, research areas 5, news 4, achievements 2, partners 6) |
| Images | Local files in `assets/img` (webp/jpeg/png) and `public/logos`; no image optimisation pipeline |
| Backend | None in the RisyLab project. `express`, `dotenv`, `@google/genai` are listed in `package.json` but never used by the site |
| Database | None |
| Auth | None |
| Forms | `VolunteerModal` only. It calls `setSubmitted(true)`; no request is sent, so no application is stored |
| SEO | One static `<title>` in `index.html`; no per-page title, description, canonical or Open Graph tags |
| Analytics | None |
| Build | `npm run build` = `tsc --noEmit && vite build`. `vercel.json` rewrites all paths to `index.html` |
| Branding | Pink `#e6007e` / `#EC4899`, lab + youth identity, logo `assets/img/5.webp`, founder Sabbi H. Mitul |
| Accessibility | Reasonable semantics, but the gallery modal, drawer and cards have gaps (no focus trap, no `aria-current`) |
| Git | Root `.git` on branch `main` with a GitHub remote and 5+ commits; `bauet-ict-club/` is untracked |

## 2. Reference project (`bauet-ict-club`) — read only, not modified

- Express 5 + PostgreSQL (`pg`), React 19 + Vite client, Flutter app, Nginx/Render deploy docs.
- Patterns worth reusing: split `server/routes` + `server/features`, JWT auth with bcrypt, `express-rate-limit`, helmet CSP, `qrcode` + `pdfkit` for cards and certificates, Cloudinary fallback to disk uploads, transactional form builder, QR check-in, CSV export, `pg-mem` QA harness, audit log **missing**, single admin role.
- Idea adopted: role split (`server/middleware/auth.js` style) plus the missing audit log and editor role.
- Ideas deliberately not copied: Flutter client, payment routes, Groq chat, Telegram push — out of scope here.

## 3. Risks found in the current site

1. Every "application" button silently pretends to succeed. It must store data or say it is not connected.
2. `getPageFromPath` maps unknown URLs to home, so deep links cannot exist. A real router is required.
3. All content lives in bundles. Content can only change by redeploying.
4. No dark mode, no shared section/page primitives, inconsistent spacing between sections.
5. The mission block contains placeholder marketing text (e.g. "Free", IELTS badges) that contradicts the research identity.
6. `assets/img` contains unused, heavy files (`.heif`, duplicate png/webp pairs); the build copies them.

## 4. Stack decision (based on the audit)

| Layer | Choice | Reason |
| --- | --- | --- |
| Frontend | Keep Vite + React 19 + Tailwind 4 | Already working; no rewrite risk |
| Router | Small history router in the project (same pattern as today) | No new dependency, full control of admin/portal layout |
| Backend | Node 22 + Express (already a listed dependency) | Same language, current environment |
| Database | SQLite through built-in `node:sqlite` | Zero external service, real SQL with foreign keys, indexes, transactions; file backup; the schema is standard SQL and can be moved to Postgres later |
| Auth | bcrypt + JWT in an httpOnly cookie + CSRF header token | No secret in the bundle |
| Files | Disk storage under `storage/`, private files served only through an authorised route | No public URL leak |
| PDF/QR | `pdfkit` and `qrcode` on the server | Cards and certificates never depend on browser APIs |
| Email | Provider interface; SMTP through `nodemailer` when configured, otherwise queued in `email_outbox` and reported as "not sent" | Never claim delivery without a provider |
| Charts | Hand-built SVG | No dependency for simple line/bar charts |

## 5. Existing functionality that is preserved

- Brand colours, fonts, logo, founder block, social links, publication list, team roster, projects, research areas, news and achievements (imported into the database as real records).
- Every current URL keeps working: `/`, `/research`, `/team`, `/publication`, `/news`.
- Vercel rewrite and static asset headers stay valid.

## 6. Layout change (12 December 2026)

The repository is now split into two npm workspaces:

| Before | After |
| --- | --- |
| `src/`, `index.html`, `vite.config.ts`, `tsconfig.json`, `public/`, `assets/`, `vercel.json` at the root | `frontend/` (same files, paths unchanged inside the app) |
| `server/` | `backend/` (`index.js`, `db/`, `lib/`, `routes/`, `seed.js`) |
| One `package.json` with both frontend and backend dependencies | Root `package.json` with workspaces and scripts; `frontend/package.json` and `backend/package.json` |
| `schema.sql` + raw `node:sqlite` | Drizzle schema (`backend/db/schema.js`), generated migrations, Drizzle queries on `better-sqlite3` |

Why: separate dependency trees, a clear boundary between the site and the API, and Drizzle gives typed schema, migrations and one source of truth for tables.

Consequences to note:
- Vite proxies `/api` and `/media` to `127.0.0.1:8787` in development.
- In production the Express server serves `frontend/dist` on the same origin.
- `assets/img` moved with the frontend, so the seed copies images from `frontend/assets/img`.
