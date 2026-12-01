// Démo : évalue tout le catalogue d'exemple pour le Marin Nicasio 2 et écrit demo-nicasio-2.md
import { writeFileSync } from 'node:fs';
import { evaluate, recommend, VERDICT_LABEL } from '../engine/compat.js';
import { loadRef, loadCatalogue, loadCatalogueExpert, loadNicasio } from '../engine/load.js';

const ref = loadRef();
const { products } = loadCatalogue();
const expert = loadCatalogueExpert().products;
const bike = loadNicasio();
const icon = { ok: '✓', condition: '~', inconnu: '?', ko: '✗' };

let md = `# Démo moteur de compatibilité — ${bike.label} (2025/2026)\n\nGénéré par \`node scripts/demo.js\` (moteur v0.2, fiche expert intégrée).\n\n`;
md += `## Pièces réelles de la fiche expert\n\n| Pièce | Verdict | Détail des règles |\n|---|---|---|\n`;
for (const p of expert) {
  const r = evaluate(bike, p, ref);
  md += `| ${p.brand} ${p.name} | **${VERDICT_LABEL[r.verdict]}** | ${r.checks.map((c) => `${icon[c.status]} ${c.message}`).join('<br>')} |\n`;
}
md += `\n## Catalogue fictif (cas limites et promos)\n\n| Pièce | Verdict | Détail des règles |\n|---|---|---|\n`;
for (const p of products) {
  const r = evaluate(bike, p, ref);
  md += `| ${p.name} | **${VERDICT_LABEL[r.verdict]}** | ${r.checks.map((c) => `${icon[c.status]} ${c.message}`).join('<br>')} |\n`;
}
md += `\n## Alertes générées (triées par remise)\n\n`;
for (const r of recommend(bike, products, ref)) md += `- ${r.message}\n`;
writeFileSync(new URL('../docs/demo-nicasio-2.md', import.meta.url), md);
console.log(md);
