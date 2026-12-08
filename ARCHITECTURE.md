# ARCHITECTURE.md — PostSetu Technical Architecture

## 1. System Overview
PostSetu is a Next.js 16 (App Router) full-stack application backed by Supabase (PostgreSQL, Auth, Storage, Cron) and official Meta Graph APIs (`v21.0`).

```
Browser (React / shadcn/ui)
   │
   ├── Auth & Session ───────▶ Supabase Auth (@supabase/ssr + src/proxy.ts)
   ├── Media Uploads ────────▶ Supabase Storage (post-media bucket, <user_id>/...)
   ├── OAuth Connect ────────▶ /api/meta/connect -> Meta OAuth -> /api/meta/callback
   ├── Publish / Schedule ───▶ /api/posts/publish | /api/posts/schedule | /api/posts/[id]/retry
   │                                │
   │                                ▼
   │                         src/lib/meta/publish.ts ──▶ Meta Graph API v21.0
   │                                ▲
Supabase pg_cron + pg_net ──(POST)──┴── /api/cron/publish-due (Bearer CRON_SECRET)
```

## 2. Key Directories
- `src/app/` — Next.js App Router pages and API Route Handlers.
- `src/components/` — Reusable UI components (`shadcn/ui` primitives + PostSetu components).
- `src/lib/ist.ts` — Indian Standard Time (`Asia/Kolkata`, UTC+05:30) formatting & UTC conversion.
- `src/lib/crypto.ts` — Server-side AES-256-GCM encryption/decryption for Meta OAuth tokens.
- `src/lib/validation.ts` — Password strength, media URL ownership validation, and timing-safe secret comparison.
- `src/lib/meta/` — Meta Graph API OAuth (`oauth.ts`) and publishing engine (`publish.ts`).
- `src/lib/supabase/` — Browser (`client.ts`), SSR (`server.ts`), and privileged server (`admin.ts`) clients.
- `supabase/migrations/` — Sequential SQL migrations (`0001`, `0002`, `0003`).

## 3. Data Model
- `connected_accounts`: Stores linked Facebook Pages and Instagram Professional accounts. `access_token` is encrypted at rest and column-revoked from `anon`/`authenticated` roles.
- `posts`: Stores caption, `media_urls`, `media_type` (`text` | `image` | `video`), `scheduled_at` (`timestamptz` in UTC), and `status` (`draft` | `scheduled` | `publishing` | `published` | `failed`).
- `post_targets`: Per-account delivery tracking (`pending` | `publishing` | `published` | `failed`), `external_post_id`, and `error_message`.
