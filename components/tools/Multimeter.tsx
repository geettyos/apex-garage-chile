'use client';

import { useEffect, useRef } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { readTestPoint } from '@/lib/vehicleModel';
import { audio } from '@/lib/audio';
import type { MeterMode } from '@/types/simulator';

const MODES: { id: MeterMode; label: string }[] = [
  { id: 'VDC', label: 'V⎓' },
  { id: 'OHM', label: 'Ω' },
  { id: 'CONT', label: '·))' },
];

export function Multimeter() {
  const job = useWorkshopStore((s) => s.job)!;
  const probe = useWorkshopStore((s) => s.meterProbe);
  const mode = useWorkshopStore((s) => s.meterMode);
  const setMode = useWorkshopStore((s) => s.setMeterMode);
  const detach = useWorkshopStore((s) => s.detachProbe);
  const record = useWorkshopStore((s) => s.recordMeter);
  const part = probe ? job.parts[probe.partId] : null;
  const tp = part?.testPoints?.find((x) => x.id === probe?.tpId);
  const reading = part && tp ? readTestPoint(job, part.id, tp) : null;
  const modeMismatch = tp && tp.mode !== 'SCOPE' && tp.mode !== mode;
  const beepRef = useRef(0);

  useEffect(() => {
    if (reading?.beep && mode === 'CONT' && !modeMismatch && Date.now() - beepRef.current > 900) {
      beepRef.current = Date.now();
      audio.play('cont');
    }
  });

  let display = '----';
  let color = 'text-slate-600';
  if (reading && !modeMismatch) {
    if (reading.valid) {
      display = reading.display;
      const v = reading.value;
      const inRange = typeof v === 'number' && tp && v >= tp.nominal[0] && v <= tp.nominal[1];
      color = inRange ? 'text-emerald-300' : 'text-amber-300';
    } else {
      display = 'Err';
      color = 'text-red-400';
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-2xl border-4 border-amber-500/70 bg-gradient-to-b from-amber-600/20 to-slate-900 p-2">
        <div className="lcd flex h-24 flex-col justify-between p-2">
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>TRMS AUTO</span>
            <span className="text-cyan-400">{mode === 'VDC' ? 'DC V' : mode === 'OHM' ? 'Ω' : 'CONT ·))'}</span>
          </div>
          <div className="flex items-end justify-end gap-2">
            <span className={`text-4xl tracking-wider ${color}`}>{display}</span>
            <span className="pb-1 text-sm text-slate-400">{reading?.valid && !modeMismatch ? reading.unit.replace('Ω', mode === 'CONT' ? 'Ω' : 'Ω') : ''}</span>
          </div>
        </div>
        <div className="mt-2 flex justify-center gap-1.5">
          {MODES.map((m) => (
            <button key={m.id} onClick={() => setMode(m.id)} className={`h-9 w-14 rounded-full border font-mono text-sm ${mode === m.id ? 'border-orange-500 bg-orange-500/20 text-orange-300' : 'border-slate-600 bg-slate-900 text-slate-400'}`}>
              {m.label}
            </button>
          ))}
        </div>
      </div>
      {part && tp ? (
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-2 text-[11px]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold text-slate-200">{part.label}</div>
              <div className="text-slate-400">{tp.label}</div>
              <div className="mt-0.5 font-mono text-[10px] text-cyan-300">
                Nominal: {tp.nominal[0] >= 1000 ? `${tp.nominal[0] / 1000}k` : tp.nominal[0]}–{tp.nominal[1] >= 1000 ? `${tp.nominal[1] / 1000}k` : tp.nominal[1]} {tp.unit}
              </div>
              {tp.hint && <div className="mt-0.5 text-[10px] text-slate-500">{tp.hint}</div>}
            </div>
            <button className="text-[10px] text-slate-500 hover:text-red-400" onClick={() => detach('meter')}>
              retirar
            </button>
          </div>
          {modeMismatch && <div className="mt-1 text-amber-400">Selector en modo incorrecto: cambia a {tp.mode === 'OHM' ? 'Ω' : tp.mode === 'CONT' ? 'continuidad' : 'VDC'}.</div>}
          {reading && !reading.valid && !modeMismatch && <div className="mt-1 text-amber-400">{reading.warn}</div>}
          <button className="btn mt-2 w-full" onClick={record} disabled={!reading?.valid || !!modeMismatch}>
            Registrar medición en la OT
          </button>
        </div>
      ) : (
        <p className="text-[11px] text-slate-500">Haz clic en un componente (vano motor) con el multímetro para elegir el punto de medición. Consulta el diagrama eléctrico en el Manual.</p>
      )}
    </div>
  );
}
