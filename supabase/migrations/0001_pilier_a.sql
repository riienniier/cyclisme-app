-- =====================================================================
-- API CYCLISME — Pilier A : Profil cycliste & Garage intelligent
-- Modèle de données v0.1 (PostgreSQL 15+ / Supabase)
--
-- Principes :
--  1. Les standards techniques (axes, roue libre, montage disque...) sont des
--     CODES dans une table de référence, jamais du texte libre. Le moteur de
--     compatibilité ne compare que des codes et des nombres.
--  2. Une "fiche technique" = un ensemble d'INTERFACES typées (jsonb validé
--     contre la table interface_key). Même vocabulaire côté vélo et côté pièce.
--  3. Catalogue (modèles constructeur, par année) ≠ vélo de l'utilisateur.
--     Le vélo hérite de la fiche catalogue et peut la surcharger.
--  4. Chaque valeur a une provenance (constructeur, saisie, déduite) : une
--     valeur inconnue ne doit jamais produire "compatible".
-- HYPOTHÈSE : stack Supabase (auth.users). Hors Supabase, remplacer la FK.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. Référentiel des standards
-- ---------------------------------------------------------------------
create table standard_family (
  code        text primary key,           -- 'axle', 'freehub', 'rotor_mount'...
  label_fr    text not null
);

create table standard (
  code        text primary key,           -- 'TA_12x142', 'HG_8_11', 'CENTERLOCK'
  family      text not null references standard_family(code),
  label_fr    text not null,
  meta        jsonb not null default '{}' -- ex. {"diameter_mm":12,"width_mm":142}
);
create index on standard(family);

-- Équivalences / adaptations connues entre standards (ex. corps HG 11v route
-- accepte une cassette HG 10v VTT avec entretoise 1,85 mm).
create table standard_adaptation (
  from_code   text not null references standard(code),  -- ce que la pièce exige
  to_code     text not null references standard(code),  -- ce que le vélo/la pièce offre
  kind        text not null check (kind in ('natif','adaptateur','entretoise','conversion')),
  part_hint   text,                                      -- pièce à prévoir
  extra_cost_eur numeric(8,2),
  primary key (from_code, to_code)
);

-- Clés d'interface autorisées dans les fiches (vélo ET pièce)
create table interface_key (
  key         text primary key,           -- 'rear_axle', 'max_tire_mm_622'...
  value_type  text not null check (value_type in ('standard','number','standard_list','boolean')),
  family      text references standard_family(code),  -- si value_type standard*
  unit        text,
  label_fr    text not null
);

-- ---------------------------------------------------------------------
-- 2. Profil cycliste
-- ---------------------------------------------------------------------
create table rider_profile (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  display_name    text,
  height_cm       numeric(5,1) check (height_cm between 120 and 230),
  weight_kg       numeric(5,1) check (weight_kg between 30 and 200),
  inseam_cm       numeric(5,1) check (inseam_cm between 50 and 110),
  flexibility     text check (flexibility in ('faible','moyenne','bonne')),
  main_practice   text check (main_practice in ('route','gravel','vtt','velotaf')),
  goal            text check (goal in ('confort','endurance','performance')),
  level           text check (level in ('debutant','intermediaire','confirme','expert')),
  budget_upgrade_eur numeric(8,2),               -- filtre des recommandations
  skin_code       text not null default 'chalk_carbon',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. Catalogue vélos (constructeur)
-- ---------------------------------------------------------------------
create table brand (
  id    uuid primary key default gen_random_uuid(),
  name  text not null unique
);

create table bike_model (
  id          uuid primary key default gen_random_uuid(),
  brand_id    uuid not null references brand(id),
  name        text not null,                     -- 'Nicasio 2'
  model_year  int  not null check (model_year between 1980 and 2100),
  category    text not null check (category in ('route','gravel','vtt','velotaf','ville','cx','enduro','xc')),
  frame_material text,
  msrp_eur    numeric(8,2),
  source_url  text,                              -- fiche constructeur
  verified_at date,                              -- date de vérification humaine
  unique (brand_id, name, model_year)
);

-- Fiche technique catalogue : interfaces du vélo (cadre+fourche+montage d'origine)
create table bike_model_interface (
  bike_model_id uuid not null references bike_model(id) on delete cascade,
  key           text not null references interface_key(key),
  value         jsonb not null,                  -- "TA_12x142" | 45 | ["HG_8_11"]
  frame_size    text,                            -- null = toutes tailles
  size_key      text generated always as (coalesce(frame_size, '*')) stored,
  provenance    text not null check (provenance in ('constructeur','expert','deduit','communaute','inconnu')),
  note          text,
  primary key (bike_model_id, key, size_key)
);

-- Composants montés d'origine (sert au calcul de gain de poids et aux règles)
create table bike_model_component (
  id            uuid primary key default gen_random_uuid(),
  bike_model_id uuid not null references bike_model(id) on delete cascade,
  slot          text not null,                   -- 'wheelset','cassette','tire_front'...
  label         text not null,                   -- 'Shimano HG-5010 11-36T'
  product_id    uuid,                            -- lien vers product si connu
  weight_g      int,
  interfaces    jsonb not null default '{}'
);

-- ---------------------------------------------------------------------
-- 4. Garage utilisateur
-- ---------------------------------------------------------------------
create table bike (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  bike_model_id uuid references bike_model(id),  -- null = saisie manuelle
  nickname      text,
  frame_size    text,
  -- saisie manuelle si hors catalogue
  manual_brand  text,
  manual_model  text,
  manual_year   int,
  category      text,
  km_total      numeric(10,1) not null default 0,
  photo_url     text,
  is_primary    boolean not null default false,
  created_at    timestamptz not null default now(),
  check (bike_model_id is not null or manual_model is not null)
);
create index on bike(user_id);

-- Surcharges utilisateur de la fiche (vélo modifié, mesure réelle...)
create table bike_interface_override (
  bike_id     uuid not null references bike(id) on delete cascade,
  key         text not null references interface_key(key),
  value       jsonb not null,
  provenance  text not null default 'saisie' check (provenance in ('saisie','mesure','atelier')),
  updated_at  timestamptz not null default now(),
  primary key (bike_id, key)
);

-- Composants réellement montés (partagé avec le pilier C — usure)
create table bike_component (
  id                uuid primary key default gen_random_uuid(),
  bike_id           uuid not null references bike(id) on delete cascade,
  slot              text not null,
  label             text not null,
  product_id        uuid,
  weight_g          int,
  interfaces        jsonb not null default '{}',
  km_at_install     numeric(10,1) not null default 0,
  installed_on      date,
  removed_on        date,
  wear_pct          numeric(5,2)                  -- calculé par le pilier C
);
create index on bike_component(bike_id) where removed_on is null;

-- ---------------------------------------------------------------------
-- 5. Catalogue pièces & offres marchandes
-- ---------------------------------------------------------------------
create table product (
  id            uuid primary key default gen_random_uuid(),
  brand         text not null,
  name          text not null,
  category      text not null check (category in
                  ('wheelset','tire','cassette','rotor','seatpost','saddle','handlebar','stem','crankset','chain','pedals','brake_caliper','brake_pads','bottom_bracket','groupset')),
  weight_g      int,
  interfaces    jsonb not null,                  -- même vocabulaire que interface_key
  gains         jsonb not null default '{}',     -- {"rendement":"+","confort":"+"} — HYPOTHÈSE éditoriale
  ean           text,
  source        text not null default 'manuel',  -- 'manuel' | 'flux_awin' | ...
  verified_at   date
);
create index on product(category);
create index on product using gin (interfaces);

create table merchant (
  id      uuid primary key default gen_random_uuid(),
  name    text not null unique,
  network text                                   -- 'awin', 'direct'...
);

create table upgrade_offer (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references product(id),
  merchant_id   uuid not null references merchant(id),
  price_eur     numeric(8,2) not null,
  promo_price_eur numeric(8,2),
  affiliate_url text not null,
  valid_from    timestamptz,
  valid_to      timestamptz,
  in_stock      boolean not null default true,
  fetched_at    timestamptz not null default now(),
  check (promo_price_eur is null or promo_price_eur < price_eur)
);
create index on upgrade_offer(product_id);

-- ---------------------------------------------------------------------
-- 6. Résultats du moteur (cache + traçabilité de chaque verdict)
-- ---------------------------------------------------------------------
create table compatibility_result (
  bike_id       uuid not null references bike(id) on delete cascade,
  product_id    uuid not null references product(id) on delete cascade,
  verdict       text not null check (verdict in ('compatible','sous_conditions','incompatible','inconnu')),
  checks        jsonb not null,                  -- détail règle par règle (explicable)
  extra_parts   jsonb not null default '[]',     -- adaptateurs à prévoir
  weight_delta_g int,
  engine_version text not null,
  computed_at   timestamptz not null default now(),
  primary key (bike_id, product_id)
);

create table upgrade_alert (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  bike_id     uuid not null references bike(id) on delete cascade,
  offer_id    uuid not null references upgrade_offer(id) on delete cascade,
  message     text not null,
  sent_at     timestamptz,
  clicked_at  timestamptz,
  dismissed_at timestamptz,
  unique (bike_id, offer_id)
);

-- ---------------------------------------------------------------------
-- 7. Vue : fiche effective d'un vélo (catalogue + surcharges)
-- ---------------------------------------------------------------------
create view bike_effective_interface as
select b.id as bike_id, k.key,
       coalesce(o.value, ms.value, m.value) as value,
       case when o.key is not null then o.provenance
            else coalesce(ms.provenance, m.provenance) end as provenance
from bike b
cross join interface_key k
left join bike_interface_override o on o.bike_id = b.id and o.key = k.key
left join bike_model_interface ms on ms.bike_model_id = b.bike_model_id and ms.key = k.key and ms.frame_size = b.frame_size
left join bike_model_interface m  on m.bike_model_id  = b.bike_model_id and m.key  = k.key and m.frame_size is null
where coalesce(o.value, ms.value, m.value) is not null;

-- ---------------------------------------------------------------------
-- 8. Sécurité (Supabase RLS) : chacun ne voit que son profil et son garage.
--    Catalogues (bike_model, product, offres) : lecture publique.
-- ---------------------------------------------------------------------
alter table rider_profile enable row level security;
alter table bike enable row level security;
alter table bike_interface_override enable row level security;
alter table bike_component enable row level security;
alter table compatibility_result enable row level security;
alter table upgrade_alert enable row level security;

create policy own_profile on rider_profile for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_bike on bike for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_override on bike_interface_override for all
  using (exists (select 1 from bike b where b.id = bike_id and b.user_id = auth.uid()))
  with check (exists (select 1 from bike b where b.id = bike_id and b.user_id = auth.uid()));
create policy own_component on bike_component for all
  using (exists (select 1 from bike b where b.id = bike_id and b.user_id = auth.uid()))
  with check (exists (select 1 from bike b where b.id = bike_id and b.user_id = auth.uid()));
create policy own_compat on compatibility_result for select
  using (exists (select 1 from bike b where b.id = bike_id and b.user_id = auth.uid()));
create policy own_alert on upgrade_alert for select
  using (user_id = auth.uid());
