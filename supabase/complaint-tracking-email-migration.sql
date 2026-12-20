-- Complaint tracking and email workflow for AI Artist Craft. Additive migration.
create sequence if not exists public.complaint_ticket_seq;
create or replace function public.make_complaint_number()
returns text language sql volatile as $$
  select 'AAC-' || to_char(now() at time zone 'Asia/Kolkata','YYYYMMDD') || '-' || lpad(nextval('public.complaint_ticket_seq')::text,5,'0');
$$;
alter table public.complaints add column if not exists complaint_number text;
alter table public.complaints add column if not exists admin_reply text not null default '';
alter table public.complaints add column if not exists replied_at timestamptz;
alter table public.complaints add column if not exists updated_at timestamptz not null default now();
update public.complaints set complaint_number = public.make_complaint_number() where complaint_number is null;
alter table public.complaints alter column complaint_number set default public.make_complaint_number();
alter table public.complaints alter column complaint_number set not null;
create unique index if not exists complaints_complaint_number_uidx on public.complaints(complaint_number);
alter table public.complaints drop constraint if exists complaints_status_check;
alter table public.complaints add constraint complaints_status_check check (status in ('new','in_progress','waiting_customer','resolved','closed'));
create index if not exists complaints_email_ticket_idx on public.complaints(complaint_number, lower(email));
-- Public access remains INSERT only. Tracking is served by a server function after ticket+email verification.
revoke select on public.complaints from anon;
grant insert on public.complaints to anon, authenticated;
