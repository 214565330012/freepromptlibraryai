-- FreePromptLibraryAI V23: repair Admin prompt saves and ordered About/Prompt sections.
-- Run in Supabase Dashboard > SQL Editor while signed in as the project owner.
-- This keeps admin-only writes protected by public.is_admin(); it does NOT make writes public.
-- IMPORTANT: after running this SQL, verify the currently used Admin login exists in public.admin_users.

-- 1) Ensure ordered section data exists.
alter table public.prompts
  add column if not exists content_blocks jsonb not null default '[]'::jsonb;

-- 2) Reassert admin-only write policies for prompts.
alter table public.prompts enable row level security;
drop policy if exists "Admins can insert prompts" on public.prompts;
drop policy if exists "Admins can update prompts" on public.prompts;
drop policy if exists "Admins can delete prompts" on public.prompts;

create policy "Admins can insert prompts"
  on public.prompts for insert to authenticated
  with check (public.is_admin());

create policy "Admins can update prompts"
  on public.prompts for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete prompts"
  on public.prompts for delete to authenticated
  using (public.is_admin());

grant select on public.prompts to anon, authenticated;
grant insert, update, delete on public.prompts to authenticated;
grant usage, select on sequence public.prompts_id_seq to authenticated;

-- 3) Ensure the public image bucket exists with the expected limits.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'prompt-images',
  'prompt-images',
  true,
  5242880,
  array['image/jpeg','image/png','image/webp','image/avif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/avif'];

-- 4) Reassert public-read / admin-only-write policies for prompt images.
alter table storage.objects enable row level security;
drop policy if exists "Prompt images are public" on storage.objects;
drop policy if exists "Admins upload prompt images" on storage.objects;
drop policy if exists "Admins update prompt images" on storage.objects;
drop policy if exists "Admins delete prompt images" on storage.objects;

create policy "Prompt images are public"
  on storage.objects for select to public
  using (bucket_id = 'prompt-images');

create policy "Admins upload prompt images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'prompt-images' and public.is_admin());

create policy "Admins update prompt images"
  on storage.objects for update to authenticated
  using (bucket_id = 'prompt-images' and public.is_admin())
  with check (bucket_id = 'prompt-images' and public.is_admin());

create policy "Admins delete prompt images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'prompt-images' and public.is_admin());

grant select on storage.objects to anon, authenticated;
grant insert, update, delete on storage.objects to authenticated;

-- 5) Diagnostic: this must return true for the currently signed-in Admin session.
-- Run this separately in SQL Editor only after replacing the auth UID below if needed:
-- select public.is_admin();
-- select user_id from public.admin_users order by created_at desc;
