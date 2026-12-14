# RisyLab

RisyLab is a youth-led research and innovation platform. The project has a React frontend and an Express + PostgreSQL backend. In production the backend serves the built frontend from the same URL.

## Features

- Public site: members, teams, projects, publications, events, webinars, blog, resources, gallery
- Member and certificate verification
- Admin dashboard for content, forms, registrations, certificates, media, and analytics
- AI chat assistant (Groq by default, optional)
- Email via Brevo, SMTP, or Resend (optional)
- bKash payments (optional, env-gated)

## Requirements

- Node.js 22.5 or newer
- A PostgreSQL database (Neon recommended)

## Setup

```bash
npm install
cp backend/.env.example backend/.env
# Fill in DATABASE_URL, JWT_SECRET, ADMIN_PASSWORD, and other values
npm run db:generate   # if you change the schema
npm run build         # builds the frontend
npm start             # starts the API on PORT (default 8787)
```

For development:

```bash
npm run dev:api   # backend on 127.0.0.1:8787
npm run dev       # frontend on 127.0.0.1:3000
```

## Environment

See `backend/.env.example`. Required values:

- `JWT_SECRET`
- `DATABASE_URL`
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`

Optional values enable email, image hosting, AI chat, and payments. Leave them empty to disable those features.

## Database

On first start the backend creates the tables and seeds demo data from `data/risy.db` if the database is empty. The demo data includes members, teams, projects, publications, webinars, events, posts, and gallery items.

## Tests

```bash
cd backend
npm run test:chat
npm run test:public
npm run test:admin
```

## Deploy (Render)

The included `render.yaml` builds the frontend and starts the backend as one service. Set the environment variables in the Render dashboard. The backend serves the built frontend in production.

## License

MIT
