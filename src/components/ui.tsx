// Composants de base. Tout passe par useSkin() : aucune couleur, police ou rayon en dur.
import type { ComponentType, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type TextProps, type ViewStyle, type StyleProp } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSkin } from '../theme/ThemeProvider';
import type { VerdictTone } from '../theme/tokens';
import { VERDICT_LABEL } from '../../engine/compat';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'muted' | 'label' | 'mono' | 'monoBig' | 'stat';

// Icône Phosphor (même famille partout, même graisse « regular »).
export type IconCmp = ComponentType<{ size?: number; color?: string; weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone' }>;

export function T({ variant = 'body', style, color, ...rest }: TextProps & { variant?: Variant; color?: string }) {
  const { colors, typography: t } = useSkin();
  const v: Record<Variant, object> = {
    display: { fontFamily: t.displayBold, fontSize: t.scale.xxl, letterSpacing: t.tracking.title, lineHeight: t.scale.xxl * 1.05, textTransform: t.displayCase ?? 'none' },
    title: { fontFamily: t.displayBold, fontSize: t.scale.xl, letterSpacing: t.tracking.title / 2, lineHeight: t.scale.xl * 1.15, textTransform: t.displayCase ?? 'none' },
    heading: { fontFamily: t.display, fontSize: t.scale.lg, letterSpacing: -0.2, lineHeight: t.scale.lg * 1.3 },
    body: { fontFamily: t.text, fontSize: t.scale.md, lineHeight: t.scale.md * 1.45 },
    muted: { fontFamily: t.text, fontSize: t.scale.sm, lineHeight: t.scale.sm * 1.5, color: colors.textMuted },
    label: { fontFamily: t.mono, fontSize: t.scale.xs, letterSpacing: t.tracking.label, textTransform: 'uppercase', color: colors.textMuted },
    mono: { fontFamily: t.mono, fontSize: t.scale.sm, lineHeight: t.scale.sm * 1.45, fontVariant: ['tabular-nums'] },
    monoBig: { fontFamily: t.monoBold, fontSize: t.scale.lg, fontVariant: ['tabular-nums'] },
    stat: { fontFamily: t.monoBold, fontSize: t.scale.stat, letterSpacing: -0.8, lineHeight: t.scale.stat * 1.1, fontVariant: ['tabular-nums'] },
  };
  return <Text {...rest} style={[{ color: colors.text }, v[variant], color ? { color } : null, style]} />;
}

// Retour tactile commun : léger enfoncement, pas de clignotement d'opacité.
const pressFx = (pressed: boolean): ViewStyle => (pressed ? { transform: [{ scale: 0.985 }], opacity: 0.92 } : {});

export function Screen({ children, padded = true, topInset = false }: { children: ReactNode; padded?: boolean; topInset?: boolean }) {
  const { colors, surface } = useSkin();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: padded ? surface.space(5) : 0,
        paddingTop: (topInset ? insets.top : 0) + surface.space(padded ? 5 : 0),
        paddingBottom: insets.bottom + surface.space(12),
        gap: surface.space(5),
        width: '100%', maxWidth: 720, alignSelf: 'center',
      }}
    >
      {children}
    </ScrollView>
  );
}

// En-tête d'écran : une ligne technique (facultative), un titre fort, une phrase courte.
export function ScreenHeader({ kicker, title, sub, right }: { kicker?: string; title: string; sub?: string; right?: ReactNode }) {
  const { surface } = useSkin();
  return (
    <View style={{ gap: surface.space(2), paddingTop: surface.space(2) }}>
      {kicker ? <T variant="label">{kicker}</T> : null}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: surface.space(3) }}>
        <T variant="display" style={{ flex: 1 }}>{title}</T>
        {right}
      </View>
      {sub ? <T variant="muted" style={{ maxWidth: 520 }}>{sub}</T> : null}
    </View>
  );
}

export function Card({ children, style, onPress, tone = 'surface' }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; tone?: 'surface' | 'outline' }) {
  const { colors, surface } = useSkin();
  const base: ViewStyle = {
    backgroundColor: tone === 'surface' ? colors.surface : 'transparent',
    borderColor: tone === 'surface' ? colors.hairline : colors.border, borderWidth: surface.hairline,
    borderRadius: surface.radius, padding: surface.space(4), gap: surface.space(3),
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [base, pressFx(pressed), style]}>
      {children}
    </Pressable>
  );
}

// Titre de section façon fiche atelier : libellé technique + filet fin + action éventuelle.
export function Section({ title, right }: { title: string; right?: ReactNode }) {
  const { colors, surface } = useSkin();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: surface.space(3), marginTop: surface.space(3) }}>
      <T variant="label" color={colors.text}>{title}</T>
      <View style={{ flex: 1, height: surface.hairline, backgroundColor: colors.hairline }} />
      {right}
    </View>
  );
}

// Grille de spécifications façon étiquette industrielle : 2 colonnes, filets apparents.
export function SpecGrid({ children }: { children: ReactNode }) {
  const { colors, surface } = useSkin();
  return (
    <View style={{
      flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.surface, borderRadius: surface.radius,
      borderTopWidth: surface.hairline, borderLeftWidth: surface.hairline, borderColor: colors.hairline, overflow: 'hidden',
    }}>
      {children}
    </View>
  );
}

export function SpecCell({ label, value, tag, full, onPress, highlight }: { label: string; value: string; tag?: ReactNode; full?: boolean; onPress?: () => void; highlight?: boolean }) {
  const { colors, surface } = useSkin();
  const style: ViewStyle = {
    width: full ? '100%' : '50%', padding: surface.space(3), gap: surface.space(1.5), minHeight: 92,
    borderRightWidth: surface.hairline, borderBottomWidth: surface.hairline, borderColor: colors.hairline,
    backgroundColor: highlight ? colors.surfaceAlt : 'transparent',
  };
  const content = (
    <>
      <T variant="label">{label}</T>
      <T variant="monoBig" style={{ fontSize: 15, lineHeight: 20, flexGrow: 1 }}>{value}</T>
      {tag ? <View style={{ flexDirection: 'row' }}>{tag}</View> : null}
    </>
  );
  if (!onPress) return <View style={style}>{content}</View>;
  return <Pressable accessibilityRole="button" accessibilityHint="Corriger la valeur" onPress={onPress} style={({ pressed }) => [style, pressed ? { backgroundColor: colors.surfaceAlt } : null]}>{content}</Pressable>;
}

// Liste simple : un filet entre deux lignes, jamais au-dessus ET en dessous.
export function ListRow({ label, value, aside, last }: { label: string; value: string; aside?: ReactNode; last?: boolean }) {
  const { colors, surface } = useSkin();
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'flex-start', gap: surface.space(3), paddingVertical: surface.space(3),
      borderBottomWidth: last ? 0 : surface.hairline, borderBottomColor: colors.hairline,
    }}>
      <View style={{ flex: 1, gap: 2 }}>
        <T variant="label">{label}</T>
        <T variant="body">{value}</T>
      </View>
      {aside}
    </View>
  );
}

export function Tag({ children, tone }: { children: ReactNode; tone?: 'muted' | 'warn' | 'user' }) {
  const { colors, surface, typography } = useSkin();
  const c = tone === 'warn' ? colors.verdict.sous_conditions : tone === 'user' ? colors.accent : colors.textMuted;
  return (
    <View style={{ borderWidth: surface.hairline, borderColor: c, borderRadius: surface.radius, paddingHorizontal: 5, paddingVertical: 1, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: typography.mono, fontSize: 10, letterSpacing: 0.6, color: c, textTransform: 'uppercase' }}>{children}</Text>
    </View>
  );
}

export function VerdictBadge({ verdict, size = 'md' }: { verdict: VerdictTone; size?: 'sm' | 'md' | 'lg' }) {
  const { colors, surface, typography } = useSkin();
  const fs = size === 'sm' ? 10 : size === 'lg' ? 13 : 11;
  return (
    <View style={{
      alignSelf: 'flex-start', backgroundColor: colors.verdict[verdict], borderRadius: surface.radius,
      paddingHorizontal: size === 'lg' ? 12 : 8, paddingVertical: size === 'sm' ? 3 : size === 'lg' ? 7 : 4,
    }}>
      <Text style={{ fontFamily: typography.monoBold, fontSize: fs, letterSpacing: 0.8, color: colors.onVerdict, textTransform: 'uppercase' }}>
        {VERDICT_LABEL[verdict]}
      </Text>
    </View>
  );
}

// Puce de filtre. `swatch` = carré de couleur (verdict), `count` = compteur à droite.
export function Chip({ label, active, onPress, swatch, count }: { label: string; active?: boolean; onPress?: () => void; swatch?: string; count?: number }) {
  const { colors, surface, typography } = useSkin();
  const fg = active ? colors.background : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={({ pressed }) => [{
        flexDirection: 'row', alignItems: 'center', gap: 6,
        borderWidth: surface.hairline, borderColor: active ? colors.text : colors.hairline, backgroundColor: active ? colors.text : colors.surface,
        borderRadius: surface.radius, paddingHorizontal: 10, paddingVertical: 7,
      }, pressFx(pressed)]}
    >
      {swatch ? <View style={{ width: 8, height: 8, backgroundColor: swatch, borderRadius: surface.radius }} /> : null}
      <Text style={{ fontFamily: typography.mono, fontSize: 12, color: fg }}>{label}</Text>
      {count != null ? <Text style={{ fontFamily: typography.monoBold, fontSize: 12, color: active ? colors.background : colors.textMuted, fontVariant: ['tabular-nums'] }}>{count}</Text> : null}
    </Pressable>
  );
}

// Contrôle segmenté : choix exclusif entre 2 ou 3 vues.
export function Segmented<V extends string>({ options, value, onChange }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  const { colors, surface, typography } = useSkin();
  return (
    <View style={{ flexDirection: 'row', borderWidth: surface.hairline, borderColor: colors.border, borderRadius: surface.radius, padding: 3, gap: 3 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 9, backgroundColor: on ? colors.text : 'transparent', borderRadius: surface.radius }}>
            <Text style={{ fontFamily: on ? typography.monoBold : typography.mono, fontSize: 12, color: on ? colors.background : colors.textMuted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled, icon: Icon }: { label: string; onPress?: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger'; disabled?: boolean; icon?: IconCmp }) {
  const { colors, surface, typography } = useSkin();
  const filled = kind === 'primary';
  const fg = filled ? colors.onAccent : kind === 'danger' ? colors.verdict.incompatible : colors.text;
  const framed = kind === 'primary' || kind === 'secondary';
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [{
      flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
      backgroundColor: filled ? colors.accent : 'transparent',
      borderWidth: framed ? surface.borderStrong : 0, borderColor: filled ? colors.accent : colors.border,
      borderRadius: surface.radius, paddingVertical: framed ? surface.space(3.5) : surface.space(2), paddingHorizontal: surface.space(4),
      alignSelf: framed ? 'stretch' : 'flex-start',
      opacity: disabled ? 0.4 : 1,
    }, pressFx(pressed)]}>
      {Icon ? <Icon size={16} color={fg} weight="bold" /> : null}
      <Text numberOfLines={1} style={{
        fontFamily: typography.monoBold, fontSize: 13, letterSpacing: framed ? 1 : 0.2, textTransform: framed ? 'uppercase' : 'none', color: fg,
        textDecorationLine: framed ? 'none' : 'underline',
      }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, gap = 2, wrap, style }: { children: ReactNode; gap?: number; wrap?: boolean; style?: StyleProp<ViewStyle> }) {
  const { surface } = useSkin();
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: surface.space(gap), flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

// État vide composé : icône, phrase, action.
export function EmptyState({ icon: Icon, title, text, action }: { icon: IconCmp; title: string; text: string; action?: ReactNode }) {
  const { colors, surface } = useSkin();
  return (
    <View style={{ borderWidth: surface.hairline, borderStyle: 'dashed', borderColor: colors.border, borderRadius: surface.radius, padding: surface.space(6), gap: surface.space(3), alignItems: 'flex-start' }}>
      <Icon size={32} color={colors.text} weight="light" />
      <T variant="heading">{title}</T>
      <T variant="muted">{text}</T>
      {action}
    </View>
  );
}

export const styles = StyleSheet.create({ flex1: { flex: 1 } });
