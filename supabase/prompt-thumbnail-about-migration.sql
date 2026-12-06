-- FreePromptLibraryAI V41: separate About text for the landscape thumbnail.
-- Additive migration; existing prompt cards and images are preserved.
alter table public.prompts
  add column if not exists thumbnail_about_text text not null default '';

comment on column public.prompts.thumbnail_about_text is
  'Separate description displayed directly below the landscape thumbnail on the prompt detail page.';
