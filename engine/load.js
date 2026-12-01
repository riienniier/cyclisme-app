// Charge les jeux de données JSON et construit l'objet "vélo" attendu par le moteur.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DATA = join(dirname(fileURLToPath(import.meta.url)), 'data');
const read = (f) => JSON.parse(readFileSync(join(DATA, f), 'utf8'));

export const loadRef = () => read('referentiel.json');
export const loadCatalogue = () => read('catalogue-pieces-exemple.json');

// overrides : { key: value } saisis par l'utilisateur (provenance "saisie")
// componentOverrides : { slot: { key: value } }
export function loadNicasio({ overrides = {}, componentOverrides = {} } = {}) {
  const m = read('marin-nicasio-2-2025.json');
  const interfaces = { ...m.interfaces };
  for (const [k, v] of Object.entries(overrides)) interfaces[k] = { value: v, provenance: 'saisie' };
  const components = m.components.map((c) => {
    const ov = componentOverrides[c.slot] ?? {};
    const ifs = { ...c.interfaces };
    for (const [k, v] of Object.entries(ov)) ifs[k] = { value: v, provenance: 'saisie' };
    return { ...c, interfaces: ifs };
  });
  return { label: `${m.brand} ${m.name}`, interfaces, components };
}

export const loadCatalogueExpert = () => read('catalogue-nicasio-fiche-expert.json');
