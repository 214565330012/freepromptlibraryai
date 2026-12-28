-- AI Artist Craft: Automatic Scheduled Publishing for Prompts & Sapua Cards
-- Safe additive migration: preserves all existing rows, images, categories, and settings.
-- Run this SQL ONCE in Supabase Dashboard > SQL Editor BEFORE committing the updated Admin Panel.

alter table public.prompts
  add column if not exists publish_at timestamptz;

alter table public.sapua_items
  add column if not exists publish_at timestamptz;

create index if not exists prompts_publish_at_idx
  on public.prompts(status, publish_at)
  where status = 'published';

create index if not exists sapua_items_publish_at_idx
  on public.sapua_items(is_published, publish_at)
  where is_published = true;

comment on column public.prompts.publish_at is
  'Optional scheduled publish timestamp (UTC). NULL = publish immediately; future timestamp = hidden from public until now() >= publish_at.';

comment on column public.sapua_items.publish_at is
  'Optional scheduled publish timestamp (UTC). NULL = publish immediately; future timestamp = hidden from public until now() >= publish_at.';

-- Enforce scheduled visibility automatically via RLS (zero cron jobs needed).
drop policy if exists "Published prompts are visible" on public.prompts;
create policy "Published prompts are visible"
  on public.prompts for select to anon, authenticated
  using (
    (status = 'published' and (publish_at is null or publish_at <= now()))
    or public.is_admin()
  );

drop policy if exists "Public can read published Sapua items" on public.sapua_items;
create policy "Public can read published Sapua items"
  on public.sapua_items for select to anon, authenticated
  using (
    (is_published = true and (publish_at is null or publish_at <= now()))
    or public.is_admin()
  );

-- Refresh PostgREST schema cache so the Admin Panel immediately recognizes publish_at.
notify pgrst, 'reload schema';
