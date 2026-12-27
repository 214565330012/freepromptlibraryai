-- AI Artist Craft: Security Hardening for push_subscriptions
-- Run this SQL once in Supabase Dashboard > SQL Editor before committing/deploying.
-- Keeps browser push subscribe/refresh (.upsert) working while removing open anonymous DELETE.

alter table public.push_subscriptions enable row level security;

-- Remove open anonymous DELETE (expired endpoints are removed server-side using service_role).
drop policy if exists "Visitors can remove push subscriptions" on public.push_subscriptions;
revoke delete on public.push_subscriptions from anon;

-- Require HTTPS push endpoints on insert/refresh.
drop policy if exists "Visitors can register push subscriptions" on public.push_subscriptions;
create policy "Visitors can register push subscriptions"
  on public.push_subscriptions for insert to anon, authenticated
  with check (
    endpoint like 'https://%'
    and length(endpoint) between 20 and 2048
    and length(p256dh) between 20 and 512
    and length(auth) between 10 and 256
  );

drop policy if exists "Visitors can refresh push subscriptions" on public.push_subscriptions;
create policy "Visitors can refresh push subscriptions"
  on public.push_subscriptions for update to anon, authenticated
  using (endpoint like 'https://%')
  with check (
    endpoint like 'https://%'
    and length(endpoint) between 20 and 2048
    and length(p256dh) between 20 and 512
    and length(auth) between 10 and 256
  );
