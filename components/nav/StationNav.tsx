'use client';

import { Car, ClipboardList, Cog, Package, Warehouse } from 'lucide-react';
import type { ReactNode } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import type { StationId } from '@/types/simulator';
import { CORNERS } from '@/types/simulator';
import { CATALOG_MAP } from '@/data/vehicles';
import { SCENARIO_MAP } from '@/data/scenarios';

interface Tab {
  id: StationId;
  num: string;
  name: string;
  icon: ReactNode;
}

const TABS: Tab[] = [
  { id: 'reception', num: '1', name: 'Recepción & OT', icon: <ClipboardList size={18} /> },
  { id: 'cabin', num: '2', name: 'Cabina & Prueba Dinámica', icon: <Car size={18} /> },
  { id: 'engine', num: '3', name: 'Vano Motor & Autotrónica', icon: <Cog size={18} /> },
  { id: 'lift', num: '4', name: 'Elevador & Trenes', icon: <Warehouse size={18} /> },
];

export function StationNav() {
  const job = useWorkshopStore((s) => s.job);
  const station = useWorkshopStore((s) => s.station);
  const setStation = useWorkshopStore((s) => s.setStation);

  const status = (id: StationId): { text: string; color: string } => {
    if (!job) return { text: '—', color: 'bg-slate-700' };
    switch (id) {
      case 'reception':
        return { text: `${job.findings.length} hallazgos`, color: job.findings.length ? 'bg-cyan-400' : 'bg-slate-600' };
      case 'cabin':
        return job.engine.running
          ? { text: `Motor ${Math.round(job.engine.rpm)} rpm`, color: 'bg-emerald-400' }
          : { text: `Llave ${job.key}`, color: job.key === 'OFF' ? 'bg-slate-600' : 'bg-amber-400' };
      case 'engine': {
        const low = job.brake.reservoirPct < job.brake.minPct;
        return { text: `${job.dtcStored.length} DTC · DOT4 ${Math.round(job.brake.reservoirPct)}%`, color: low || job.dtcStored.length ? 'bg-red-500' : 'bg-emerald-400' };
      }
      case 'lift': {
        const off = CORNERS.filter((c) => !job.parts[`${c}.wheel`].installed).length;
        const open = CORNERS.some((c) => job.parts[`${c}.bleeder`]?.bleeder?.open);
        return { text: `${['Piso', 'Media altura', 'Altura total'][job.lift]}${off ? ` · ${off} rueda(s) fuera` : ''}`, color: open ? 'bg-red-500 animate-blink' : job.lift ? 'bg-orange-400' : 'bg-slate-600' };
      }
    }
  };

  const inv = job ? Object.entries(job.inventory).filter(([, q]) => q > 0) : [];
  const sc = job ? SCENARIO_MAP[job.scenarioId] : null;

  return (
    <nav className="flex min-h-0 flex-col gap-2">
      <div className="glass p-2">
        <div className="panel-title mb-2 px-1">Estaciones</div>
        <div className="flex flex-col gap-1.5">
          {TABS.map((t) => {
            const st = status(t.id);
            const active = station === t.id;
            return (
              <button
                key={t.id}
                disabled={!job}
                onClick={() => setStation(t.id)}
                className={`group relative flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition disabled:opacity-40 ${
                  active ? 'border-orange-500/70 bg-orange-500/10 shadow-[0_0_20px_-8px_rgba(249,115,22,0.9)]' : 'border-slate-800 bg-slate-900/40 hover:border-cyan-600/50'
                }`}
              >
                <span className={active ? 'text-orange-400' : 'text-slate-400 group-hover:text-cyan-400'}>{t.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-semibold text-slate-100">{t.name}</span>
                  <span className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
                    <span className={`h-1.5 w-1.5 rounded-full ${st.color}`} />
                    <span className="truncate">{st.text}</span>
                  </span>
                </span>
                <kbd className="rounded border border-slate-700 px-1 font-mono text-[9px] text-slate-500">{t.num}</kbd>
              </button>
            );
          })}
        </div>
      </div>

      <div className="glass flex min-h-0 flex-1 flex-col p-2">
        <div className="panel-title mb-2 px-1">
          <ClipboardList size={12} /> Orden de trabajo
        </div>
        {job && sc ? (
          <div className="scroll-thin flex min-h-0 flex-1 flex-col gap-2 overflow-auto px-1 text-[11px]">
            <div>
              <div className="font-mono text-[10px] text-orange-400">{sc.code}</div>
              <div className="font-semibold text-slate-100">{sc.title}</div>
              <div className="text-slate-400">{job.vehicle.model}</div>
              <div className="mt-1 inline-flex rounded border border-slate-300 bg-white px-1.5 font-mono text-[11px] font-bold tracking-widest text-slate-900">{job.vehicle.plate}</div>
            </div>
            <div>
              <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">Últimos hallazgos</div>
              {job.findings.length === 0 && <div className="text-slate-600">Sin registros aún. Inspecciona y mide.</div>}
              <ul className="flex flex-col gap-1">
                {job.findings.slice(0, 7).map((f) => (
                  <li key={f.id} className="flex gap-1.5 leading-snug">
                    <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${f.ok === false ? 'bg-red-500' : f.ok ? 'bg-emerald-500' : 'bg-cyan-500'}`} />
                    <span className="text-slate-300">{f.text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-500">
                <Package size={11} /> Bodega
              </div>
              <div className="flex flex-wrap gap-1">
                {inv.length === 0 && <span className="text-slate-600">Vacía</span>}
                {inv.map(([id, q]) => (
                  <span key={id} className="chip border-slate-700 text-slate-300" title={CATALOG_MAP[id]?.name}>
                    {CATALOG_MAP[id]?.name.split(' (')[0].slice(0, 22)} ×{q}
                    {id === 'INS-DOT4' ? 'ml' : ''}
                  </span>
                ))}
              </div>
              {job.orders.length > 0 && <div className="mt-1 font-mono text-[10px] text-cyan-400">🛵 {job.orders.length} pedido(s) en camino…</div>}
            </div>
          </div>
        ) : (
          <div className="px-1 text-[11px] text-slate-500">Sin vehículo en el taller. Elige un trabajo del tablero.</div>
        )}
      </div>
    </nav>
  );
}
