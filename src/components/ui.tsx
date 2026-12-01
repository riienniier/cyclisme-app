// Composants de base. Tout passe par useSkin() : aucune couleur, police ou rayon en dur.
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type TextProps, type ViewStyle, type StyleProp } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSkin } from '../theme/ThemeProvider';
import type { VerdictTone } from '../theme/tokens';
import { VERDICT_LABEL } from '../../engine/compat';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'muted' | 'label' | 'mono' | 'monoBig';

export function T({ variant = 'body', style, color, ...rest }: TextProps & { variant?: Variant; color?: string }) {
  const { colors, typography: t } = useSkin();
  const v: Record<Variant, object> = {
    display: { fontFamily: t.displayBold, fontSize: t.scale.xxl, letterSpacing: t.tracking.title, lineHeight: t.scale.xxl * 1.02 },
    title: { fontFamily: t.displayBold, fontSize: t.scale.xl, letterSpacing: t.tracking.title / 2, lineHeight: t.scale.xl * 1.1 },
    heading: { fontFamily: t.display, fontSize: t.scale.lg, lineHeight: t.scale.lg * 1.25 },
    body: { fontFamily: t.text, fontSize: t.scale.md, lineHeight: t.scale.md * 1.4 },
    muted: { fontFamily: t.text, fontSize: t.scale.sm, lineHeight: t.scale.sm * 1.4, color: colors.textMuted },
    label: { fontFamily: t.mono, fontSize: t.scale.xs, letterSpacing: t.tracking.label, textTransform: 'uppercase', color: colors.textMuted },
    mono: { fontFamily: t.mono, fontSize: t.scale.sm, lineHeight: t.scale.sm * 1.4 },
    monoBig: { fontFamily: t.monoBold, fontSize: t.scale.xl },
  };
  return <Text {...rest} style={[{ color: colors.text }, v[variant], color ? { color } : null, style]} />;
}

export function Screen({ children, padded = true }: { children: ReactNode; padded?: boolean }) {
  const { colors, surface } = useSkin();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: padded ? surface.space(4) : 0, paddingBottom: insets.bottom + surface.space(10), gap: surface.space(4) }}
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const { colors, surface } = useSkin();
  const base: ViewStyle = {
    backgroundColor: colors.surface, borderColor: colors.border, borderWidth: surface.borderStrong,
    borderRadius: surface.radius, padding: surface.space(4), gap: surface.space(2),
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, { opacity: pressed ? 0.75 : 1 }, style]}>
      {children}
    </Pressable>
  );
}

// Titre de section façon fiche atelier : « 01 — INTERFACES ────────── »
export function Section({ index, title, right }: { index?: string; title: string; right?: ReactNode }) {
  const { colors, surface } = useSkin();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: surface.space(2), marginTop: surface.space(2) }}>
      <T variant="label" color={colors.text}>{index ? `${index} — ` : ''}{title}</T>
      <View style={{ flex: 1, height: surface.hairline, backgroundColor: colors.hairline }} />
      {right}
    </View>
  );
}

// Ligne de tableau de spécifications (étiquette industrielle).
export function SpecRow({ label, value, tag, last, onPress }: { label: string; value: string; tag?: ReactNode; last?: boolean; onPress?: () => void }) {
  const { colors, surface } = useSkin();
  const content = (
    <View style={{
      flexDirection: 'row', paddingVertical: surface.space(2.5), paddingHorizontal: surface.space(3), gap: surface.space(3),
      borderBottomWidth: last ? 0 : surface.hairline, borderBottomColor: colors.hairline, alignItems: 'flex-start',
    }}>
      <T variant="muted" style={{ flex: 1 }}>{label}</T>
      <View style={{ flex: 1.3, alignItems: 'flex-end', gap: 4 }}>
        <T variant="mono" style={{ textAlign: 'right' }}>{value}</T>
        {tag}
      </View>
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

export function SpecTable({ children }: { children: ReactNode }) {
  const { colors, surface } = useSkin();
  return (
    <View style={{ borderWidth: surface.borderStrong, borderColor: colors.border, borderRadius: surface.radius, backgroundColor: colors.surface }}>
      {children}
    </View>
  );
}

export function Tag({ children, tone }: { children: ReactNode; tone?: 'muted' | 'warn' | 'user' }) {
  const { colors, surface, typography } = useSkin();
  const c = tone === 'warn' ? colors.verdict.sous_conditions : tone === 'user' ? colors.accent : colors.textMuted;
  return (
    <View style={{ borderWidth: surface.hairline, borderColor: c, borderRadius: surface.radius, paddingHorizontal: 5, paddingVertical: 1 }}>
      <Text style={{ fontFamily: typography.mono, fontSize: 10, letterSpacing: 0.6, color: c, textTransform: 'uppercase' }}>{children}</Text>
    </View>
  );
}

export function VerdictBadge({ verdict, size = 'md' }: { verdict: VerdictTone; size?: 'sm' | 'md' }) {
  const { colors, surface, typography } = useSkin();
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: colors.verdict[verdict], borderRadius: surface.radius, paddingHorizontal: 8, paddingVertical: size === 'sm' ? 2 : 4 }}>
      <Text style={{ fontFamily: typography.monoBold, fontSize: size === 'sm' ? 10 : 11, letterSpacing: 0.8, color: colors.onVerdict, textTransform: 'uppercase' }}>
        {VERDICT_LABEL[verdict]}
      </Text>
    </View>
  );
}

export function Chip({ label, active, onPress, color }: { label: string; active?: boolean; onPress?: () => void; color?: string }) {
  const { colors, surface, typography } = useSkin();
  const bg = active ? color ?? colors.text : 'transparent';
  return (
    <Pressable onPress={onPress} style={{
      borderWidth: surface.hairline, borderColor: active ? bg : colors.border, backgroundColor: bg,
      borderRadius: surface.radius, paddingHorizontal: 10, paddingVertical: 6,
    }}>
      <Text style={{ fontFamily: typography.mono, fontSize: 12, color: active ? colors.background : colors.text }}>{label}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled }: { label: string; onPress?: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean }) {
  const { colors, surface, typography } = useSkin();
  const bg = kind === 'primary' ? colors.accent : 'transparent';
  const fg = kind === 'primary' ? colors.onAccent : kind === 'danger' ? colors.verdict.incompatible : colors.text;
  return (
    <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => ({
      backgroundColor: bg, borderWidth: surface.borderStrong, borderColor: kind === 'primary' ? colors.accent : fg,
      borderRadius: surface.radius, paddingVertical: surface.space(3.5), alignItems: 'center',
      opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
    })}>
      <Text style={{ fontFamily: typography.monoBold, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase', color: fg }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, gap = 2, wrap, style }: { children: ReactNode; gap?: number; wrap?: boolean; style?: StyleProp<ViewStyle> }) {
  const { surface } = useSkin();
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: surface.space(gap), flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

export const styles = StyleSheet.create({ flex1: { flex: 1 } });
