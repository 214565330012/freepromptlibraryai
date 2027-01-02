-- AI Artist Craft: Optional Part / Clip 2 Prompt for Sapua Video Cards
-- Safe additive migration: preserves all existing Sapua cards, videos, photos, and settings.
-- Run this SQL ONCE in Supabase Dashboard > SQL Editor BEFORE committing the updated files.

alter table public.sapua_items
  add column if not exists prompt_text_2 text default '';

comment on column public.sapua_items.prompt_text_2 is
  'Optional second video clip/part prompt shown in its own separate Copy Prompt box on the Sapua detail page.';

-- Refresh PostgREST schema cache so Admin & Website immediately recognize prompt_text_2.
notify pgrst, 'reload schema';
