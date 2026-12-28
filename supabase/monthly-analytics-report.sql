-- AI Artist Craft: Monthly Analytics Report RPCs (Safe & Additive)
-- Does NOT truncate, delete, or modify any existing page_views data.
-- Run ONCE in Supabase Dashboard > SQL Editor BEFORE committing the updated Admin Panel.

create or replace function public.get_analytics_months()
returns table(month_key text, views bigint, visitors bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;
  return query
  select
    to_char(pv.created_at at time zone 'Asia/Kolkata', 'YYYY-MM') as month_key,
    count(*)::bigint as views,
    count(distinct pv.visitor_id)::bigint as visitors
  from public.page_views pv
  group by 1
  order by 1 desc;
end;
$$;

create or replace function public.get_analytics_monthly_daily(p_month text)
returns table(day integer, views bigint, visitors bigint)
language plpgsql stable security definer set search_path = public as $$
declare
  start_ts timestamptz;
  end_ts timestamptz;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;
  if p_month !~ '^\d{4}-\d{2}$' then
    raise exception 'Invalid month format (expected YYYY-MM)';
  end if;
  start_ts := to_timestamp(p_month || '-01 00:00:00', 'YYYY-MM-DD HH24:MI:SS') at time zone 'Asia/Kolkata';
  end_ts := (to_timestamp(p_month || '-01 00:00:00', 'YYYY-MM-DD HH24:MI:SS') + interval '1 month') at time zone 'Asia/Kolkata';
  return query
  select
    extract(day from pv.created_at at time zone 'Asia/Kolkata')::integer as day,
    count(*)::bigint as views,
    count(distinct pv.visitor_id)::bigint as visitors
  from public.page_views pv
  where pv.created_at >= start_ts and pv.created_at < end_ts
  group by 1
  order by 1 asc;
end;
$$;

create or replace function public.get_analytics_monthly_pages(p_month text)
returns table(page_path text, views bigint, visitors bigint)
language plpgsql stable security definer set search_path = public as $$
declare
  start_ts timestamptz;
  end_ts timestamptz;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;
  if p_month !~ '^\d{4}-\d{2}$' then
    raise exception 'Invalid month format (expected YYYY-MM)';
  end if;
  start_ts := to_timestamp(p_month || '-01 00:00:00', 'YYYY-MM-DD HH24:MI:SS') at time zone 'Asia/Kolkata';
  end_ts := (to_timestamp(p_month || '-01 00:00:00', 'YYYY-MM-DD HH24:MI:SS') + interval '1 month') at time zone 'Asia/Kolkata';
  return query
  select
    pv.page_path,
    count(*)::bigint as views,
    count(distinct pv.visitor_id)::bigint as visitors
  from public.page_views pv
  where pv.created_at >= start_ts and pv.created_at < end_ts
  group by pv.page_path
  order by count(*) desc, pv.page_path asc;
end;
$$;

create or replace function public.get_analytics_monthly_sources(p_month text)
returns table(traffic_source text, views bigint, visitors bigint)
language plpgsql stable security definer set search_path = public as $$
declare
  start_ts timestamptz;
  end_ts timestamptz;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;
  if p_month !~ '^\d{4}-\d{2}$' then
    raise exception 'Invalid month format (expected YYYY-MM)';
  end if;
  start_ts := to_timestamp(p_month || '-01 00:00:00', 'YYYY-MM-DD HH24:MI:SS') at time zone 'Asia/Kolkata';
  end_ts := (to_timestamp(p_month || '-01 00:00:00', 'YYYY-MM-DD HH24:MI:SS') + interval '1 month') at time zone 'Asia/Kolkata';
  return query
  select
    coalesce(nullif(lower(trim(pv.traffic_source)), ''), 'direct') as traffic_source,
    count(*)::bigint as views,
    count(distinct pv.visitor_id)::bigint as visitors
  from public.page_views pv
  where pv.created_at >= start_ts and pv.created_at < end_ts
  group by 1
  order by count(*) desc, 1 asc;
end;
$$;

create or replace function public.get_analytics_monthly_prompts(p_month text)
returns table(prompt_id bigint, title text, views bigint, visitors bigint)
language plpgsql stable security definer set search_path = public as $$
declare
  start_ts timestamptz;
  end_ts timestamptz;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;
  if p_month !~ '^\d{4}-\d{2}$' then
    raise exception 'Invalid month format (expected YYYY-MM)';
  end if;
  start_ts := to_timestamp(p_month || '-01 00:00:00', 'YYYY-MM-DD HH24:MI:SS') at time zone 'Asia/Kolkata';
  end_ts := (to_timestamp(p_month || '-01 00:00:00', 'YYYY-MM-DD HH24:MI:SS') + interval '1 month') at time zone 'Asia/Kolkata';
  return query
  select
    p.id as prompt_id,
    p.title,
    count(*)::bigint as views,
    count(distinct pv.visitor_id)::bigint as visitors
  from public.page_views pv
  join public.prompts p on p.id = pv.prompt_id
  where pv.created_at >= start_ts and pv.created_at < end_ts
  group by p.id, p.title
  order by count(*) desc, p.id desc;
end;
$$;

revoke all on function public.get_analytics_months() from public;
revoke all on function public.get_analytics_monthly_daily(text) from public;
revoke all on function public.get_analytics_monthly_pages(text) from public;
revoke all on function public.get_analytics_monthly_sources(text) from public;
revoke all on function public.get_analytics_monthly_prompts(text) from public;

grant execute on function public.get_analytics_months() to authenticated;
grant execute on function public.get_analytics_monthly_daily(text) to authenticated;
grant execute on function public.get_analytics_monthly_pages(text) to authenticated;
grant execute on function public.get_analytics_monthly_sources(text) to authenticated;
grant execute on function public.get_analytics_monthly_prompts(text) to authenticated;
