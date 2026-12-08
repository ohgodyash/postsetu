# SECURITY.md — PostSetu Security Architecture & Controls

## 1. Authentication & Session Isolation
- **Supabase Auth (`@supabase/ssr`)**: HTTP-only session cookies refreshed in `src/proxy.ts`.
- **Route Protection**: Unauthenticated requests to `/dashboard/*` redirect to `/login`. API routes verify `supabase.auth.getUser()` before any data access.
- **Account Deletion**: Users can permanently delete their account and associated data (`connected_accounts`, `posts`, `post_targets`, and `post-media` files) from `/dashboard/settings`.

## 2. Meta OAuth & Token Protection
- **CSRF State Cookie**: `/api/meta/connect` sets an `httpOnly`, `sameSite=lax` state cookie verified in `/api/meta/callback`.
- **AES-256-GCM Token Encryption**: `connected_accounts.access_token` is encrypted server-side using `TOKEN_ENCRYPTION_KEY` (when configured; legacy plaintext tokens are transparently supported and re-encrypted on reconnect).
- **Column-Level Access Control**: `0003_security_hardening.sql` revokes `SELECT (access_token)` from `anon` and `authenticated` PostgreSQL roles so browser clients can never read tokens even via direct Supabase REST queries.

## 3. Database & Storage Isolation
- **Row Level Security (RLS)**: Enabled on `connected_accounts`, `posts`, and `post_targets`, scoped strictly to `auth.uid() = user_id`.
- **Media Upload Validation**: Client and server validate MIME types (`image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/quicktime`) and user-folder ownership (`<user_id>/...`) in `post-media`.

## 4. Background Cron Security
- `/api/cron/publish-due` accepts `POST` only and validates `Authorization: Bearer <CRON_SECRET>` using `crypto.timingSafeEqual`.
- Atomic `scheduled` -> `publishing` claim prevents concurrent duplicate runs.

## 5. HTTP Security Headers
- Configured in `next.config.ts`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.

## 6. Unresolved Risks / Operational Notes
- **Token Encryption Key Rotation**: Keep `TOKEN_ENCRYPTION_KEY` (64 hex chars / 32 bytes) backed up in Vercel; losing it requires users to reconnect Meta accounts.
- **Rate Limiting**: Currently relies on Vercel/Supabase edge protections; if public traffic grows, add Upstash/edge rate limiting on auth & publish endpoints.
