-- ============================================================
-- PostSetu Phase 3: Initial Database Schema, RLS & Storage
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================

-- 1. Connected Social Accounts (Facebook Pages & Instagram Professional)
create table if not exists public.connected_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('facebook', 'instagram')),
  external_account_id text not null,
  parent_page_id text,
  account_name text not null,
  avatar_url text,
  access_token text not null,
  token_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, platform, external_account_id)
);

create index if not exists idx_connected_accounts_user_id
  on public.connected_accounts(user_id);

-- 2. Posts (Created content + optional IST-converted UTC scheduled_at)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  caption text not null default '',
  media_urls text[] not null default '{}',
  media_type text not null default 'text' check (media_type in ('text', 'image')),
  scheduled_at timestamptz,
  status text not null default 'draft' check (
    status in ('draft', 'scheduled', 'publishing', 'published', 'failed')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_user_id
  on public.posts(user_id);

create index if not exists idx_posts_scheduled_due
  on public.posts(status, scheduled_at)
  where status = 'scheduled';

-- 3. Post Targets (Per-account publishing status & Meta post ID)
create table if not exists public.post_targets (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  connected_account_id uuid not null references public.connected_accounts(id) on delete cascade,
  status text not null default 'pending' check (
    status in ('pending', 'publishing', 'published', 'failed')
  ),
  external_post_id text,
  error_message text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (post_id, connected_account_id)
);

create index if not exists idx_post_targets_post_id
  on public.post_targets(post_id);

-- ============================================================
-- 4. Row Level Security (RLS)
-- ============================================================

alter table public.connected_accounts enable row level security;
alter table public.posts enable row level security;
alter table public.post_targets enable row level security;

-- connected_accounts policies
create policy "Users can view own connected accounts"
  on public.connected_accounts for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own connected accounts"
  on public.connected_accounts for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own connected accounts"
  on public.connected_accounts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own connected accounts"
  on public.connected_accounts for delete
  to authenticated
  using (auth.uid() = user_id);

-- posts policies
create policy "Users can view own posts"
  on public.posts for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own posts"
  on public.posts for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own posts"
  on public.posts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own posts"
  on public.posts for delete
  to authenticated
  using (auth.uid() = user_id);

-- post_targets policies (scoped via parent post ownership)
create policy "Users can view own post targets"
  on public.post_targets for select
  to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id and p.user_id = auth.uid()
    )
  );

create policy "Users can insert own post targets"
  on public.post_targets for insert
  to authenticated
  with check (
    exists (
      select 1 from public.posts p
      where p.id = post_id and p.user_id = auth.uid()
    )
  );

create policy "Users can update own post targets"
  on public.post_targets for update
  to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id and p.user_id = auth.uid()
    )
  );

create policy "Users can delete own post targets"
  on public.post_targets for delete
  to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id and p.user_id = auth.uid()
    )
  );

-- ============================================================
-- 5. Supabase Storage Bucket: post-media
-- Public read is required so Meta Graph API can fetch image URLs.
-- Uploads are restricted to each user's own folder: <user_id>/<filename>
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'post-media',
  'post-media',
  true,
  8388608, -- 8 MB max per image
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Public read access for post-media"
  on storage.objects for select
  to public
  using (bucket_id = 'post-media');

create policy "Authenticated users can upload to own post-media folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Authenticated users can update own post-media files"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'post-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Authenticated users can delete own post-media files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
