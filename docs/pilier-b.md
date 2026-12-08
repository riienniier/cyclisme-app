# Pilier B : étude posturale et boîte à outils physique (v0.1)

Périmètre tiré de `docs/architecture.md` (pilier B et phase 1 de la feuille de route) : étude posturale photo v1, inclinomètre de selle, niveau de cintre et cocottes, fiches d'ajustement avec outils et couples de serrage, comparaison avant / après.

![Onglet Posture](captures/pilier-b/posture-chalk_carbon.png)

## Parcours

1. **Onglet Posture** : hauteur de selle de départ calculée depuis l'entrejambe du profil (LeMond 0,883 × entrejambe, Hamley 1,09 × entrejambe − manivelle), liste des études, outils et fiches.
2. **Nouvelle étude** : vélo, longueur de manivelle (elle sert d'étalon pour passer des pixels aux millimètres), photo de profil manivelle à 6 h, puis (facultatif) à 3 h.
3. **Placer les points** : le cycliste touche la photo pour placer épaule, coude, poignet, hanche, genou, cheville, axe du pédalier, axe de pédale. Grille d'alignement, pavé de précision, angles affichés en direct.
4. **Résultats** : angles du genou, du dos, de l'épaule et du coude avec leur plage cible, genou / axe de pédale à 3 h, puis réglages chiffrés en mm, chacun relié à sa fiche.
5. **Inclinaison de selle** mesurée avec l'inclinomètre et enregistrée dans l'étude, puis **photo après réglage** à côté de la photo avant.

## Moteur (`engine/fit.js`, 16 tests)

| Mesure | Plage cible | Réglage conseillé |
|---|---|---|
| Genou à 6 h (hanche-genou-cheville) | 145-155° (143-153° en confort), méthode Holmes | Hauteur de selle : on garde cuisse et jambe et on vise le milieu de la plage, au mm. Au-delà de 10 mm, on conseille des étapes de 5 mm |
| Genou / axe de pédale à 3 h (KOPS) | ±10 mm | Recul de selle, au mm. Reculer de 10 mm éloigne la selle d'environ 3 mm : la hauteur conseillée en tient compte |
| Dos / horizontale | performance 35-45°, endurance 40-50°, confort 48-60°, +5° en VTT ou vélotaf, +5° si souplesse faible, -3° si bonne | Hauteur du cintre par pas de 5 mm (entretoises) |
| Épaule (hanche-épaule-poignet) | 80-95° | Longueur de potence par pas de 10 mm |
| Coude | 145-165° | Avertissement si bras tendus |

Le poste de pilotage est plafonné à 30 mm par réglage, avec un message qui renvoie vers la taille du cadre ou une étude en atelier. Les cales ne se mesurent pas sur une photo de profil : la fiche donne la méthode (1er métatarse au-dessus de l'axe).

Le sens du vélo est déduit de la position des mains, donc la photo peut être prise d'un côté ou de l'autre.

## Outils capteurs

- **Inclinomètre de selle** (`expo-sensors`, accéléromètre) : angle lissé au dixième de degré, zéro de calibration, inversion du sens selon le téléphone. Dans la cible, le cadran passe dans la couleur d'accent du skin avec un retour haptique (direction artistique). Plages : route -1,5° à 0°, gravel -2° à 0°, VTT -3° à 0°, vélotaf -1° à +1°.
- **Niveau** : horizontalité du cintre (±0,5°) et symétrie des cocottes (mesure gauche puis droite, écart toléré 0,5°).

Sur le web ou sans accéléromètre, l'app le dit et propose une saisie manuelle.

## Fiches de réglage (`engine/data/fiches-reglage.json`)

Sept fiches : hauteur de selle, recul, inclinaison, hauteur du cintre, potence, cintre et cocottes, cales. Chacune liste les outils, les couples de serrage (valeurs usuelles, la valeur gravée sur la pièce reste prioritaire), les étapes à cocher, la sécurité et le contrôle final. Les fiches citent les cotes du Nicasio 2 quand elles comptent (tige 27,2 mm, cintre 31,8 mm, pivot 1-1/8").

## Données

- Local : `fitSessions` dans l'état de l'app (AsyncStorage). Photos copiées dans le dossier Documents de l'app.
- Supabase : migration `0004_pilier_b_posture.sql`, table `bike_fit_session` (points en pixels, angles, recommandations, inclinaison, version du moteur), RLS par utilisateur et par vélo. Les photos ne sont pas envoyées (`photo_url` prévu pour plus tard).

## Prochaines étapes possibles

- Détection automatique des points (MediaPipe Pose) : demande un build de développement, les points détectés rempliront la même structure.
- Vidéo de pédalage (angles min / max sur un tour) plutôt que deux photos fixes.
- Envoi des photos (Supabase Storage) une fois le RGPD des photos du corps tranché.
