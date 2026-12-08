# CHANGELOG.md — PostSetu

## [Unreleased / Phase 8 — Principal Engineer Hardening] - 2026-12-08
### Security (P0)
- Added AES-256-GCM encryption for Meta OAuth tokens (`src/lib/crypto.ts`).
- Added `0003_security_hardening.sql` revoking `SELECT (access_token)` from `anon` and `authenticated` roles.
- Added server-side `isValidUserMediaUrl()` validation on publish and schedule routes.
- Hardened `/api/cron/publish-due` with `crypto.timingSafeEqual`, `POST`-only enforcement, and 10-minute stuck-job recovery.
- Added duplicate-target skip in `executePostPublishing()` and safe `POST /api/posts/[id]/retry` endpoint.

### Features & UX (P1)
- Added password recovery (`/forgot-password`, `/reset-password`) and 8-character password validation.
- Added permanent user account deletion (`DELETE /api/account` and `/dashboard/settings`).
- Added video upload support (MP4/MOV up to 50 MB), Instagram Reels (`media_type=REELS`), and Facebook Page video publishing.
- Added token health badges (`Healthy`, `Expiring`, `Expired`) and **Reconnect** action on `/dashboard/accounts`.
- Added monthly IST Content Calendar (`/dashboard/calendar`) and **Retry Failed** buttons.
- Removed temporary Phase 3 test widget from `/dashboard`.

### Polish, Legal & Tests (P2)
- Added HTTP security headers in `next.config.ts`.
- Upgraded landing page (`/`) with FAQ and added `/privacy`, `/terms`, and `/data-deletion`.
- Expanded automated test suite to 13 passing tests (`ist`, `crypto`, `validation`, `publish`).

## [Phases 0–7] - 2026-12-08
- Initialized Next.js 16, TypeScript, Tailwind CSS, `shadcn/ui`, Supabase Auth, PostgreSQL schema + RLS + Storage, Meta OAuth, Cross-Platform Publishing, IST Scheduling + Supabase Cron, and Vercel deployment.
