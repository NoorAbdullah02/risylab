# RisyLab Platform — Implementation Plan and Checklist

Status legend: `[x]` done and checked, `[~]` partly built, `[ ]` not started.

Repository layout: `frontend/` (React site) and `backend/` (Express + Drizzle). Root holds docs, data, storage and the workspace scripts.

## Phase A — Audit and planning
- [x] Read the full RisyLab source tree, data, build and deploy config, git state.
- [x] Read the reference project (`bauet-ict-club`) for patterns only; it is not modified.
- [x] `docs/AUDIT.md` written.
- [x] Project split into `frontend/` and `backend/` with npm workspaces.

## Phase B — Design system and public frontend
- [x] Design tokens (colour, type scale, dark mode). `src/index.css` + `--color-brand`.
- [~] Reusable UI primitives: container, section, page hero, badge, card, loading, error box, empty state, prose, share bar. Inputs, modal, table and toast are still per-page.
- [x] New public pages: about, mission, members (+profile), leadership, teams, research areas, projects (+detail), publications (+detail), agents (+detail), webinars (+detail/registration), events (+detail/registration), workshops, competitions, gallery, resources, news, blog, contact, join, FAQ, verify (card/certificate), search, privacy, terms, 404.
- [x] Light history router with old URLs kept (`/research`, `/team`, `/publication`, `/news`).
- [ ] Per-page SEO metadata and JSON-LD (titles are set per route; meta/JSON-LD still to do).
- [x] Existing pages keep working; fonts, colours and branding preserved.

## Phase C — Backend and database
- [x] Drizzle schema for 35 tables with foreign keys, indexes and constraints.
- [x] Generated migration `0000_initial` applied automatically on boot.
- [x] Seed of real content: 11 members, 9 publications, 3 projects, 6 news items, 5 gallery items, 5 departments, 5 teams, 3 AI agent records (marked planned/in development), 1 weekly series, draft webinar and event, join form.
- [x] Public API: config, site settings, members, teams, departments, agents, webinars, events, posts, resources, gallery, FAQ, search, newsletter, contact, card and certificate verification, form read.
- [x] Public registration for webinars and events (capacity, deadline, duplicate protection, e-mail queue).
- [x] Public projects and publications list/detail endpoints.
- [x] Admin CRUD API at `/api/admin` for members, projects, publications, posts, agents, webinars, events, resources, gallery, teams, departments, speakers and forms. Each write checks a permission and writes to the audit log.
- [x] Admin actions: member card PDF, application review (approval creates a member), registration attendance, contact status, staff and roles, site settings, media upload, audit log.
- [ ] Member portal API (`/api/portal`).
- [x] Form submission endpoint (`POST /api/forms/:slug/submit`): validation, honeypot, deadline, submission limit, duplicate e-mail, notification and confirmation mail. Tested: 201 with a valid application, 400 with field errors.
- [x] Response management in the admin dashboard (list, details, decision, note, approval to member, email). Attachments still to do.
- [x] Certificate PDF and revocation.
- [~] Analytics and exports: page views, top pages and CSV work; posts, registrations and applications exports still to add.

## Phase D — Authentication and permissions
- [x] Login, logout, session cookie (httpOnly JWT), bearer support.
- [x] Registration creates a member record in `pending` status.
- [x] bcrypt hashing, password policy, token version invalidation on password change.
- [x] Six roles and 50 permissions; server-side checks.
- [x] CSRF double-submit protection (checked with curl: 403 without header, 200 with it).
- [x] Rate limits on login/registration.
- [x] Audit log table and `audit()` helper on login/register/password/logout.
- [x] Admin sign-in screen and the whole dashboard shell (`/admin`) with permission-filtered navigation.
- [~] Public member sign-in screen (the API is ready; no UI yet).
- [ ] Two-factor authentication (not required yet).

## Phase E — Member management and portal
- [x] Member CRUD screens and the card PDF route in the admin dashboard.
- [ ] Portal dashboard (profile, card, registrations, certificates, notifications, downloads, applications, settings).
- [ ] Renew, suspend, revoke flows.

## Phase F — Dynamic forms and applications
- [~] Form + field tables, join form seed, public form read endpoint.
- [x] Submission endpoint with validation, honeypot, limits and duplicate prevention.
- [ ] File attachments and the form builder UI.
- [x] Response management in the admin dashboard (list, details, decision, note, approval to member, email).
- [ ] Form builder UI and file attachments.

## Phase G — Webinars and events
- [x] Tables, weekly series, public list/detail, public registration. Session 1 and the laboratory workshop are now published as demo content.
- [~] Admin scheduling, posters, recordings and attendance marks work. Speaker assignment and QR check-in still to do.
- [x] Certificate issue from the dashboard.
- [ ] Reminder job endpoint.

## Phase H — AI agent directory
- [~] Tables, public list/detail with versions and honest status labels.
- [~] Admin create/update/publish screens work. Version history editing still to do.

## Phase I — Research, projects, publications
- [~] Tables, real seed data, public read endpoints, member/team links.
- [x] Public project and publication detail pages in the new frontend.
- [x] Admin CRUD.

## Phase J — Certificates and QR verification
- [~] Tables, public certificate verification, PDF layout code in `backend/lib/documents.js`.
- [x] Issue/revoke API, admin screen and member card PDF route. Tested: certificate and card PDFs download as valid PDF files.
- [ ] QR check-in for event attendance.

## Phase K — CMS, resources, newsletter, notifications
- [~] Tables; public posts, resources, gallery, newsletter subscribe/confirm/unsubscribe, contact.
- [~] Notification records are created for registrations.
- [~] Posts, resources and gallery admin screens work. Newsletter sending, campaigns and the notification centre still to do.

## Phase L — Analytics and reporting
- [x] Page-view table, `/api/track` endpoint, and tracking from every public page view.
- [x] Dashboard metrics, a 7/30/90-day chart and CSV export.

## Phase M — Security, testing, deployment
- [x] Helmet with CSP in production, migrations, prepared statements through Drizzle.
- [x] Upload validation module (type + size limits, random names).
- [x] Production build serves the site and API from one origin (checked on port 3005).
- [ ] Automated test suite for the API (admin API checked by hand with curl and in the browser).
- [ ] Deployment, backup and restore documentation.

## Phase N — Root git removal
- [ ] Remove `/home/noor/RISYLab/.git` (sources untouched). Waiting for explicit approval.

## Budget workbook
- [x] `docs/RisyLab-Budget-and-Plan.xlsx` — 6 sheets (summary, budget, dataset, phases, yearly, notes), BDT, Bangla.
- [x] `docs/RisyLab-Budget-and-Plan.pdf` — 6 A4 pages, checked visually.
- Regenerate with `npm run budget` and `npm run budget:pdf`.
