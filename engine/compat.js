// =====================================================================
// Moteur de compatibilité — Pilier A (v0.2 : fiche expert Nicasio 2 intégrée)
// Fonctions pures, sans dépendance : utilisables côté serveur (Edge Function
// Supabase / Node) comme côté app (Expo) pour un pré-filtrage hors ligne.
//
// Entrées :
//   bike    = { label, interfaces: {key: {value, provenance}}, components: [{slot, weight_g, interfaces}] }
//   product = { id, category, name, weight_g, interfaces: {key: value} }
//   ref     = référentiel (data/referentiel.json)
// Sortie :
//   { verdict, checks: [{rule, status, message}], extraParts: [...], weightDeltaG, reasons }
//
// Statuts d'une règle : ok | condition | ko | inconnu
// Agrégation : ko > inconnu > condition > ok
//   => une donnée manquante ne produit JAMAIS "compatible".
// =====================================================================

export const ENGINE_VERSION = '0.2.0';

const VERDICT = { ok: 'compatible', condition: 'sous_conditions', inconnu: 'inconnu', ko: 'incompatible' };
const RANK = { ok: 0, condition: 1, inconnu: 2, ko: 3 };

// Libellés affichés à l'utilisateur (le code `sous_conditions` reste la clé technique).
// « Compatible avec modifications » : choix de David le 2026-12-01.
export const VERDICT_LABEL = {
  compatible: 'Compatible',
  sous_conditions: 'Compatible avec modifications',
  incompatible: 'Incompatible',
  inconnu: 'À vérifier',
};

// Plage de largeur de pneu conseillée selon la largeur interne de jante.
// HYPOTHÈSE simplifiée (≈ ETRTO 2019) : pneu entre 1,4× et 2,5× la largeur interne.
export const RIM_TIRE_RATIO = { min: 1.4, max: 2.5 };

function field(entry) {
  if (entry === undefined || entry === null) return { value: null, provenance: 'inconnu' };
  if (typeof entry === 'object' && !Array.isArray(entry) && 'value' in entry) {
    return { value: entry.value ?? null, provenance: entry.value == null ? 'inconnu' : (entry.provenance ?? 'inconnu') };
  }
  return { value: entry, provenance: 'constructeur' };
}

function label(ref, code) {
  return ref.standards.find((s) => s.code === code)?.label_fr ?? code;
}

function adaptation(ref, required, offered) {
  if (required === offered) return { kind: 'natif' };
  return ref.adaptations.find((a) => a.from === required && a.to === offered) ?? null;
}

export function bikeGet(bike, key) {
  return field(bike.interfaces?.[key]);
}

export function componentGet(bike, slot, key) {
  const c = bike.components?.find((x) => x.slot === slot && !x.removed);
  return field(c?.interfaces?.[key]);
}

function component(bike, slot) {
  return bike.components?.find((x) => x.slot === slot && !x.removed);
}

// Petit constructeur de résultats de règle
function check(rule, status, message, extra) {
  return { rule, status, message, ...(extra ? { extraPart: extra } : {}) };
}
const softenIfDeduced = (c, prov) =>
  prov === 'deduit' && c.status === 'ok' ? { ...c, message: `${c.message} (donnée déduite, à confirmer)` } : c;

// ---------------------------------------------------------------------
// Règles par catégorie
// ---------------------------------------------------------------------

function rulesWheelset(bike, p, ref) {
  const out = [];
  const pi = p.interfaces;

  // R-W1 : type de freinage
  const brake = bikeGet(bike, 'brake_type');
  const bikeDisc = brake.value?.startsWith('DISC');
  const wheelDisc = pi.brake_type?.startsWith('DISC');
  if (brake.value == null) out.push(check('W1_freinage', 'inconnu', 'Type de freinage du vélo inconnu'));
  else if (bikeDisc !== wheelDisc)
    out.push(check('W1_freinage', 'ko', `Roues ${wheelDisc ? 'disque' : 'patins'} sur un vélo ${bikeDisc ? 'à disques' : 'à patins'}`));
  else out.push(check('W1_freinage', 'ok', 'Type de freinage identique'));

  // R-W2 : diamètre de roue et dégagement pneus correspondant
  const bsd = bikeGet(bike, 'wheel_bsd');
  if (pi.wheel_bsd === bsd.value) out.push(check('W2_diametre', 'ok', `Même diamètre (${label(ref, pi.wheel_bsd)})`));
  else {
    const key = `max_tire_mm_${pi.wheel_bsd.replace('BSD_', '')}`;
    const max = bikeGet(bike, key);
    if (max.value == null)
      out.push(check('W2_diametre', 'inconnu', `Passage en ${label(ref, pi.wheel_bsd)} : dégagement pneus du cadre inconnu pour ce diamètre`));
    else
      out.push(check('W2_diametre', 'condition', `Passage en ${label(ref, pi.wheel_bsd)} possible jusqu'à ${max.value} mm de pneu`,
        { part: `Pneus ${label(ref, pi.wheel_bsd)} ≤ ${max.value} mm`, cost_eur: null }));
  }

  // R-W3 / R-W4 : axes avant et arrière
  for (const [rule, bikeKey, optKey, txt] of [
    ['W3_axe_avant', 'front_axle', 'front_axle_options', 'avant'],
    ['W4_axe_arriere', 'rear_axle', 'rear_axle_options', 'arrière'],
  ]) {
    const axle = bikeGet(bike, bikeKey);
    const opts = pi[optKey] ?? [];
    if (axle.value == null) out.push(check(rule, 'inconnu', `Axe ${txt} du vélo inconnu`));
    else if (opts.includes(axle.value))
      out.push(softenIfDeduced(check(rule, 'ok', `${label(ref, axle.value)} : disponible sur la roue`), axle.provenance));
    else out.push(check(rule, 'ko', `${label(ref, axle.value)} : non proposé (roue : ${opts.map((o) => label(ref, o)).join(', ') || '—'})`));
  }

  // R-W5 : corps de roue libre vs cassette montée
  const cass = componentGet(bike, 'cassette', 'freehub');
  const opts = pi.freehub_options ?? [];
  if (cass.value == null) out.push(check('W5_roue_libre', 'inconnu', 'Standard de la cassette montée inconnu'));
  else {
    const matches = opts.map((o) => ({ o, a: adaptation(ref, cass.value, o) })).filter((x) => x.a);
    const native = matches.find((m) => m.a.kind === 'natif');
    if (native) out.push(check('W5_roue_libre', 'ok', `Corps ${label(ref, native.o)} : cassette actuelle montable`));
    else if (matches.length) {
      const m = matches[0];
      out.push(check('W5_roue_libre', 'condition', `Choisir le corps ${label(ref, m.o)} : ${m.a.part_hint}`,
        { part: m.a.part_hint, cost_eur: m.a.extra_cost_eur ?? null }));
    } else {
      const twelve = opts.filter((o) => ['MICROSPLINE', 'XDR', 'XD'].includes(o));
      out.push(check('W5_roue_libre', 'ko', `Aucun corps de roue libre compatible avec la cassette ${label(ref, cass.value)}` +
        (twelve.length ? ` (${twelve.map((o) => label(ref, o)).join(', ')} : uniquement avec un passage complet en 12 v)` : '')));
    }
  }

  // R-W6 : fixation disque (toujours résoluble, mais coût)
  if (wheelDisc) {
    const rotors = componentGet(bike, 'rotors', 'rotor_mount');
    if (rotors.value == null)
      out.push(check('W6_fixation_disque', 'condition',
        `Roue ${label(ref, pi.rotor_mount)} : fixation des disques actuels inconnue, vérifier ou prévoir des disques ${label(ref, pi.rotor_mount)}`,
        { part: `Disques ${label(ref, pi.rotor_mount)} (si les actuels ne le sont pas)`, cost_eur: null }));
    else {
      const a = adaptation(ref, rotors.value, pi.rotor_mount);
      const size = componentGet(bike, 'rotors', 'rotor_mm').value ?? 160;
      if (a?.kind === 'natif') out.push(check('W6_fixation_disque', 'ok', 'Disques actuels réutilisables'));
      else if (a) // Alerte de la fiche expert (règle 5) : disques 6 trous + roues Center Lock
        out.push(check('W6_fixation_disque', 'condition',
          `Attention : vos disques d'origine sont au standard ${label(ref, rotors.value)}. Pour monter ces roues ${label(ref, pi.rotor_mount)}, ` +
          `ajoutez 2 disques ${label(ref, pi.rotor_mount)} ${size} mm (ex. Shimano RT-MT800) ou ${a.part_hint.replace(/ \(x2\)$/, '').replace(/^Adaptateur/, '2 adaptateurs')}.`,
          { part: `2 disques ${label(ref, pi.rotor_mount)} ${size} mm ou ${a.part_hint}`, cost_eur: a.extra_cost_eur ?? null }));
      else out.push(check('W6_fixation_disque', 'condition', `Disques actuels non montables : prévoir 2 disques ${label(ref, pi.rotor_mount)} ${size} mm`,
        { part: `2 disques ${label(ref, pi.rotor_mount)} ${size} mm`, cost_eur: null }));
    }
  }

  // R-W8 : jante hookless → pneus homologués hookless
  if (pi.rim_hookless === true) {
    const hk = componentGet(bike, 'tire_front', 'hookless_ok');
    if (hk.value === true) out.push(check('W8_hookless', 'ok', 'Pneus actuels homologués hookless'));
    else out.push(check('W8_hookless', 'condition',
      `Jante hookless : pneus tubeless homologués hookless obligatoires (${pi.min_tire_mm ?? 28} mm minimum)` + (hk.value == null ? ', homologation des pneus actuels inconnue' : ''),
      { part: 'Pneus tubeless homologués hookless', cost_eur: null }));
  }

  // R-W7 : largeur de jante vs pneus actuels (avertissement)
  const tire = componentGet(bike, 'tire_front', 'tire_width_mm');
  if (pi.rim_inner_mm && tire.value && pi.wheel_bsd === bsd.value) {
    const lo = Math.ceil(pi.rim_inner_mm * RIM_TIRE_RATIO.min), hi = Math.floor(pi.rim_inner_mm * RIM_TIRE_RATIO.max);
    if (tire.value < lo || tire.value > hi)
      out.push(check('W7_jante_pneu', 'condition', `Pneus actuels ${tire.value} mm hors plage conseillée ${lo}-${hi} mm pour une jante de ${pi.rim_inner_mm} mm`));
    else out.push(check('W7_jante_pneu', 'ok', `Pneus actuels ${tire.value} mm adaptés (jante ${pi.rim_inner_mm} mm interne)`));
  }
  return out;
}

function rulesTire(bike, p, ref) {
  const out = [];
  const pi = p.interfaces;
  const bsd = componentGet(bike, 'wheelset', 'wheel_bsd').value ?? bikeGet(bike, 'wheel_bsd').value;
  if (bsd == null) out.push(check('T1_diametre', 'inconnu', 'Diamètre de roue inconnu'));
  else if (pi.wheel_bsd !== bsd) out.push(check('T1_diametre', 'ko', `Pneu ${label(ref, pi.wheel_bsd)} pour des roues ${label(ref, bsd)}`));
  else out.push(check('T1_diametre', 'ok', 'Diamètre identique'));

  const max = bikeGet(bike, `max_tire_mm_${pi.wheel_bsd.replace('BSD_', '')}`);
  if (max.value == null) out.push(check('T2_degagement', 'inconnu', 'Dégagement pneus du cadre inconnu'));
  else if (pi.tire_width_mm > max.value) {
    const tol = bikeGet(bike, `max_tire_mm_${pi.wheel_bsd.replace('BSD_', '')}_tolerance`);
    if (tol.value != null && pi.tire_width_mm <= tol.value)
      out.push(check('T2_degagement', 'condition', `${pi.tire_width_mm} mm > ${max.value} mm officiels : toléré jusqu'à ${tol.value} mm sur terrain sec, sans garde-boue`));
    else out.push(check('T2_degagement', 'ko', `${pi.tire_width_mm} mm > dégagement max ${tol.value ?? max.value} mm${max.provenance === 'deduit' ? ' (max déduit, à confirmer)' : ''}`));
  } else out.push(softenIfDeduced(check('T2_degagement', 'ok', `${pi.tire_width_mm} mm ≤ ${max.value} mm`), max.provenance));

  const hookless = componentGet(bike, 'wheelset', 'rim_hookless');
  if (hookless.value === true) {
    if (pi.hookless_ok === true) out.push(check('T4_hookless', 'ok', 'Pneu homologué hookless'));
    else if (pi.hookless_ok === false) out.push(check('T4_hookless', 'ko', 'Pneu non homologué pour les jantes hookless montées'));
    else out.push(check('T4_hookless', 'inconnu', 'Homologation hookless du pneu inconnue (jantes actuelles hookless)'));
  }

  const rim = componentGet(bike, 'wheelset', 'rim_inner_mm');
  if (rim.value) {
    const lo = Math.ceil(rim.value * RIM_TIRE_RATIO.min), hi = Math.floor(rim.value * RIM_TIRE_RATIO.max);
    if (pi.tire_width_mm < lo || pi.tire_width_mm > hi)
      out.push(check('T3_jante', 'condition', `Hors plage conseillée ${lo}-${hi} mm pour la jante actuelle (${rim.value} mm)`));
    else out.push(check('T3_jante', 'ok', `Adapté à la jante actuelle (${rim.value} mm interne)`));
  }
  return out;
}

function rulesCassette(bike, p, ref) {
  const out = [];
  const pi = p.interfaces;
  const speeds = bikeGet(bike, 'rear_speeds');
  if (speeds.value == null) out.push(check('C1_vitesses', 'inconnu', 'Nombre de vitesses inconnu'));
  else if (speeds.value !== pi.speeds) out.push(check('C1_vitesses', 'ko', `Cassette ${pi.speeds} v sur une transmission ${speeds.value} v`));
  else out.push(check('C1_vitesses', 'ok', `${pi.speeds} vitesses`));

  const body = componentGet(bike, 'wheelset', 'freehub');
  if (body.value == null) out.push(check('C2_roue_libre', 'inconnu', 'Corps de roue libre de la roue arrière inconnu'));
  else {
    const a = adaptation(ref, pi.freehub, body.value);
    if (a?.kind === 'natif') out.push(softenIfDeduced(check('C2_roue_libre', 'ok', `Corps ${label(ref, body.value)}`), body.provenance));
    else if (a) out.push(check('C2_roue_libre', 'condition', a.part_hint, { part: a.part_hint, cost_eur: a.extra_cost_eur ?? null }));
    else out.push(check('C2_roue_libre', 'ko', `Cassette ${label(ref, pi.freehub)} sur corps ${label(ref, body.value)}`));
  }

  const maxCog = bikeGet(bike, 'rd_max_cog');
  if (maxCog.value == null) out.push(check('C3_derailleur', 'inconnu', 'Capacité du dérailleur inconnue'));
  else if (pi.max_cog > maxCog.value) {
    const tol = bikeGet(bike, 'rd_max_cog_tolerance');
    if (tol.value != null && pi.max_cog <= tol.value)
      out.push(check('C3_derailleur', 'condition',
        `${pi.max_cog} dents > ${maxCog.value} dents de la spécification du dérailleur : possible en ajustant la vis B, à valider en atelier (capacité totale et usure)`,
        { part: 'Réglage vis B (+ chaîne plus longue si besoin)', cost_eur: null }));
    else out.push(check('C3_derailleur', 'ko', `Pignon de ${pi.max_cog} dents > ${tol.value ?? maxCog.value} dents max du dérailleur`));
  } else out.push(softenIfDeduced(check('C3_derailleur', 'ok', `${pi.max_cog} dents ≤ ${maxCog.value} dents`), maxCog.provenance));
  return out;
}

// Règle générique : une valeur du vélo doit être égale à celle de la pièce.
function same(rule, what, bikeVal, prodVal, fmt = (v) => v) {
  if (bikeVal.value == null) return check(rule, 'inconnu', `${what} du vélo inconnu`);
  if (prodVal == null) return check(rule, 'inconnu', `${what} de la pièce inconnu`);
  if (bikeVal.value === prodVal) return softenIfDeduced(check(rule, 'ok', `${what} : ${fmt(prodVal)}`), bikeVal.provenance);
  return check(rule, 'ko', `${what} : pièce ${fmt(prodVal)}, vélo ${fmt(bikeVal.value)}`);
}

function rulesChain(bike, p) {
  return [same('CH1_vitesses', 'Nombre de vitesses', bikeGet(bike, 'rear_speeds'), p.interfaces.speeds, (v) => `${v} v`)];
}

// Règle bloquante n°1 de la fiche expert : étriers Flat Mount uniquement.
function rulesCaliper(bike, p, ref) {
  return [
    same('E1_fixation_avant', 'Fixation étrier avant', bikeGet(bike, 'caliper_mount_front'), p.interfaces.caliper_mount, (v) => label(ref, v)),
    same('E2_fixation_arriere', 'Fixation étrier arrière', bikeGet(bike, 'caliper_mount_rear'), p.interfaces.caliper_mount, (v) => label(ref, v)),
    same('E3_type', 'Type de freinage', bikeGet(bike, 'brake_type'), p.interfaces.brake_type, (v) => label(ref, v)),
  ];
}

function rulesPads(bike, p, ref) {
  return [same('PL1_forme', 'Forme de plaquettes', bikeGet(bike, 'brake_pad'), p.interfaces.brake_pad, (v) => label(ref, v))];
}

// Règle bloquante n°4 : boîtier fileté BSA 68 uniquement.
function rulesBottomBracket(bike, p, ref) {
  return [
    same('BB1_boitier', 'Boîtier de pédalier', bikeGet(bike, 'bb_shell'), p.interfaces.bb_shell, (v) => label(ref, v)),
    same('BB2_axe', 'Axe de pédalier', bikeGet(bike, 'crank_spindle_mm'), p.interfaces.crank_spindle_mm, (v) => `${v} mm`),
  ];
}

function rulesHandlebar(bike, p) {
  return [same('H1_serrage', 'Serrage cintre', bikeGet(bike, 'handlebar_clamp_mm'), p.interfaces.handlebar_clamp_mm, (v) => `${v} mm`)];
}

function rulesStem(bike, p) {
  return [
    same('P1_pivot', 'Pivot', bikeGet(bike, 'steerer_mm'), p.interfaces.steerer_mm, (v) => `${v} mm`),
    same('P2_cintre', 'Serrage cintre', bikeGet(bike, 'handlebar_clamp_mm'), p.interfaces.handlebar_clamp_mm, (v) => `${v} mm`),
  ];
}

function rulesSaddle(bike, p, ref) {
  const opts = componentGet(bike, 'seatpost', 'saddle_rail_options');
  const rail = p.interfaces.saddle_rail;
  if (opts.value == null) return [check('SE1_rails', 'inconnu', 'Rails acceptés par la tige actuelle inconnus')];
  if (opts.value.includes(rail)) return [softenIfDeduced(check('SE1_rails', 'ok', `${label(ref, rail)} acceptés par la tige`), opts.provenance)];
  return [check('SE1_rails', 'condition', `${label(ref, rail)} : chariot de tige compatible à prévoir`, { part: `Chariot ou tige compatible ${label(ref, rail)}`, cost_eur: null })];
}

function rulesRotor(bike, p, ref) {
  const out = [];
  const pi = p.interfaces;
  const hub = componentGet(bike, 'wheelset', 'rotor_mount');
  if (hub.value == null) out.push(check('D1_fixation', 'inconnu', 'Fixation disque des moyeux inconnue (Center Lock ou 6 trous ?)'));
  else {
    const a = adaptation(ref, pi.rotor_mount, hub.value);
    if (a?.kind === 'natif') out.push(check('D1_fixation', 'ok', label(ref, hub.value)));
    else if (a) out.push(check('D1_fixation', 'condition', a.part_hint, { part: a.part_hint, cost_eur: a.extra_cost_eur ?? null }));
    else out.push(check('D1_fixation', 'ko', `Disque ${label(ref, pi.rotor_mount)} sur moyeu ${label(ref, hub.value)}`));
  }
  for (const [pos, k] of [['avant', 'max_rotor_front_mm'], ['arrière', 'max_rotor_rear_mm']]) {
    const max = bikeGet(bike, k);
    const mount = bikeGet(bike, pos === 'avant' ? 'caliper_mount_front' : 'caliper_mount_rear');
    const native = ref.standards.find((s) => s.code === mount.value)?.meta?.native_rotor_mm ?? [];
    if (max.value == null) out.push(check(`D2_diametre_${pos}`, 'inconnu', `Diamètre max ${pos} inconnu`));
    else if (pi.rotor_mm > max.value) out.push(check(`D2_diametre_${pos}`, 'ko', `${pi.rotor_mm} mm > ${max.value} mm max ${pos}${max.provenance === 'deduit' ? ' (max déduit, à confirmer)' : ''}`));
    else if (native.length && !native.includes(pi.rotor_mm))
      out.push(check(`D2_diametre_${pos}`, 'condition', `Adaptateur d'étrier ${pos} nécessaire pour ${pi.rotor_mm} mm`, { part: `Adaptateur étrier ${pos}`, cost_eur: 15 }));
    else out.push(softenIfDeduced(check(`D2_diametre_${pos}`, 'ok', `${pi.rotor_mm} mm ${pos}`), max.provenance));
  }
  return out;
}

function rulesSeatpost(bike, p) {
  const d = bikeGet(bike, 'seatpost_mm');
  const pd = p.interfaces.diameter_mm;
  if (d.value == null) return [check('S1_diametre', 'inconnu', 'Diamètre de tige du cadre inconnu')];
  if (pd === d.value) return [check('S1_diametre', 'ok', `Ø ${pd} mm`)];
  if (pd < d.value) return [check('S1_diametre', 'condition', `Ø ${pd} mm dans un cadre Ø ${d.value} mm : bague de réduction`, { part: `Bague ${pd} → ${d.value} mm`, cost_eur: 15 })];
  return [check('S1_diametre', 'ko', `Ø ${pd} mm > Ø ${d.value} mm du cadre`)];
}

const RULES = {
  wheelset: rulesWheelset, tire: rulesTire, cassette: rulesCassette, rotor: rulesRotor, seatpost: rulesSeatpost,
  chain: rulesChain, brake_caliper: rulesCaliper, brake_pads: rulesPads, bottom_bracket: rulesBottomBracket,
  handlebar: rulesHandlebar, stem: rulesStem, saddle: rulesSaddle,
};
const SLOT_FOR = {
  wheelset: 'wheelset', tire: 'tire_front', cassette: 'cassette', rotor: 'rotors', seatpost: 'seatpost', chain: 'chain',
  bottom_bracket: 'bottom_bracket', handlebar: 'handlebar', stem: 'stem', saddle: 'saddle',
};

// ---------------------------------------------------------------------
// API publique
// ---------------------------------------------------------------------
export function evaluate(bike, product, ref) {
  const rules = RULES[product.category];
  if (!rules) return { verdict: 'inconnu', checks: [check('X0_categorie', 'inconnu', `Catégorie ${product.category} pas encore couverte`)], extraParts: [], weightDeltaG: null };
  const checks = rules(bike, product, ref);
  const worst = checks.reduce((w, c) => (RANK[c.status] > RANK[w] ? c.status : w), 'ok');
  const extraParts = checks.filter((c) => c.extraPart && c.status === 'condition').map((c) => c.extraPart);
  const current = component(bike, SLOT_FOR[product.category]);
  const weightDeltaG = current?.weight_g != null && product.weight_g != null ? product.weight_g - current.weight_g : null;
  return { verdict: VERDICT[worst], checks, extraParts, weightDeltaG, engineVersion: ENGINE_VERSION };
}

// Résumé lisible des interfaces clés du vélo, pour les messages d'alerte.
export function bikeTagline(bike, ref) {
  const f = bikeGet(bike, 'front_axle').value, r = bikeGet(bike, 'rear_axle').value;
  const parts = [];
  if (f && r) parts.push(`axes ${f.split('_')[1]} / ${r.split('_')[1]} mm`);
  const mount = bikeGet(bike, 'caliper_mount_front').value;
  if (mount) parts.push(`freins ${label(ref, mount)}`);
  const tire = bikeGet(bike, 'max_tire_mm_622').value;
  if (tire) parts.push(`pneus jusqu'à ${tire} mm`);
  return parts.join(', ');
}

// Recommandations : on ne pousse que "compatible" et "sous_conditions",
// triées par remise puis gain de poids.
export function recommend(bike, products, ref, { budgetEur } = {}) {
  const recos = [];
  for (const p of products) {
    const res = evaluate(bike, p, ref);
    if (!['compatible', 'sous_conditions'].includes(res.verdict)) continue;
    for (const o of p.offers ?? []) {
      const price = o.promo_price_eur ?? o.price_eur;
      const extra = res.extraParts.reduce((s, e) => s + (e.cost_eur ?? 0), 0);
      if (budgetEur != null && price + extra > budgetEur) continue;
      const discountPct = o.promo_price_eur ? Math.round((1 - o.promo_price_eur / o.price_eur) * 100) : 0;
      recos.push({ product: p, offer: o, result: res, price, extraCostEur: extra, discountPct,
        message: alertMessage(bike, p, o, res, ref, discountPct) });
    }
  }
  return recos.sort((a, b) => b.discountPct - a.discountPct || (a.result.weightDeltaG ?? 0) - (b.result.weightDeltaG ?? 0));
}

export function alertMessage(bike, p, o, res, ref, discountPct) {
  const head = discountPct ? `Promo -${discountPct} % sur ${p.name}` : `${p.name} à ${o.price_eur} €`;
  const mods = res.verdict === 'sous_conditions';
  const cond = mods ? ` Modifications à prévoir : ${res.extraParts.map((e) => e.part).join(' ; ')}.` : '';
  const gain = res.weightDeltaG != null && res.weightDeltaG < 0 ? ` Gain : ${-res.weightDeltaG} g.` : '';
  return `${head}, ${mods ? 'compatible avec modifications sur' : 'compatible avec'} votre ${bike.label} (${bikeTagline(bike, ref)}).${gain}${cond}`;
}
