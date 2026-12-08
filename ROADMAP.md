# ROADMAP.md — PostSetu Implementation Plan

Each phase is small, self-contained, and ends with testing + a Git checkpoint. We only move to the next phase after the current phase passes verification.

---

## Phase 0: Environment Inspection, Planning & Documentation (Current)
- **Goal**: Inspect the local machine, identify missing tools/accounts, and establish complete project documentation.
- **Deliverables**: `AGENTS.md`, `PRODUCT.md`, `ROADMAP.md`, `PROGRESS.md`, `README.md`, `TESTING.md`, `.env.example`.
- **Verification**: All 7 documentation files exist and align with product scope and rules.

## Phase 1: Repository, Next.js App & UI Foundation
- **Goal**: Initialize Git, scaffold the Next.js (App Router, TypeScript, Tailwind CSS) project, install `shadcn/ui`, and build the original PostSetu visual shell.
- **Deliverables**:
  - `git init` and initial `.gitignore` (protecting `.env*`).
  - Next.js + TypeScript + Tailwind CSS + `shadcn/ui` setup.
  - Responsive app layout (navigation, mobile drawer/bar, original PostSetu branding, IST clock/indicator).
  - Clean landing page and empty dashboard shell.
- **Manual Founder Steps**: Create a free GitHub repository and connect it (`git remote add origin ...`).
- **Verification**: `npm run build`, `npm run lint`, and visual check on desktop + mobile viewports.
- **Git Checkpoint**: `feat: phase 1 nextjs and ui foundation`

## Phase 2: Supabase Setup & Authentication
- **Goal**: Connect PostSetu to a free Supabase project and implement real user sign-up, login, and logout.
- **Deliverables**:
  - Supabase client helpers (browser & server) using `@supabase/ssr`.
  - Login / Sign Up pages and protected `/dashboard` route middleware.
  - User session handling and Sign Out button.
- **Manual Founder Steps**: Create a free Supabase project, copy `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` into `.env.local`.
- **Verification**: Real sign-up, login, route protection (unauthenticated users redirected to login), and logout tested in browser.
- **Git Checkpoint**: `feat: phase 2 supabase authentication`

## Phase 3: Database Schema & Media Storage
- **Goal**: Create the PostgreSQL tables, Row Level Security (RLS) policies, and Supabase Storage bucket for post media.
- **Deliverables**:
  - SQL migration files for:
    - `connected_accounts` (user_id, platform `facebook` | `instagram`, page/ig_id, account_name, avatar_url, encrypted/server-side access_token, token_expires_at, created_at)
    - `posts` (user_id, caption, media_urls, media_type, scheduled_at `timestamptz`, status `draft` | `scheduled` | `publishing` | `published` | `failed`, created_at)
    - `post_targets` (post_id, connected_account_id, status, external_post_id, error_message, published_at)
  - RLS policies ensuring users only access their own rows.
  - Supabase Storage bucket (`post-media`) with policies for authenticated upload & public read (required by Meta Graph API to fetch image URLs).
- **Manual Founder Steps**: Run the SQL migration in Supabase SQL Editor (or via Supabase CLI).
- **Verification**: Verify tables, RLS isolation, and real image upload/preview in Supabase Storage.
- **Git Checkpoint**: `feat: phase 3 database schema and media storage`

## Phase 4: Connect Instagram & Facebook Accounts (Meta OAuth)
- **Goal**: Implement Feature 1 — Connect and disconnect Instagram Professional accounts and Facebook Pages using official Meta OAuth.
- **Deliverables**:
  - `/api/meta/connect` (redirects to Meta OAuth dialog with required scopes: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`).
  - `/api/meta/callback` (exchanges code for user token, exchanges for long-lived token, fetches managed Facebook Pages & linked Instagram Business/Creator accounts, saves to `connected_accounts`).
  - Accounts page UI showing connected accounts, platform badges, and Disconnect button.
  - Plain-English guide in the UI explaining how to link an Instagram Professional account to a Facebook Page.
- **Manual Founder Steps**: Create a free Meta Developer App, add Facebook Login / Instagram Graph API products, add test user/page, and put `META_APP_ID` & `META_APP_SECRET` in `.env.local`.
- **Verification**: Connect a real Facebook Page & Instagram Professional account, confirm rows in `connected_accounts`, and test disconnecting.
- **Git Checkpoint**: `feat: phase 4 meta oauth account connection`

## Phase 5: Create Content & Publish Now
- **Goal**: Implement Feature 2 — Compose a post once (caption + image upload) and publish immediately across selected connected accounts.
- **Deliverables**:
  - Post Composer UI: caption editor, character guidance, image upload to Supabase Storage, account multi-selector, and simple post preview.
  - Server-side publishing service using official Meta Graph API (Facebook Page `/photos` or `/feed`) and Instagram Graph API (create media container -> publish container).
  - `/api/posts/publish` route updating `posts` and `post_targets` with real success/error results.
- **Verification**: Publish a real post to a connected Facebook Page and Instagram Professional account; verify it appears on both platforms and shows accurate status in PostSetu.
- **Git Checkpoint**: `feat: phase 5 create and publish now`

## Phase 6: Schedule Content & Automated Publishing (IST + Supabase Cron)
- **Goal**: Implement Feature 3 — Schedule posts in IST (`Asia/Kolkata`) and automatically publish them via Supabase Cron.
- **Deliverables**:
  - IST Date & Time picker in Post Composer (converts IST input to UTC `timestamptz` for storage, displays all times in IST).
  - Scheduled Posts queue & History view (view upcoming posts, edit caption/time, or cancel/delete before publishing).
  - Secure publishing endpoint (`/api/cron/publish-due`) protected by `CRON_SECRET` (or Supabase Edge Function) that finds `scheduled` posts where `scheduled_at <= now()`, locks them (`publishing`), and publishes via the Phase 5 service.
  - Supabase Cron (`pg_cron` + `pg_net`) SQL setup running every 1 minute to trigger due posts.
- **Manual Founder Steps**: Enable `pg_cron` and `pg_net` extensions in Supabase (free) and deploy app URL (e.g., free Vercel Hobby deployment) so Supabase Cron can reach the endpoint.
- **Verification**: Schedule a post 2–3 minutes in the future in IST, wait for Supabase Cron to trigger automatically without manual clicks, and verify the post goes live on Instagram/Facebook and updates status to `published`.
- **Git Checkpoint**: `feat: phase 6 ist scheduling and supabase cron`

## Phase 7: End-to-End QA, Mobile Polish & Error Handling (Completed)
- **Goal**: Harden edge cases, verify desktop & mobile responsiveness, and ensure all error messages are beginner-friendly.
- **Git Checkpoint**: `3f2275e`

## Phase 8: Principal Engineer Production Hardening (P0 / P1 / P2)
- **P0 (Security & Reliability)**: AES-256-GCM token encryption + column-level `access_token` revocation (`0003_security_hardening.sql`), server-side media URL ownership validation, `timingSafeEqual` Cron auth + stuck-job recovery, and duplicate-safe failed-target retry (`/api/posts/[id]/retry`).
- **P1 (Core Feature Completeness)**: Password recovery (`/forgot-password`, `/reset-password`), account deletion (`/dashboard/settings`, `DELETE /api/account`), video/Instagram Reels & Facebook Video publishing, account health/reconnect indicators, and IST Content Calendar (`/dashboard/calendar`).
- **P2 (Polish, Legal & Tests)**: Upgraded landing page, Draft Legal pages (`/privacy`, `/terms`, `/data-deletion`), security headers in `next.config.ts`, and expanded automated test suite (`crypto`, `validation`, `publish`).
