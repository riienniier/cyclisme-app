import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useSkin } from '../theme/ThemeProvider';
import { Chip, Row, T } from './ui';

export function NumberField({ label, unit, value, onChange }: { label: string; unit?: string; value: number | null; onChange: (v: number | null) => void }) {
  const { colors, surface, typography } = useSkin();
  const [text, setText] = useState(value == null ? '' : String(value));
  return (
    <View style={{ gap: 6, flex: 1, minWidth: 140 }}>
      <T variant="label">{label}</T>
      <Row gap={2}>
        <TextInput
          keyboardType="decimal-pad"
          value={text}
          onChangeText={(t) => {
            setText(t);
            const n = parseFloat(t.replace(',', '.'));
            onChange(Number.isFinite(n) ? n : null);
          }}
          placeholder="—"
          placeholderTextColor={colors.textMuted}
          style={{
            flex: 1, fontFamily: typography.monoBold, fontSize: 20, color: colors.text, paddingVertical: 8,
            borderBottomWidth: surface.borderStrong, borderBottomColor: colors.border,
          }}
        />
        {unit ? <T variant="mono" color={colors.textMuted}>{unit}</T> : null}
      </Row>
    </View>
  );
}

export function TextField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const { colors, surface, typography } = useSkin();
  return (
    <View style={{ gap: 6 }}>
      <T variant="label">{label}</T>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={{ fontFamily: typography.display, fontSize: 18, color: colors.text, paddingVertical: 8, borderBottomWidth: surface.borderStrong, borderBottomColor: colors.border }}
      />
    </View>
  );
}

export function ChoiceField<V extends string>({ label, options, value, onChange }: { label: string; options: { value: V; label: string }[]; value: V | null; onChange: (v: V | null) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <T variant="label">{label}</T>
      <Row wrap gap={2}>
        {options.map((o) => (
          <Chip key={o.value} label={o.label} active={value === o.value} onPress={() => onChange(value === o.value ? null : o.value)} />
        ))}
      </Row>
    </View>
  );
}
