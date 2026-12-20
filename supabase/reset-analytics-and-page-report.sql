-- AI Artist Craft: reset old analytics and enable the real Top Pages report.
-- Run this ONCE in Supabase SQL Editor after reviewing it. This permanently deletes all existing page_views rows.
truncate table public.page_views restart identity;

create or replace function public.get_analytics_page_stats()
returns table(page_path text, views bigint, visitors bigint)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  return query
  select pv.page_path, count(*)::bigint, count(distinct pv.visitor_id)::bigint
  from public.page_views pv
  group by pv.page_path
  order by count(*) desc, pv.page_path asc;
end;
$$;

revoke all on function public.get_analytics_page_stats() from public;
grant execute on function public.get_analytics_page_stats() to authenticated;
