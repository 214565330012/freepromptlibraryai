-- FreePromptLibraryAI V46: per-prompt width for both detail-page images.
-- Additive migration: preserves all existing prompt records and image URLs.
alter table public.prompts
  add column if not exists detail_image_width integer;

update public.prompts
set detail_image_width = 80
where detail_image_width is null
   or detail_image_width < 50
   or detail_image_width > 100;

alter table public.prompts
  alter column detail_image_width set default 80,
  alter column detail_image_width set not null;

comment on column public.prompts.detail_image_width is
  'Width percentage (50-100) applied equally to the landscape thumbnail and main sample image on the prompt detail page.';
