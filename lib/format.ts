export const clp = (n: number) =>
  '$' + Math.round(n).toLocaleString('es-CL', { maximumFractionDigits: 0 });

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Reemplaza {S} {O} {N} {M} en textos/ids. */
export function resolvePh(text: string, ph: { S: string; O: string; N: number; M: number }) {
  return text.replace(/\{S\}/g, ph.S).replace(/\{O\}/g, ph.O).replace(/\{N\}/g, String(ph.N)).replace(/\{M\}/g, String(ph.M));
}

export const sideName = (s: string) => (s === 'L' ? 'izquierdo' : 'derecho');

/** Versión legible para textos: {S} → (izq.) / (der.). */
export function resolveText(text: string, ph: { S: string; O: string; N: number; M: number }) {
  const side = (s: string) => (s === 'L' ? '(izq.)' : '(der.)');
  return text.replace(/\{S\}/g, side(ph.S)).replace(/\{O\}/g, side(ph.O)).replace(/\{N\}/g, String(ph.N)).replace(/\{M\}/g, String(ph.M));
}

export function formatOhm(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(2)} kΩ`;
  if (v < 10) return `${v.toFixed(2)} Ω`;
  return `${v.toFixed(1)} Ω`;
}
