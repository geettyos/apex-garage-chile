'use client';

import { Cable, Gauge, Info, Ruler, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS, TOOL_MAP } from '@/data/vehicles';
import { fuelGaugeValue } from '@/lib/vehicleModel';
import { Scanner } from '@/components/tools/Scanner';
import { Multimeter } from '@/components/tools/Multimeter';
import { Oscilloscope } from '@/components/tools/Oscilloscope';
import { ToolIcon } from '@/components/ui/ToolIcon';

function ProbeMenu() {
  const menu = useWorkshopStore((s) => s.probeMenu);
  const part = useWorkshopStore((s) => (s.probeMenu && s.job ? s.job.parts[s.probeMenu.partId] : null));
  const attach = useWorkshopStore((s) => s.attachProbe);
  const close = useWorkshopStore((s) => s.closeProbeMenu);
  const channel = useWorkshopStore((s) => s.scopeChannel);
  if (!menu || !part) return null;
  const tps = (part.testPoints ?? []).filter((tp) => (menu.instrument === 'scope' ? tp.mode === 'SCOPE' : tp.mode !== 'SCOPE'));
  return (
    <div className="mb-2 rounded-lg border border-cyan-500/50 bg-cyan-500/5 p-2">
      <div className="mb-1 flex items-center justify-between">
        <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-cyan-300">
          <Cable size={11} /> Punto de prueba · {part.label}
          {menu.instrument === 'scope' && <span className="ml-1 text-orange-300">→ canal {channel}</span>}
        </span>
        <button onClick={close} className="text-slate-400 hover:text-white">
          <X size={13} />
        </button>
      </div>
      <div className="flex flex-col gap-1">
        {tps.map((tp) => (
          <button key={tp.id} onClick={() => attach(tp.id)} className="rounded-md border border-slate-700 bg-slate-900/70 px-2 py-1 text-left text-[11px] text-slate-200 hover:border-cyan-500">
            <span className="mr-1.5 rounded bg-slate-800 px-1 font-mono text-[9px] text-cyan-300">{tp.mode === 'SCOPE' ? 'OSC' : tp.mode === 'OHM' ? 'Ω' : tp.mode === 'CONT' ? '·))' : 'VDC'}</span>
            {tp.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Vernier() {
  const m = useWorkshopStore((s) => s.lastMeasure);
  return (
    <div className="flex flex-col gap-2">
      <div className="lcd flex flex-col items-end p-3">
        <span className="self-start text-[10px] text-slate-500">PIE DE METRO DIGITAL · mm</span>
        <span className={`text-4xl tracking-wider ${m ? (m.out ? 'text-red-400' : 'text-emerald-300') : 'text-slate-700'}`}>{m ? m.value.toFixed(2) : '--.--'}</span>
      </div>
      {m ? (
        <div className="text-[11px] text-slate-300">
          <div className="font-semibold">{m.partLabel}</div>
          <div className="text-slate-400">{m.label}</div>
          <div className="mt-1 font-mono text-[11px]">
            Nominal {m.nominal.toFixed(1)} mm · {m.limitType === 'min' ? 'Mínimo' : 'Máximo'} {m.limit.toFixed(1)} mm
          </div>
          <div className={`mt-1 font-mono text-xs font-bold ${m.out ? 'text-red-400' : 'text-emerald-400'}`}>{m.out ? '✗ FUERA DE NORMA — reemplazar' : '✓ DENTRO DE NORMA — no reemplazar'}</div>
        </div>
      ) : (
        <p className="text-[11px] text-slate-500">Haz clic en pastillas, discos, balatas o tambor (desmontados/accesibles) para medir.</p>
      )}
    </div>
  );
}

function CompressionPanel() {
  const job = useWorkshopStore((s) => s.job);
  if (!job) return null;
  const s = ARCHS[job.archId].spec;
  const max = Math.max(...Object.values(job.compression.readings), 0);
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[11px] text-slate-400">
        {job.compression.cyl ? (
          <span className="text-cyan-300">Compresímetro en cilindro {job.compression.cyl}: da arranque 2–3 s (cabina, START).</span>
        ) : (
          'Desmonta la bujía (o incandescente) y haz clic en su orificio con el compresímetro.'
        )}
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((n) => {
          const v = job.compression.readings[n];
          const low = v != null && (v < s.compMin || (max && v < max * 0.9));
          return (
            <div key={n} className="lcd flex flex-col items-center p-2">
              <span className="text-[9px] text-slate-500">CIL {n}</span>
              <span className={`text-lg ${v == null ? 'text-slate-700' : low ? 'text-red-400' : 'text-emerald-300'}`}>{v ?? '---'}</span>
              <span className="text-[9px] text-slate-500">{s.compUnit}</span>
            </div>
          );
        })}
      </div>
      <div className="font-mono text-[10px] text-slate-500">
        Nominal {s.compNominal} {s.compUnit} · mín. {s.compMin} · dif. máx 10 %
      </div>
    </div>
  );
}

function FuelGaugePanel() {
  const job = useWorkshopStore((s) => s.job);
  if (!job) return null;
  const A = ARCHS[job.archId];
  const fg = fuelGaugeValue(job);
  const range = A.fuel === 'diesel' ? [-1, 1] : [0, 6];
  const ang = -120 + ((fg.value - range[0]) / (range[1] - range[0])) * 240;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 160 120" className="w-48">
        <circle cx={80} cy={80} r={62} fill="#05080f" stroke="#334155" strokeWidth={3} />
        {Array.from({ length: 13 }).map((_, i) => {
          const a = ((-120 + i * 20 - 90) * Math.PI) / 180;
          return <line key={i} x1={80 + 50 * Math.cos(a)} y1={80 + 50 * Math.sin(a)} x2={80 + 58 * Math.cos(a)} y2={80 + 58 * Math.sin(a)} stroke="#64748b" strokeWidth={i % 3 === 0 ? 2 : 1} />;
        })}
        <line x1={80} y1={80} x2={80 + 48 * Math.cos(((ang - 90) * Math.PI) / 180)} y2={80 + 48 * Math.sin(((ang - 90) * Math.PI) / 180)} stroke="#F97316" strokeWidth={3} strokeLinecap="round" style={{ transition: 'all 0.2s' }} />
        <circle cx={80} cy={80} r={5} fill="#94a3b8" />
        <text x={80} y={112} textAnchor="middle" fontSize={13} fill="#06B6D4" fontFamily="var(--font-mono)">
          {fg.valid ? `${fg.value.toFixed(2)} bar` : '-- bar'}
        </text>
      </svg>
      <div className="text-center text-[11px] text-slate-400">
        {fg.valid ? (A.fuel === 'diesel' ? `Lado de baja (depresión). Normal ${A.spec.lowSideBar?.[0]} a ${A.spec.lowSideBar?.[1]} bar con motor en marcha.` : `Riel. Especificación ${A.spec.fuelBar?.[0]}–${A.spec.fuelBar?.[1]} bar (contacto ON / ralentí).`) : fg.warn}
      </div>
    </div>
  );
}

function Hints() {
  const tool = useWorkshopStore((s) => s.selectedTool);
  const t = TOOL_MAP[tool];
  return (
    <div className="flex flex-col gap-2 text-[11px] text-slate-400">
      <div className="flex items-center gap-2 text-slate-200">
        <span className="text-orange-400">
          <ToolIcon id={tool} size={26} />
        </span>
        <div>
          <div className="text-sm font-semibold">{t.name}</div>
          <div className="text-[11px] text-slate-400">{t.description}</div>
        </div>
      </div>
      <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-2 leading-relaxed">
        <div className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wider text-cyan-400">
          <Info size={11} /> Protocolo de taller
        </div>
        <ol className="list-decimal space-y-0.5 pl-4">
          <li>Escucha al cliente y lee el manual técnico.</li>
          <li>Inspecciona (mano) y mide antes de cambiar.</li>
          <li>Desarma en orden: elevador → tuercas → rueda → cáliper…</li>
          <li>Rearma con torquímetro a los Nm del manual.</li>
          <li>Purga si abriste el circuito hidráulico.</li>
          <li>Borra DTC, prueba de ruta y entrega.</li>
        </ol>
      </div>
    </div>
  );
}

export function InstrumentPanel() {
  const tool = useWorkshopStore((s) => s.selectedTool);
  const hasJob = useWorkshopStore((s) => !!s.job);
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((x) => x + 1), 400);
    return () => clearInterval(id);
  }, []);
  const title =
    tool === 'scanner' ? 'Escáner OBD2 Pro' : tool === 'multimeter' ? 'Multímetro digital' : tool === 'scope' ? 'Osciloscopio 2 canales' : tool === 'compression' ? 'Compresímetro' : tool === 'fuelGauge' ? 'Manómetro de combustible' : tool === 'vernier' ? 'Pie de metro digital' : 'Instrumento / guía';
  return (
    <div className="glass flex min-h-0 flex-1 flex-col p-2">
      <div className="panel-title mb-2 px-0.5">
        {tool === 'vernier' ? <Ruler size={12} /> : <Gauge size={12} />} {title}
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-auto px-0.5">
        {!hasJob ? (
          <p className="text-[11px] text-slate-500">Sin vehículo en el taller.</p>
        ) : (
          <>
            <ProbeMenu />
            {tool === 'scanner' && <Scanner />}
            {tool === 'multimeter' && <Multimeter />}
            {tool === 'scope' && <Oscilloscope />}
            {tool === 'compression' && <CompressionPanel />}
            {tool === 'fuelGauge' && <FuelGaugePanel />}
            {tool === 'vernier' && <Vernier />}
            {!['scanner', 'multimeter', 'scope', 'compression', 'fuelGauge', 'vernier'].includes(tool) && <Hints />}
          </>
        )}
      </div>
    </div>
  );
}
