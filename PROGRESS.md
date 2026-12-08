# PROGRESS.md — PostSetu Progress Tracker

**Current Phase**: Phase 6 — Schedule Content & Automated Publishing (IST + Supabase Cron)
**Overall Status**: Phase 6 scheduling UI, APIs, and Supabase Cron SQL setup are built and verified; ready for local scheduling tests and deployment + Cron activation.

---

## Phase Checklist

| Phase | Title | Status | Git Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| Phase 0 | Environment Inspection, Planning & Documentation | Completed | `d6d374b` | Created all 7 core docs and inspected local dev environment. |
| Phase 1 | Repository, Next.js App & UI Foundation | Completed (Code & Build) | `d6d374b` | `npm run lint` and `npm run build` passed. |
| Phase 2 | Supabase Setup & Authentication | Completed | `9c941e9` | Sign-up, login, `/dashboard` protection, and sign-out verified with real Supabase project. |
| Phase 3 | Database Schema & Media Storage | Completed | `5650671` | SQL migration, RLS policies, and `post-media` storage verified. |
| Phase 4 | Connect Instagram & Facebook Accounts | Completed | `e6c07ce` | Meta OAuth connection and `/dashboard/accounts` verified. |
| Phase 5 | Create Content & Publish Now | Code Complete | `644f373` | Added `src/lib/meta/publish.ts`, `/api/posts/publish`, and `/dashboard/compose` UI. |
| Phase 6 | Schedule Content & Automated Publishing (IST + Cron) | Code Complete (Needs Deploy + Cron SQL) | Pending commit | Added IST scheduler, `/api/posts/schedule`, `/api/posts/[id]`, `/api/cron/publish-due`, `/dashboard/schedule`, and `0002_cron_schedule.sql`. |
| Phase 7 | End-to-End QA, Mobile Polish & Error Handling | Not Started | — | — |

---

## Environment Check Log (Dec 8, 2026)
- **OS**: macOS (`arm64` / Homebrew at `/opt/homebrew/bin`)
- **Node.js**: `v26.13.0` (Installed)
- **npm**: `11.20.0` (Installed)
- **pnpm**: Installed
- **Git**: `2.56.0` (Installed; global `user.name` and `user.email` configured)
- **GitHub CLI (`gh`)**: Not installed (optional)
- **Supabase CLI (`supabase`)**: Not installed (optional; recommended for migrations)
- **Docker**: Not installed (not required when using Supabase Cloud free tier)
