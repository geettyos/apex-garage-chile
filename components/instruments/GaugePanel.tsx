'use client';

import { useEffect, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS } from '@/data/vehicles';
import { fuelGaugeValue } from '@/lib/vehicleModel';

const BAR_TO_PSI = 14.5038;

function Compression() {
  const job = useWorkshopStore((s) => s.job);
  if (!job) return null;
  const s = ARCHS[job.archId].spec;
  const vals = Object.values(job.compression.readings);
  const max = Math.max(...vals, 0);
  return (
    <div className="flex flex-col gap-2">
      <div className="hud-title text-sky-300">Compresímetro</div>
      <div className="text-sm leading-relaxed text-slate-300">
        {job.compression.cyl ? (
          <span className="text-sky-200">Roscado en el cilindro {job.compression.cyl}. Da arranque 2–3 s desde la cabina (llave en START).</span>
        ) : (
          `Saca ${ARCHS[job.archId].fuel === 'diesel' ? 'la bujía incandescente' : 'la bujía'} y toca su orificio con el compresímetro.`
        )}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((n) => {
          const v = job.compression.readings[n];
          const low = v != null && (v < s.compMin || (max > 0 && v < max * 0.9));
          return (
            <div key={n} className={`lcd flex flex-col items-center p-2 ${job.compression.cyl === n ? 'border-sky-500' : ''}`}>
              <span className="text-sm text-slate-500">CIL {n}</span>
              <span className={`text-xl ${v == null ? 'text-slate-700' : low ? 'text-red-400' : 'text-emerald-300'}`}>{v ?? '---'}</span>
              <span className="text-sm text-slate-500">{s.compUnit}</span>
            </div>
          );
        })}
      </div>
      <div className="font-mono text-sm text-slate-400">
        Nominal {s.compNominal} {s.compUnit} · mín. {s.compMin} {s.compUnit} · dif. máx. 10 %
      </div>
    </div>
  );
}

function FuelGauge() {
  const job = useWorkshopStore((s) => s.job);
  if (!job) return null;
  const A = ARCHS[job.archId];
  const fg = fuelGaugeValue(job);
  const diesel = A.fuel === 'diesel';
  const range = diesel ? [-1, 1] : [0, 6];
  const v = fg.valid ? fg.value : range[0];
  const ang = -120 + ((v - range[0]) / (range[1] - range[0])) * 240;
  const r = (d: number) => ((d - 90) * Math.PI) / 180;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="hud-title self-start text-sky-300">Manómetro de combustible</div>
      <svg viewBox="0 0 180 150" className="w-56">
        <defs>
          <radialGradient id="gaugeFace" cx="50%" cy="40%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
          <linearGradient id="bezel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="50%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
        </defs>
        <circle cx={90} cy={85} r={70} fill="url(#bezel)" />
        <circle cx={90} cy={85} r={63} fill="url(#gaugeFace)" />
        {Array.from({ length: 13 }).map((_, i) => {
          const a = r(-120 + i * 20);
          return <line key={i} x1={90 + 50 * Math.cos(a)} y1={85 + 50 * Math.sin(a)} x2={90 + 58 * Math.cos(a)} y2={85 + 58 * Math.sin(a)} stroke={i % 3 === 0 ? '#e2e8f0' : '#64748b'} strokeWidth={i % 3 === 0 ? 2.2 : 1} />;
        })}
        {[0, 3, 6, 9, 12].map((i) => {
          const a = r(-120 + i * 20);
          const val = range[0] + ((range[1] - range[0]) * i) / 12;
          return (
            <text key={i} x={90 + 40 * Math.cos(a)} y={85 + 40 * Math.sin(a) + 4} textAnchor="middle" fontSize={10} fill="#94a3b8" fontFamily="var(--font-mono)">
              {val}
            </text>
          );
        })}
        <line x1={90} y1={85} x2={90 + 50 * Math.cos(r(ang))} y2={85 + 50 * Math.sin(r(ang))} stroke="#FF5A1F" strokeWidth={3} strokeLinecap="round" style={{ transition: 'all 0.25s' }} />
        <circle cx={90} cy={85} r={6} fill="#94a3b8" />
        <text x={90} y={122} textAnchor="middle" fontSize={11} fill="#64748b">
          bar
        </text>
      </svg>
      <div className="lcd w-full px-3 py-2 text-center text-lg text-sky-300">
        {fg.valid ? `${fg.value.toFixed(2)} bar · ${(fg.value * BAR_TO_PSI).toFixed(1)} PSI` : '-- bar · -- PSI'}
      </div>
      <div className="text-center text-sm leading-relaxed text-slate-400">
        {fg.valid
          ? diesel
            ? `Lado de baja (depresión). Normal ${A.spec.lowSideBar?.[0]} a ${A.spec.lowSideBar?.[1]} bar con motor en marcha.`
            : `Riel: ${A.spec.fuelBar?.[0]}–${A.spec.fuelBar?.[1]} bar (${Math.round((A.spec.fuelBar?.[0] ?? 3) * BAR_TO_PSI)}–${Math.round((A.spec.fuelBar?.[1] ?? 4) * BAR_TO_PSI)} PSI) con contacto ON o ralentí.`
          : fg.warn}
      </div>
    </div>
  );
}

export function GaugePanel() {
  const tool = useWorkshopStore((s) => s.selectedTool);
  const gaugeOn = useWorkshopStore((s) => !!s.job?.fuelGauge);
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((x) => x + 1), 300);
    return () => clearInterval(id);
  }, []);
  const showFuel = tool === 'fuelGauge' || gaugeOn;
  return (
    <div className="flex flex-col gap-4">
      {showFuel && <FuelGauge />}
      {(!showFuel || tool === 'compression') && <Compression />}
    </div>
  );
}
