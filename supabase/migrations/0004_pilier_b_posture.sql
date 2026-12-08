-- =====================================================================
-- Pilier B : étude posturale et boîte à outils physique
-- Une séance = une étude d'un vélo (photos à 6 h et 3 h, points placés,
-- angles calculés, recommandations en mm, inclinaison de selle mesurée).
-- Les photos restent sur le téléphone en V1 : photo_url est prévu pour le
-- stockage (Supabase Storage / R2) quand le RGPD sur les photos du corps sera tranché.
-- =====================================================================

create table bike_fit_session (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users(id) on delete cascade,
  bike_id                  uuid not null references bike(id) on delete cascade,
  statut                   text not null default 'brouillon' check (statut in ('brouillon', 'termine')),
  crank_mm                 numeric(4,1) not null default 170 check (crank_mm between 100 and 200),
  -- points placés, en pixels de l'image : { p6h: {w, h, points}, p3h: {...} }
  points_json              jsonb not null default '{}'::jsonb,
  angles_detectes_json     jsonb,
  recommandations_mm_json  jsonb,
  inclinaison_selle_deg    numeric(4,1),
  photo_url                text,
  engine_version           text,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
create index on bike_fit_session(user_id);
create index on bike_fit_session(bike_id);

alter table bike_fit_session enable row level security;

-- Le vélo doit appartenir au même utilisateur : on vérifie les deux.
create policy own_fit_session on bike_fit_session for all
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from bike b where b.id = bike_id and b.user_id = (select auth.uid()))
  );
