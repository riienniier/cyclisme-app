// Angle d'inclinaison en temps réel à partir de l'accéléromètre (expo-sensors).
// Lissage passe-bas, zéro de calibration et inversion du sens (les axes diffèrent selon les téléphones).
import { useEffect, useRef, useState } from 'react';
import { Accelerometer } from 'expo-sensors';
import { smooth, tiltFromGravity } from '../../engine/fit';

export function useTilt(axis: 'pitch' | 'roll') {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [raw, setRaw] = useState(NaN);
  const [zero, setZero] = useState(0);
  const [inverted, setInverted] = useState(false);
  const last = useRef(NaN);

  useEffect(() => {
    let sub: { remove: () => void } | null = null;
    let cancelled = false;
    Accelerometer.isAvailableAsync()
      .then((ok) => {
        if (cancelled) return;
        setAvailable(ok);
        if (!ok) return;
        Accelerometer.setUpdateInterval(60);
        sub = Accelerometer.addListener((g) => {
          const v = smooth(last.current, tiltFromGravity(g, axis), 0.15);
          last.current = v;
          setRaw(v);
        });
      })
      .catch(() => !cancelled && setAvailable(false));
    return () => { cancelled = true; sub?.remove(); };
  }, [axis]);

  const value = Number.isFinite(raw) ? (inverted ? -1 : 1) * (raw - zero) : NaN;
  return {
    available,
    value: Number.isFinite(value) ? Math.round(value * 10) / 10 : NaN,
    calibrate: () => Number.isFinite(raw) && setZero(raw),
    resetZero: () => setZero(0),
    zeroed: zero !== 0,
    inverted,
    toggleInvert: () => setInverted((v) => !v),
  };
}
