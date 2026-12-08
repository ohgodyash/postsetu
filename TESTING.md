# TESTING.md — PostSetu Quality Assurance & Testing Guide

## Core Testing Rules
1. **No fake passes**: Never mark a feature complete using mock data or simulated API responses.
2. **Test after every phase**: Each phase in `ROADMAP.md` must pass build, lint, and functional checks before committing.
3. **Real external checks**: Meta OAuth, Meta publishing, Supabase Auth, Supabase Storage, and Supabase Cron must be verified against real free-tier accounts.

---

## Automated Checks (Run Every Phase from Phase 1 Onward)
- `npm test` — Runs 13 unit tests across `src/lib/ist.test.ts`, `src/lib/crypto.test.ts`, `src/lib/validation.test.ts`, and `src/lib/meta/publish.test.ts` (mocked Meta `fetch`). **13/13 passing**.
- `npm run lint` — Must pass with 0 errors (**0 errors**).
- `npm run build` — Must compile TypeScript and Next.js production bundle with 0 errors (**25 routes compiled**).

---

## Phase-by-Phase Manual Verification Checklist

### Phase 1: UI Foundation
- [ ] App loads at `http://localhost:3000` without console errors.
- [ ] Layout is clean and usable on desktop (`1280px+`) and mobile (`375px` width).
- [ ] IST time/timezone indicator is visible and accurate.

### Phase 2: Supabase Auth
- [ ] New user can sign up with email and password.
- [ ] Logged-out user visiting `/dashboard` is redirected to `/login`.
- [ ] Logged-in user can access `/dashboard` and sign out cleanly.

### Phase 3: Database & Storage
- [ ] User A cannot read or modify User B's `connected_accounts` or `posts` (RLS check).
- [ ] Image upload saves to Supabase Storage `post-media` bucket and returns a reachable public URL.

### Phase 4: Meta Account Connection
- [ ] Clicking "Connect Facebook & Instagram" opens official Meta OAuth dialog.
- [ ] Callback saves connected Facebook Page(s) and linked Instagram Professional account(s).
- [ ] Access tokens are never exposed in browser network responses or client-side state.
- [ ] Disconnecting an account removes it from the UI and database.

### Phase 5: Create & Publish Now
- [ ] Publishing a text/image post to a connected Facebook Page succeeds and is visible on Facebook.
- [ ] Publishing an image post to a connected Instagram Professional account succeeds and is visible on Instagram.
- [ ] Errors (e.g., Instagram post without an image, or revoked token) display a clear, beginner-friendly message.

### Phase 6: IST Scheduling & Supabase Cron
- [ ] Selecting a future date/time in IST stores the exact equivalent UTC timestamp in PostgreSQL.
- [ ] Editing or cancelling a `scheduled` post before its scheduled time works and prevents publishing.
- [ ] Waiting for the scheduled time triggers Supabase Cron automatically without any manual button click, publishes the post, and updates status to `published`.

### Phase 7: Final QA
- [ ] Full end-to-end flow tested on desktop and mobile.
- [ ] Zero secrets in Git history (`git log` / `.env*` ignored).
