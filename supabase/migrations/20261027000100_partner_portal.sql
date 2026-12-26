begin;

-- Partner standing (tier + Green Rating) and merchant-editable store profile fields.
alter table public.merchant_partners
  add column if not exists tier text not null default 'green',
  add column if not exists tier_override text,
  add column if not exists green_rating numeric(2,1),
  add column if not exists logo_url text not null default '',
  add column if not exists cover_url text not null default '',
  add column if not exists website_url text not null default '',
  add column if not exists hours jsonb not null default '{}'::jsonb,
  add column if not exists standing_updated_at timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.merchant_partners'::regclass and conname = 'merchant_partners_tier_check') then
    alter table public.merchant_partners add constraint merchant_partners_tier_check
      check (tier in ('green', 'silver', 'gold', 'champion'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.merchant_partners'::regclass and conname = 'merchant_partners_tier_override_check') then
    alter table public.merchant_partners add constraint merchant_partners_tier_override_check
      check (tier_override is null or tier_override in ('green', 'silver', 'gold', 'champion'));
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.merchant_partners'::regclass and conname = 'merchant_partners_green_rating_check') then
    alter table public.merchant_partners add constraint merchant_partners_green_rating_check
      check (green_rating is null or (green_rating >= 0 and green_rating <= 5));
  end if;
end $$;

-- Offer approval workflow. Existing + admin-created offers default to 'approved' so
-- current behaviour is unchanged; merchant self-serve offers are inserted as 'pending'.
alter table public.merchant_offers
  add column if not exists approval_status text not null default 'approved',
  add column if not exists created_by text not null default 'admin';

do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.merchant_offers'::regclass and conname = 'merchant_offers_approval_status_check') then
    alter table public.merchant_offers add constraint merchant_offers_approval_status_check
      check (approval_status in ('draft', 'pending', 'approved', 'rejected'));
  end if;
end $$;

-- Offer impression events — powers Offer Views and Unique Visitors on the partner dashboard.
create table if not exists public.offer_impressions (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchant_partners(id) on delete cascade,
  offer_id uuid not null references public.merchant_offers(id) on delete cascade,
  family_id uuid references public.families(id) on delete set null,
  source text not null default 'green_pass' check (source in ('green_pass', 'community', 'direct')),
  created_at timestamptz not null default now()
);

alter table public.offer_impressions enable row level security;

create index if not exists offer_impressions_merchant_created_idx on public.offer_impressions (merchant_id, created_at desc);
create index if not exists offer_impressions_offer_created_idx on public.offer_impressions (offer_id, created_at desc);
create index if not exists offer_impressions_family_idx on public.offer_impressions (family_id) where family_id is not null;
create index if not exists merchant_offers_approval_idx on public.merchant_offers (merchant_id, approval_status);

-- Recompute a partner's standing (tier + green_rating) from behaviour. tier_override wins when set.
create or replace function public.recompute_merchant_standing(p_merchant_id uuid)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  issued_count integer;
  redeemed_count integer;
  unique_families integer;
  repeat_families integer;
  active_offers integer;
  redemption_rate numeric;
  repeat_rate numeric;
  rating numeric(2,1);
  computed_tier text;
begin
  select count(*) filter (where status in ('issued', 'redeemed')),
         count(*) filter (where status = 'redeemed')
    into issued_count, redeemed_count
    from public.green_pass_redemptions
   where merchant_id = p_merchant_id;

  select count(distinct family_id) into unique_families
    from public.green_pass_redemptions
   where merchant_id = p_merchant_id and status = 'redeemed';

  select count(*) into repeat_families from (
    select family_id
      from public.green_pass_redemptions
     where merchant_id = p_merchant_id and status = 'redeemed'
     group by family_id
    having count(*) >= 2
  ) r;

  select count(*) into active_offers
    from public.merchant_offers
   where merchant_id = p_merchant_id and is_active and approval_status = 'approved';

  redemption_rate := case when issued_count > 0 then redeemed_count::numeric / issued_count else 0 end;
  repeat_rate := case when unique_families > 0 then repeat_families::numeric / unique_families else 0 end;

  -- Rating 0..5: base 2.5, lifted by redemption rate, repeat loyalty and having live offers.
  rating := round(least(5, 2.5 + redemption_rate * 1.5 + repeat_rate * 1.0 + least(active_offers, 3) * 0.1)::numeric, 1);

  computed_tier := case
    when redeemed_count >= 200 and repeat_rate >= 0.30 then 'champion'
    when redeemed_count >= 75  and repeat_rate >= 0.20 then 'gold'
    when redeemed_count >= 20 then 'silver'
    else 'green'
  end;

  update public.merchant_partners
     set green_rating = rating,
         tier = coalesce(tier_override, computed_tier),
         standing_updated_at = now()
   where id = p_merchant_id;
end;
$$;
revoke all on function public.recompute_merchant_standing(uuid) from public;
grant execute on function public.recompute_merchant_standing(uuid) to service_role;

insert into public.schema_migrations(version) values ('20261027_partner_portal') on conflict (version) do nothing;
commit;
notify pgrst, 'reload schema';
