# Cyclisme 360 — application mobile

Application de suivi 360° de la pratique du vélo. Construite pilier par pilier, en commençant par le **pilier A : profil, garage et upgrades compatibles**.

Stack : **Expo (React Native, SDK 58) + Expo Router + TypeScript**, Supabase prévu pour le back-end.

## Lancer l'app

```bash
npm install
npx expo start        # puis « w » pour le navigateur, ou scanner le QR code avec Expo Go
npm test              # 19 tests du moteur de compatibilité
npm run typecheck
```

## Organisation

| Dossier | Contenu |
|---|---|
| `src/app/` | Écrans (Expo Router) : `(tabs)/index` garage, `(tabs)/upgrades`, `(tabs)/profil`, `velo/[id]` fiche vélo, `velo/ajouter`, `piece/[id]` détail de compatibilité |
| `src/theme/` | Système de skins : `tokens.ts` (contrat colors / typography / surface / assets), `skins/chalkCarbon.ts` (défaut), `skins/nightRide.ts` |
| `src/components/` | Composants qui ne lisent que les tokens du skin actif |
| `src/state/` | Profil + garage, persistés sur l'appareil (AsyncStorage) |
| `src/lib/` | Accès au catalogue embarqué, libellés, évaluation du catalogue |
| `engine/` | Moteur de compatibilité en JS pur (partagé app / Node / future Edge Function), ses tests et les données JSON (référentiel, Marin Nicasio 2, catalogues) |
| `supabase/` | Schéma Postgres du pilier A (RLS incluse) et seed généré |
| `docs/` | Architecture produit, direction artistique, fiche expert Nicasio 2, démo du moteur |

## Principes

- **Aucune couleur ni police en dur dans les écrans** : tout passe par `useSkin()`. Ajouter un skin = ajouter un fichier dans `src/theme/skins/`.
- **Une donnée inconnue ne donne jamais « Compatible »** : le moteur renvoie « À vérifier ».
- Libellés validés : `sous_conditions` s'affiche **« Compatible avec modifications »**, `inconnu` **« À vérifier »**.
- Chaque valeur de la fiche vélo affiche sa provenance (constructeur, fiche expert, déduit, saisie). L'utilisateur peut corriger une valeur chiffrée ; elle passe en provenance « saisie ».

## Hypothèses de la V1 (à valider)

- Fonctionne **hors ligne et sans compte** : données embarquées, état local. La synchro Supabase viendra ensuite (mêmes formes que les tables `rider_profile`, `bike`, `bike_interface_override`).
- Polices : Inter (grotesque suisse) et JetBrains Mono (données techniques), en attendant un choix de typo définitif.
- Pas encore de photo de vélo ni d'illustrations : un aplat de couleur les remplace.
- Le catalogue « exemple » est **fictif** (prix, poids, marchands) ; les pièces de la fiche expert sont réelles mais sans prix.
- `engine/` est la copie de référence du moteur ; `scripts/build-seed.js` régénère `supabase/seed.sql` depuis `engine/data/`.
