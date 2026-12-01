// Génère seed.sql (référentiel + Marin Nicasio 2 2025 + catalogue d'exemple) à partir des JSON.
import { loadRef, loadCatalogue, loadCatalogueExpert } from '../engine/load.js';
import { readFileSync } from 'node:fs';

const ref = loadRef();
const cat = loadCatalogue();
const bike = JSON.parse(readFileSync(new URL('../engine/data/marin-nicasio-2-2025.json', import.meta.url), 'utf8'));
const q = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const j = (v) => `${q(JSON.stringify(v))}::jsonb`;
const L = [];
L.push('-- Généré par scripts/build-seed.js — ne pas éditer à la main (référentiel, Nicasio 2, catalogue fictif, pièces de la fiche expert)', 'begin;');
for (const [code, label] of Object.entries(ref.families)) L.push(`insert into standard_family values (${q(code)}, ${q(label)});`);
for (const s of ref.standards) L.push(`insert into standard values (${q(s.code)}, ${q(s.family)}, ${q(s.label_fr)}, ${j(s.meta ?? {})});`);
for (const a of ref.adaptations) L.push(`insert into standard_adaptation values (${q(a.from)}, ${q(a.to)}, ${q(a.kind)}, ${q(a.part_hint)}, ${a.extra_cost_eur ?? 'null'});`);
for (const k of ref.interface_keys) L.push(`insert into interface_key values (${q(k.key)}, ${q(k.value_type)}, ${q(k.family ?? null)}, ${q(k.unit ?? null)}, ${q(k.label_fr)});`);

L.push(`insert into brand (name) values (${q(bike.brand)});`);
L.push(`insert into bike_model (brand_id, name, model_year, category, frame_material, source_url, verified_at)
  select id, ${q(bike.name)}, ${bike.model_year}, ${q(bike.category)}, ${q(bike.frame_material)}, ${q(bike.source_url)}, date '2026-12-01' from brand where name = ${q(bike.brand)};`);
const model = `(select m.id from bike_model m join brand b on b.id = m.brand_id where b.name = ${q(bike.brand)} and m.name = ${q(bike.name)} and m.model_year = ${bike.model_year})`;
for (const [k, v] of Object.entries(bike.interfaces)) {
  if (v.value == null) continue; // les inconnus ne sont pas stockés : absence = inconnu
  L.push(`insert into bike_model_interface (bike_model_id, key, value, provenance, note) values (${model}, ${q(k)}, ${j(v.value)}, ${q(v.provenance)}, ${q(v.note ?? null)});`);
}
for (const c of bike.components) {
  const ifs = Object.fromEntries(Object.entries(c.interfaces).filter(([, v]) => v.value != null).map(([k, v]) => [k, v.value]));
  L.push(`insert into bike_model_component (bike_model_id, slot, label, weight_g, interfaces) values (${model}, ${q(c.slot)}, ${q(c.label)}, ${c.weight_g ?? 'null'}, ${j(ifs)});`);
}
for (const m of cat.merchants) L.push(`insert into merchant (name, network) values (${q(m.name)}, ${q(m.network)});`);
for (const p of cat.products) {
  L.push(`insert into product (brand, name, category, weight_g, interfaces, gains, source) values (${q(p.brand)}, ${q(p.name)}, ${q(p.category)}, ${p.weight_g ?? 'null'}, ${j(p.interfaces)}, ${j(p.gains ?? {})}, 'exemple');`);
  for (const o of p.offers) {
    const mName = cat.merchants.find((m) => m.id === o.merchant).name;
    L.push(`insert into upgrade_offer (product_id, merchant_id, price_eur, promo_price_eur, affiliate_url)
  select p.id, m.id, ${o.price_eur}, ${o.promo_price_eur ?? 'null'}, ${q(o.url)} from product p, merchant m where p.name = ${q(p.name)} and m.name = ${q(mName)};`);
  }
}
for (const p of loadCatalogueExpert().products) {
  L.push(`insert into product (brand, name, category, interfaces, source) values (${q(p.brand)}, ${q(p.name)}, ${q(p.category)}, ${j(p.interfaces)}, 'fiche_expert');`);
}
L.push('commit;');
console.log(L.join('\n'));
