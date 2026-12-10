'use client';

import { useEffect, useState } from 'react';
import { useWorkshopStore, type ActuatorTest } from '@/store/useWorkshopStore';
import { ARCHS, DTC_DB } from '@/data/vehicles';
import { batteryVoltage, ecuPowered, keyPowered, liveData } from '@/lib/vehicleModel';

type Tab = 'dtc' | 'freeze' | 'live' | 'act';

export function Scanner() {
  const job = useWorkshopStore((s) => s.job);
  const read = useWorkshopStore((s) => s.scanReadDtc);
  const clear = useWorkshopStore((s) => s.scanClearDtc);
  const actuator = useWorkshopStore((s) => s.actuatorTest);
  const [tab, setTab] = useState<Tab>('dtc');
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((x) => x + 1), 350);
    return () => clearInterval(id);
  }, []);
  if (!job) return null;
  const powered = keyPowered(job) || job.engine.running;
  const online = powered && ecuPowered(job);
  const A = ARCHS[job.archId];
  const diesel = A.fuel === 'diesel';

  const tests: { id: ActuatorTest; label: string }[] = [
    { id: 'inj1', label: 'Balance cil. 1' },
    { id: 'inj2', label: 'Balance cil. 2' },
    { id: 'inj3', label: 'Balance cil. 3' },
    { id: 'inj4', label: 'Balance cil. 4' },
    ...(diesel
      ? ([
          { id: 'scv', label: 'Válvula SCV' },
          { id: 'glow', label: 'Incandescentes' },
        ] as { id: ActuatorTest; label: string }[])
      : ([{ id: 'fuelPump', label: 'Bomba combustible' }] as { id: ActuatorTest; label: string }[])),
    { id: 'fan', label: 'Electroventilador' },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border-4 border-slate-800 bg-gradient-to-b from-[#1e293b] to-[#0b1120] p-2">
        <div className="lcd overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/80 px-3 py-1.5 text-sm">
            <span className="text-sky-400">OBD2 PRO · {A.engineCode}</span>
            <span className={online ? 'text-emerald-400' : 'text-red-400'}>{online ? '● ECU EN LÍNEA' : powered ? '○ ECU NO RESPONDE' : '○ SIN CONTACTO'}</span>
          </div>
          <div className="grid grid-cols-4 border-b border-slate-800 text-sm">
            {(
              [
                ['dtc', 'DTC'],
                ['freeze', 'Freeze'],
                ['live', 'En vivo'],
                ['act', 'Pruebas'],
              ] as [Tab, string][]
            ).map(([id, l]) => (
              <button key={id} onClick={() => setTab(id)} className={`min-h-[38px] ${tab === id ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:text-slate-200'}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="min-h-[180px] p-3 text-sm">
            {!online ? (
              <div className="py-6 text-center leading-relaxed text-slate-400">
                {powered ? 'El tablero enciende pero la ECU no responde al escáner. Revisa su alimentación (fusible / masa).' : 'Conectado al OBD2 bajo el tablero. Pon la llave en ON (Cabina & Tablero).'}
              </div>
            ) : tab === 'dtc' ? (
              <div className="flex flex-col gap-2">
                {!job.dtcRead ? (
                  <div className="text-slate-400">Pulsa «Leer códigos».</div>
                ) : job.dtcStored.length === 0 ? (
                  <div className="text-emerald-400">Sin códigos de falla almacenados.</div>
                ) : (
                  job.dtcStored.map((c) => (
                    <div key={c} className="flex gap-3">
                      <span className="font-bold text-amber-300">{c}</span>
                      <span className="text-slate-200">{DTC_DB[c]?.text ?? 'Código de fabricante'}</span>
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
                      ['RPM', job.dtcStored.includes('P0335') ? '0' : String(A.spec.idleRpm + 40)],
                      ['Temp. refrigerante', `${job.engine.coolantC < 40 ? 24 : 86} °C`],
                      ['Carga calculada', '23,5 %'],
                      ['Velocidad', '0 km/h'],
                      ['Voltaje', `${batteryVoltage(job).toFixed(1)} V`],
                      ['Estado combustible', diesel ? 'Lazo abierto' : 'Lazo cerrado'],
                    ].map(([k, v]) => (
                      <tr key={k} className="border-b border-slate-800/70">
                        <td className="py-1 text-slate-400">{k}</td>
                        <td className="py-1 text-right text-slate-100">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-slate-400">Sin cuadro congelado: lee los DTC primero.</div>
              )
            ) : tab === 'live' ? (
              <table className="w-full">
                <tbody>
                  {liveData(job).map((r) => (
                    <tr key={r.label} className="border-b border-slate-800/70">
                      <td className="py-1 pr-2 text-slate-400">{r.label}</td>
                      <td className={`whitespace-nowrap py-1 text-right ${r.warn ? 'text-amber-300' : 'text-sky-200'}`}>
                        {r.value} <span className="text-slate-500">{r.unit}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {tests.map((t) => (
                  <button key={t.id} className="btn justify-start" onClick={() => actuator(t.id)}>
                    {t.label}
                  </button>
                ))}
                <p className="col-span-2 mt-1 leading-relaxed text-slate-400">Balance de cilindros: con el motor en marcha se corta un inyector; el cilindro que no baja las RPM no está aportando.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <button className="btn-electric flex-1" onClick={read} disabled={!online}>
          Leer códigos
        </button>
        <button className="btn flex-1" onClick={clear} disabled={!online}>
          Borrar DTC
        </button>
      </div>
    </div>
  );
}
