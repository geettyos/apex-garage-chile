'use client';

import { Dices, Gauge, Wrench } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { SCENARIOS } from '@/data/scenarios';
import { ARCHS } from '@/data/vehicles';
import { clp } from '@/lib/format';

export function JobBoard({ compact }: { compact?: boolean }) {
  const newJob = useWorkshopStore((s) => s.newJob);
  const history = useWorkshopStore((s) => s.history);

  return (
    <div className={`scroll-thin h-full overflow-auto ${compact ? '' : 'p-5'}`}>
      {!compact && (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="font-mono text-[11px] tracking-[0.3em] text-cyan-400">TABLERO DE TRABAJOS</div>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-white">
              Recepción de vehículos <span className="text-orange-500">·</span> Casos clínicos
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">
              Cada ingreso genera un caso único: cliente, lado o cilindro afectado y causa raíz cambian en cada trabajo. Diagnostica con evidencia, repara sin
              «cambiar por cambiar» y entrega con torque y prueba de ruta.
            </p>
          </div>
          <button className="btn-primary px-4 py-2 text-sm" onClick={() => newJob()}>
            <Dices size={16} /> Cliente aleatorio
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {SCENARIOS.map((s) => {
          const A = ARCHS[s.archId];
          return (
            <button
              key={s.id}
              onClick={() => newJob(s.id)}
              className="glass group flex flex-col gap-2 p-4 text-left transition hover:border-orange-500/60 hover:shadow-[0_0_30px_-12px_rgba(249,115,22,0.8)]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-orange-400">{s.code}</span>
                <span className="flex items-center gap-1 font-mono text-[10px] text-slate-500">
                  {'●'.repeat(s.difficulty)}
                  <span className="text-slate-700">{'●'.repeat(3 - s.difficulty)}</span>
                </span>
              </div>
              <div className="text-[15px] font-bold leading-snug text-white group-hover:text-orange-300">{s.title}</div>
              <div className="text-xs text-slate-400">{s.subtitle.replace('{N}', 'N')}</div>
              <div className="flex flex-wrap gap-1.5">
                <span className="chip border-cyan-700/60 text-cyan-300">
                  <Gauge size={10} /> {A.short}
                </span>
                <span className="chip border-slate-700 text-slate-300">
                  <Wrench size={10} /> {s.system}
                </span>
                <span className="chip border-slate-700 text-slate-400">{s.variants.length} variantes</span>
              </div>
              <blockquote className="border-l-2 border-orange-500/60 pl-2 text-[12px] italic text-slate-300">“{s.stories[0]}”</blockquote>
              <div className="mt-auto flex items-center justify-between pt-1 font-mono text-[10px] text-slate-500">
                <span>Presupuesto cliente {clp(s.budgetRange[0])}–{clp(s.budgetRange[1])}</span>
                <span>{s.flatRateHours} h</span>
              </div>
            </button>
          );
        })}
      </div>
      {!compact && history.length > 0 && (
        <div className="mt-6">
          <div className="panel-title mb-2">Historial del taller</div>
          <div className="glass overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/60 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2">Fecha</th>
                  <th className="px-3 py-2">Trabajo</th>
                  <th className="px-3 py-2">Patente</th>
                  <th className="px-3 py-2 text-right">Nota</th>
                  <th className="px-3 py-2 text-right">Utilidad</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 10).map((h) => (
                  <tr key={h.id} className="border-t border-slate-800/70">
                    <td className="px-3 py-1.5 font-mono text-slate-500">{new Date(h.at).toLocaleDateString('es-CL')}</td>
                    <td className="px-3 py-1.5 text-slate-300">{h.title}</td>
                    <td className="px-3 py-1.5 font-mono text-slate-400">{h.plate}</td>
                    <td className={`px-3 py-1.5 text-right font-mono ${h.score >= 75 ? 'text-emerald-400' : h.score >= 60 ? 'text-amber-400' : 'text-red-400'}`}>
                      {h.score} ({h.grade})
                    </td>
                    <td className={`px-3 py-1.5 text-right font-mono ${h.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{clp(h.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
