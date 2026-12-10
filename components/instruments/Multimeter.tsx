'use client';

import { useEffect, useRef } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { readTestPoint } from '@/lib/vehicleModel';
import { audio } from '@/lib/audio';
import type { MeterMode } from '@/types/simulator';
import { ProbePicker } from '@/components/instruments/ProbePicker';

const MODES: { id: MeterMode; label: string; angle: number }[] = [
  { id: 'VDC', label: 'V⎓', angle: -40 },
  { id: 'OHM', label: 'Ω', angle: 0 },
  { id: 'CONT', label: '·))', angle: 40 },
];

const fmtN = (v: number) => (v >= 1000 ? `${v / 1000}k` : `${v}`);

export function Multimeter() {
  const job = useWorkshopStore((s) => s.job);
  const probe = useWorkshopStore((s) => s.meterProbe);
  const mode = useWorkshopStore((s) => s.meterMode);
  const setMode = useWorkshopStore((s) => s.setMeterMode);
  const detach = useWorkshopStore((s) => s.detachProbe);
  const record = useWorkshopStore((s) => s.recordMeter);
  const beepRef = useRef(0);
  const part = job && probe ? job.parts[probe.partId] : null;
  const tp = part?.testPoints?.find((x) => x.id === probe?.tpId);
  const reading = job && part && tp ? readTestPoint(job, part.id, tp) : null;
  const modeMismatch = !!tp && tp.mode !== 'SCOPE' && tp.mode !== mode;

  useEffect(() => {
    if (reading?.beep && mode === 'CONT' && !modeMismatch && Date.now() - beepRef.current > 900) {
      beepRef.current = Date.now();
      audio.play('cont');
    }
  });
  if (!job) return null;

  let display = mode === 'OHM' || mode === 'CONT' ? 'O.L' : '0.00';
  let color = 'text-slate-500';
  if (reading && !modeMismatch) {
    if (reading.valid) {
      display = reading.display;
      const v = reading.value;
      const inRange = typeof v === 'number' && tp && v >= tp.nominal[0] && v <= tp.nominal[1];
      color = inRange ? 'text-emerald-300' : 'text-amber-300';
    } else {
      display = '- - - -';
      color = 'text-slate-500';
    }
  }
  const dial = MODES.find((m) => m.id === mode)!;

  return (
    <div className="flex flex-col gap-3">
      <ProbePicker instrument="multimeter" />
      <div className="relative rounded-[22px] border-[5px] border-[#FACC15] bg-gradient-to-b from-[#3b3410] via-[#1a1a14] to-[#0d0f14] p-3 shadow-[inset_0_2px_0_rgba(255,255,255,0.15)]">
        <div className="lcd flex h-24 flex-col justify-between bg-[#0f1a12] p-2 shadow-[inset_0_0_20px_rgba(34,197,94,0.2)]">
          <div className="flex justify-between text-sm text-emerald-700">
            <span>TRMS AUTO</span>
            <span>{mode === 'VDC' ? 'DC V' : mode === 'OHM' ? 'Ω' : 'CONT'}</span>
          </div>
          <div className="flex items-end justify-end gap-2">
            <span className={`text-[44px] leading-none tracking-wider ${color}`}>{display}</span>
            <span className="pb-1 text-base text-emerald-600">{mode === 'VDC' ? 'V' : 'Ω'}</span>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            {MODES.map((m) => (
              <button key={m.id} onClick={() => setMode(m.id)} className={`min-h-[36px] w-16 rounded-lg border font-mono text-base ${mode === m.id ? 'border-[#FF5A1F] bg-[#FF5A1F]/25 text-orange-200' : 'border-slate-600 bg-slate-900 text-slate-300'}`}>
                {m.label}
              </button>
            ))}
          </div>
          <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0" aria-label="Selector rotativo">
            <defs>
              <radialGradient id="knob" cx="40%" cy="35%">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="100%" stopColor="#0f172a" />
              </radialGradient>
            </defs>
            <circle cx={50} cy={50} r={44} fill="#111827" stroke="#334155" strokeWidth={2} />
            {MODES.map((m) => {
              const a = ((m.angle - 90) * Math.PI) / 180;
              return (
                <text key={m.id} x={50 + 38 * Math.cos(a)} y={50 + 38 * Math.sin(a) + 4} textAnchor="middle" fontSize={11} fill={mode === m.id ? '#FF5A1F' : '#94a3b8'} fontFamily="var(--font-mono)">
                  {m.label}
                </text>
              );
            })}
            <g style={{ transform: `rotate(${dial.angle}deg)`, transformOrigin: '50px 50px', transition: 'transform 0.25s' }}>
              <circle cx={50} cy={50} r={24} fill="url(#knob)" stroke="#64748b" strokeWidth={1.5} />
              <rect x={47.5} y={27} width={5} height={18} rx={2} fill="#FACC15" />
            </g>
          </svg>
          <div className="flex flex-col items-center gap-2">
            <div className="flex flex-col items-center">
              <span className={`h-7 w-7 rounded-full border-4 ${probe ? 'border-red-500 bg-red-700' : 'border-red-900 bg-slate-900'}`} />
              <span className="text-sm text-red-300">V Ω</span>
            </div>
            <div className="flex flex-col items-center">
              <span className={`h-7 w-7 rounded-full border-4 ${probe ? 'border-slate-300 bg-slate-950' : 'border-slate-700 bg-slate-900'}`} />
              <span className="text-sm text-slate-400">COM</span>
            </div>
          </div>
        </div>
      </div>
      {part && tp ? (
        <div className="rounded-xl border border-slate-700/70 bg-slate-950/60 p-3 text-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-slate-100">{part.label}</div>
              <div className="mt-1 flex items-start gap-1.5 text-slate-300">
                <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-red-500" />
                <span>Roja (+): {tp.label}</span>
              </div>
              <div className="flex items-start gap-1.5 text-slate-400">
                <span className="mt-1 h-3 w-3 shrink-0 rounded-full border border-slate-400 bg-slate-950" />
                <span>Negra (−): {tp.mode === 'VDC' ? 'masa / borne negativo' : 'pin de retorno del circuito'}</span>
              </div>
              <div className="mt-1 font-mono text-sky-300">
                Nominal {fmtN(tp.nominal[0])} – {fmtN(tp.nominal[1])} {tp.unit}
              </div>
              {tp.hint && <div className="mt-1 text-slate-400">{tp.hint}</div>}
            </div>
            <button className="shrink-0 rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-red-300" onClick={() => detach('meter')}>
              Retirar
            </button>
          </div>
          {modeMismatch && <div className="mt-2 text-amber-300">Selector en modo incorrecto: gira a {tp.mode === 'OHM' ? 'Ω' : tp.mode === 'CONT' ? 'continuidad ·))' : 'V⎓'}.</div>}
          {reading && !reading.valid && !modeMismatch && <div className="mt-2 text-amber-300">{reading.warn}</div>}
          <button className="btn mt-3 w-full" onClick={record} disabled={!reading?.valid || modeMismatch}>
            Anotar en la bitácora
          </button>
        </div>
      ) : (
        <p className="text-sm leading-relaxed text-slate-400">Con el multímetro activo, toca un componente (batería, fusibles, sensores, bobinas…) para elegir dónde poner las puntas roja y negra.</p>
      )}
    </div>
  );
}
