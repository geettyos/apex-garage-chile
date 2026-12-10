/* Generadores de forma de onda sincronizados con RPM (osciloscopio). */
import type { WaveType } from '@/types/simulator';

const frac = (x: number) => x - Math.floor(x);
const noise = (a: number) => (Math.random() - 0.5) * 2 * a;
const hash = (n: number) => frac(Math.sin(n * 127.1) * 43758.5453);

export interface WaveCtx {
  rpm: number;
  fault: string | null;
  railMPa: number;
  cylinder?: number;
}

/** Período "natural" de la señal para estabilizar el disparo (trigger). */
export function wavePeriod(w: WaveType, rpm: number): number {
  const rev = 60 / Math.max(rpm, 60);
  switch (w) {
    case 'ckpInductive':
    case 'ckpHall':
      return rev;
    case 'cmpHall':
    case 'injectorGas':
    case 'injectorDiesel':
    case 'ignitionPrimary':
      return rev * 2;
    case 'pwm':
      return 1 / 200;
    case 'railSensor':
      return 0.1;
    case 'o2':
      return 1.2;
    case 'alternator':
      return rev / 3 / 6;
  }
}

export function sampleWave(w: WaveType, t: number, c: WaveCtx): number {
  const rpm = Math.max(c.rpm, 0);
  if (w === 'o2' && rpm < 20) return 0.45 + noise(0.005);
  if (w === 'alternator' && rpm < 20) return 12.5 + noise(0.01);
  if (rpm < 20 && w !== 'pwm') return w === 'cmpHall' || w === 'ckpHall' ? 5 : w === 'injectorGas' || w === 'ignitionPrimary' ? 12.4 : noise(0.02);
  const f = c.fault;
  const revs = (t * rpm) / 60;
  switch (w) {
    case 'ckpInductive': {
      if (f === 'open') return noise(0.03);
      const tooth = frac(revs) * 60;
      const amp = Math.min(14, Math.max(0.9, (rpm / 800) * 5.2)) * (f === 'sulfated' ? 0.16 : 1);
      if (f === 'chafed' && hash(Math.floor(t * 9)) < 0.45) return noise(0.04);
      if (f === 'sulfated' && hash(Math.floor(t * 14)) < 0.3) return noise(0.03);
      if (tooth >= 58) return amp * 1.35 * Math.sin(Math.PI * ((tooth - 58) / 2)) * -1 + noise(0.05);
      return amp * Math.sin(2 * Math.PI * frac(tooth)) + noise(0.05);
    }
    case 'ckpHall': {
      if (f) return f === 'open' ? 5 : 0;
      const tooth = frac(revs) * 36;
      if (tooth >= 34) return 5 + noise(0.04);
      return (frac(tooth) < 0.5 ? 5 : 0.2) + noise(0.04);
    }
    case 'cmpHall': {
      if (f) return 5 + noise(0.03);
      const ph = frac(revs / 2);
      return (ph < 0.22 || (ph > 0.5 && ph < 0.58) ? 0.2 : 5) + noise(0.04);
    }
    case 'injectorGas': {
      if (f) return noise(0.05);
      const period = (60 / rpm) * 2;
      const ph = frac(t / period + (c.cylinder ?? 1) * 0.25) * period * 1000; // ms
      const pw = 2.8 + Math.min(4, rpm / 1500);
      if (ph < pw) return 0.4 + noise(0.05);
      const d = ph - pw;
      if (d < 0.35) return 66 * Math.exp(-d / 0.18) + 12.4;
      if (d < 1.6) return 12.4 + 6 * Math.exp(-(d - 0.35) / 0.4) * Math.sin(d * 30);
      return 12.4 + noise(0.06);
    }
    case 'injectorDiesel': {
      if (f) return noise(0.05);
      const period = (60 / rpm) * 2;
      const ph = frac(t / period + (c.cylinder ?? 1) * 0.25) * period * 1000;
      if (ph < 0.12) return 64 + noise(0.5);
      if (ph < 0.75) return 12 + 2 * Math.sin(ph * 90) + noise(0.3);
      if (ph < 0.85) return -18 * Math.exp(-(ph - 0.75) / 0.04);
      return noise(0.08);
    }
    case 'ignitionPrimary': {
      const period = (60 / rpm) * 2;
      const ph = frac(t / period + (c.cylinder ?? 1) * 0.25) * period * 1000;
      const dwell = 3.2;
      if (ph < dwell) return 0.6 + noise(0.05);
      const d = ph - dwell;
      if (f) {
        if (d < 0.08) return 390;
        if (d < 1.2) return 12.4 + 60 * Math.exp(-d / 0.25) * Math.sin(d * 55);
        return 12.4 + noise(0.1);
      }
      if (d < 0.05) return 330;
      if (d < 1.6) return 38 + noise(2) + 30 * Math.exp(-d / 0.08);
      if (d < 3.2) return 12.4 + 22 * Math.exp(-(d - 1.6) / 0.35) * Math.sin((d - 1.6) * 40);
      return 12.4 + noise(0.08);
    }
    case 'railSensor': {
      const base = 0.5 + (c.railMPa / 180) * 4;
      if (f) return base + (hash(Math.floor(t * 60)) < 0.25 ? noise(2) : 0) + noise(0.15);
      return base + 0.03 * Math.sin(2 * Math.PI * t * (rpm / 60) * 1.5) + noise(0.008);
    }
    case 'o2': {
      if (f) return 0.45 + 0.02 * Math.sin(t * 3) + noise(0.008);
      const ph = frac(t / 1.2);
      const v = ph < 0.5 ? 0.15 + 0.7 * Math.min(1, ph * 6) : 0.85 - 0.7 * Math.min(1, (ph - 0.5) * 6);
      return v + noise(0.015);
    }
    case 'alternator': {
      const ripple = Math.abs(Math.sin(2 * Math.PI * revs * 3 * 6));
      if (f) return 12.2 + 0.25 * ripple * (hash(Math.floor(revs * 18)) < 0.4 ? 2.4 : 0.4) + noise(0.02);
      return 14.05 + 0.18 * ripple + noise(0.01);
    }
    case 'pwm': {
      if (f) return 13.8 + noise(0.05);
      if (rpm < 20) return 13.8;
      return (frac(t * 200) < 0.38 ? 0.3 : 13.8) + noise(0.05);
    }
  }
}

export const WAVE_DEFAULTS: Record<WaveType, { vdiv: number; msdiv: number }> = {
  ckpInductive: { vdiv: 2, msdiv: 10 },
  ckpHall: { vdiv: 2, msdiv: 10 },
  cmpHall: { vdiv: 2, msdiv: 20 },
  injectorGas: { vdiv: 20, msdiv: 2 },
  injectorDiesel: { vdiv: 20, msdiv: 0.5 },
  ignitionPrimary: { vdiv: 100, msdiv: 1 },
  railSensor: { vdiv: 1, msdiv: 20 },
  pwm: { vdiv: 5, msdiv: 2 },
  o2: { vdiv: 0.2, msdiv: 200 },
  alternator: { vdiv: 0.5, msdiv: 1 },
};
