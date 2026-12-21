-- MYTHORIA admin DB migration (idempotent). Real schema only; no demo data.
drop policy if exists orders_admin_select on public.orders;
create policy orders_admin_select on public.orders for select to authenticated using (true);
drop policy if exists orders_admin_update on public.orders;
create policy orders_admin_update on public.orders for update to authenticated using (true) with check (true);
grant select, update on public.orders to authenticated;
revoke all on public.orders from anon;

create table if not exists public.admin_audit (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  field text not null,
  old_value text,
  new_value text,
  changed_by text not null,
  created_at timestamptz not null default now()
);
alter table public.admin_audit enable row level security;
drop policy if exists admin_audit_admin_select on public.admin_audit;
create policy admin_audit_admin_select on public.admin_audit for select to authenticated using (true);
drop policy if exists admin_audit_admin_insert on public.admin_audit;
create policy admin_audit_admin_insert on public.admin_audit for insert to authenticated with check (true);
grant select, insert on public.admin_audit to authenticated;
revoke all on public.admin_audit from anon;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='orders') then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;
