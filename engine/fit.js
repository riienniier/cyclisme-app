// =====================================================================
// Moteur d'étude posturale — Pilier B (v0.1)
// Fonctions pures, sans dépendance, comme compat.js : utilisables dans l'app
// (hors ligne) comme côté serveur.
//
// V1 : les points anatomiques sont placés par le cycliste sur une photo de profil.
// La détection automatique (MediaPipe Pose) viendra remplir les mêmes points.
//
// Entrées :
//   photos.p6h = { points: { epaule, coude, poignet, hanche, genou, cheville, axe_pedalier, axe_pedale } }
//                (manivelle à 6 h, coordonnées en pixels de l'image, y vers le bas)
//   photos.p3h = { points: { genou, axe_pedale, axe_pedalier } }   (facultative, manivelle à 3 h)
//   crankMm    = longueur de manivelle : sert d'étalon pour passer des pixels aux millimètres
//   rider      = { goal, main_practice, flexibility, inseam_cm }
// Sortie : { angles, kops, recommendations, warnings, scaleMmPerPx }
//
// Méthodes (valeurs usuelles d'étude posturale statique, à affiner en atelier) :
//   - genou à 6 h : flexion 25-35° (méthode Holmes) => angle intérieur hanche-genou-cheville 145-155°
//   - dos : angle hanche→épaule par rapport à l'horizontale, selon objectif et pratique
//   - épaule : angle hanche-épaule-poignet 80-95°
//   - coude : 145-165° (bras légèrement fléchis, jamais verrouillés)
//   - KOPS à 3 h : genou à l'aplomb de l'axe de pédale (±10 mm), point de départ du recul
// =====================================================================

export const FIT_ENGINE_VERSION = '0.1.0';

export const POINTS_6H = ['epaule', 'coude', 'poignet', 'hanche', 'genou', 'cheville', 'axe_pedalier', 'axe_pedale'];
export const POINTS_3H = ['genou', 'axe_pedale', 'axe_pedalier'];

export const POINT_LABEL = {
  epaule: 'Épaule',
  coude: 'Coude',
  poignet: 'Poignet',
  hanche: 'Hanche',
  genou: 'Genou',
  cheville: 'Cheville',
  axe_pedalier: 'Axe du pédalier',
  axe_pedale: 'Axe de la pédale',
};

export const POINT_HINT = {
  epaule: 'Pointe osseuse de l’épaule (acromion).',
  coude: 'Centre de l’articulation du coude.',
  poignet: 'Centre du poignet, mains sur les cocottes.',
  hanche: 'Grand trochanter : la bosse osseuse sur le côté de la hanche.',
  genou: 'Centre de l’articulation, au niveau du condyle externe.',
  cheville: 'Malléole externe : la bosse sur le côté de la cheville.',
  axe_pedalier: 'Centre du boîtier de pédalier.',
  axe_pedale: 'Centre de l’axe de la pédale.',
};

// Effet du recul sur la hauteur : reculer la selle de 10 mm l'éloigne d'environ 3 mm
// du pédalier (tube de selle ~73°, cos 73° ≈ 0,29).
export const SETBACK_TO_HEIGHT = 0.29;

// Au-delà de 30 mm sur le poste de pilotage, un simple réglage ne suffit plus
// (taille de cadre, cintre, étude en atelier) : on plafonne et on le dit.
export const COCKPIT_MAX_MM = 30;

const DEG = 180 / Math.PI;
const clampCockpit = (v, warnings, what) => {
  if (Math.abs(v) <= COCKPIT_MAX_MM) return v;
  warnings.push(`${what} : l’écart calculé dépasse ${COCKPIT_MAX_MM} mm. Commence par ${COCKPIT_MAX_MM} mm et vérifie la taille du cadre ou fais une étude en atelier.`);
  return Math.sign(v) * COCKPIT_MAX_MM;
};
const round = (v, step = 1) => Math.round(v / step) * step;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const has = (pts, keys) => keys.every((k) => pts && pts[k] && Number.isFinite(pts[k].x) && Number.isFinite(pts[k].y));

// Angle en b formé par a-b-c, en degrés (0-180).
export function angleAt(a, b, c) {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const n = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
  if (!n) return NaN;
  const cos = Math.min(1, Math.max(-1, (v1.x * v2.x + v1.y * v2.y) / n));
  return Math.acos(cos) * DEG;
}

// Inclinaison du segment a→b par rapport à l'horizontale (0-90°), quel que soit le sens.
export function inclination(a, b) {
  return Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x)) * DEG;
}

// Plages cibles selon le profil.
export function targets(rider = {}) {
  const goal = rider.goal ?? 'endurance';
  const back = { performance: [35, 45], endurance: [40, 50], confort: [48, 60] }[goal] ?? [40, 50];
  let shift = 0;
  if (rider.main_practice === 'vtt' || rider.main_practice === 'velotaf') shift += 5;
  if (rider.flexibility === 'faible') shift += 5;
  if (rider.flexibility === 'bonne') shift -= 3;
  return {
    genou: goal === 'confort' ? [143, 153] : [145, 155],
    dos: [back[0] + shift, back[1] + shift],
    epaule: [80, 95],
    coude: [145, 165],
    kops_mm: [-10, 10],
  };
}

const status = (v, [lo, hi]) => (v < lo ? 'bas' : v > hi ? 'haut' : 'ok');
const mid = ([lo, hi]) => (lo + hi) / 2;

// Hauteur de selle de départ à partir de l'entrejambe (sans photo).
//   LeMond : axe du pédalier → dessus de selle = entrejambe × 0,883
//   Hamley : axe de pédale (manivelle dans l'axe du tube) → dessus de selle = entrejambe × 1,09
export function saddleHeightFromInseam(inseamCm, crankMm = 170) {
  if (!Number.isFinite(inseamCm) || inseamCm <= 0) return null;
  const lemond = round(inseamCm * 10 * 0.883);
  const hamley = round(inseamCm * 10 * 1.09 - crankMm);
  return { lemond_mm: lemond, hamley_mm: hamley, min_mm: Math.min(lemond, hamley), max_mm: Math.max(lemond, hamley) };
}

// Plage d'inclinaison de selle (degrés, négatif = bec vers le bas) selon la pratique.
export function saddleTiltRange(practice) {
  return { route: [-1.5, 0], gravel: [-2, 0], vtt: [-3, 0], velotaf: [-1, 1] }[practice] ?? [-2, 0];
}

export function tiltStatus(deg, range) {
  if (!Number.isFinite(deg)) return 'inconnu';
  return status(deg, range);
}

// ---- Capteurs --------------------------------------------------------
// Angle (degrés) à partir de la gravité mesurée par l'accéléromètre, téléphone posé à plat.
//   pitch : bascule le long de la grande longueur du téléphone (inclinomètre de selle)
//   roll  : bascule sur la largeur (niveau de cintre)
export function tiltFromGravity({ x, y, z }, axis = 'pitch') {
  if (![x, y, z].every(Number.isFinite)) return NaN;
  return axis === 'pitch' ? Math.atan2(y, Math.hypot(x, z)) * DEG : Math.atan2(x, Math.hypot(y, z)) * DEG;
}

// Filtre passe-bas simple pour lisser l'affichage.
export function smooth(prev, next, alpha = 0.2) {
  if (!Number.isFinite(prev)) return next;
  return prev + alpha * (next - prev);
}

// Écart gauche/droite (cocottes, cintre). Tolérance 0,5° par défaut.
export function symmetry(left, right, tolerance = 0.5) {
  if (!Number.isFinite(left) || !Number.isFinite(right)) return null;
  const diff = Math.abs(left - right);
  return { diff: Math.round(diff * 10) / 10, status: diff <= tolerance ? 'ok' : 'ecart', higher: left > right ? 'gauche' : right > left ? 'droite' : null };
}

// ---- Analyse photo -----------------------------------------------------
export function analyze({ photos = {}, crankMm = 170, rider = {} } = {}) {
  const t = targets(rider);
  const warnings = [];
  const angles = {};
  const recommendations = [];
  const p = photos.p6h?.points;
  if (!has(p, POINTS_6H)) {
    return { angles, kops: null, recommendations, warnings: ['Place tous les points de la photo à 6 h pour lancer le calcul.'], scaleMmPerPx: null, targets: t };
  }

  const crankPx = dist(p.axe_pedalier, p.axe_pedale);
  const scale = crankPx > 0 ? crankMm / crankPx : null;
  const fromVertical = 90 - inclination(p.axe_pedalier, p.axe_pedale);
  if (fromVertical > 15) warnings.push(`La manivelle est à ${Math.round(fromVertical)}° de la verticale : reprends la photo manivelle à 6 h pour un calcul fiable.`);

  const genou = angleAt(p.hanche, p.genou, p.cheville);
  const dos = inclination(p.hanche, p.epaule);
  const epaule = angleAt(p.hanche, p.epaule, p.poignet);
  const coude = angleAt(p.epaule, p.coude, p.poignet);
  for (const [k, v] of Object.entries({ genou, dos, epaule, coude })) {
    angles[k] = { value: Math.round(v * 10) / 10, range: t[k], status: status(v, t[k]) };
  }

  // Sens du vélo : l'avant est du côté des mains.
  const front = Math.sign(p.poignet.x - p.hanche.x) || 1;

  // 1. Hauteur de selle : on garde cuisse et jambe, on vise le milieu de la plage du genou.
  let heightMm = 0;
  if (angles.genou.status !== 'ok') {
    const T = dist(p.hanche, p.genou);
    const L = dist(p.genou, p.cheville);
    const target = mid(t.genou) / DEG;
    const now = genou / DEG;
    const dPx = Math.sqrt(T * T + L * L - 2 * T * L * Math.cos(target)) - Math.sqrt(T * T + L * L - 2 * T * L * Math.cos(now));
    heightMm = dPx * scale;
  }

  // 2. Recul de selle (KOPS) : photo à 3 h.
  let kops = null;
  let setbackMm = 0; // positif = reculer la selle
  const q = photos.p3h?.points;
  if (has(q, POINTS_3H)) {
    const s3 = crankMm / dist(q.axe_pedalier, q.axe_pedale);
    const offset = (q.genou.x - q.axe_pedale.x) * front * s3; // positif = genou en avant de la pédale
    const level = inclination(q.axe_pedalier, q.axe_pedale);
    if (level > 15) warnings.push(`La manivelle est à ${Math.round(level)}° de l’horizontale sur la photo à 3 h : le recul est approximatif.`);
    kops = { offsetMm: round(offset), range: t.kops_mm, status: status(offset, t.kops_mm) };
    if (kops.status !== 'ok') setbackMm = offset - mid(t.kops_mm);
  }

  // Reculer la selle l'éloigne du pédalier : on compense sur la hauteur.
  const heightFinal = heightMm - setbackMm * SETBACK_TO_HEIGHT;
  const hRounded = round(heightFinal);
  recommendations.push({
    code: 'hauteur_selle',
    label: 'Hauteur de selle',
    deltaMm: Math.abs(hRounded) < 3 ? 0 : hRounded,
    action: Math.abs(hRounded) < 3 ? 'ok' : hRounded > 0 ? 'monter' : 'descendre',
    why: angles.genou.status === 'ok'
      ? `Genou à ${angles.genou.value}° à 6 h, dans la plage ${t.genou[0]}-${t.genou[1]}°.`
      : `Genou à ${angles.genou.value}° à 6 h, la plage visée est ${t.genou[0]}-${t.genou[1]}°.`,
    compensation: setbackMm ? round(-setbackMm * SETBACK_TO_HEIGHT) : 0,
  });
  if (Math.abs(hRounded) > 10) warnings.push('Change la hauteur de selle par étapes de 5 mm maximum, avec quelques sorties entre deux.');

  if (kops) {
    const r = round(setbackMm);
    recommendations.push({
      code: 'recul_selle',
      label: 'Recul de selle',
      deltaMm: Math.abs(r) < 3 ? 0 : r,
      action: Math.abs(r) < 3 ? 'ok' : r > 0 ? 'reculer' : 'avancer',
      why: `Genou ${Math.abs(kops.offsetMm)} mm ${kops.offsetMm >= 0 ? 'en avant' : 'en arrière'} de l’axe de pédale à 3 h (visé : ${t.kops_mm[0]} à +${t.kops_mm[1]} mm).`,
    });
  }

  // 3. Hauteur du cintre : on corrige l'angle du dos.
  {
    let d = 0;
    if (angles.dos.status !== 'ok') {
      const torsoMm = dist(p.hanche, p.epaule) * scale;
      d = torsoMm * (Math.sin(mid(t.dos) / DEG) - Math.sin(dos / DEG));
    }
    const r = clampCockpit(round(d, 5), warnings, 'Hauteur du cintre');
    recommendations.push({
      code: 'hauteur_cintre',
      label: 'Hauteur du cintre',
      deltaMm: r,
      action: r === 0 ? 'ok' : r > 0 ? 'monter' : 'descendre',
      why: `Dos à ${angles.dos.value}° de l’horizontale, plage visée ${t.dos[0]}-${t.dos[1]}° pour ton objectif.`,
      note: r ? 'Par entretoises de 5 mm sous la potence, ou potence plus relevée.' : undefined,
    });
  }

  // 4. Longueur de potence : on corrige l'angle de l'épaule.
  {
    let d = 0;
    if (angles.epaule.status !== 'ok') {
      const armMm = dist(p.epaule, p.poignet) * scale;
      d = armMm * ((mid(t.epaule) - epaule) / DEG); // longueur d'arc ≈ déplacement des mains
    }
    const r = clampCockpit(round(d, 10), warnings, 'Potence');
    recommendations.push({
      code: 'potence',
      label: 'Longueur de potence',
      deltaMm: r,
      action: r === 0 ? 'ok' : r > 0 ? 'allonger' : 'raccourcir',
      why: `Épaule à ${angles.epaule.value}°, plage visée ${t.epaule[0]}-${t.epaule[1]}°.`
        + (angles.coude.status === 'haut' ? ' Bras presque tendus : allonger la portée n’est pas conseillé.' : ''),
    });
  }

  // 5. Cales : non mesurables sur une photo de profil.
  recommendations.push({
    code: 'cales',
    label: 'Position des cales',
    deltaMm: null,
    action: 'a_verifier',
    why: 'Non mesurable sur une photo de profil : axe de pédale sous la tête du 1er métatarse, talon dans l’axe de la manivelle.',
  });

  if (angles.coude.status === 'haut') warnings.push('Bras quasi tendus : garde une légère flexion des coudes pour absorber les vibrations.');

  return { angles, kops, recommendations, warnings, scaleMmPerPx: scale, targets: t };
}
