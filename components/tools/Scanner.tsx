'use client';

import { useState } from 'react';
import { useWorkshopStore, type ActuatorTest } from '@/store/useWorkshopStore';
import { ARCHS, DTC_DB } from '@/data/vehicles';
import { SCENARIO_MAP } from '@/data/scenarios';
import { keyPowered, liveData } from '@/lib/vehicleModel';

type Tab = 'dtc' | 'freeze' | 'live' | 'act';

export function Scanner() {
  const job = useWorkshopStore((s) => s.job)!;
  const read = useWorkshopStore((s) => s.scanReadDtc);
  const clear = useWorkshopStore((s) => s.scanClearDtc);
  const actuator = useWorkshopStore((s) => s.actuatorTest);
  const [tab, setTab] = useState<Tab>('dtc');
  const online = keyPowered(job) || job.engine.running;
  const A = ARCHS[job.archId];
  const diesel = A.fuel === 'diesel';
  const sc = SCENARIO_MAP[job.scenarioId];

  const tests: { id: ActuatorTest; label: string }[] = [
    { id: 'inj1', label: 'Balance cil. 1' },
    { id: 'inj2', label: 'Balance cil. 2' },
    { id: 'inj3', label: 'Balance cil. 3' },
    { id: 'inj4', label: 'Balance cil. 4' },
    ...(diesel
      ? ([
          { id: 'scv', label: 'Válvula SCV' },
          { id: 'glow', label: 'Relé incandescentes' },
        ] as { id: ActuatorTest; label: string }[])
      : ([{ id: 'fuelPump', label: 'Bomba combustible' }] as { id: ActuatorTest; label: string }[])),
    { id: 'fan', label: 'Electroventilador' },
  ];

  return (
    <div className="flex flex-col gap-2">
      <div className="lcd overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/80 px-2 py-1 text-[10px]">
          <span className="text-cyan-400">OBD2 PRO · {A.engineCode}</span>
          <span className={online ? 'text-emerald-400' : 'text-red-400'}>{online ? '● ECU ONLINE' : '○ SIN COMUNICACIÓN'}</span>
        </div>
        <div className="flex border-b border-slate-800 text-[10px]">
          {(
            [
              ['dtc', 'DTC'],
              ['freeze', 'FREEZE'],
              ['live', 'EN VIVO'],
              ['act', 'ACTUADORES'],
            ] as [Tab, string][]
          ).map(([id, l]) => (
            <button key={id} onClick={() => setTab(id)} className={`flex-1 py-1 ${tab === id ? 'bg-cyan-500/15 text-cyan-300' : 'text-slate-500 hover:text-slate-300'}`}>
              {l}
            </button>
          ))}
        </div>
        <div className="min-h-[160px] p-2 text-[11px]">
          {!online ? (
            <div className="py-6 text-center text-slate-500">Conectado al OBD2 bajo el tablero. Pon el contacto en ON.</div>
          ) : tab === 'dtc' ? (
            <div className="flex flex-col gap-1.5">
              {!job.dtcRead ? (
                <div className="text-slate-500">Pulsa «Leer códigos».</div>
              ) : job.dtcStored.length === 0 ? (
                <div className="text-emerald-400">Sin códigos de falla.</div>
              ) : (
                job.dtcStored.map((c) => (
                  <div key={c} className="flex gap-2">
                    <span className="font-bold text-amber-400">{c}</span>
                    <span className="text-slate-300">{DTC_DB[c]?.text ?? 'Código fabricante'}</span>
                  </div>
                ))
              )}
            </div>
          ) : tab === 'freeze' ? (
            job.dtcRead && job.dtcStored.length ? (
              <table className="w-full">
                <tbody>
                  {[
                    ['DTC', job.dtcStored[0]],
                    ['RPM', sc.focus === 'engine' && job.dtcStored[0] === 'P0335' ? '0' : String(A.spec.idleRpm + 40)],
                    ['ECT', `${job.engine.coolantC < 40 ? 22 : 84} °C`],
                    ['Carga calculada', '23.5 %'],
                    ['Velocidad', '0 km/h'],
                    ['Voltaje', '12.1 V'],
                    ['Estado combustible', diesel ? 'Lazo abierto' : 'Lazo cerrado'],
                  ].map(([k, v]) => (
                    <tr key={k} className="border-b border-slate-800/60">
                      <td className="py-0.5 text-slate-400">{k}</td>
                      <td className="py-0.5 text-right text-slate-200">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-slate-500">Sin cuadro congelado (lee los DTC primero).</div>
            )
          ) : tab === 'live' ? (
            <table className="w-full">
              <tbody>
                {liveData(job).map((r) => (
                  <tr key={r.label} className="border-b border-slate-800/60">
                    <td className="py-0.5 text-slate-400">{r.label}</td>
                    <td className={`py-0.5 text-right ${r.warn ? 'text-amber-400' : 'text-cyan-200'}`}>
                      {r.value} <span className="text-slate-500">{r.unit}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="grid grid-cols-2 gap-1">
              {tests.map((t) => (
                <button key={t.id} className="btn justify-start px-2 py-1 text-[10px]" onClick={() => actuator(t.id)}>
                  {t.label}
                </button>
              ))}
              <p className="col-span-2 mt-1 text-[10px] text-slate-500">Balance de cilindros: con motor en marcha, corta un inyector y observa la caída de RPM.</p>
            </div>
          )}
        </div>
      </div>
      <div className="flex gap-1.5">
        <button className="btn flex-1" onClick={read} disabled={!online}>
          Leer códigos
        </button>
        <button className="btn flex-1" onClick={clear} disabled={!online}>
          Borrar DTC
        </button>
      </div>
    </div>
  );
}
