'use client';

import { Crosshair, Plug, Wrench } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { CATALOG_MAP, TOOL_MAP } from '@/data/vehicles';
import { inspectionText } from '@/lib/inspection';

export function PartInspector() {
  const job = useWorkshopStore((s) => s.job);
  const id = useWorkshopStore((s) => s.selectedPartId);
  const hand = useWorkshopStore((s) => s.handAction);
  const openModal = useWorkshopStore((s) => s.openModal);
  const p = job && id ? job.parts[id] : null;

  if (!job || !p) {
    return (
      <div className="glass flex flex-col p-3">
        <div className="panel-title mb-1">
          <Crosshair size={12} /> Pieza seleccionada
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Elige una herramienta y haz clic en una pieza del lienzo. Con la <b className="text-slate-300">Mano</b> inspeccionas; desde aquí desmontas, montas el original o un repuesto nuevo, conectas enchufes y reparas.
        </p>
      </div>
    );
  }

  const f = p.fastener;
  const stock = p.catalogId ? job.inventory[p.catalogId] ?? 0 : 0;
  const insp = p.inspected ? inspectionText(job, p) : null;
  const m = p.measurement;
  const fState = f ? (f.state === 'factory' ? 'Apriete de fábrica' : f.state === 'removed' ? 'Sueltos / fuera' : f.torqued ? `Torque OK ${f.appliedNm ?? f.torqueNm} Nm` : 'Aproximado, sin torque') : null;

  return (
    <div className="glass flex min-h-0 flex-col p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="panel-title">
            <Crosshair size={12} /> Pieza seleccionada
          </div>
          <div className="truncate text-sm font-semibold text-white">{p.label}</div>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-1">
          <span className={`chip ${p.installed ? 'border-emerald-700/60 text-emerald-300' : 'border-orange-600/60 text-orange-300'}`}>{p.installed ? 'MONTADA' : p.hanging ? 'COLGADA' : 'DESMONTADA'}</span>
          {p.isNew && <span className="chip border-cyan-600/60 text-cyan-300">NUEVA</span>}
          {p.repaired && <span className="chip border-cyan-600/60 text-cyan-300">REPARADA</span>}
          {p.evidence.length > 0 && <span className="chip border-slate-700 text-slate-400">evid: {p.evidence.join(', ')}</span>}
        </div>
      </div>
      <div className="scroll-thin mt-1.5 grid min-h-0 flex-1 grid-cols-1 gap-x-3 gap-y-1 overflow-auto text-[11px] md:grid-cols-2">
        <div className="flex flex-col gap-1">
          {f && (
            <div>
              <span className="text-slate-500">Fijación: </span>
              <span className="text-slate-300">{f.label}</span>
              <div className="font-mono text-[10px]">
                <span className={f.state === 'snug' && !f.torqued && f.torqueRequired ? 'text-amber-400' : f.state === 'removed' ? 'text-orange-400' : 'text-emerald-400'}>{fState}</span>
                {f.torqueRequired && <span className="text-slate-500"> · spec {f.torqueNm} Nm</span>}
                <span className="text-slate-500"> · {f.tools.map((t) => TOOL_MAP[t].short).join('/')}</span>
              </div>
            </div>
          )}
          {p.connector && (
            <div className="font-mono text-[10px]">
              <Plug size={10} className="mr-1 inline" />
              {p.connector.label}: <span className={p.connector.connected ? 'text-emerald-400' : 'text-orange-400'}>{p.connector.connected ? 'conectado' : 'DESCONECTADO'}</span>
            </div>
          )}
          {p.bleeder && (
            <div className="font-mono text-[10px] text-slate-300">
              Despiche {p.bleeder.sizeMm} mm: <span className={p.bleeder.open ? 'text-amber-400' : 'text-emerald-400'}>{p.bleeder.open ? 'ABIERTO' : 'cerrado'}</span> · manguera {p.bleeder.hose ? 'sí' : 'no'}
            </div>
          )}
          {m && (
            <div className="font-mono text-[10px] text-slate-400">
              {m.label}: nominal {m.nominal} / {m.limitType === 'min' ? 'mín' : 'máx'} {m.limit} mm
              {p.measuredValue != null && <span className="text-cyan-300"> · medido {p.measuredValue.toFixed(2)} mm</span>}
            </div>
          )}
          {insp && <div className={insp.alert ? 'text-amber-300' : 'text-slate-400'}>👁 {insp.text}</div>}
        </div>
        <div className="flex flex-wrap content-start gap-1">
          {p.connector && p.kind !== 'battery' && (
            <button className="btn px-2 py-1 text-[10px]" onClick={() => hand(p.id, 'toggleConnector')}>
              <Plug size={11} /> {p.connector.connected ? 'Desconectar enchufe' : 'Conectar enchufe'}
            </button>
          )}
          {p.removable && p.installed && (
            <button className="btn px-2 py-1 text-[10px]" onClick={() => hand(p.id, 'remove')}>
              Desmontar
            </button>
          )}
          {p.removable && !p.installed && (
            <>
              <button className="btn px-2 py-1 text-[10px]" onClick={() => hand(p.id, 'installOriginal')}>
                Montar original
              </button>
              {p.catalogId && (
                <button className={`btn px-2 py-1 text-[10px] ${stock ? 'border-cyan-600/60 text-cyan-200' : ''}`} onClick={() => (stock ? hand(p.id, 'installNew') : openModal('store'))} title={CATALOG_MAP[p.catalogId]?.name}>
                  {stock ? `Montar NUEVO (stock ${stock})` : 'Pedir repuesto…'}
                </button>
              )}
            </>
          )}
          {p.repairKit && !p.repaired && (
            <button className="btn px-2 py-1 text-[10px]" onClick={() => hand(p.id, 'repair')} title={p.repairLabel}>
              <Wrench size={11} /> Reparar ({(job.inventory[p.repairKit] ?? 0) > 0 ? 'kit en bodega' : 'falta kit'})
            </button>
          )}
          {p.kind === 'primer' && (
            <button className="btn px-2 py-1 text-[10px]" onClick={() => hand(p.id, 'prime')}>
              Bombear bombín
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
