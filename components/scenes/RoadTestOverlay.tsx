'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Navigation, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';

const DURATION = 9.6;

/** Perfil de velocidad simulado durante la prueba de ruta (km/h). */
const speedAt = (t: number) => {
  if (t < 1.5) return t * 30;
  if (t < 3) return 45 + (t - 1.5) * 10;
  if (t < 4.8) return 60 - (t - 3) * 22;
  if (t < 6.4) return 20 - (t - 4.8) * 5;
  if (t < 8) return 12 + (t - 6.4) * 18;
  return Math.max(0, 40 - (t - 8) * 25);
};

export function RoadTestOverlay() {
  const rt = useWorkshopStore((s) => s.roadTest);
  const finish = useWorkshopStore((s) => s.finishRoadTest);
  const close = useWorkshopStore((s) => s.closeRoadTest);
  const [t, setT] = useState(0);
  const done = useRef(false);

  useEffect(() => {
    if (!rt?.active) return;
    done.current = false;
    const id = setInterval(() => {
      const el = (Date.now() - rt.startedAt) / 1000;
      setT(el);
      if (el >= DURATION && !done.current) {
        done.current = true;
        finish();
      }
    }, 100);
    return () => clearInterval(id);
  }, [rt?.active, rt?.startedAt, finish]);

  const elapsed = rt?.active ? t : DURATION;
  const events = rt ? rt.result.events.filter((e) => e.at <= elapsed) : [];
  const speed = rt?.active ? speedAt(t) : 0;
  const curve = elapsed > 5.2 && elapsed < 6.6;

  return (
    <AnimatePresence>
      {rt && (
        <motion.div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center md:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="hud w-full max-w-4xl overflow-hidden bg-[#0f172a]/95" initial={{ y: 30 }} animate={{ y: 0 }}>
            <div className="flex items-center justify-between border-b border-slate-700/60 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Navigation size={18} className="text-sky-400" /> Prueba de ruta dinámica
              </div>
              {!rt.active && (
                <button className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:text-white" aria-label="Cerrar" onClick={close}>
                  <X size={18} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-0 md:grid-cols-[1.1fr_1fr]">
              <div className="relative h-56 overflow-hidden border-slate-700/60 md:h-72 md:border-r bg-gradient-to-b from-slate-900 to-slate-950">
                <svg viewBox="0 0 400 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
                  <defs>
                    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0c4a6e" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#020617" />
                    </linearGradient>
                  </defs>
                  <rect width={400} height={130} fill="url(#sky)" />
                  <path d="M0 130 L60 90 L120 118 L190 70 L260 110 L330 80 L400 120 L400 130 Z" fill="#1e293b" />
                  <motion.g animate={{ x: curve ? -60 : 0 }} transition={{ duration: 0.8 }}>
                    <path d="M140 130 L260 130 L420 300 L-20 300 Z" fill="#111827" />
                    <path d="M200 130 L200 300" stroke="#facc15" strokeWidth={4} strokeDasharray="18 22" className={rt.active ? 'animate-roadDash' : ''} />
                    <path d="M146 130 L-14 300 M254 130 L414 300" stroke="#e2e8f0" strokeWidth={3} opacity={0.6} />
                  </motion.g>
                  <g transform="translate(200,255)">
                    <rect x={-70} y={-18} width={140} height={40} rx={10} fill="#0f172a" stroke="#334155" />
                    <text x={0} y={8} textAnchor="middle" fontSize={22} fill="#0EA5E9" fontFamily="var(--font-mono)">
                      {Math.round(speed)} km/h
                    </text>
                  </g>
                </svg>
                <div className="absolute left-3 top-3 font-mono text-sm text-slate-300">
                  {elapsed < 2.5 ? 'TRAMO URBANO' : elapsed < 5 ? 'BAJADA CON FRENADO' : elapsed < 7 ? 'CURVAS CERRADAS / LOMOS' : 'REGRESO AL TALLER'}
                </div>
                <div className="absolute bottom-0 left-0 h-1 bg-[#FF5A1F]" style={{ width: `${Math.min(100, (elapsed / DURATION) * 100)}%` }} />
              </div>
              <div className="scroll-thin flex max-h-[40dvh] flex-col gap-1.5 overflow-auto p-4 md:h-72 md:max-h-none">
                {events.map((e, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      e.level === 'crit' ? 'border-red-600/60 bg-red-500/10 text-red-200' : e.level === 'warn' ? 'border-amber-600/60 bg-amber-500/10 text-amber-100' : e.level === 'ok' ? 'border-emerald-700/50 bg-emerald-500/5 text-emerald-200' : 'border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="mr-2 font-mono text-sm text-slate-500">T+{e.at.toFixed(1)}s</span>
                    {e.text}
                  </motion.div>
                ))}
                {!rt.active && (
                  <button className="btn-copper mt-auto self-end" onClick={close}>
                    Volver al taller
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
