begin;
grant select (display_order, placement_keys) on table public.advertisements to anon, authenticated;
commit;
