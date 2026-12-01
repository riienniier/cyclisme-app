-- =====================================================================
-- 0002 — Sécurité : verrouille les tables catalogue et la vue d'interfaces.
--
-- Sans RLS, une table du schéma public est lisible ET modifiable par
-- n'importe qui avec la clé publique de l'app. Le catalogue doit être
-- lisible par tous, mais seulement écrit par nous (service role / migrations).
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array[
    'standard_family', 'standard', 'standard_adaptation', 'interface_key',
    'brand', 'bike_model', 'bike_model_interface', 'bike_model_component',
    'product', 'merchant', 'upgrade_offer'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy catalogue_lecture on %I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

-- La vue s'exécutait avec les droits de son propriétaire, donc sans RLS :
-- chacun aurait pu lire les vélos des autres. Elle applique désormais la RLS de l'appelant.
alter view bike_effective_interface set (security_invoker = true);

-- Politiques réécrites avec (select auth.uid()) : évalué une fois par requête
-- au lieu d'une fois par ligne (recommandation Supabase).
alter policy own_profile on rider_profile
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter policy own_bike on bike
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter policy own_override on bike_interface_override
  using (exists (select 1 from bike b where b.id = bike_id and b.user_id = (select auth.uid())))
  with check (exists (select 1 from bike b where b.id = bike_id and b.user_id = (select auth.uid())));
alter policy own_component on bike_component
  using (exists (select 1 from bike b where b.id = bike_id and b.user_id = (select auth.uid())))
  with check (exists (select 1 from bike b where b.id = bike_id and b.user_id = (select auth.uid())));
alter policy own_compat on compatibility_result
  using (exists (select 1 from bike b where b.id = bike_id and b.user_id = (select auth.uid())));
alter policy own_alert on upgrade_alert
  using (user_id = (select auth.uid()));

-- Index pour les politiques et jointures du garage.
create index if not exists upgrade_alert_user_idx on upgrade_alert(user_id);

-- updated_at du profil tenu à jour côté serveur (sert à la synchro « dernier écrit gagne »).
create or replace function set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger rider_profile_updated_at before update on rider_profile
  for each row execute function set_updated_at();
