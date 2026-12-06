import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useSkin } from '../theme/ThemeProvider';
import { Chip, Row, T } from './ui';

// Libellé au-dessus, valeur en police technique, unité à droite, erreur en dessous.
export function NumberField({ label, unit, value, onChange }: { label: string; unit?: string; value: number | null; onChange: (v: number | null) => void }) {
  const { colors, surface, typography } = useSkin();
  const [text, setText] = useState(value == null ? '' : String(value));
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6, flex: 1, minWidth: 92 }}>
      <T variant="label">{label}</T>
      <Row gap={1} style={{ borderBottomWidth: focus ? 2 : surface.hairline, borderBottomColor: focus ? colors.accent : colors.border }}>
        <TextInput
          accessibilityLabel={label}
          keyboardType="decimal-pad"
          value={text}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onChangeText={(t) => {
            setText(t);
            const n = parseFloat(t.replace(',', '.'));
            onChange(Number.isFinite(n) ? n : null);
          }}
          placeholderTextColor={colors.textMuted}
          style={{ flex: 1, minWidth: 0, fontFamily: typography.monoBold, fontSize: 22, color: colors.text, paddingVertical: 8, fontVariant: ['tabular-nums'] }}
        />
        {unit ? <T variant="mono" color={colors.textMuted}>{unit}</T> : null}
      </Row>
    </View>
  );
}

export function TextField({ label, value, onChange, placeholder, error, keyboardType, autoComplete }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; error?: string | null;
  keyboardType?: 'default' | 'email-address' | 'number-pad'; autoComplete?: 'email' | 'one-time-code' | 'off';
}) {
  const { colors, surface, typography } = useSkin();
  const [focus, setFocus] = useState(false);
  const line = error ? colors.verdict.incompatible : focus ? colors.accent : colors.border;
  return (
    <View style={{ gap: 6 }}>
      <T variant="label">{label}</T>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType}
        autoComplete={autoComplete}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
        style={{ fontFamily: typography.display, fontSize: 18, color: colors.text, paddingVertical: 8, borderBottomWidth: focus || error ? 2 : surface.hairline, borderBottomColor: line }}
      />
      {error ? <T variant="muted" color={colors.verdict.incompatible}>{error}</T> : null}
    </View>
  );
}

export function ChoiceField<V extends string>({ label, options, value, onChange }: { label: string; options: { value: V; label: string }[]; value: V | null; onChange: (v: V | null) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <T variant="label">{label}</T>
      <Row wrap gap={2}>
        {options.map((o) => (
          <Chip key={o.value} label={o.label} active={value === o.value} onPress={() => onChange(value === o.value ? null : o.value)} />
        ))}
      </Row>
    </View>
  );
}
