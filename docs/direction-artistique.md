# Direction Artistique, UI/UX & Système de Skins

## 1. Positionnement Esthétique : « Technical Editorial meets Pop Art »

L'identité visuelle de l'application fusionne deux univers forts du cyclisme contemporain :
1. **L'esthétique Technique & Éditoriale (MAAP, Rapha, Pas Normal Studios)** :
   * Typographies ultra-lisibles, grotesques suisses et polices à chasse fixe (*monospace*) pour les données télémétriques (angles en degrés, millimètres, watts, pourcentages d'usure).
   * Mise en page structurée par des grilles apparentes, des filets fins ($1\text{ px}$), des étiquettes techniques façon « fiche de spécification atelier » ou étiquette tissée de maillot.
   * Palette de base sobre, contrastée et raffinée (noir profond carbone, blanc cassé craie, gris minéral, touches d'alerte haute visibilité).
2. **L'énergie Graphique & Illustrative (Parra)** :
   * Illustrations vectorielles exclusives aux courbes organiques, personnages stylisés et aplats de couleurs franches (bleu cobalt, rouge vermillon, rose corail, crème) pour humaniser la technique.
   * Utilisation sur les écrans d'accueil, les tutoriels de réparation (rendre la mécanique ludique et décomplexée), les badges de défis et les cartes de partage social.

---

## 2. Architecture du Design System (Theme Engine)

Pour permettre le changement instantané d'apparence (skins) sans alourdir le développement, l'interface repose sur un système de **Design Tokens dynamiques** :

### Structure d'un Thème (Skin JSON)
Chaque skin redéfinit quatre couches visuelles :
* **Couleurs (`colors`)** : Arrière-plan principal, cartes, texte primaire/secondaire, couleur d'accentuation (boutons d'action, jauges), bordures.
* **Typographie (`typography`)** : Police d'affichage (titres éditoriaux) et police technique (chiffres, inclinomètre, angles posturaux).
* **Composants & Finitions (`surface`)** : Rayon des bordures (angles vifs type *PNS* vs arrondis doux), épaisseur des grilles, texture de fond subtile (grain papier, trame carbone, aplats mats).
* **Pack d'Illustrations & Sons (`assets`)** : Jeu d'icônes, illustrations des étapes de tutoriels, mascotte/visuels des écrans de succès et signature sonore de l'inclinomètre.

---

## 3. Catalogue & Économie des Skins

Le système de skins devient un levier fort d'engagement, de personnalisation et de monétisation douce :

### A. Skins Natifs (Inclus gratuitement)
* **« Chalk & Carbon » (Défaut)** : Blanc minéral, noir carbone, filets techniques fins, typographie grotesque + mono inspirée *MAAP* (interface monochrome, couleur réservée aux verdicts). Lisibilité maximale en plein soleil.
* **« Night Ride / Peloton »** : Mode sombre intégral, contraste élevé, accents néon haute visibilité inspirés des collections nocturnes *MAAP*.
* **« Classic Brevet »** : Noir, blanc et rose signature, grands titres en serif éditoriale et brassard rose, inspiré de *Rapha*.
* **« Forest Pace »** : Noir doux et vert forêt, grands titres en capitales, angles adoucis et trame alvéolée façon tissu de maillot, inspiré d'*Outpace Two System* (« la vitesse sans pression »).

### B. Skins Éditions Limitées & Collaborations (Boutique & Déblocables)
* **Skins Artistes / Pop-Surréalistes (Esprit Parra)** : Illustrations sur mesure sur les écrans de diagnostic, palette vibrante (bleu outremer, corail, blanc pur), stickers exclusifs pour les photos de sorties.
* **Skins « Constructeurs & Ateliers »** : Thèmes assortis à la marque ou aux couleurs du vélo enregistré dans le garage (ex. : skin *Heritage Steel* pour un Marin Nicasio, ou *Aero Stealth* pour un vélo carbone).
* **Skins à Débloquer (Gamification)** : Obtenus en atteignant des objectifs réels (ex. : *1 000 km de gravel*, *10 entretiens réalisés soi-même*, *Posture calibrée à 100 %*).

### C. Studio de Création de Skins (UGC - User Generated Content)
* Un éditeur simple intégré à l'application permettant aux utilisateurs de :
  * Choisir leur palette de 3 couleurs (ex. : assortie à leur tenue du jour ou à la peinture de leur cadre).
  * Sélectionner le style de grille et la police télémétrique.
  * Partager leur skin via un lien ou un QR Code avec leur club ou leur communauté (avec possibilité pour les créateurs/designers de proposer leurs packs sur la boutique).

---

## 4. Impact sur l'Expérience Utilisateur (Écrans Clés)

* **L'Inclinomètre de Selle** : Ressemble à un instrument de précision analogique/numérique haut de gamme. Quand l'angle cible est atteint, l'écran bascule dans la couleur d'accentuation du skin actif avec un retour haptique net.
* **La Fiche Vélo (Garage)** : Présentée comme un *lookbook* technique — photo détourée du vélo, tableau de spécifications façon étiquette industrielle, et cartes d'upgrades compatibles mises en page comme un magazine de design.
* **La Carte de Partage Social (Strava-bis)** : Génération automatique de visuels à partager sur Instagram/Strava intégrant la trace GPS stylisée, les données de terrain, le vélo utilisé et l'habillage graphique du skin de l'utilisateur.
```

---

### Pourquoi c'est un atout stratégique pour le lancement

1. **Différenciation immédiate** : Là où presque toutes les applications vélo se ressemblent (fond blanc ou noir générique, graphiques austères), tu crées un objet désirable qui parle directement à la culture cycliste moderne.
2. **Viralité organique** : Quand un utilisateur partage sa sortie, son réglage postural ou son nouveau montage avec un skin typé *MAAP* ou illustré façon *Parra*, l'identité visuelle de ton application fait la publicité du produit à chaque publication.
3. **Architecture simple à coder** : Dès le MVP, il suffit de structurer les couleurs et polices via des variables (tokens) pour que l'ajout de nouveaux skins ou d'un éditeur de thèmes se fasse sans toucher au cœur fonctionnel de l'application.

Veux-tu qu'on passe maintenant à la définition des **écrans détaillés du MVP (parcours utilisateur complet)** pour que tu aies un cahier des charges prêt à être développé ?