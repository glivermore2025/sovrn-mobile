-- Applied to Supabase project lxyozudlxyclpelnavkn on 2026-12-04.
-- Records the market scenario shown for privacy-elasticity research. The mobile
-- client only reads the immutable snapshot embedded in each active survey.

create table public.privacy_market_offers (
  id uuid primary key default gen_random_uuid(),
  module_key text not null check (
    module_key in ('connectivity', 'device_health', 'location_coarse', 'activity_rhythm', 'demographics')
  ),
  offer_cents integer not null check (offer_cents >= 0),
  currency text not null default 'USD' check (currency = 'USD'),
  cadence text not null default 'monthly' check (cadence in ('monthly', 'one_time')),
  demand_index numeric(8, 3),
  terms_version text not null default 'privacy-market-v1',
  is_active boolean not null default true,
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  created_at timestamptz not null default now(),
  constraint privacy_market_offers_valid_window check (
    valid_until is null or valid_until > valid_from
  )
);

alter table public.privacy_market_offers enable row level security;
revoke all on table public.privacy_market_offers from anon, authenticated;

alter table public.micro_surveys
  add column market_offer_id uuid references public.privacy_market_offers(id) on delete set null;

create index micro_surveys_market_offer_id_idx
  on public.micro_surveys (market_offer_id)
  where market_offer_id is not null;

insert into public.privacy_market_offers (
  module_key, offer_cents, cadence, demand_index, terms_version
)
values ('activity_rhythm', 150, 'monthly', 1.000, 'privacy-market-v1');

with active_offer as (
  select id
  from public.privacy_market_offers
  where module_key = 'activity_rhythm'
    and offer_cents = 150
    and cadence = 'monthly'
    and is_active = true
  order by created_at desc
  limit 1
)
insert into public.micro_surveys (
  title, description, question_json, reward_cents, is_active, market_offer_id
)
select
  seed.title,
  seed.description,
  seed.question_json,
  5,
  true,
  active_offer.id
from active_offer
cross join (
  values
    (
      'Usage rhythm market check',
      'Help us understand what aggregated phone-usage rhythm is worth to you. Sovrn does not collect app names.',
      jsonb_build_object(
        'research_key', 'activity_rhythm_offer_150',
        'survey_kind', 'privacy_elasticity',
        'prompt', 'If the current illustrative market offer were $1.50 per month for aggregate phone-usage rhythm, would you choose to share it?',
        'options', jsonb_build_array('Yes, I would share it', 'Maybe, depending on controls', 'No, I would not share it'),
        'market_offer', jsonb_build_object(
          'module_key', 'activity_rhythm', 'module_label', 'Aggregate phone-usage rhythm',
          'offer_cents', 150, 'currency', 'USD', 'cadence', 'monthly',
          'terms_version', 'privacy-market-v1', 'is_guaranteed', false,
          'disclaimer', 'This is an illustrative market offer, not a guaranteed recurring payout. Future offers can change with buyer demand and available supply. Completing this survey does not change your collection or sharing settings.'
        )
      )
    ),
    (
      'Your minimum offer',
      'Price range research for aggregate usage rhythm. This does not change your Sovrn settings.',
      jsonb_build_object(
        'research_key', 'activity_rhythm_minimum_offer', 'survey_kind', 'privacy_elasticity',
        'prompt', 'What monthly offer would you need before considering aggregate phone-usage rhythm sharing with no app names or browsing history?',
        'options', jsonb_build_array('Less than $1 per month', '$1 to $2.49 per month', '$2.50 to $4.99 per month', '$5 to $9.99 per month', '$10 or more per month', 'I would not share at any price'),
        'market_offer', jsonb_build_object(
          'module_key', 'activity_rhythm', 'module_label', 'Aggregate phone-usage rhythm',
          'market_test', true, 'is_guaranteed', false,
          'disclaimer', 'This is price research, not an offer. Completing this survey does not change your collection or sharing settings.'
        )
      )
    ),
    (
      'Control versus value',
      'Tell us which exchange feels fair before Sovrn introduces future market offers.',
      jsonb_build_object(
        'research_key', 'activity_rhythm_control_tradeoff', 'survey_kind', 'privacy_elasticity',
        'prompt', 'Which approach would make aggregate usage-rhythm sharing feel most worthwhile to you?',
        'options', jsonb_build_array('Lower value with stronger controls and easy revocation', 'Balanced value and controls', 'Higher value with broader buyer access', 'I would prefer not to share'),
        'market_offer', jsonb_build_object(
          'module_key', 'activity_rhythm', 'module_label', 'Aggregate phone-usage rhythm',
          'market_test', true, 'is_guaranteed', false,
          'disclaimer', 'This is preference research. Your choices do not change your collection or sharing settings.'
        )
      )
    ),
    (
      'What builds confidence',
      'Help us decide which safeguards should be part of future data-market offers.',
      jsonb_build_object(
        'research_key', 'activity_rhythm_trust_driver', 'survey_kind', 'privacy_elasticity',
        'prompt', 'Which safeguard would most increase your confidence in sharing aggregate phone-usage rhythm?',
        'options', jsonb_build_array('Clear explanation of every field collected', 'Ability to stop sharing at any time', 'Minimum contributor thresholds before sale', 'Independent privacy review', 'None of these would be enough'),
        'market_offer', jsonb_build_object(
          'module_key', 'activity_rhythm', 'module_label', 'Aggregate phone-usage rhythm',
          'market_test', true, 'is_guaranteed', false,
          'disclaimer', 'This is preference research. Sovrn does not collect app names, browsing history, notification content, calls, or messages.'
        )
      )
    )
) as seed(title, description, question_json);
