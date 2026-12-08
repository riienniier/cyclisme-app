// Cadran d'instrument de précision : arc gradué de -span à +span degrés, aiguille, plage cible.
// Quand la valeur est dans la cible, le cadran bascule dans la couleur d'accent du skin.
import { View } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';
import { useSkin } from '../theme/ThemeProvider';
import { T } from './ui';
import { fmtDeg } from '../lib/fit';

export function Instrument({ value, target, span = 10, label }: { value: number; target?: [number, number]; span?: number; label: string }) {
  const { colors, surface, typography } = useSkin();
  const ok = target && Number.isFinite(value) && value >= target[0] && value <= target[1];
  const bg = ok ? colors.accent : colors.text;
  const fg = ok ? colors.onAccent : colors.background;
  const W = 300, H = 170, cx = W / 2, cy = 160, R = 130;
  // -span → gauche (180°), +span → droite (0°)
  const pos = (deg: number, r = R) => {
    const t = Math.PI * (1 - (Math.max(-span, Math.min(span, deg)) + span) / (2 * span));
    return { x: cx + r * Math.cos(t), y: cy - r * Math.sin(t) };
  };
  const arc = (a: number, b: number, r: number) => {
    const p = pos(a, r), q = pos(b, r);
    return `M ${p.x} ${p.y} A ${r} ${r} 0 0 1 ${q.x} ${q.y}`;
  };
  const ticks = Array.from({ length: span * 2 + 1 }, (_, i) => i - span);
  const needle = Number.isFinite(value) ? pos(value, R - 8) : null;
  return (
    <View style={{ backgroundColor: bg, borderRadius: surface.radius, padding: surface.space(5), gap: surface.space(2), alignItems: 'center' }}>
      <T variant="label" color={fg} style={{ opacity: 0.75, alignSelf: 'flex-start' }}>{label}</T>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        {target ? <Path d={arc(target[0], target[1], R)} stroke={fg} strokeWidth={10} opacity={0.35} fill="none" /> : null}
        {ticks.map((d) => {
          const a = pos(d, R + 4), b = pos(d, d % 5 === 0 ? R - 14 : R - 6);
          return <Line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={fg} strokeWidth={d === 0 ? 2.5 : 1} opacity={d % 5 === 0 ? 0.9 : 0.5} />;
        })}
        {[-span, 0, span].map((d) => {
          const p = pos(d, R - 28);
          return <SvgText key={d} x={p.x} y={p.y + 4} fill={fg} fontSize={11} fontFamily={typography.mono} textAnchor="middle" opacity={0.7}>{d > 0 ? `+${d}` : d}</SvgText>;
        })}
        {needle ? <Line x1={cx} y1={cy} x2={needle.x} y2={needle.y} stroke={fg} strokeWidth={3} strokeLinecap="round" /> : null}
      </Svg>
      <T variant="stat" color={fg} style={{ fontSize: 56, lineHeight: 62 }}>{Number.isFinite(value) ? fmtDeg(value) : '—'}</T>
      {target ? <T variant="mono" color={fg} style={{ opacity: 0.8 }}>{ok ? 'Dans la cible' : `Cible ${fmtDeg(target[0])} à ${fmtDeg(target[1])}`}</T> : null}
    </View>
  );
}
