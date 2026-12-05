-- FreePromptLibraryAI V35: optional repeatable Sapua detail-page content sections
-- Additive migration. Existing Sapua records and other tables are preserved.
alter table public.sapua_items
  add column if not exists content_sections jsonb not null default '[]'::jsonb;

comment on column public.sapua_items.content_sections is
  'Optional ordered array of Sapua detail-page sections: heading, description, link_title, link_url, image_url.';
