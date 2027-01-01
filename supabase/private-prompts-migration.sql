-- AI Artist Craft: Add "private" status option for Prompts
-- Safe additive migration: preserves all existing rows, images, categories, and RLS policies.
-- Run this SQL ONCE in Supabase Dashboard > SQL Editor BEFORE committing the updated Admin Panel.

do $$
declare
  c_name text;
begin
  -- Find and drop any existing CHECK constraint on public.prompts.status
  for c_name in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'prompts'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%status%'
      and pg_get_constraintdef(con.oid) ilike '%draft%'
      and pg_get_constraintdef(con.oid) ilike '%published%'
  loop
    execute format('alter table public.prompts drop constraint %I', c_name);
  end loop;
end $$;

alter table public.prompts
  add constraint prompts_status_check
  check (status in ('draft', 'private', 'published'));

-- Refresh PostgREST schema cache so the Admin Panel can save Private prompts immediately.
notify pgrst, 'reload schema';
