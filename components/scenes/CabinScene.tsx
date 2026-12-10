'use client';

import { motion, useSpring, useTransform } from 'framer-motion';
import { CheckCircle2, Flag, Navigation, Plug } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS } from '@/data/vehicles';
import { CORNERS, CORNER_SHORT } from '@/types/simulator';
import { batteryVoltage, ckpOk, keyPowered, warningLamps } from '@/lib/vehicleModel';
import { MetalDefs } from '@/components/scenes/MetalDefs';

const rad = (d: number) => (d * Math.PI) / 180;

function Needle({ cx, cy, len, angle, color = '#FF5A1F' }: { cx: number; cy: number; len: number; angle: number; color?: string }) {
  const spring = useSpring(angle, { stiffness: 140, damping: 14, mass: 0.5 });
  useEffect(() => {
    spring.set(angle);
  }, [angle, spring]);
  const x2 = useTransform(spring, (a) => cx + len * Math.cos(rad(a)));
  const y2 = useTransform(spring, (a) => cy + len * Math.sin(rad(a)));
  const x0 = useTransform(spring, (a) => cx - 12 * Math.cos(rad(a)));
  const y0 = useTransform(spring, (a) => cy - 12 * Math.sin(rad(a)));
  return (
    <g>
      <motion.line x1={x0} y1={y0} x2={x2} y2={y2} stroke={color} strokeWidth={3.5} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 5px ${color})` }} />
      <circle cx={cx} cy={cy} r={8} fill="url(#chrome)" stroke="#0f172a" strokeWidth={2} />
    </g>
  );
}

function Dial({ cx, cy, r, value, min = 0, max, majors, label, unit, redFrom, fmt }: { cx: number; cy: number; r: number; value: number; min?: number; max: number; majors: number; label: string; unit: string; redFrom?: number; fmt: (v: number) => string }) {
  const ang = (v: number) => 135 + ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * 270;
  const ticks = [];
  for (let i = 0; i <= majors * 5; i++) {
    const v = min + ((max - min) / (majors * 5)) * i;
    const a = rad(ang(v));
    const major = i % 5 === 0;
    const red = redFrom != null && v >= redFrom;
    const r1 = r - (major ? 15 : 8);
    ticks.push(<line key={i} x1={cx + r1 * Math.cos(a)} y1={cy + r1 * Math.sin(a)} x2={cx + (r - 2) * Math.cos(a)} y2={cy + (r - 2) * Math.sin(a)} stroke={red ? '#EF4444' : major ? '#e2e8f0' : '#475569'} strokeWidth={major ? 2.4 : 1.2} />);
    if (major)
      ticks.push(
        <text key={`t${i}`} x={cx + (r - 30) * Math.cos(a)} y={cy + (r - 30) * Math.sin(a) + 5} textAnchor="middle" fontSize={16} fill={red ? '#f87171' : '#cbd5e1'} fontFamily="var(--font-mono)">
          {fmt(v)}
        </text>,
      );
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 12} fill="url(#chrome)" opacity={0.5} />
      <circle cx={cx} cy={cy} r={r + 8} fill="url(#dialBg)" stroke="#0f172a" strokeWidth={2} />
      {ticks}
      <text x={cx} y={cy + r * 0.42} textAnchor="middle" fontSize={16} fill="#94a3b8" letterSpacing={1}>
        {label}
      </text>
      <text x={cx} y={cy + r * 0.62} textAnchor="middle" fontSize={16} fill="#f8fafc" fontFamily="var(--font-mono)">
        {unit}
      </text>
      <Needle cx={cx} cy={cy} len={r - 18} angle={ang(value)} />
    </g>
  );
}

function Lamp({ x, on, color, label, blink }: { x: number; on: boolean; color: string; label: string; blink?: boolean }) {
  return (
    <g transform={`translate(${x},0)`}>
      <rect x={-34} y={-15} width={68} height={30} rx={7} fill="#020617" stroke="#1e293b" />
      <text x={0} y={5} textAnchor="middle" fontSize={16} fontWeight={700} fill={on ? color : '#1e293b'} className={on && blink ? 'blink' : ''} style={on ? { filter: `drop-shadow(0 0 6px ${color})` } : undefined}>
        {label}
      </text>
    </g>
  );
}

export function CabinScene() {
  const job = useWorkshopStore((s) => s.job);
  const setKey = useWorkshopStore((s) => s.setKey);
  const startCrank = useWorkshopStore((s) => s.startCrank);
  const releaseKey = useWorkshopStore((s) => s.releaseKey);
  const pumpBrake = useWorkshopStore((s) => s.pumpBrake);
  const setThrottle = useWorkshopStore((s) => s.setThrottle);
  const startRoadTest = useWorkshopStore((s) => s.startRoadTest);
  const toggleHandbrake = useWorkshopStore((s) => s.toggleHandbrake);
  const selectTool = useWorkshopStore((s) => s.selectTool);
  const setLift = useWorkshopStore((s) => s.setLift);
  const deliver = useWorkshopStore((s) => s.deliverVehicle);
  const scanOpen = useWorkshopStore((s) => s.panels.scanner);
  const [pressing, setPressing] = useState<'brake' | 'clutch' | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 120);
    return () => clearInterval(id);
  }, []);
  if (!job) return null;

  const A = ARCHS[job.archId];
  const e = job.engine;
  const powered = keyPowered(job) || e.running;
  const jitter = e.cranking ? Math.sin(now / 37) * 90 + Math.cos(now / 23) * 60 : e.running ? Math.sin(now / 50) * 25 : 0;
  const tach = powered && (e.running || (e.cranking && ckpOk(job))) ? Math.max(0, e.rpm + jitter) : 0;
  const volts = powered ? batteryVoltage(job) + (e.cranking ? Math.sin(now / 29) * 0.35 : 0) : 0;
  const lamps = warningLamps(job, now);
  const diesel = A.fuel === 'diesel';
  const manual = A.body === 'hatch' || A.body === 'pickup';
  const bleed = CORNERS.filter((c) => job.parts[`${c}.bleeder`]?.bleeder?.hose || job.parts[`${c}.bleeder`]?.bleeder?.open);
  const last = job.roadTests[0];
  const keyIdx = ['OFF', 'ACC', 'ON', 'START'].indexOf(job.key);
  const travel = job.brake.pedalTravel;

  return (
    <div className="relative flex h-full w-full flex-col md:flex-row">
      <div className="relative min-h-[150px] flex-1">
        <svg viewBox="0 0 1000 620" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
          <MetalDefs />
          <defs>
            <radialGradient id="dialBg" cx="50%" cy="40%" r="65%">
              <stop offset="0%" stopColor="#111827" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
            <linearGradient id="dash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0b1120" />
            </linearGradient>
            <linearGradient id="windshield" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0c4a6e" stopOpacity={0.55} />
              <stop offset="100%" stopColor="#0b1120" stopOpacity={0.9} />
            </linearGradient>
          </defs>
          <rect width={1000} height={620} fill="#060a14" />
          {/* Parabrisas con el taller al fondo */}
          <path d="M60 0 H940 L880 170 H120 Z" fill="url(#windshield)" />
          <rect x={150} y={60} width={140} height={6} rx={3} fill="#e2e8f0" opacity={0.25} />
          <rect x={700} y={60} width={140} height={6} rx={3} fill="#e2e8f0" opacity={0.25} />
          <path d="M60 0 L120 170 M940 0 L880 170" stroke="#0f172a" strokeWidth={30} />
          {/* Tablero */}
          <path d="M0 160 Q500 120 1000 160 V380 H0 Z" fill="url(#dash)" stroke="#334155" strokeWidth={2} />
          <path d="M220 170 Q500 140 780 170 L760 360 H240 Z" fill="#030712" stroke="#1e293b" strokeWidth={3} />
          <Dial cx={340} cy={262} r={86} value={tach} max={A.spec.tachMax} majors={A.spec.tachMax / 1000} label="RPM×1000" unit={String(Math.round(tach))} redFrom={A.spec.redline} fmt={(v) => String(Math.round(v / 1000))} />
          <Dial cx={660} cy={262} r={86} value={0} max={200} majors={5} label="km/h" unit="0" fmt={(v) => String(Math.round(v))} />
          <Dial cx={500} cy={222} r={46} value={volts} min={8} max={16} majors={4} label="V" unit={volts ? volts.toFixed(1) : '--'} fmt={(v) => String(Math.round(v))} />
          <g transform="translate(500,300)">
            <rect x={-48} y={-12} width={96} height={30} rx={6} fill="#020617" stroke="#1e293b" />
            <text x={0} y={9} textAnchor="middle" fontSize={16} fill={powered ? '#7dd3fc' : '#1e293b'} fontFamily="var(--font-mono)">
              {powered ? `${Math.round(e.coolantC)}°C` : '— — —'}
            </text>
          </g>
          <g transform="translate(500,345)">
            <Lamp x={-225} on={lamps.mil || lamps.milBlink} blink={lamps.milBlink} color="#FACC15" label="CHECK" />
            <Lamp x={-150} on={lamps.battery} color="#EF4444" label="BAT" />
            <Lamp x={-75} on={lamps.oil} color="#EF4444" label="ACEITE" />
            <Lamp x={0} on={lamps.brake} color="#EF4444" label="(!)" />
            <Lamp x={75} on={lamps.abs} color="#FACC15" label="ABS" />
            <Lamp x={150} on={lamps.temp} color="#EF4444" label="TEMP" />
            <Lamp x={225} on={diesel && lamps.glow} color="#FACC15" label="PRECAL" />
          </g>

          {/* Volante */}
          <g opacity={0.92} pointerEvents="none">
            <circle cx={500} cy={590} r={190} fill="none" stroke="#0b0f17" strokeWidth={34} />
            <circle cx={500} cy={590} r={190} fill="none" stroke="#1f2937" strokeWidth={26} />
            <path d="M320 590 H440 M560 590 H680" stroke="#111827" strokeWidth={28} strokeLinecap="round" />
            <circle cx={500} cy={600} r={66} fill="url(#plastic)" stroke="#334155" strokeWidth={3} />
            <path d="M478 592 L500 574 L522 592 L512 610 H488 Z" fill="url(#chrome)" />
          </g>

          {/* Llave de contacto */}
          <g transform="translate(895,250)">
            <circle r={46} fill="url(#chrome)" opacity={0.6} />
            <circle r={38} fill="#0b1120" stroke="#334155" strokeWidth={3} />
            {(['OFF', 'ACC', 'ON', 'START'] as const).map((p, i) => {
              const a = rad(-150 + i * 40);
              return (
                <text key={p} x={62 * Math.cos(a)} y={62 * Math.sin(a) + 5} textAnchor="middle" fontSize={16} fontFamily="var(--font-mono)" fill={job.key === p ? '#FF5A1F' : '#64748b'} fontWeight={job.key === p ? 700 : 400}>
                  {p}
                </text>
              );
            })}
            <motion.g animate={{ rotate: keyIdx * 40 - 60 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
              <rect x={-5} y={-34} width={10} height={68} rx={4} fill="url(#chrome)" />
              <rect x={-18} y={-8} width={36} height={16} rx={6} fill="#cbd5e1" />
            </motion.g>
          </g>

          {/* Conector OBD2 bajo el tablero */}
          <g className="part" onClick={() => selectTool('scanner')} role="button" aria-label="Conector OBD2: conectar escáner">
            <path d="M120 400 h80 l-8 34 h-64 z" fill="url(#plastic)" stroke={scanOpen ? '#0EA5E9' : '#475569'} strokeWidth={3} />
            {Array.from({ length: 8 }).map((_, i) => (
              <rect key={i} x={132 + i * 8} y={410} width={4} height={8} fill="#94a3b8" />
            ))}
            <text x={160} y={456} textAnchor="middle" fontSize={16} fill={scanOpen ? '#7dd3fc' : '#94a3b8'}>
              OBD2 {scanOpen ? '● escáner' : ''}
            </text>
          </g>

          {/* Freno de mano */}
          <g className="part" onClick={toggleHandbrake} role="button" aria-label="Freno de mano">
            <rect x={770} y={520} width={60} height={100} rx={10} fill="#0f172a" stroke="#334155" />
            <motion.g animate={{ rotate: job.handbrake ? -28 : 0 }} style={{ transformOrigin: '800px 600px' }}>
              <rect x={790} y={470} width={20} height={140} rx={8} fill="url(#plastic)" stroke="#475569" strokeWidth={2} />
              <rect x={792} y={460} width={16} height={22} rx={5} fill="url(#chrome)" />
            </motion.g>
            <text x={760} y={575} textAnchor="end" fontSize={16} fill={job.handbrake ? '#f87171' : '#94a3b8'}>
              {job.handbrake ? 'Mano: ON' : 'Mano: OFF'}
            </text>
          </g>
        </svg>
        {job.lift === 2 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0B1120]/80 backdrop-blur-sm">
            <div className="hud max-w-sm p-5 text-center">
              <div className="mb-1 text-lg font-bold text-[#FF5A1F]">Vehículo en altura total</div>
              <p className="mb-3 text-sm text-slate-300">No puedes subir a la cabina. Baja el elevador.</p>
              <button className="btn-copper w-full" onClick={() => setLift(1)}>
                Bajar a media altura
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mandos: llave, pedales, prueba de ruta y entrega */}
      <aside className="scroll-thin z-10 flex shrink-0 items-start gap-2 overflow-x-auto p-2 max-md:max-h-[50%] md:w-[300px] md:items-stretch md:flex-col md:overflow-y-auto md:overflow-x-hidden md:pb-[96px] md:pr-3 md:pt-3">
        <div className="hud flex min-w-[240px] flex-col gap-2 p-3">
          <div className="hud-title">Llave de contacto</div>
          <div className="grid grid-cols-4 gap-1.5">
            {(['OFF', 'ACC', 'ON'] as const).map((p) => (
              <button key={p} className={`btn px-1 font-mono ${job.key === p ? 'border-[#FF5A1F] text-orange-200' : ''}`} onClick={() => setKey(p)}>
                {p}
              </button>
            ))}
            <button
              className={`btn touch-none select-none px-1 font-mono ${job.key === 'START' ? 'border-[#FF5A1F] bg-[#FF5A1F]/25 text-orange-100' : ''}`}
              onPointerDown={startCrank}
              onPointerUp={releaseKey}
              onPointerLeave={releaseKey}
              onPointerCancel={releaseKey}
              title="Mantén presionado para dar arranque"
            >
              START
            </button>
          </div>
          <p className="text-sm leading-snug text-slate-400">Mantén START para dar arranque (2–4 s).</p>
        </div>

        <div className="hud flex min-w-[240px] flex-col gap-2 p-3">
          <div className="hud-title">Pedales</div>
          <div className="flex items-end justify-around gap-2">
            {manual && (
              <button className="flex touch-none select-none flex-col items-center gap-1" onPointerDown={() => setPressing('clutch')} onPointerUp={() => setPressing(null)} onPointerLeave={() => setPressing(null)} aria-label="Pedal de embrague">
                <motion.div animate={{ y: pressing === 'clutch' ? 16 : 0 }} className="h-16 w-12 rounded-lg max-md:h-10 border-2 border-slate-500 bg-gradient-to-b from-slate-600 to-slate-900" />
                <span className="text-sm text-slate-300">Embrague</span>
              </button>
            )}
            <button
              className="flex touch-none select-none flex-col items-center gap-1"
              onPointerDown={() => {
                setPressing('brake');
                pumpBrake();
              }}
              onPointerUp={() => setPressing(null)}
              onPointerLeave={() => setPressing(null)}
              aria-label="Pedal de freno"
            >
              <motion.div animate={{ y: pressing === 'brake' ? travel * 30 : 0 }} className="h-16 w-16 rounded-lg max-md:h-10 border-2 border-slate-500 bg-gradient-to-b from-slate-600 to-slate-900" />
              <span className="text-sm text-slate-300">Freno</span>
            </button>
            <button className="flex touch-none select-none flex-col items-center gap-1 disabled:opacity-40" onPointerDown={() => setThrottle(0.75)} onPointerUp={() => setThrottle(0)} onPointerLeave={() => setThrottle(0)} disabled={!e.running} aria-label="Acelerador">
              <motion.div animate={{ y: e.throttle * 14 }} className="h-20 w-9 rounded-lg max-md:h-12 border-2 border-slate-500 bg-gradient-to-b from-slate-600 to-slate-900" />
              <span className="text-sm text-slate-300">Acelerador</span>
            </button>
          </div>
          <div className="h-2 overflow-hidden rounded bg-slate-800">
            <div className={`h-full ${travel > 0.62 ? 'bg-red-500' : travel > 0.45 ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${travel * 100}%` }} />
          </div>
          <span className="font-mono text-sm text-slate-400">Recorrido pedal freno: {Math.round(travel * 100)} %</span>
        </div>

        {bleed.length > 0 && (
          <div className="hud flex min-w-[240px] flex-col gap-1.5 p-3">
            <div className="hud-title text-[#FACC15]">Purga en curso</div>
            {bleed.map((c) => {
              const bl = job.parts[`${c}.bleeder`].bleeder!;
              const flow = job.brake.lastFlow[c];
              const flowing = !!flow && now - flow.at < 1400 && bl.open;
              return (
                <div key={c} className="flex justify-between font-mono text-sm">
                  <span className="text-slate-300">{CORNER_SHORT[c]}</span>
                  <span className={flowing && flow?.air ? 'text-amber-300' : flowing ? 'text-emerald-300' : 'text-slate-500'}>{flowing ? (flow?.air ? 'burbujas' : 'líquido limpio') : bl.open ? 'abierto, bombea' : 'cerrado'}</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="hud flex min-w-[240px] flex-col gap-2 p-3">
          <div className="hud-title">Prueba de ruta</div>
          <button className="btn-electric" onClick={startRoadTest}>
            <Navigation size={16} /> Iniciar prueba de ruta
          </button>
          {last && (
            <div className="text-sm leading-snug">
              <div className={last.ok ? 'text-emerald-300' : 'text-amber-300'}>{last.ok ? 'Última: sin observaciones' : `Última: ${last.findings.length} observación(es)`}</div>
              {last.findings.slice(0, 3).map((f) => (
                <div key={f} className="text-slate-300">
                  • {f}
                </div>
              ))}
            </div>
          )}
          <button className="btn" onClick={() => selectTool('scanner')}>
            <Plug size={16} /> Conectar escáner OBD2
          </button>
          {!confirm ? (
            <button className="btn-copper" onClick={() => setConfirm(true)}>
              <Flag size={16} /> Entregar vehículo
            </button>
          ) : (
            <div className="flex flex-col gap-2 rounded-xl border border-orange-500/50 bg-orange-500/10 p-2 text-sm text-orange-100">
              ¿Confirmas la entrega? Se evalúa la reparación, la seguridad y el cobro.
              <div className="flex gap-2">
                <button className="btn flex-1" onClick={() => setConfirm(false)}>
                  No
                </button>
                <button
                  className="btn-copper flex-1"
                  onClick={() => {
                    setConfirm(false);
                    deliver();
                  }}
                >
                  <CheckCircle2 size={16} /> Sí, entregar
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
