-- ============================================================
-- PostSetu Phase 6: Supabase Cron Setup for Scheduled Posts
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- AFTER deploying your Next.js app (e.g. on free Vercel Hobby)
-- ============================================================

-- 1. Enable pg_cron and pg_net (both included in Supabase free tier)
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 2. Schedule a job every minute to trigger due scheduled posts.
-- Replace YOUR_DEPLOYED_APP_URL (e.g. https://postsetu.vercel.app)
-- and YOUR_CRON_SECRET (must match CRON_SECRET in your app's env vars).

select cron.unschedule('postsetu-publish-due')
where exists (
  select 1 from cron.job where jobname = 'postsetu-publish-due'
);

select
  cron.schedule(
    'postsetu-publish-due',
    '* * * * *',
    $$
    select
      net.http_post(
        url := 'https://YOUR_DEPLOYED_APP_URL/api/cron/publish-due',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer YOUR_CRON_SECRET'
        ),
        body := '{}'::jsonb
      ) as request_id;
    $$
  );
