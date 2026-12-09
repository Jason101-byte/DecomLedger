create schema if not exists decomledger_private;
revoke all on schema decomledger_private from public;
grant usage on schema decomledger_private to authenticated;

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'reviewer', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members (user_id, workspace_id);

create function decomledger_private.has_role(target uuid, accepted text[])
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = target and m.user_id = (select auth.uid())
      and m.role = any (accepted)
  );
$$;
revoke execute on function decomledger_private.has_role(uuid,text[]) from public;
grant execute on function decomledger_private.has_role(uuid,text[]) to authenticated;

create function decomledger_private.create_workspace(p_name text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  workspace uuid;
begin
  if actor is null then
    raise exception 'Sign in to create a workspace.' using errcode = '42501';
  end if;
  if coalesce(length(btrim(p_name)), 0) not between 1 and 100 then
    raise exception 'Enter a workspace name between 1 and 100 characters.' using errcode = '22023';
  end if;
  insert into public.workspaces (name) values (btrim(p_name)) returning id into workspace;
  insert into public.workspace_members (workspace_id, user_id, role) values (workspace, actor, 'owner');
  return workspace;
end;
$$;
revoke execute on function decomledger_private.create_workspace(text) from public, anon;
grant execute on function decomledger_private.create_workspace(text) to authenticated;
create function public.create_decomledger_workspace(p_name text)
returns uuid language sql security invoker set search_path = ''
as $$ select decomledger_private.create_workspace(p_name); $$;
revoke execute on function public.create_decomledger_workspace(text) from public, anon;
grant execute on function public.create_decomledger_workspace(text) to authenticated;

create table public.obligations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  reference text not null check (length(btrim(reference)) between 1 and 70),
  asset text not null check (length(btrim(asset)) between 1 and 160),
  partner text not null check (length(btrim(partner)) between 1 and 160),
  fiscal_year integer not null check (fiscal_year between 1900 and 2200),
  currency text not null check (currency in ('USD', 'NGN')),
  approved_amount numeric(14,2) not null check (approved_amount >= 0),
  paid_amount numeric(14,2) check (paid_amount >= 0),
  offset_amount numeric(14,2) check (offset_amount >= 0),
  outstanding numeric(15,2) generated always as (approved_amount - paid_amount - offset_amount) stored,
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, reference)
);

create table public.obligation_evidence (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  obligation_id uuid not null,
  label text not null check (length(btrim(label)) between 1 and 160),
  locator text not null check (length(btrim(locator)) between 1 and 250),
  object_path text unique check (split_part(object_path, '/', 1) = workspace_id::text),
  filename text check (length(filename) between 1 and 255),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  check ((object_path is null) = (filename is null)),
  foreign key (workspace_id, obligation_id) references public.obligations (workspace_id, id) on delete cascade
);
create index obligation_evidence_lookup_idx on public.obligation_evidence (workspace_id, obligation_id, created_at);

create table public.obligation_reviews (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  obligation_id uuid not null,
  status text not null check (status in ('Reviewed', 'Awaiting evidence', 'Needs review')),
  note text not null check (length(btrim(note)) between 1 and 3000),
  author_id uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  foreign key (workspace_id, obligation_id) references public.obligations (workspace_id, id) on delete cascade
);
create index obligation_reviews_lookup_idx on public.obligation_reviews (workspace_id, obligation_id, created_at desc, id desc);

create view public.obligation_register with (security_invoker = true) as
select o.*, coalesce(r.status, 'Needs review') as review_state
from public.obligations o
left join lateral (
  select status from public.obligation_reviews
  where workspace_id = o.workspace_id and obligation_id = o.id
  order by created_at desc, id desc limit 1
) r on true;

create table public.wells (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  reference text not null check (length(btrim(reference)) between 1 and 70),
  field text not null check (length(btrim(field)) between 1 and 160),
  lifecycle text not null check (lifecycle in ('Producing', 'Suspended', 'Awaiting abandonment', 'Abandoned', 'Unknown')),
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, reference)
);

create table public.well_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  well_id uuid not null,
  event_date date not null,
  description text not null check (length(btrim(description)) between 1 and 1500),
  source_locator text not null check (length(btrim(source_locator)) between 1 and 250),
  correction_of uuid,
  author_id uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  unique (workspace_id, well_id, id),
  foreign key (workspace_id, well_id) references public.wells (workspace_id, id) on delete cascade,
  foreign key (workspace_id, well_id, correction_of) references public.well_events (workspace_id, well_id, id)
);
create index well_events_lookup_idx on public.well_events (workspace_id, well_id, event_date desc);

create table public.recovery_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  reference text not null check (length(btrim(reference)) between 1 and 70),
  asset text not null check (length(btrim(asset)) between 1 and 160),
  description text not null check (length(btrim(description)) between 1 and 500),
  currency text not null check (currency in ('USD', 'NGN')),
  estimated_amount numeric(14,2) check (estimated_amount >= 0),
  stage text not null check (stage in ('Estimated', 'Assessed', 'Approved', 'Realized')),
  created_at timestamptz not null default now(),
  unique (workspace_id, reference)
);

create table public.import_receipts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id uuid not null references auth.users (id),
  filename text not null check (length(filename) between 1 and 255),
  imported integer not null check (imported >= 0),
  excluded integer not null check (excluded >= 0),
  source_rows jsonb not null check (jsonb_typeof(source_rows) = 'array'),
  created_at timestamptz not null default now()
);
create index import_receipts_workspace_idx on public.import_receipts (workspace_id, created_at desc);

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;

create policy "Members read workspaces" on public.workspaces for select to authenticated
  using (decomledger_private.has_role(id, array['owner','reviewer','viewer']));
create policy "Owners update workspaces" on public.workspaces for update to authenticated
  using (decomledger_private.has_role(id, array['owner']))
  with check (decomledger_private.has_role(id, array['owner']));
create policy "Members read their membership" on public.workspace_members for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.workspaces, public.workspace_members from anon, authenticated;
grant select on public.workspaces, public.workspace_members to authenticated;
grant update (name) on public.workspaces to authenticated;

do $$
declare
  relation text;
begin
  foreach relation in array array[
    'obligations','obligation_evidence','obligation_reviews','wells','well_events','recovery_items','import_receipts'
  ] loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from anon, authenticated', relation);
    execute format('grant select on public.%I to authenticated', relation);
    execute format(
      'create policy "Workspace members read records" on public.%I for select to authenticated using (decomledger_private.has_role(workspace_id, array[''owner'',''reviewer'',''viewer'']))',
      relation
    );
  end loop;
  foreach relation in array array['obligations','wells','recovery_items'] loop
    execute format('grant insert on public.%I to authenticated', relation);
    execute format(
      'create policy "Reviewers add records" on public.%I for insert to authenticated with check (decomledger_private.has_role(workspace_id, array[''owner'',''reviewer'']))',
      relation
    );
  end loop;
end
$$;

revoke all on public.obligation_register from anon, authenticated;
grant select on public.obligation_register to authenticated;
grant insert on public.obligation_evidence, public.obligation_reviews, public.well_events to authenticated;
create policy "Reviewers add evidence" on public.obligation_evidence for insert to authenticated
  with check (decomledger_private.has_role(workspace_id, array['owner','reviewer']) and created_by = (select auth.uid()));
create policy "Reviewers append reviews" on public.obligation_reviews for insert to authenticated
  with check (decomledger_private.has_role(workspace_id, array['owner','reviewer']) and author_id = (select auth.uid()));
create policy "Reviewers record well events" on public.well_events for insert to authenticated
  with check (decomledger_private.has_role(workspace_id, array['owner','reviewer']) and author_id = (select auth.uid()));

create function decomledger_private.commit_import(p_workspace uuid, p_filename text, p_rows jsonb)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  row_item jsonb;
  original jsonb;
  imported_count integer := 0;
  excluded_count integer := 0;
  receipt uuid;
begin
  if not decomledger_private.has_role(p_workspace, array['owner','reviewer']) then
    raise exception 'You do not have permission to import into this workspace.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then
    raise exception 'Provide the source rows as an array.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_rows) not between 1 and 200 then
    raise exception 'An import must contain between 1 and 200 rows.' using errcode = '22023';
  end if;
  if pg_column_size(p_rows) > 1000000 then
    raise exception 'This import exceeds 1 MB.' using errcode = '22023';
  end if;
  for row_item in select value from jsonb_array_elements(p_rows) loop
    original := row_item->'original';
    if jsonb_typeof(original) is distinct from 'object' then
      raise exception 'Keep the original values for each imported or excluded row.' using errcode = '22023';
    end if;
    if row_item->>'decision' = 'exclude' then
      if coalesce(length(btrim(row_item->>'reason')), 0) not between 1 and 1000 then
        raise exception 'Each excluded row requires a reason.' using errcode = '22023';
      end if;
      excluded_count := excluded_count + 1;
    elsif row_item->>'decision' = 'import' then
      if (upper(btrim(original->>'reference')) is distinct from btrim(row_item->>'reference')
          or btrim(original->>'asset') is distinct from btrim(row_item->>'asset')
          or btrim(original->>'partner') is distinct from btrim(row_item->>'partner')
          or btrim(original->>'fiscal_year') is distinct from row_item->>'fiscal_year'
          or upper(btrim(original->>'currency')) is distinct from upper(btrim(row_item->>'currency'))
          or btrim(original->>'approved_amount') is distinct from row_item->>'approved_amount'
          or nullif(btrim(original->>'paid_amount'),'') is distinct from nullif(row_item->>'paid_amount','')
          or nullif(btrim(original->>'offset_amount'),'') is distinct from nullif(row_item->>'offset_amount',''))
          and coalesce(length(btrim(row_item->>'correction')), 0) not between 1 and 1000 then
        raise exception 'Changed rows require a correction reason or source reference.' using errcode = '22023';
      end if;
      insert into public.obligations (
        workspace_id, reference, asset, partner, fiscal_year, currency, approved_amount, paid_amount, offset_amount
      ) values (
        p_workspace, btrim(row_item->>'reference'), btrim(row_item->>'asset'), btrim(row_item->>'partner'),
        (row_item->>'fiscal_year')::integer, upper(btrim(row_item->>'currency')),
        (row_item->>'approved_amount')::numeric,
        nullif(row_item->>'paid_amount','')::numeric,
        nullif(row_item->>'offset_amount','')::numeric
      );
      imported_count := imported_count + 1;
    else
      raise exception 'Resolve each row before confirming the import.' using errcode = '22023';
    end if;
  end loop;
  insert into public.import_receipts (workspace_id, actor_id, filename, imported, excluded, source_rows)
    values (p_workspace, auth.uid(), p_filename, imported_count, excluded_count, p_rows)
    returning id into receipt;
  return receipt;
end;
$$;
revoke execute on function decomledger_private.commit_import(uuid,text,jsonb) from public, anon;
grant execute on function decomledger_private.commit_import(uuid,text,jsonb) to authenticated;
create function public.commit_obligation_import(p_workspace uuid, p_filename text, p_rows jsonb)
returns uuid language sql security invoker set search_path = ''
as $$ select decomledger_private.commit_import(p_workspace,p_filename,p_rows); $$;
revoke execute on function public.commit_obligation_import(uuid,text,jsonb) from public, anon;
grant execute on function public.commit_obligation_import(uuid,text,jsonb) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'decomledger-evidence', 'decomledger-evidence', false, 10485760,
  array['application/pdf','text/csv','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/png','image/jpeg']
);

create policy "Workspace members read evidence files" on storage.objects for select to authenticated
  using (bucket_id = 'decomledger-evidence' and exists (
    select 1 from public.workspace_members m
    where m.user_id = (select auth.uid()) and m.workspace_id::text = (storage.foldername(name))[1]
  ));
create policy "Reviewers upload their evidence files" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'decomledger-evidence' and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.workspace_members m where m.user_id = (select auth.uid())
        and m.role in ('owner','reviewer') and m.workspace_id::text = (storage.foldername(name))[1]
    )
  );
create policy "Uploaders remove unlinked evidence files" on storage.objects for delete to authenticated
  using (
    bucket_id = 'decomledger-evidence' and (storage.foldername(name))[2] = (select auth.uid())::text
    and not exists (select 1 from public.obligation_evidence e where e.object_path = name)
  );

grant update (reference, asset, partner, fiscal_year, currency, approved_amount, paid_amount, offset_amount) on public.obligations to authenticated;
create policy "Reviewers edit obligations" on public.obligations for update to authenticated
  using (decomledger_private.has_role(workspace_id, array['owner','reviewer']))
  with check (decomledger_private.has_role(workspace_id, array['owner','reviewer']));

create table public.obligation_changes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  obligation_id uuid not null,
  author_id uuid references auth.users (id),
  before_record jsonb not null,
  after_record jsonb not null,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, obligation_id) references public.obligations (workspace_id, id) on delete cascade
);
alter table public.obligation_changes enable row level security;
revoke all on public.obligation_changes from anon, authenticated;
grant select on public.obligation_changes to authenticated;
create policy "Workspace members read changes" on public.obligation_changes for select to authenticated
  using (decomledger_private.has_role(workspace_id, array['owner','reviewer','viewer']));
create index obligation_changes_lookup_idx on public.obligation_changes (workspace_id, obligation_id, created_at desc);

create function decomledger_private.record_obligation_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new is distinct from old then
    insert into public.obligation_changes (workspace_id, obligation_id, author_id, before_record, after_record)
      values (new.workspace_id, new.id, auth.uid(), to_jsonb(old), to_jsonb(new));
  end if;
  return new;
end;
$$;
revoke execute on function decomledger_private.record_obligation_change() from public;
create trigger capture_obligation_edit after update on public.obligations
  for each row execute function decomledger_private.record_obligation_change();

create view public.funding_totals with (security_invoker = true) as
select workspace_id, fiscal_year, currency, count(*) as obligation_count,
  count(outstanding) as complete_count, sum(approved_amount) as approved_total,
  sum(paid_amount) as recorded_paid, sum(outstanding) as known_outstanding,
  count(*) filter (where review_state <> 'Reviewed') as pending_review
from public.obligation_register
group by workspace_id, fiscal_year, currency;
revoke all on public.funding_totals from anon, authenticated;
grant select on public.funding_totals to authenticated;
