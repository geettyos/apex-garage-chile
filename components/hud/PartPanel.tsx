'use client';

import { Eye, Package, Plug, RotateCcw, ShoppingCart, SprayCan, Wrench } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { CATALOG_MAP, TOOL_MAP } from '@/data/vehicles';
import { inspectionText } from '@/lib/inspection';
import { clp } from '@/lib/format';

export function PartPanelBody() {
  const job = useWorkshopStore((s) => s.job);
  const id = useWorkshopStore((s) => s.selectedPartId);
  const hand = useWorkshopStore((s) => s.handAction);
  const apply = useWorkshopStore((s) => s.applyTool);
  const tool = useWorkshopStore((s) => s.selectedTool);
  const openModal = useWorkshopStore((s) => s.openModal);
  const lastMeasure = useWorkshopStore((s) => s.lastMeasure);
  const p = job && id ? job.parts[id] : null;
  if (!job || !p) return <p className="text-sm text-slate-400">Toca una pieza del vehículo.</p>;

  const f = p.fastener;
  const stock = p.catalogId ? job.inventory[p.catalogId] ?? 0 : 0;
  const insp = p.inspected ? inspectionText(job, p) : null;
  const m = p.measurement;
  const cat = p.catalogId ? CATALOG_MAP[p.catalogId] : null;
  const fState = f ? (f.state === 'factory' ? 'Apriete de fábrica' : f.state === 'removed' ? 'Sueltos' : f.torqued ? `Torque aplicado: ${f.appliedNm ?? f.torqueNm} Nm` : 'Aproximados, falta torque') : null;
  const fColor = f ? (f.state === 'removed' ? 'text-orange-300' : f.state === 'snug' && !f.torqued && f.torqueRequired ? 'text-amber-300' : f.overTorqued ? 'text-red-300' : 'text-emerald-300') : '';

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div>
        <div className="text-base font-semibold leading-snug text-white">{p.label}</div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          <span className={`chip ${p.installed ? 'border-emerald-700/70 text-emerald-300' : 'border-orange-600/70 text-orange-300'}`}>{p.installed ? 'Montada' : p.hanging ? 'Colgada' : 'Desmontada'}</span>
          {p.isNew && <span className="chip border-sky-600/70 text-sky-300">Repuesto nuevo</span>}
          {p.repaired && <span className="chip border-sky-600/70 text-sky-300">Reparada</span>}
          {p.evidence.length > 0 && <span className="chip border-slate-600 text-slate-300">Evidencia: {p.evidence.length}</span>}
        </div>
      </div>

      {f && (
        <div className="rounded-xl border border-slate-700/60 bg-slate-950/40 p-2">
          <div className="text-slate-400">Fijación</div>
          <div className="text-slate-100">{f.label}</div>
          <div className={`font-mono ${fColor}`}>{fState}</div>
          <div className="font-mono text-slate-400">
            {f.torqueRequired ? `Especificación ${f.torqueNm} Nm · ` : ''}
            {f.tools.map((t) => TOOL_MAP[t].short).join(' / ')}
            {f.sizeMm && f.tools.some((t) => TOOL_MAP[t].sized) ? ` · ${f.sizeMm} mm` : ''}
          </div>
        </div>
      )}
      {p.connector && (
        <div className="flex items-center gap-2 font-mono">
          <Plug size={16} className="shrink-0 text-slate-400" />
          <span className="text-slate-300">{p.connector.label}:</span>
          <span className={p.connector.connected ? 'text-emerald-300' : 'text-orange-300'}>{p.connector.connected ? 'conectado' : 'DESCONECTADO'}</span>
        </div>
      )}
      {p.bleeder && (
        <div className="font-mono text-slate-200">
          Despiche {p.bleeder.sizeMm} mm: <span className={p.bleeder.open ? 'text-amber-300' : 'text-emerald-300'}>{p.bleeder.open ? 'ABIERTO' : 'cerrado'}</span> · manguera {p.bleeder.hose ? 'conectada' : 'no'}
        </div>
      )}
      {m && (
        <div className="rounded-xl border border-slate-700/60 bg-slate-950/40 p-2 font-mono">
          <div className="font-sans text-slate-400">{m.label}</div>
          <div className="text-slate-200">
            Nominal {m.nominal.toFixed(1)} mm · {m.limitType === 'min' ? 'mínimo' : 'máximo'} {m.limit.toFixed(1)} mm
          </div>
          {p.measuredValue != null && (
            <div className={`text-lg ${lastMeasure?.partLabel === p.label && lastMeasure.out ? 'text-red-300' : 'text-sky-300'}`}>
              Medido: {p.measuredValue.toFixed(2)} mm {lastMeasure?.partLabel === p.label ? (lastMeasure.out ? '· FUERA DE NORMA' : '· en norma') : ''}
            </div>
          )}
        </div>
      )}
      {insp && (
        <div className={`flex gap-2 leading-relaxed ${insp.alert ? 'text-amber-200' : 'text-slate-300'}`}>
          <Eye size={16} className="mt-0.5 shrink-0" />
          <span>{insp.text}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button className="btn" onClick={() => apply(p.id)} title={TOOL_MAP[tool].description}>
          <Wrench size={16} /> Usar {TOOL_MAP[tool].short.toLowerCase()}
        </button>
        {p.connector && (
          <button className="btn" onClick={() => hand(p.id, 'toggleConnector')}>
            <Plug size={16} /> {p.connector.connected ? 'Desconectar' : 'Conectar'}
          </button>
        )}
        {p.removable && p.installed && (
          <button className="btn" onClick={() => hand(p.id, 'remove')}>
            <Package size={16} /> Desmontar
          </button>
        )}
        {p.removable && !p.installed && (
          <>
            <button className="btn" onClick={() => hand(p.id, 'installOriginal')}>
              <RotateCcw size={16} /> Montar original
            </button>
            {cat &&
              (stock > 0 ? (
                <button className="btn-electric" onClick={() => hand(p.id, 'installNew')}>
                  <Package size={16} /> Montar nuevo ({stock} en bodega)
                </button>
              ) : (
                <button className="btn" onClick={() => openModal('store')}>
                  <ShoppingCart size={16} /> Pedir repuesto · {clp(cat.price)}
                </button>
              ))}
          </>
        )}
        {p.repairTool && !p.repaired && (
          <button className="btn" onClick={() => hand(p.id, 'repair')} title={p.repairLabel}>
            <SprayCan size={16} /> {p.repairTool === 'cleaner' ? 'Limpiar con limpiacontactos' : 'Empalmar con huincha'}
          </button>
        )}
        {p.kind === 'primer' && (
          <button className="btn" onClick={() => hand(p.id, 'prime')}>
            Bombear bombín
          </button>
        )}
      </div>
    </div>
  );
}
