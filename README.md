# Cyclisme 360 — application mobile

Application de suivi 360° de la pratique du vélo. Construite pilier par pilier, en commençant par le **pilier A : profil, garage et upgrades compatibles**, puis le **pilier B : étude posturale et boîte à outils physique** (voir `docs/pilier-b.md`).

Stack : **Expo (React Native, SDK 58) + Expo Router + TypeScript**, Supabase prévu pour le back-end.

## Lancer l'app

```bash
npm install
npx expo start        # puis « w » pour le navigateur, ou scanner le QR code avec Expo Go
npm test              # 35 tests : moteur de compatibilité (19) et moteur postural (16)
npm run typecheck
```

## Comptes et synchro (Supabase)

- Projet Supabase **cyclisme-app** (plan gratuit, région Paris). URL et clé publique dans `.env` (la clé publishable est faite pour être dans l'app ; la sécurité repose sur la RLS).
- Migrations appliquées : `0001_pilier_a` (schéma), `0002_securite_catalogue` (RLS sur le catalogue, vue en `security_invoker`), `0003_seed_referentiel_nicasio` (référentiel + Nicasio 2). Le catalogue fictif de `seed.sql` n'est **pas** chargé en base.
- Connexion par e-mail avec un **lien magique** (pas de mot de passe). Le lien renvoie dans l'app (`cyclisme://connexion`, `exp://…/--/connexion` dans Expo Go, `/connexion` sur le web), qui récupère la session (`src/state/Auth.tsx`). À régler une fois dans Supabase : *Authentication › URL Configuration › Redirect URLs*, ajouter `exp://**`, `cyclisme://**` et `http://localhost:8081/**`.
- Les modèles d'e-mail ne sont modifiables qu'avec un SMTP personnalisé ; quand il y en aura un, on pourra ajouter `{{ .Token }}` pour proposer aussi un code à 6 chiffres (l'écran le gère déjà).
- L'e-mail par défaut de Supabase n'envoie qu'aux membres de l'organisation et quelques messages par heure : suffisant pour tester, il faudra un SMTP (Brevo, Resend…) avant d'ouvrir l'app.
- Migration du pilier B appliquée le 2026-12-08 : `0004_pilier_b_posture` (table `bike_fit_session` + RLS). Si une base ne l'a pas, la synchro ignore les études et garde le reste.
- Synchro (`src/lib/sync.ts`) : à la connexion, si le compte a déjà des données elles remplacent celles du téléphone, sinon le téléphone les envoie ; ensuite chaque modification est poussée (dernier écrit gagne). Sans compte, l'app fonctionne toujours en local.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/app/` | Écrans (Expo Router) : `(tabs)/index` garage, `(tabs)/upgrades`, `(tabs)/profil`, `velo/[id]` fiche vélo, `velo/ajouter`, `piece/[id]` détail de compatibilité ; pilier B : `(tabs)/posture`, `posture/[id]` étude, `posture/placer` points sur la photo, `outils/inclinometre`, `outils/niveau`, `reglage/[code]` fiches outillées |
| `src/theme/` | Système de skins : `tokens.ts` (contrat colors / typography / surface / assets), `skins/chalkCarbon.ts` (défaut), `skins/nightRide.ts` |
| `src/components/` | Composants qui ne lisent que les tokens du skin actif |
| `src/state/` | Profil + garage, persistés sur l'appareil (AsyncStorage) |
| `src/lib/` | Accès au catalogue embarqué, libellés, évaluation du catalogue |
| `engine/` | Moteur de compatibilité et moteur postural (`fit.js`) en JS pur (partagé app / Node / future Edge Function), ses tests et les données JSON (référentiel, Marin Nicasio 2, catalogues) |
| `supabase/` | Schéma Postgres du pilier A (RLS incluse) et seed généré |
| `docs/` | Architecture produit, direction artistique, fiche expert Nicasio 2, démo du moteur |

## Principes

- **Aucune couleur ni police en dur dans les écrans** : tout passe par `useSkin()`. Ajouter un skin = ajouter un fichier dans `src/theme/skins/`.
- **Une donnée inconnue ne donne jamais « Compatible »** : le moteur renvoie « À vérifier ».
- Libellés validés : `sous_conditions` s'affiche **« Compatible avec modifications »**, `inconnu` **« À vérifier »**.
- Chaque valeur de la fiche vélo affiche sa provenance (constructeur, fiche expert, déduit, saisie). L'utilisateur peut corriger une valeur chiffrée ; elle passe en provenance « saisie ».

## Hypothèses de la V1 (à valider)

- Le catalogue (vélos, pièces) reste embarqué dans l'app ; seuls le profil, le garage et les études posturales (points et résultats, sans les photos) sont synchronisés.
- Les photos de l'étude posturale restent sur le téléphone (dossier Documents de l'app) tant que le stockage et le RGPD des photos du corps ne sont pas tranchés.
- Polices : Geist (grotesque suisse) et Geist Mono (données techniques, chiffres tabulaires). Icônes : Phosphor (`src/components/icons.ts`, imports un par un).
- Pas encore de photo de vélo ni d'illustrations : un aplat de couleur les remplace.
- Le catalogue « exemple » est **fictif** (prix, poids, marchands) ; les pièces de la fiche expert sont réelles mais sans prix.
- `engine/` est la copie de référence du moteur ; `scripts/build-seed.js` régénère `supabase/seed.sql` depuis `engine/data/`.
