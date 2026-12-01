# Architecture Produit & Technique — Plateforme Cyclisme Tout-en-Un

## 1. Vision du Produit
Une application mobile tout-en-un qui accompagne le cycliste sur l'ensemble de son cycle de vie :
1. **Ergonomie & Posture** : Réglage précis du vélo (IA photo/vidéo + capteurs téléphone + guide d'outillage).
2. **Maintenance & Diagnostic** : Suivi d'usure intelligent, détection visuelle assistée et tutoriels pas-à-pas.
3. **Garage & Upgrades Compatibles** : Base de données géométrique/composants permettant de recommander des pièces compatibles et des promotions pertinentes (ex. : paires de roues carbone compatibles avec un cadre *Marin Nicasio 2*).
4. **Suivi d'Activité & Entraînement** : Tracking GPS, analyse du type de revêtement (route, gravel, VTT) impactant l'usure, plans d'entraînement et dimension sociale.
5. **Écosystème Ateliers** : Prise de rendez-vous géolocalisée auprès d'ateliers agréés par marque avec pré-diagnostic transmis.

---

## 2. Architecture Fonctionnelle (Les 6 Piliers)

### Pilier A : Profil Cycliste & Garage Intelligent
* **Morphologie & Objectifs** : Taille, poids, entrejambe, souplesse, pratique principale (route, gravel, VTT, vélotaf), objectif (confort, endurance, performance).
* **Fiche Vélo Détaillée** :
  * Sélection via catalogue (marque, modèle, année — ex. *Marin Nicasio 2*) ou saisie manuelle.
  * Spécifications techniques structurées : standard d'axes (ex. *12x100 / 12x142 mm*), type de freinage (*Flat Mount*, diamètre disques), corps de roue libre (*HG, XDR, Micro Spline*), boîtier de pédalier, dégagement pneus max.
* **Moteur de Recommandation d'Upgrades (Monétisation & Valeur)** :
  * Croisement automatique entre la fiche technique du vélo et un catalogue marchand/affilié.
  * Alertes ciblées : *"Promo -25 % sur cette paire de roues carbone gravel compatibles avec votre Marin Nicasio 2 (axes 12 mm, disques Centerlock, dégagement 40 mm)"*.
  * Estimation du gain (poids gagné en grammes, rendement, confort).

### Pilier B : Étude Posturale & Boîte à Outils Physique
* **Analyse Posturale Assistée** :
  * Capture photo/vidéo de profil avec grille d'alignement (calibrage caméra + position manivelle à 6h et 3h).
  * Détection des points clés anatomiques (épaule, hanche, genou, cheville, poignet) et calcul des angles articulaires.
  * Recommandations chiffrées en millimètres (hauteur de selle, recul de selle, hauteur/longueur de potence, position des cales).
* **Outils Embarqués (Capteurs Smartphone)** :
  * **Inclinomètre de selle** : Poser le téléphone sur la selle pour mesurer l'angle exact (ex. $-1,5^\circ$) et guider le réglage en temps réel.
  * **Niveau de cintre / cocottes** : Alignement symétrique du poste de pilotage.
* **Fiches d'Exécution Outillées** :
  * À chaque réglage : liste exacte des outils requis (ex. *Clé Allen 4 mm, clé dynamométrique réglée à 5 Nm, pâte d'assemblage carbone*), consignes de sécurité et comparaison photo *Avant / Après*.

### Pilier C : Maintenance Prédictive, Diagnostic & Tutoriels
* **Calculateur d'Usure Dynamique** :
  * Le kilométrage réel est pondéré par le **type de route** et la **météo** (ex. 100 km de gravel boueux usent autant la transmission que 250 km de route sèche).
  * Jauges visuelles par composant : chaîne, cassette, plateaux, plaquettes, pneus, liquide préventif tubeless, purge freins.
* **Inspection Visuelle par Photo (IA)** :
  * Prise de photo guidée (gabarit à l'écran) de la cassette, des dents de plateau ou des plaquettes.
  * Détection d'anomalies évidentes (dents en « aileron de requin », déraillement, usure prononcée) avec recommandation de contrôle physique (jauge d'usure de chaîne).
* **Parcours Pédagogique & Tutoriels Pas-à-Pas** :
  * Fiches interactives étape par étape (texte court + schéma/vidéo courte de 15 sec) : *Étape 1 : Outils nécessaires -> Étape 2 : Démontage -> Étape 3 : Montage & serrage -> Étape 4 : Test*.
  * Intégration de vidéos internes ou externes indexées par geste technique.

### Pilier D : Entraînement, Tracking GPS & Types de Routes
* **Enregistrement & Import d'Activités** :
  * Tracking GPS natif (vitesse, dénivelé, cardio/puissance via Bluetooth BLE) + synchronisation bidirectionnelle (Garmin, Wahoo, Apple Health, Strava).
* **Qualification du Terrain (Type de Route)** :
  * Classification automatique (via données cartographiques OpenStreetMap/surfaces) ou manuelle : *Asphalte lisse, Route dégradée, Gravel roulant, Sentier technique, Boue/Pluie*.
  * Double utilité : calcul de la charge d'entraînement réelle et incrémentation précise de l'usure mécanique.
* **Gestion des Entraînements** :
  * Plans structurés selon l'objectif (reprise, endurance, cyclosportive, bikepacking).
  * Suivi de charge (fatigue/forme) et suggestions de récupération.

### Pilier E : Réseau d'Ateliers & Prise de Rendez-vous
* **Annuaire Géolocalisé & Filtré** :
  * Recherche des ateliers les plus proches filtrables par **marque suivie** (ex. revendeurs agréés *Marin Bikes*, *Shimano Service Center*, spécialistes suspension).
* **Dossier Technique Pré-rempli** :
  * Envoi automatique à l'atelier lors de la réservation : modèle du vélo, historique d'entretien, photos du problème détecté et pièces à prévoir.
  * Prise de rendez-vous en ligne (créneaux temps réel ou demande de créneau).

### Pilier F : Dimension Sociale & Communauté (« Strava-bis » ciblé)
* **Fil d'Actualité & Partage** :
  * Publication des sorties, photos, parcours gravel/route et évolutions matérielles (« New Bike Day » / montage d'upgrades).
* **Segments, Défis & Clubs** :
  * Classements sur segments, défis mensuels (dénivelé, régularité, entretien exemplaire) et sorties de groupe locales.

---

## 3. Architecture Technique Recommandée (Rapide à livrer & Évolutive)

Pour livrer vite une V1 tout en préparant la montée en charge, une architecture modulaire **API-First** est recommandée :

```text
+-----------------------------------------------------------------------+
|                        APPLICATION MOBILE                             |
|              (React Native / Expo ou Flutter - iOS & Android)         |
|  - Capteurs natifs (Gyroscope/Accéléromètre pour inclinomètre)       |
|  - Caméra guidée + Pose Estimation embarquée (MediaPipe / CoreML)     |
|  - Tracking GPS arrière-plan + BLE (capteurs vélo)                    |
+-----------------------------------+-----------------------------------+
                                    | HTTPS / REST & GraphQL
+-----------------------------------v-----------------------------------+
|                         API GATEWAY & BACKEND                         |
|                  (Node.js/NestJS ou Python/FastAPI)                   |
+--------+----------------+-----------------+-----------------+---------+
         |                |                 |                 |
+--------v-------+ +------v-------+ +-------v-------+ +-------v---------+
| Service Auth   | | Service Vélo | | Service IA &  | | Service         |
| & Profils      | | & Upgrades   | | Vision        | | Activités & GPS |
| (Supabase/Auth)| | (Catalogue & | | (Posture &    | | (PostGIS, Tracés|
|                | | Compatibilité| | Usure photo)  | | Types de route) |
+----------------+ +--------------+ +---------------+ +-----------------+
         |                |                 |                 |
+--------v----------------v-----------------v-----------------v---------+
|                    BASE DE DONNÉES & STOCKAGE                         |
|  - PostgreSQL + PostGIS (données relationnelles, vélos, géoloc)       |
|  - S3 / Cloudflare R2 (photos posture, pièces, vidéos tutos)          |
|  - Redis (cache flux social, leaderboards, promos)                    |
+-----------------------------------------------------------------------+
         |                                           |
+--------v-----------------------+         +---------v------------------+
| INTÉGRATIONS EXTERNES          |         | PARTENAIRES & MONÉTISATION |
| - Garmin / Wahoo / Apple Health|         | - Flux Affiliation (Awin,  |
| - OpenStreetMap (types routes) |         |   Alltricks, Probikeshop)  |
| - Google Maps / Mapbox         |         | - API Réservation Ateliers |
+--------------------------------+         +----------------------------+
```

---

## 4. Modèle de Données Simplifié (Core Entities)

* **`User`** : `id`, `taille_cm`, `poids_kg`, `entrejambe_cm`, `souplesse`, `objectif`, `niveau`.
* **`Bike`** : `id`, `user_id`, `marque`, `modele` (ex: *Marin Nicasio 2*), `annee`, `categorie`, `specs_json` (axes, freins, transmission, dégagement_pneus), `km_total`.
* **`BikeComponent`** : `id`, `bike_id`, `type` (chaîne, cassette, pneu_av...), `marque_modele`, `km_actuels`, `usure_estimee_pct`, `date_installation`.
* **`BikeFitSession`** : `id`, `bike_id`, `photo_url`, `angles_detectes_json`, `recommandations_mm_json`, `inclinaison_selle_deg`, `statut`.
* **`Activity`** : `id`, `user_id`, `bike_id`, `distance_km`, `denivele_m`, `duree_sec`, `repartition_surface_json` (ex: `{"route": 60, "gravel": 40}`), `trace_geojson`.
* **`UpgradeOffer`** : `id`, `categorie_piece`, `compatibilite_rules_json`, `marchand`, `prix_normal`, `prix_promo`, `lien_affilie`.
* **`Workshop`** : `id`, `nom`, `lat`, `lng`, `marques_agreees[]`, `url_booking`, `partenaire_actif`.

---

## 5. Feuille de Route de Livraison (Phasage Agile)

### Phase 1 : MVP Rapide (Semaines 1 à 6) — *Le cœur de valeur immédiat*
* **Objectif** : Sortir une version testable sur le terrain très vite.
* **Contenu** :
  * Création de profil + ajout du vélo.
  * **Étude posturale photo v1** (guide visuel + calcul hauteur/recul de selle) + **inclinomètre de selle** natif.
  * Fiches d'ajustement avec **liste des outils nécessaires** et couples de serrage.
  * Suivi kilométrique manuel + import Strava/Garmin simple pour alimenter l'usure des pièces.
  * Annuaire d'ateliers géolocalisés (base initiale avec filtre par marque).

### Phase 2 : Maintenance Intelligente & Upgrades (Semaines 7 à 12)
* **Objectif** : Créer de la rétention quotidienne et activer la monétisation.
* **Contenu** :
  * Base de données structurée des vélos (compatibilité pièces) + **moteur de recommandations d'upgrades et promos**.
  * Pondération de l'usure selon le **type de route** (route vs gravel/VTT).
  * Bibliothèque de **tutoriels pas-à-pas** liés aux alertes d'entretien.
  * Module photo d'inspection de transmission (détection assistée).

### Phase 3 : Tracking Natif, Entraînement & Social (Mois 4 à 6)
* **Objectif** : Devenir l'application principale pendant et après la sortie.
* **Contenu** :
  * Enregistreur GPS natif + détection automatique du revêtement via cartographie.
  * Plans d'entraînement personnalisés.
  * Fil d'actualité communautaire, partage de sorties/montages et réservation directe de créneaux chez les ateliers partenaires.

---

## 6. Leviers de Monétisation Intégrés
1. **Affiliation & E-commerce ciblé** : Commission sur les ventes d'upgrades compatibles et pièces d'usure recommandées au bon moment (ex. : alerte chaîne usée à 85 % -> lien d'achat direct de la chaîne compatible + dérive-chaîne).
2. **Apport d'affaires Ateliers (B2B)** : Commission par rendez-vous qualifié ou abonnement SaaS pour les ateliers souhaitant apparaître en tête et recevoir des dossiers pré-diagnostiqués.
3. **Abonnement Freemium (Pro)** :
   * *Gratuit* : 1 vélo, inclinomètre, suivi d'usure basique, accès ateliers, tracking de base.
   * *Premium* : Étude posturale IA illimitée, multi-vélos, plans d'entraînement avancés, détection photo d'usure, alertes promos prioritaires.
```

---

### Points clés pour démarrer vite

* **Ne développe pas tout de zéro dès le jour 1** : pour le MVP (Phase 1), tu peux t'appuyer sur des bibliothèques existantes pour la détection de posture (comme *MediaPipe Pose* de Google, gratuit et ultra-rapide sur mobile) et les APIs publiques de Garmin/Strava pour récupérer les kilomètres sans avoir à coder immédiatement un compteur GPS complexe.
* **Le moteur de compatibilité vélo (ex. Marin Nicasio 2)** est un énorme différenciateur : il transforme une simple fiche technique en **conseiller d'achat ultra-pertinent** et crée un modèle économique sain dès les premiers utilisateurs.

Souhaites-tu que l'on détaille maintenant **les écrans précis du MVP (wireframes textuels / parcours utilisateur)** pour lancer la conception, ou préfères-tu approfondir **la base de données de compatibilité des vélos et upgrades** ?