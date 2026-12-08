# AUDIT.md — Principal Engineer Baseline Assessment

**Date:** 8 December 2026
**Target:** PostSetu (`https://postsetu.vercel.app/`, commit `3f2275e`)
**Baseline Checks:**
- `npm test`: 4/4 passing (`src/lib/ist.test.ts`)
- `npm run lint`: 0 errors
- `npm run build`: Passed (17 routes)
- `npm audit --omit=dev`: 0 vulnerabilities
- Git history secret scan: Clean (only `.env.example` committed)
- Live URL check (`https://postsetu.vercel.app/`): HTTP 200 OK on Vercel with HSTS enabled

---

## 1. Current Functionality Status

| Area | Status | Notes |
| --- | --- | --- |
| Auth (Sign up, Login, Logout, Middleware) | Implemented | Missing password recovery, stronger password rules, and account deletion. |
| Database & Storage (`0001_initial_schema.sql`) | Implemented | `connected_accounts.access_token` is plaintext and readable by `authenticated` RLS policy. |
| Meta OAuth (`connect`, `callback`, `disconnect`) | Implemented | Missing token encryption, health/expiry badge, and one-click reconnect. |
| Cross-Platform Publishing (`/api/posts/publish`) | Implemented (Images/Text) | Missing video/Reels support, media URL ownership check, duplicate-target guard, and failed-target retry. |
| Automated Scheduling (`/api/cron/publish-due`) | Implemented | Missing `timingSafeEqual` on `CRON_SECRET`, `GET` removal, and stuck `publishing` job recovery. |
| UI Pages | Implemented (Basic) | Missing Calendar (`/dashboard/calendar`), Settings (`/dashboard/settings`), Forgot/Reset Password, and Legal pages (`/privacy`, `/terms`, `/data-deletion`). |

---

## 2. Prioritized Issues

### P0 — Security Vulnerabilities, Data Loss Risks & Broken Core Functionality
1. **P0-1: Plaintext & Browser-Readable `access_token` in `connected_accounts`**
   - *Root Cause*: `access_token` is stored unencrypted and `SELECT` RLS policy allows `authenticated` role to read all columns.
   - *Impact*: Any authenticated browser session using the public anon key could read its own raw Meta OAuth tokens, and a DB dump exposes all tokens.
   - *Solution*: Encrypt tokens with AES-256-GCM (`src/lib/crypto.ts`) and revoke `SELECT (access_token)` from `anon, authenticated` in `0003_security_hardening.sql`.
2. **P0-2: Unvalidated `imageUrl` in Publish & Schedule APIs**
   - *Root Cause*: `/api/posts/publish` and `/api/posts/schedule` trust client-supplied `imageUrl` without checking origin or user folder ownership.
   - *Impact*: SSRF or unauthorized media URL injection into Meta Graph API requests.
   - *Solution*: Validate that `mediaUrl` belongs to `${SUPABASE_URL}/storage/v1/object/public/post-media/${user.id}/`.
3. **P0-3: Cron Endpoint Hardening & Stuck Job Recovery**
   - *Root Cause*: `/api/cron/publish-due` uses `!==` for `CRON_SECRET`, exposes `GET`, and never recovers posts left in `publishing` if a serverless function times out.
   - *Impact*: Timing-attack surface, accidental GET triggers, and permanently stuck scheduled posts.
   - *Solution*: Use `crypto.timingSafeEqual`, `POST` only, and recover `publishing` posts older than 10 minutes.
4. **P0-4: Duplicate Publication Risk & Missing Failed-Target Retry**
   - *Root Cause*: `executePostPublishing` does not skip already-`published` targets, and there is no retry endpoint.
   - *Impact*: Retrying a partially failed post could double-post to a platform that already succeeded.
   - *Solution*: Skip `published` targets in `executePostPublishing` and add `POST /api/posts/[id]/retry`.

### P1 — Important Reliability, Usability & Production-Readiness Issues
1. **P1-1**: Add Password Recovery (`/forgot-password`, `/reset-password`), 8-char password validation, and User Account Deletion (`/dashboard/settings` + `DELETE /api/account`).
2. **P1-2**: Add Video Upload (`MP4`/`MOV`, up to 50 MB), Instagram Reel publishing (`media_type=REELS`), and Facebook Page Video publishing.
3. **P1-3**: Add Connection Health Indicators (Healthy / Expiring Soon / Expired) and Reconnect button on `/dashboard/accounts`.
4. **P1-4**: Add IST Content Calendar (`/dashboard/calendar`) and Settings (`/dashboard/settings`) pages.
5. **P1-5**: Remove temporary `MediaUploadTest` widget from `/dashboard` Overview.

### P2 — Performance, Maintainability, Landing & Legal Pages
1. **P2-1**: Upgrade landing page (`/`) with How It Works, FAQ, and add Draft Legal Pages (`/privacy`, `/terms`, `/data-deletion` for Meta App Review).
2. **P2-2**: Add HTTP security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`) in `next.config.ts`.
3. **P2-3**: Expand automated tests (`crypto`, `validation`, `publish` with mocked Meta API).
