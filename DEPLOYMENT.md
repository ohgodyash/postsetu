# DEPLOYMENT.md — PostSetu Deployment & Operations Guide

## 1. Free-Tier Architecture & Limits
- **Vercel Hobby (Free)**: Hosts Next.js frontend and API routes over HTTPS.
  - *Constraint*: Serverless functions have a 10s–60s timeout depending on plan/region; large video/Reel uploads to Instagram are polled up to 12 attempts (24s). If Instagram takes longer, the post can be retried safely via **Retry Failed**.
  - *Commercial Use Note*: Vercel's Hobby plan is strictly for **non-commercial / personal** use. When PostSetu launches commercially, upgrade to **Vercel Pro** (\$20/month).
- **Supabase Free Tier**: PostgreSQL (500 MB), Auth, Storage (1 GB, max 50 MB per file), `pg_cron` + `pg_net`.
  - *Constraint*: Free projects pause after 7 days of inactivity; commercial operation should upgrade to **Supabase Pro** (\$25/month).
- **Meta for Developers (Free)**: Official Graph API v21.0.
  - *Constraint*: While in **Development** mode, only app Admins/Developers/Testers can connect accounts. Public users require **Meta App Review** (requiring Privacy Policy `/privacy`, Terms `/terms`, and Data Deletion `/data-deletion`).

## 2. Production Environment Variables (Vercel)
Set these in Vercel → **Settings → Environment Variables**:
- **Config** (`NEXT_PUBLIC_*`):
  - `NEXT_PUBLIC_APP_URL` = `https://postsetu.vercel.app`
  - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase Project URL
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase Publishable/Anon key
- **Secret** (Server-only):
  - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase Secret/Service Role key
  - `META_APP_ID` = your Meta App ID
  - `META_APP_SECRET` = your Meta App Secret
  - `CRON_SECRET` = random 32+ char hex string (`openssl rand -hex 24`)
  - `TOKEN_ENCRYPTION_KEY` = random 64-char hex key (`openssl rand -hex 32`)

## 3. SQL Migrations Order (Supabase SQL Editor)
Run in order:
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_cron_schedule.sql` (replace `YOUR_DEPLOYED_APP_URL` and `YOUR_CRON_SECRET`)
3. `supabase/migrations/0003_security_hardening.sql`
