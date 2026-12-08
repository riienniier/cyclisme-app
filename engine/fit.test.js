// Tests du moteur d'étude posturale (pilier B). Lancer : node --test engine/*.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, angleAt, inclination, saddleHeightFromInseam, saddleTiltRange, symmetry, targets, tiltFromGravity, tiltStatus } from './fit.js';

const rad = (d) => (d * Math.PI) / 180;
const near = (a, b, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} (±${tol})`);

// Cycliste synthétique, vélo tourné vers la droite, 1 px = 1 mm (manivelle 170 px pour 170 mm).
// kneeDeg = angle intérieur au genou, backDeg = dos / horizontale, shoulderDeg = hanche-épaule-poignet.
function rider({ kneeDeg = 150, backDeg = 45, shoulderDeg = 88, elbowStraight = false } = {}) {
  const hanche = { x: 500, y: 300 };
  const genou = { x: hanche.x + 120, y: hanche.y + 400 }; // cuisse ~418 px
  // cheville : jambe de 420 px, angle au genou = kneeDeg
  const thigh = Math.atan2(hanche.y - genou.y, hanche.x - genou.x);
  const a = thigh - rad(kneeDeg);
  const cheville = { x: genou.x + 420 * Math.cos(a), y: genou.y + 420 * Math.sin(a) };
  const epaule = { x: hanche.x + 550 * Math.cos(rad(backDeg)), y: hanche.y - 550 * Math.sin(rad(backDeg)) };
  // poignet : bras de 600 px, angle hanche-épaule-poignet = shoulderDeg
  const toHip = Math.atan2(hanche.y - epaule.y, hanche.x - epaule.x);
  const w = toHip - rad(shoulderDeg);
  const poignet = { x: epaule.x + 600 * Math.cos(w), y: epaule.y + 600 * Math.sin(w) };
  const coude = elbowStraight
    ? { x: (epaule.x + poignet.x) / 2, y: (epaule.y + poignet.y) / 2 }
    : { x: (epaule.x + poignet.x) / 2 + 40, y: (epaule.y + poignet.y) / 2 + 40 };
  const axe_pedalier = { x: cheville.x, y: cheville.y - 200 };
  const axe_pedale = { x: axe_pedalier.x, y: axe_pedalier.y + 170 };
  return { epaule, coude, poignet, hanche, genou, cheville, axe_pedalier, axe_pedale };
}

test('angleAt et inclination', () => {
  near(angleAt({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }), 90, 1e-9);
  near(inclination({ x: 0, y: 0 }, { x: -10, y: 10 }), 45, 1e-9);
  assert.ok(Number.isNaN(angleAt({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 1 })));
});

test('position dans les plages : aucune modification proposée', () => {
  const r = analyze({ photos: { p6h: { points: rider() } }, crankMm: 170, rider: { goal: 'endurance' } });
  near(r.angles.genou.value, 150);
  near(r.angles.dos.value, 45);
  near(r.angles.epaule.value, 88);
  near(r.scaleMmPerPx, 1, 1e-9);
  for (const code of ['hauteur_selle', 'hauteur_cintre', 'potence']) {
    const reco = r.recommendations.find((x) => x.code === code);
    assert.equal(reco.action, 'ok', code);
  }
  assert.equal(r.recommendations.find((x) => x.code === 'cales').action, 'a_verifier');
  assert.equal(r.kops, null);
});

test('genou trop fléchi (135°) : monter la selle d’environ 30 mm', () => {
  const r = analyze({ photos: { p6h: { points: rider({ kneeDeg: 135 }) } }, crankMm: 170 });
  assert.equal(r.angles.genou.status, 'bas');
  const h = r.recommendations.find((x) => x.code === 'hauteur_selle');
  assert.equal(h.action, 'monter');
  // cuisse 418, jambe 420 : de 135° à 150°, distance hanche-cheville +~31 mm
  const T = Math.hypot(120, 400), L = 420;
  const d = (k) => Math.sqrt(T * T + L * L - 2 * T * L * Math.cos(rad(k)));
  near(h.deltaMm, d(150) - d(135), 1);
  assert.ok(r.warnings.some((w) => w.includes('étapes de 5 mm')));
});

test('genou trop tendu (165°) : descendre la selle', () => {
  const r = analyze({ photos: { p6h: { points: rider({ kneeDeg: 165 }) } } });
  const h = r.recommendations.find((x) => x.code === 'hauteur_selle');
  assert.equal(h.action, 'descendre');
  assert.ok(h.deltaMm < 0);
});

test('l’échelle vient de la manivelle : 2 px/mm divise les mm par 2', () => {
  const pts = rider({ kneeDeg: 135 });
  const r1 = analyze({ photos: { p6h: { points: pts } }, crankMm: 170 });
  const r2 = analyze({ photos: { p6h: { points: pts } }, crankMm: 85 });
  const h = (r) => r.recommendations.find((x) => x.code === 'hauteur_selle').deltaMm;
  near(h(r2), h(r1) / 2, 1);
});

test('dos trop bas pour un objectif confort : monter le cintre, par pas de 5 mm', () => {
  const r = analyze({ photos: { p6h: { points: rider({ backDeg: 38 }) } }, rider: { goal: 'confort' } });
  assert.equal(r.angles.dos.status, 'bas');
  const c = r.recommendations.find((x) => x.code === 'hauteur_cintre');
  assert.equal(c.action, 'monter');
  assert.equal(c.deltaMm % 5, 0);
  assert.ok(c.deltaMm > 0);
});

test('épaule trop ouverte : raccourcir la potence, par pas de 10 mm', () => {
  const r = analyze({ photos: { p6h: { points: rider({ shoulderDeg: 105 }) } } });
  const p = r.recommendations.find((x) => x.code === 'potence');
  assert.equal(p.action, 'raccourcir');
  assert.equal(Math.abs(p.deltaMm) % 10, 0);
});

test('bras tendus : avertissement coude', () => {
  const r = analyze({ photos: { p6h: { points: rider({ elbowStraight: true }) } } });
  assert.equal(r.angles.coude.status, 'haut');
  assert.ok(r.warnings.some((w) => w.includes('coudes')));
});

test('KOPS à 3 h : genou 25 mm en avant => reculer de 25 mm et descendre de ~7 mm', () => {
  const p3h = { axe_pedalier: { x: 600, y: 900 }, axe_pedale: { x: 770, y: 900 }, genou: { x: 795, y: 600 } };
  const r = analyze({ photos: { p6h: { points: rider() }, p3h: { points: p3h } }, crankMm: 170 });
  assert.equal(r.kops.offsetMm, 25);
  const rec = r.recommendations.find((x) => x.code === 'recul_selle');
  assert.equal(rec.action, 'reculer');
  assert.equal(rec.deltaMm, 25);
  const h = r.recommendations.find((x) => x.code === 'hauteur_selle');
  assert.equal(h.deltaMm, -7);
  assert.equal(h.action, 'descendre');
});

test('KOPS : le sens du vélo est déduit des mains (vélo tourné vers la gauche)', () => {
  const mirror = (pts) => Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, { x: 2000 - v.x, y: v.y }]));
  const p3h = { axe_pedalier: { x: 600, y: 900 }, axe_pedale: { x: 770, y: 900 }, genou: { x: 795, y: 600 } };
  const r = analyze({ photos: { p6h: { points: mirror(rider()) }, p3h: { points: mirror(p3h) } } });
  assert.equal(r.kops.offsetMm, 25);
});

test('photo incomplète ou manivelle mal placée', () => {
  const pts = rider();
  delete pts.coude;
  assert.equal(analyze({ photos: { p6h: { points: pts } } }).recommendations.length, 0);
  const tilted = rider();
  tilted.axe_pedale = { x: tilted.axe_pedalier.x + 120, y: tilted.axe_pedalier.y + 120 };
  assert.ok(analyze({ photos: { p6h: { points: tilted } } }).warnings.some((w) => w.includes('6 h')));
});

test('cibles selon le profil', () => {
  assert.deepEqual(targets({ goal: 'performance' }).dos, [35, 45]);
  assert.deepEqual(targets({ goal: 'confort', flexibility: 'faible', main_practice: 'velotaf' }).dos, [58, 70]);
  assert.deepEqual(targets().genou, [145, 155]);
});

test('hauteur de selle depuis l’entrejambe (LeMond / Hamley)', () => {
  const h = saddleHeightFromInseam(84, 172.5);
  assert.equal(h.lemond_mm, 742);
  assert.equal(h.hamley_mm, 743);
  assert.equal(saddleHeightFromInseam(null), null);
});

test('inclinomètre : angle depuis la gravité, plages et symétrie', () => {
  near(tiltFromGravity({ x: 0, y: 0, z: -1 }), 0, 1e-9);
  near(tiltFromGravity({ x: 0, y: Math.sin(rad(2)), z: -Math.cos(rad(2)) }), 2, 1e-6);
  near(tiltFromGravity({ x: Math.sin(rad(-1)), y: 0, z: Math.cos(rad(1)) }, 'roll'), -1, 1e-6);
  assert.deepEqual(saddleTiltRange('gravel'), [-2, 0]);
  assert.equal(tiltStatus(-1, [-2, 0]), 'ok');
  assert.equal(tiltStatus(-3, [-2, 0]), 'bas');
  assert.deepEqual(symmetry(12.4, 13.4), { diff: 1, status: 'ecart', higher: 'droite' });
  assert.equal(symmetry(5, 5.3).status, 'ok');
});

test('chaque recommandation renvoie vers une fiche de réglage outillée', async () => {
  const { readFileSync } = await import('node:fs');
  const { fiches } = JSON.parse(readFileSync(new URL('./data/fiches-reglage.json', import.meta.url), 'utf8'));
  const codes = new Set(fiches.map((f) => f.code));
  const r = analyze({ photos: { p6h: { points: rider() }, p3h: { points: { axe_pedalier: { x: 0, y: 0 }, axe_pedale: { x: 170, y: 0 }, genou: { x: 170, y: -300 } } } } });
  for (const reco of r.recommendations) assert.ok(codes.has(reco.code), reco.code);
  assert.ok(codes.has('inclinaison_selle'));
  for (const f of fiches) {
    assert.ok(f.outils.length && f.etapes.length && f.couples.length, f.code);
    for (const c of f.couples) assert.ok(c.nm_min > 0 && c.nm_max >= c.nm_min, `${f.code} ${c.piece}`);
  }
});

test('poste de pilotage : écart plafonné à 30 mm avec avertissement', () => {
  const r = analyze({ photos: { p6h: { points: rider({ shoulderDeg: 130, backDeg: 20 }) } }, rider: { goal: 'confort' } });
  for (const code of ['potence', 'hauteur_cintre']) assert.equal(Math.abs(r.recommendations.find((x) => x.code === code).deltaMm), 30, code);
  assert.ok(r.warnings.some((w) => w.startsWith('Potence')));
});
