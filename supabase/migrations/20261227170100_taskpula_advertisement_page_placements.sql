begin;
alter table public.advertisements add column if not exists placement_keys text[] not null default array['home']::text[];
alter table public.advertisements drop constraint if exists advertisements_placement_keys_check;
alter table public.advertisements add constraint advertisements_placement_keys_check check (
  cardinality(placement_keys) between 1 and 11 and placement_keys <@ array[
    'home','circle','tasks','skillup','activity','wallet','profile','research','campaigns','growth','business'
  ]::text[]
);
grant select (placement_keys) on table public.advertisements to anon, authenticated;
commit;
