// Pilier B côté app : fiches de réglage, photos de l'étude posturale, libellés.
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import fichesJson from '../../engine/data/fiches-reglage.json';
import type { Recommendation } from '../../engine/fit';

export interface Fiche {
  code: string;
  titre: string;
  duree_min: number;
  outils: { nom: string; detail: string }[];
  couples: { piece: string; nm_min: number; nm_max: number; note: string }[];
  etapes: string[];
  securite: string[];
  verification: string;
}

export const FICHES = fichesJson.fiches as Fiche[];
export const FICHES_NOTE = fichesJson.note;
export const ficheByCode = (code: string) => FICHES.find((f) => f.code === code);

export const ACTION_LABEL: Record<Recommendation['action'], string> = {
  ok: 'Rien à changer',
  monter: 'Monter',
  descendre: 'Descendre',
  reculer: 'Reculer',
  avancer: 'Avancer',
  allonger: 'Allonger',
  raccourcir: 'Raccourcir',
  a_verifier: 'À vérifier',
};

export const ANGLE_LABEL = { genou: 'Genou à 6 h', dos: 'Dos / horizontale', epaule: 'Épaule', coude: 'Coude' } as const;

export const CRANK_LENGTHS = [165, 170, 172.5, 175];

export interface PickedPhoto { uri: string; width: number; height: number }

// Prend ou choisit une photo. Retourne null si l'utilisateur annule ou refuse l'accès.
export async function pickPhoto(source: 'camera' | 'library'): Promise<PickedPhoto | null> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', quality: 0.8, allowsEditing: false };
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error('Accès à l’appareil photo refusé. Autorise-le dans les réglages du téléphone.');
  }
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets[0]) return null;
  const a = res.assets[0];
  return { uri: a.uri, width: a.width, height: a.height };
}

// Copie la photo dans le dossier Documents de l'app : le cache du sélecteur peut être vidé par le système.
// Sur le web, l'adresse renvoyée par le navigateur est gardée telle quelle.
export function keepPhoto(uri: string, name: string): string {
  if (Platform.OS === 'web') return uri;
  const dir = new Directory(Paths.document, 'posture');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const ext = uri.split('?')[0].split('.').pop()?.toLowerCase() || 'jpg';
  const dest = new File(dir, `${name}.${ext}`);
  if (dest.exists) dest.delete();
  new File(uri).copy(dest);
  return dest.uri;
}

export function dropPhoto(uri: string | null | undefined) {
  if (!uri || Platform.OS === 'web' || !uri.includes('/posture/')) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // fichier déjà absent : rien à faire
  }
}

export const fmtMm = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)} mm`;
export const fmtDeg = (v: number, digits = 1) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits).replace('.', ',')}°`;
