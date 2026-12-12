-- FreePromptLibraryAI: newest Photo Prompt Cards appear first.
-- Additive and safe to re-run. Existing prompt rows keep their current ID-based order.
-- New prompts use sort_order = 0 and are ordered ahead of existing rows.

DO $$
DECLARE
  has_sort_order boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'prompts'
      AND column_name = 'sort_order'
  ) INTO has_sort_order;

  IF NOT has_sort_order THEN
    ALTER TABLE public.prompts ADD COLUMN sort_order integer;

    WITH existing_order AS (
      SELECT id, ROW_NUMBER() OVER (ORDER BY id ASC) AS position
      FROM public.prompts
    )
    UPDATE public.prompts AS p
    SET sort_order = existing_order.position
    FROM existing_order
    WHERE p.id = existing_order.id;
  ELSE
    -- If the column was added earlier but all rows still have the default 0,
    -- initialize their order once. If any non-zero order exists, preserve it.
    UPDATE public.prompts
    SET sort_order = 0
    WHERE sort_order IS NULL;

    IF EXISTS (SELECT 1 FROM public.prompts)
       AND NOT EXISTS (SELECT 1 FROM public.prompts WHERE sort_order <> 0) THEN
      WITH existing_order AS (
        SELECT id, ROW_NUMBER() OVER (ORDER BY id ASC) AS position
        FROM public.prompts
      )
      UPDATE public.prompts AS p
      SET sort_order = existing_order.position
      FROM existing_order
      WHERE p.id = existing_order.id;
    END IF;
  END IF;
END $$;

UPDATE public.prompts
SET sort_order = 0
WHERE sort_order IS NULL;

ALTER TABLE public.prompts
  ALTER COLUMN sort_order SET DEFAULT 0,
  ALTER COLUMN sort_order SET NOT NULL;

CREATE INDEX IF NOT EXISTS prompts_display_order_idx
  ON public.prompts(sort_order ASC, id DESC);

COMMENT ON COLUMN public.prompts.sort_order IS
  'Admin/public display order. New prompts use 0 to appear before older prompts; the admin shows display numbers independently of database IDs.';

-- No prompt rows, IDs, images, categories, or related content are deleted.
