// Tests du moteur sur la fiche Marin Nicasio 2 (2025/2026, fiche expert intégrée),
// le catalogue fictif (cas limites) et les pièces réelles de la fiche expert.
// Lancer : node --test engine/*.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, recommend, VERDICT_LABEL } from './compat.js';
import { loadRef, loadCatalogue, loadCatalogueExpert, loadNicasio } from './load.js';

const ref = loadRef();
const { products } = loadCatalogue();
const expert = loadCatalogueExpert().products;
const P = (id) => products.find((p) => p.id === id) ?? expert.find((p) => p.id === id);
const nicasio = loadNicasio();
const evalId = (id, bike = nicasio) => evaluate(bike, P(id), ref);
const verdict = (id, bike) => evalId(id, bike).verdict;

// ---- Catalogue fictif : cas limites --------------------------------------

test('roues carbone Center Lock : sous conditions, entretoise + alerte disques 6 trous', () => {
  const r = evalId('p01');
  assert.equal(r.verdict, 'sous_conditions');
  assert.ok(r.extraParts.some((e) => e.part.includes('1,85')));
  const w6 = r.checks.find((c) => c.rule === 'W6_fixation_disque');
  assert.match(w6.message, /^Attention : vos disques d'origine sont au standard 6 trous/);
  assert.match(w6.message, /2 disques Center Lock 160 mm \(ex\. Shimano RT-MT800\) ou 2 adaptateurs/);
});

test('règle bloquante 2 : roues à patins / QR et roues Boost exclues', () => {
  assert.equal(verdict('p02'), 'incompatible');
  const boost = evalId('p04');
  assert.equal(boost.verdict, 'incompatible');
  assert.equal(boost.checks.find((c) => c.rule === 'W4_axe_arriere').status, 'ko');
  assert.match(boost.checks.find((c) => c.rule === 'W5_roue_libre').message, /passage complet en 12 v/);
});

test('roues 650B : sous conditions, pneus ≤ 47 mm', () => {
  const r = evalId('p03');
  assert.equal(r.verdict, 'sous_conditions');
  assert.ok(r.extraParts.some((e) => e.part.includes('≤ 47 mm')));
});

test('roues alu 6 trous : compatibles directement (disques d\'origine 6 trous)', () => {
  assert.equal(verdict('p05'), 'compatible');
});

test('pneus : 45 mm compatible, 50 mm toléré sous conditions (sec, sans garde-boue)', () => {
  assert.equal(verdict('p06'), 'compatible');
  const r = evalId('p07');
  assert.equal(r.verdict, 'sous_conditions');
  assert.match(r.checks.find((c) => c.rule === 'T2_degagement').message, /terrain sec, sans garde-boue/);
});

test('cassettes : 11-34 ok, 11 v ko, 11-42 « compatible avec modifications » (vis B)', () => {
  assert.equal(verdict('p08'), 'compatible');
  assert.equal(verdict('p09'), 'incompatible');
  const r = evalId('p10');
  assert.equal(r.verdict, 'sous_conditions');
  assert.equal(VERDICT_LABEL[r.verdict], 'Compatible avec modifications');
  assert.match(r.checks.find((c) => c.rule === 'C3_derailleur').message, /vis B/);
});

test('disques : Center Lock ko sur moyeux 6 trous, 6 trous 180 mm ko (> 160)', () => {
  assert.equal(verdict('p11'), 'incompatible');
  assert.equal(verdict('p12'), 'incompatible');
});

test('règle bloquante 3 : tige 27,2 ok, 30,9 et 31,6 exclues', () => {
  assert.equal(verdict('p13'), 'compatible');
  assert.equal(verdict('p14'), 'incompatible');
  assert.equal(verdict('p17'), 'incompatible');
});

test('règle bloquante 1 : étrier Post Mount exclu', () => {
  assert.equal(verdict('p15'), 'incompatible');
});

test('règle bloquante 4 : boîtier press-fit exclu', () => {
  assert.equal(verdict('p16'), 'incompatible');
});

test('une donnée inconnue ne donne jamais « compatible »', () => {
  const blank = { label: 'Vélo vide', interfaces: {}, components: [] };
  for (const p of [...products, ...expert]) assert.notEqual(evaluate(blank, p, ref).verdict, 'compatible', p.id);
});

test('si l\'utilisateur passe en roues Center Lock, le disque Center Lock devient compatible', () => {
  const cl = loadNicasio({ componentOverrides: { wheelset: { rotor_mount: 'CENTERLOCK' } } });
  assert.equal(verdict('p11', cl), 'compatible');
  assert.equal(verdict('r23', cl), 'compatible');
});

// ---- Pièces réelles de la fiche expert ------------------------------------

test('fiche expert : roues carbone/alu toutes sous conditions (Center Lock + entretoise HG)', () => {
  for (const id of ['r01', 'r02', 'r03', 'r04', 'r05', 'r06', 'r07']) {
    const r = evalId(id);
    assert.equal(r.verdict, 'sous_conditions', id);
    assert.ok(r.checks.some((c) => c.rule === 'W6_fixation_disque' && c.message.startsWith('Attention')), id);
  }
});

test('fiche expert : Zipp 303 S signale la jante hookless', () => {
  const r = evalId('r01');
  assert.match(r.checks.find((c) => c.rule === 'W8_hookless').message, /hookless obligatoires \(28 mm minimum\)/);
});

test('fiche expert : pneus 38 à 45 mm tous compatibles', () => {
  for (const id of ['r10', 'r11', 'r12', 'r13', 'r14', 'r15', 'r16', 'r17']) assert.equal(verdict(id), 'compatible', id);
});

test('fiche expert : transmission, freinage et boîtier', () => {
  assert.equal(verdict('r20'), 'sous_conditions'); // 11-42 hors spec, vis B
  assert.equal(verdict('r21'), 'sous_conditions');
  assert.equal(verdict('r22'), 'compatible');     // chaîne 10 v
  assert.equal(verdict('r23'), 'incompatible');   // Center Lock sur moyeux 6 trous d'origine
  assert.equal(verdict('r24'), 'compatible');     // 6 trous 160
  assert.equal(verdict('r25'), 'compatible');
  assert.equal(verdict('r26'), 'compatible');
  for (const id of ['r27', 'r28', 'r29']) assert.equal(verdict(id), 'compatible', id);
  for (const id of ['r30', 'r31']) assert.equal(verdict(id), 'inconnu', id); // groupes complets pas encore couverts
});

test('fiche expert : poste de pilotage et assise compatibles', () => {
  for (const id of ['r40', 'r41', 'r42', 'r43', 'r44', 'r45', 'r46', 'r47', 'r48', 'r49', 'r50', 'r51'])
    assert.equal(verdict(id), 'compatible', id);
});

// ---- Recommandations -------------------------------------------------------

test('recommandations : seulement compatibles/sous conditions, triées par remise, message lisible', () => {
  const recos = recommend(nicasio, products, ref);
  assert.ok(recos.every((r) => ['compatible', 'sous_conditions'].includes(r.result.verdict)));
  assert.equal(recos[0].product.id, 'p13'); // -26 %
  const wheels = recos.find((r) => r.product.id === 'p01');
  assert.match(wheels.message, /Promo -25 % .* compatible avec modifications sur votre Marin Nicasio 2 \(axes 12x100 \/ 12x142 mm, freins Flat Mount/);
  assert.match(wheels.message, /Modifications à prévoir : Entretoise/);
  const post = recos.find((r) => r.product.id === 'p13');
  assert.match(post.message, /, compatible avec votre Marin Nicasio 2/);
});

test('budget : filtre prix + pièces à prévoir', () => {
  const recos = recommend(nicasio, products, ref, { budgetEur: 100 });
  assert.ok(recos.every((r) => r.price + r.extraCostEur <= 100));
  assert.ok(!recos.some((r) => r.product.id === 'p01'));
});
