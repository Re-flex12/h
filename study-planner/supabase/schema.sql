-- Study Planner: accounts, Terms acceptance and plan sync.
-- Already applied to the "study-planner" Supabase project. Kept here so the
-- database can be rebuilt: SQL Editor > New query > paste > Run (new project).

-- 1. One profile per user, recording which Terms they accepted and when.
create table public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  terms_version     text not null check (char_length(terms_version) between 1 and 40),
  terms_accepted_at timestamptz not null default now(),
  created_at        timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

-- Creates the profile at sign-up, and refuses sign-ups without Terms acceptance.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'terms_version', '') = '' then
    raise exception 'Terms of Service must be accepted to create an account';
  end if;
  insert into public.profiles (id, terms_version)
  values (new.id, new.raw_user_meta_data ->> 'terms_version');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Records acceptance of updated Terms, stamped with the server's time.
create function public.handle_terms_updated() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles
     set terms_version = new.raw_user_meta_data ->> 'terms_version', terms_accepted_at = now()
   where id = new.id
     and coalesce(new.raw_user_meta_data ->> 'terms_version', '') not in ('', terms_version);
  return new;
end;
$$;
create trigger on_auth_user_updated after update of raw_user_meta_data on auth.users
  for each row execute function public.handle_terms_updated();

-- 2. One study plan per user, stored as the same document the app keeps locally.
create table public.plans (
  user_id   uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data      jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 1048576),
  revision  integer not null default 1,
  edited_at timestamptz not null
);
alter table public.plans enable row level security;
create policy "plans: read own" on public.plans
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "plans: insert own" on public.plans
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "plans: update own" on public.plans
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.plans from anon, authenticated;
grant select, insert, update on public.plans to authenticated;

-- Saves only if nobody else saved since `base_revision` (0 = no plan yet).
-- Returns the new revision, or null when the caller must fetch and merge first.
create function public.save_plan(plan jsonb, base_revision integer, edited timestamptz) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  result integer;
begin
  if base_revision = 0 then
    insert into public.plans (data, edited_at) values (plan, least(edited, now()))
    on conflict (user_id) do nothing
    returning revision into result;
  else
    update public.plans
       set data = plan, edited_at = least(edited, now()), revision = revision + 1
     where user_id = (select auth.uid()) and revision = base_revision
    returning revision into result;
  end if;
  return result;
end;
$$;

-- 3. Users can delete their own account. Their profile and plan go with it.
create function public.delete_user() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- 4. Only signed-in users may call the two functions above; triggers can't be called at all.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_terms_updated() from public, anon, authenticated;
revoke execute on function public.save_plan(jsonb, integer, timestamptz) from public, anon;
revoke execute on function public.delete_user() from public, anon;
grant execute on function public.save_plan(jsonb, integer, timestamptz) to authenticated;
grant execute on function public.delete_user() to authenticated;
