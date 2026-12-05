# The Kharagpur Wala: Creator Agency Platform

Website and operations platform for **The Kharagpur Wala** ([@the_kharagpur_wala_](https://www.instagram.com/the_kharagpur_wala_/)), a creator and influencer brand from Kharagpur, West Bengal.

**Live site:** [thekharagpurcool.vercel.app](https://thekharagpurcool.vercel.app)

The public site shows live Instagram numbers, case studies, pricing and a blog. Behind a login, admins run the business: content, pricing, leads, client reviews and the newsletter. Clients get a dashboard and can rate their experience.

## Features

**Public site**
- Home, About and Portfolio pages driven by live Instagram data: followers, 30-day views and reach, reel count, and posts grouped by category (automobile, education, food, local retail).
- Pricing page with plans, add-ons and FAQs, all editable from the admin panel.
- Blog with uploaded cover images and Markdown posts.
- Contact form that creates a lead and sends an email notification.
- Newsletter sign-up with double opt-in, plus Privacy and Terms pages.

**Admin**
- Growth dashboard with live Instagram analytics, top posts and category totals.
- Blog editor with image upload, and an "Email this post to subscribers" action.
- Pricing editor: plans (reorder, feature, hide), add-ons and FAQs.
- Leads (inquiries), campaigns, subscribers and client-review moderation.

**Clients**
- Sign in to see campaign progress and leave a star rating and review. Approved reviews appear on the home page.

## Architecture

```
Browser ──► Next.js (website/) ──► NestJS API (backend/) ──► PostgreSQL
              │  server components        │  Prisma ORM
              │  + BFF API routes         ├─► Meta Graph API (Instagram, Facebook)
              │    (auth cookies)         └─► Resend (email)
```

- **Backend-for-frontend:** the browser only talks to Next.js. API routes in the website forward requests to the NestJS API and keep the refresh token in an `httpOnly` cookie, so tokens never reach page scripts.
- **Instagram sync:** a daily scheduled job pulls profile stats, media and insights from the Meta Graph API into Postgres. Pages read from the database, never from Meta directly. Access tokens are encrypted at rest with AES-256-GCM.
- **Rendering:** public pages are statically generated and revalidated every 1–5 minutes, so content edits appear without a redeploy.
- **Images:** blog images are stored in Postgres, type-checked by their file signature, and served with immutable caching.

## Tech stack

| Layer | Technology |
| --- | --- |
| Website | Next.js 16 (App Router), React, TypeScript, Tailwind CSS, Motion |
| API | NestJS 11, TypeScript, Swagger (`/api/docs`) |
| Database | PostgreSQL with Prisma 6 |
| Auth | JWT access and refresh tokens, bcrypt, role-based guards |
| Integrations | Meta Graph API, Resend |
| Hosting | Vercel (website and API), Neon Postgres |

## Repository layout

```
├── backend/     NestJS API: modules for auth, cms, meta, campaigns, inquiries,
│                newsletter, reviews, analytics and more; Prisma schema and seed
└── website/     Next.js app: pages, components, BFF API routes, styles
```

## Running locally

**Requirements:** Node.js 22 or later, and PostgreSQL.

### 1. API (`backend/`)

```bash
cd backend
npm install
cp .env.example .env      # then fill in the values
npx prisma db push        # create the tables
npm run db:seed           # optional sample data
npm run start:dev         # http://localhost:3001/api/v1
```

Main settings in `.env` (see `.env.example` for the full list):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Token signing secrets |
| `TOKEN_ENCRYPTION_KEY` | Encrypts stored Meta tokens |
| `META_APP_ID`, `META_APP_SECRET`, `META_REDIRECT_URI` | Instagram connection |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_REDIRECT_URI` | Facebook Page connection |
| `EMAIL_PROVIDER_API_KEY` | Resend API key |
| `FRONTEND_ORIGIN` | Allowed website origins (comma-separated) |
| `CRON_SECRET` | Protects the daily Instagram sync endpoint |

### 2. Website (`website/`)

```bash
cd website
npm install
cp .env.example .env.local   # set BACKEND_API_URL=http://localhost:3001/api/v1
npm run dev                  # http://localhost:3000
```

## Deployment

Both apps deploy to Vercel from `main`:

- **Website:** Vercel project with Root Directory `website`.
- **API:** separate Vercel project with Root Directory `backend`. `backend/vercel.json` schedules the daily Instagram sync. The database is Neon Postgres, connected through the Vercel Marketplace.

Pull requests get preview deployments automatically.

## Author

Built by **Harsh Vardhan Sharma**, an iOS developer (Swift, SwiftUI, UIKit) with three apps on the App Store.
[GitHub](https://github.com/HARSHXICOR) · [LinkedIn](https://www.linkedin.com/in/xitixr)
