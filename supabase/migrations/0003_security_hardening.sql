-- ============================================================
-- PostSetu Phase 8 (P0/P1): Security Hardening & Video Support
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================

-- 1. Prevent browser/authenticated role from ever reading access_token directly
revoke select on public.connected_accounts from anon, authenticated;

grant select (
  id,
  user_id,
  platform,
  external_account_id,
  parent_page_id,
  account_name,
  avatar_url,
  token_expires_at,
  created_at,
  updated_at
) on public.connected_accounts to authenticated;

-- 2. Allow 'video' media_type in posts table
alter table public.posts
  drop constraint if exists posts_media_type_check;

alter table public.posts
  add constraint posts_media_type_check
  check (media_type in ('text', 'image', 'video'));

-- 3. Expand post-media Storage bucket to support MP4/MOV videos (up to 50 MB)
update storage.buckets
set
  file_size_limit = 52428800,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/quicktime'
  ]
where id = 'post-media';
