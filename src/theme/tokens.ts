// Contrat d'un skin (voir docs/direction-artistique.md §2).
// Quatre couches : colors, typography, surface, assets. Un nouveau skin = un nouvel objet,
// sans toucher aux écrans : les composants ne lisent JAMAIS une couleur en dur.

export type VerdictTone = 'compatible' | 'sous_conditions' | 'incompatible' | 'inconnu';

export interface SkinColors {
  background: string;   // fond d'écran
  surface: string;      // cartes
  surfaceAlt: string;   // étiquettes, cellules de tableau
  text: string;
  textMuted: string;
  border: string;       // filets forts (cadres d'étiquette)
  hairline: string;     // filets fins 1 px (grilles)
  accent: string;       // boutons d'action, jauges
  onAccent: string;     // texte posé sur l'accent
  verdict: Record<VerdictTone, string>;
  onVerdict: string;
}

export interface SkinTypography {
  display: string;      // grotesque suisse : titres éditoriaux
  displayBold: string;
  text: string;
  textMedium: string;   // corps en graisse intermédiaire (libellés de champ, liens)
  mono: string;         // police technique : mm, g, €, codes standard
  monoBold: string;
  scale: { xs: number; sm: number; md: number; lg: number; xl: number; xxl: number; stat: number };
  tracking: { label: number; title: number };
  displayCase?: 'none' | 'uppercase'; // casse des grands titres
}

export interface SkinSurface {
  radius: number;       // 0 = angles vifs (PNS), >0 = arrondis doux
  hairline: number;     // épaisseur des filets
  borderStrong: number; // épaisseur du cadre d'étiquette
  space: (n: number) => number;
  texture: 'none' | 'grain' | 'carbone' | 'nid_abeille';
  plate?: 'inverse' | 'accent'; // fond de l'étiquette vélo : couleur du texte (défaut) ou accent
  band?: boolean;       // brassard : bande de couleur d'accent en travers de l'étiquette vélo
}

export interface SkinAssets {
  // Emplacements prévus pour les illustrations (esprit Parra) et les sons de l'inclinomètre.
  // Vides dans la V1 : les écrans affichent un aplat de couleur à la place.
  heroIllustration?: number;
  emptyGarageIllustration?: number;
  successSound?: number;
}

export interface Skin {
  code: string;         // = rider_profile.skin_code
  name: string;
  scheme: 'light' | 'dark';
  colors: SkinColors;
  typography: SkinTypography;
  surface: SkinSurface;
  assets: SkinAssets;
}
