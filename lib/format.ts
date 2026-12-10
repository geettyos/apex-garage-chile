export const clp = (n: number) =>
  '$' + Math.round(n).toLocaleString('es-CL', { maximumFractionDigits: 0 });

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export interface CasePh {
  /** Lado afectado L/R */
  S: 'L' | 'R';
  /** Lado opuesto */
  O: 'L' | 'R';
  /** Eje F/R */
  A: 'F' | 'R';
  /** Cilindro principal y secundario */
  N: number;
  M: number;
}

/** Reemplaza {S} {O} {A} {N} {M} en identificadores de piezas. */
export function resolveId(text: string, ph: CasePh) {
  return text.replace(/\{S\}/g, ph.S).replace(/\{O\}/g, ph.O).replace(/\{A\}/g, ph.A).replace(/\{N\}/g, String(ph.N)).replace(/\{M\}/g, String(ph.M));
}

/** Versión legible: {LADO} izquierdo/derecho · {LADO_O} · {EJE} delantero/trasero · {N} {M}. */
export function resolveText(text: string, ph: CasePh) {
  const lado = (s: string) => (s === 'L' ? 'izquierdo' : 'derecho');
  const ladoA = (s: string) => (s === 'L' ? 'izquierda' : 'derecha');
  return text
    .replace(/\{LADO\}/g, lado(ph.S))
    .replace(/\{LADA\}/g, ladoA(ph.S))
    .replace(/\{LADO_O\}/g, lado(ph.O))
    .replace(/\{EJE\}/g, ph.A === 'F' ? 'delantero' : 'trasero')
    .replace(/\{EJEA\}/g, ph.A === 'F' ? 'delantera' : 'trasera')
    .replace(/\{N\}/g, String(ph.N))
    .replace(/\{M\}/g, String(ph.M));
}

export const sideName = (s: string) => (s === 'L' ? 'izquierdo' : 'derecho');

export function formatOhm(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(2)} kΩ`;
  if (v < 10) return `${v.toFixed(2)} Ω`;
  return `${v.toFixed(1)} Ω`;
}
