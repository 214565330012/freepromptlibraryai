-- FreePromptLibraryAI: optional landscape thumbnail for prompt cards and detail pages.
-- Additive migration. Existing prompt records are preserved.
alter table public.prompts
  add column if not exists thumbnail_url text not null default '';

-- Existing prompts use their current sample image as the initial thumbnail.
update public.prompts
set thumbnail_url = image_url
where coalesce(thumbnail_url, '') = ''
  and coalesce(image_url, '') <> '';

comment on column public.prompts.thumbnail_url is
  'Optional landscape image used on homepage prompt cards and at the top of prompt detail pages. Falls back to image_url when empty.';
