'use client';

import { AlertTriangle, ClipboardCheck, History, LayoutGrid, MapPin, Phone, Receipt, Stethoscope } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS, CATALOG_MAP, CLIENT_MARKUP, DTC_DB, LABOR_RATE_CLP } from '@/data/vehicles';
import { SCENARIO_MAP } from '@/data/scenarios';
import { clp } from '@/lib/format';

const URG = { baja: 'text-emerald-300 border-emerald-600/50', media: 'text-amber-300 border-amber-600/50', alta: 'text-red-300 border-red-600/60' };
const KIND_LABEL = { inspeccion: 'INSP', medicion: 'MED', dtc: 'DTC', electrico: 'ELEC', prueba: 'PRUEBA', reparacion: 'REP', alerta: 'ALERTA' };

export function ReceptionStation() {
  const job = useWorkshopStore((s) => s.job)!;
  const openModal = useWorkshopStore((s) => s.openModal);
  const sc = SCENARIO_MAP[job.scenarioId];
  const A = ARCHS[job.archId];

  const lines: { label: string; total: number }[] = [];
  const grouped: Record<string, number> = {};
  Object.values(job.parts).forEach((p) => {
    if (p.isNew && p.catalogId) grouped[p.catalogId] = (grouped[p.catalogId] ?? 0) + 1;
  });
  Object.entries(grouped).forEach(([cid, q]) => {
    const it = CATALOG_MAP[cid];
    if (it) lines.push({ label: `${it.name} ×${Math.ceil(q / it.units)}`, total: Math.round(it.price * CLIENT_MARKUP) * Math.ceil(q / it.units) });
  });
  Object.entries(job.consumablesUsed).forEach(([cid, used]) => {
    const it = CATALOG_MAP[cid];
    if (!it) return;
    lines.push({ label: cid === 'INS-DOT4' ? `DOT 4 (${used} ml)` : `${it.name} ×${used}`, total: Math.round(cid === 'INS-DOT4' ? (it.price / it.units) * used * CLIENT_MARKUP : it.price * used * CLIENT_MARKUP) });
  });
  lines.push({ label: `Mano de obra ${sc.flatRateHours} h`, total: sc.flatRateHours * LABOR_RATE_CLP });
  const total = lines.reduce((a, l) => a + l.total, 0);
  const pct = Math.min(140, (total / job.client.budget) * 100);

  return (
    <div className="scroll-thin grid h-full grid-cols-1 gap-3 overflow-auto p-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3">
        {/* Cliente */}
        <div className="glass p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/10 font-bold text-cyan-300">{job.client.initials}</div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold text-white">{job.client.name}</span>
                <span className={`chip ${URG[job.client.urgency]}`}>URGENCIA {job.client.urgency.toUpperCase()}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] text-slate-400">
                <span>{job.client.occupation}</span>
                <span className="flex items-center gap-1">
                  <MapPin size={11} /> {job.client.comuna}
                </span>
                <span className="flex items-center gap-1 font-mono">
                  <Phone size={11} /> {job.client.phone.slice(0, 9)}•••• ••••
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[9px] uppercase tracking-widest text-slate-500">Presupuesto</div>
              <div className="font-mono text-lg font-bold text-emerald-400">{clp(job.client.budget)}</div>
            </div>
          </div>
          <blockquote className="relative mt-3 rounded-lg border border-orange-500/30 bg-orange-500/5 p-3 pl-4 text-[14px] italic leading-relaxed text-orange-100">
            <span className="absolute -left-0.5 top-2 text-3xl leading-none text-orange-500/60">“</span>
            {job.story}
          </blockquote>
          <div className="mt-2 text-[11px] italic text-slate-400">— {job.client.urgencyNote}</div>
        </div>

        {/* Vehículo */}
        <div className="glass p-4">
          <div className="panel-title mb-3">
            <Stethoscope size={12} /> Vehículo
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-md border-2 border-slate-900 bg-white px-3 py-1 text-center shadow-[0_0_0_2px_#e2e8f0]">
              <div className="font-mono text-xl font-black tracking-[0.18em] text-slate-900">{job.vehicle.plate}</div>
              <div className="text-[8px] font-bold tracking-[0.4em] text-slate-600">CHILE</div>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-1 text-[12px] md:grid-cols-3">
              <Info k="Modelo" v={job.vehicle.model} />
              <Info k="Año" v={String(job.vehicle.year)} />
              <Info k="Kilometraje" v={`${job.vehicle.km.toLocaleString('es-CL')} km`} mono />
              <Info k="Color" v={job.vehicle.color} />
              <Info k="Motor" v={A.engineCode} />
              <Info k="VIN" v={job.vehicle.vin} mono />
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] md:grid-cols-3">
            {Object.entries(A.layout).map(([k, v]) => (
              <div key={k} className="rounded-md border border-slate-800 bg-slate-900/50 px-2 py-1">
                <div className="text-[9px] uppercase tracking-wider text-slate-500">{k}</div>
                <div className="text-slate-300">{v}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="glass p-4">
            <div className="panel-title mb-2">
              <AlertTriangle size={12} /> Síntomas reportados
            </div>
            <ul className="flex flex-col gap-1 text-[12px] text-slate-300">
              {job.symptoms.map((s) => (
                <li key={s} className="flex gap-2">
                  <span className="text-orange-400">▸</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <div className="glass p-4">
            <div className="panel-title mb-2">
              <History size={12} /> Historial de servicio
            </div>
            <ul className="flex flex-col gap-1 text-[12px] text-slate-400">
              {job.history.map((s) => (
                <li key={s} className="flex gap-2">
                  <span className="text-slate-600">•</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="glass flex min-h-[220px] flex-col p-4">
          <div className="panel-title mb-2">
            <ClipboardCheck size={12} /> Hallazgos y evidencias (OT)
          </div>
          <div className="scroll-thin max-h-[300px] flex-1 overflow-auto">
            {job.findings.length === 0 ? (
              <div className="text-[12px] text-slate-500">
                Aún no hay evidencias. Usa la mano para inspeccionar, el pie de metro para medir, el escáner y el multímetro para diagnosticar. Todo queda
                registrado aquí para justificar los cambios ante el cliente.
              </div>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {job.findings.map((f) => (
                  <li key={f.id} className="flex gap-2 text-[12px] leading-snug">
                    <span className={`chip shrink-0 ${f.ok === false ? 'border-red-600/60 text-red-300' : f.ok ? 'border-emerald-600/60 text-emerald-300' : 'border-cyan-600/60 text-cyan-300'}`}>
                      {KIND_LABEL[f.kind]}
                    </span>
                    <span className="text-slate-300">{f.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="glass p-4">
          <div className="panel-title mb-2">Códigos DTC almacenados</div>
          {!job.dtcRead ? (
            <div className="text-[12px] text-slate-500">Sin lectura. Conecta el escáner con el contacto en ON.</div>
          ) : job.dtcStored.length === 0 ? (
            <div className="text-[12px] text-emerald-400">Sin códigos.</div>
          ) : (
            <ul className="flex flex-col gap-1">
              {job.dtcStored.map((c) => (
                <li key={c} className="flex gap-2 text-[12px]">
                  <span className="font-mono font-bold text-amber-400">{c}</span>
                  <span className="text-slate-300">{DTC_DB[c]?.text ?? 'Código del fabricante'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="glass p-4">
          <div className="panel-title mb-2">
            <Receipt size={12} /> Presupuesto en curso
          </div>
          <table className="w-full text-[12px]">
            <tbody>
              {lines.map((l) => (
                <tr key={l.label} className="border-b border-slate-800/60">
                  <td className="py-1 text-slate-300">{l.label}</td>
                  <td className="py-1 text-right font-mono text-slate-200">{clp(l.total)}</td>
                </tr>
              ))}
              <tr>
                <td className="pt-2 font-semibold text-white">Total estimado (IVA incl.)</td>
                <td className="pt-2 text-right font-mono font-bold text-white">{clp(total)}</td>
              </tr>
            </tbody>
          </table>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
            <div className={`h-full ${pct > 115 ? 'bg-red-500' : pct > 90 ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, (pct / 140) * 100)}%` }} />
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
            <span>{Math.round(pct)} % del presupuesto del cliente</span>
            <span>Tolerancia +15 %</span>
          </div>
        </div>

        <button className="btn self-start" onClick={() => openModal('newJob')}>
          <LayoutGrid size={14} /> Tablero de trabajos
        </button>
      </div>
    </div>
  );
}

function Info({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="text-[9px] uppercase tracking-wider text-slate-500">{k}</div>
      <div className={`truncate text-slate-200 ${mono ? 'font-mono text-[11px]' : ''}`}>{v}</div>
    </div>
  );
}
