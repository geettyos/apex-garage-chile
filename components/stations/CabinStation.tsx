'use client';

import { motion, useSpring, useTransform } from 'framer-motion';
import { Navigation, Thermometer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS } from '@/data/vehicles';
import { CORNERS, CORNER_SHORT } from '@/types/simulator';
import { ckpOk, keyPowered, warningLamps } from '@/lib/vehicleModel';

const rad = (d: number) => (d * Math.PI) / 180;

function Needle({ cx, cy, len, angle, color = '#F97316' }: { cx: number; cy: number; len: number; angle: number; color?: string }) {
  const spring = useSpring(angle, { stiffness: 110, damping: 15, mass: 0.6 });
  useEffect(() => {
    spring.set(angle);
  }, [angle, spring]);
  const x2 = useTransform(spring, (a) => cx + len * Math.cos(rad(a)));
  const y2 = useTransform(spring, (a) => cy + len * Math.sin(rad(a)));
  const x0 = useTransform(spring, (a) => cx - 14 * Math.cos(rad(a)));
  const y0 = useTransform(spring, (a) => cy - 14 * Math.sin(rad(a)));
  return (
    <g>
      <motion.line x1={x0} y1={y0} x2={x2} y2={y2} stroke={color} strokeWidth={3.2} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
      <circle cx={cx} cy={cy} r={9} fill="#0f172a" stroke="#334155" strokeWidth={2} />
    </g>
  );
}

function Dial({ cx, cy, r, value, max, majors, label, unit, redFrom, fmt }: { cx: number; cy: number; r: number; value: number; max: number; majors: number; label: string; unit: string; redFrom?: number; fmt: (v: number) => string }) {
  const ang = (v: number) => 135 + (Math.min(max, Math.max(0, v)) / max) * 270;
  const ticks = [];
  for (let i = 0; i <= majors * 5; i++) {
    const v = (max / (majors * 5)) * i;
    const a = rad(ang(v));
    const major = i % 5 === 0;
    const red = redFrom != null && v >= redFrom;
    const r1 = r - (major ? 16 : 9);
    ticks.push(
      <line key={i} x1={cx + r1 * Math.cos(a)} y1={cy + r1 * Math.sin(a)} x2={cx + (r - 2) * Math.cos(a)} y2={cy + (r - 2) * Math.sin(a)} stroke={red ? '#EF4444' : major ? '#cbd5e1' : '#475569'} strokeWidth={major ? 2.2 : 1.2} />,
    );
    if (major)
      ticks.push(
        <text key={`t${i}`} x={cx + (r - 30) * Math.cos(a)} y={cy + (r - 30) * Math.sin(a) + 4} textAnchor="middle" fontSize={12} fill={red ? '#f87171' : '#94a3b8'} fontFamily="var(--font-mono)">
          {fmt(v)}
        </text>,
      );
  }
  const arc = (from: number, to: number) => {
    const a1 = rad(ang(from));
    const a2 = rad(ang(to));
    const large = ang(to) - ang(from) > 180 ? 1 : 0;
    return `M ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} A ${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a2)} ${cy + r * Math.sin(a2)}`;
  };
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 10} fill="url(#dialBg)" stroke="#1e293b" strokeWidth={2} />
      <path d={arc(0, max)} stroke="#1e293b" strokeWidth={4} fill="none" />
      {redFrom != null && <path d={arc(redFrom, max)} stroke="#EF4444" strokeWidth={5} fill="none" opacity={0.7} />}
      {ticks}
      <text x={cx} y={cy + 42} textAnchor="middle" fontSize={11} fill="#64748b" letterSpacing={2}>
        {label}
      </text>
      <text x={cx} y={cy + 62} textAnchor="middle" fontSize={16} fill="#e2e8f0" fontFamily="var(--font-mono)">
        {unit}
      </text>
      <Needle cx={cx} cy={cy} len={r - 20} angle={ang(value)} />
    </g>
  );
}

function Lamp({ x, on, color, label, glyph, blink }: { x: number; on: boolean; color: string; label: string; glyph: string; blink?: boolean }) {
  return (
    <g transform={`translate(${x},0)`}>
      <rect x={-26} y={-16} width={52} height={32} rx={6} fill="#020617" stroke="#1e293b" />
      <text x={0} y={2} textAnchor="middle" fontSize={15} fill={on ? color : '#1e293b'} className={on && blink ? 'animate-blink' : ''} style={on ? { filter: `drop-shadow(0 0 6px ${color})` } : undefined}>
        {glyph}
      </text>
      <text x={0} y={12} textAnchor="middle" fontSize={6.5} fill={on ? color : '#334155'} letterSpacing={0.5}>
        {label}
      </text>
    </g>
  );
}

export function CabinStation() {
  const job = useWorkshopStore((s) => s.job)!;
  const setKey = useWorkshopStore((s) => s.setKey);
  const startCrank = useWorkshopStore((s) => s.startCrank);
  const releaseKey = useWorkshopStore((s) => s.releaseKey);
  const pumpBrake = useWorkshopStore((s) => s.pumpBrake);
  const setThrottle = useWorkshopStore((s) => s.setThrottle);
  const startRoadTest = useWorkshopStore((s) => s.startRoadTest);
  const [pressing, setPressing] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 150);
    return () => clearInterval(id);
  }, []);

  const A = ARCHS[job.archId];
  const e = job.engine;
  const powered = keyPowered(job) || e.running;
  const tach = powered && (e.running || (e.cranking && ckpOk(job))) ? e.rpm : 0;
  const lamps = warningLamps(job, now);
  const diesel = A.fuel === 'diesel';
  const blocked = job.lift === 2;
  const bleedActive = CORNERS.some((c) => job.parts[`${c}.bleeder`]?.bleeder?.hose || job.parts[`${c}.bleeder`]?.bleeder?.open);
  const tempAngle = powered ? Math.min(1, Math.max(0, (e.coolantC - 40) / 80)) : 0;

  return (
    <div className="relative flex h-full flex-col gap-3 overflow-hidden p-3">
      {blocked && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
          <div className="glass max-w-sm p-5 text-center text-sm text-slate-300">
            <div className="mb-1 text-lg font-bold text-orange-400">Vehículo en altura total</div>
            Baja el elevador a media altura o al piso para acceder a la cabina.
          </div>
        </div>
      )}
      {/* Tablero */}
      <div className="relative rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-900/80 to-slate-950/90 p-2 shadow-[inset_0_0_40px_rgba(0,0,0,0.6)]">
        <svg viewBox="0 0 900 300" className="h-auto max-h-[38vh] w-full">
          <defs>
            <radialGradient id="dialBg" cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>
          <Dial cx={210} cy={150} r={118} value={tach} max={A.spec.tachMax} majors={A.spec.tachMax / 1000} label="RPM × 1000" unit={String(Math.round(tach)).padStart(4, ' ')} redFrom={A.spec.redline} fmt={(v) => String(Math.round(v / 1000))} />
          <Dial cx={690} cy={150} r={118} value={0} max={200} majors={10} label="km/h" unit="0" fmt={(v) => (v % 40 === 0 ? String(Math.round(v)) : '')} />
          {/* LCD central */}
          <g transform="translate(450,95)">
            <rect x={-105} y={-62} width={210} height={124} rx={10} fill="#030712" stroke="#1e293b" />
            {powered ? (
              <>
                <text x={0} y={-36} textAnchor="middle" fontSize={11} fill="#06B6D4" fontFamily="var(--font-mono)" letterSpacing={2}>
                  {e.running ? 'MOTOR EN MARCHA' : e.cranking ? 'ARRANCANDO…' : 'CONTACTO ON'}
                </text>
                <text x={0} y={-8} textAnchor="middle" fontSize={22} fill="#e2e8f0" fontFamily="var(--font-mono)">
                  {job.vehicle.km.toLocaleString('es-CL')}
                </text>
                <text x={0} y={8} textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="var(--font-mono)">
                  ODO km
                </text>
                <g transform="translate(-80,34)">
                  <text x={0} y={0} fontSize={9} fill="#94a3b8" fontFamily="var(--font-mono)">
                    TEMP
                  </text>
                  <rect x={34} y={-8} width={120} height={8} rx={4} fill="#1e293b" />
                  <rect x={34} y={-8} width={120 * tempAngle} height={8} rx={4} fill={e.coolantC > 105 ? '#EF4444' : '#06B6D4'} />
                  <text x={160} y={0} fontSize={9} fill="#94a3b8" fontFamily="var(--font-mono)">
                    {Math.round(e.coolantC)}°
                  </text>
                </g>
                <g transform="translate(-80,50)">
                  <text x={0} y={0} fontSize={9} fill="#94a3b8" fontFamily="var(--font-mono)">
                    {diesel ? 'DIÉSEL' : 'BENCINA'}
                  </text>
                  <rect x={34} y={-8} width={120} height={8} rx={4} fill="#1e293b" />
                  <rect x={34} y={-8} width={86} height={8} rx={4} fill="#10B981" />
                </g>
              </>
            ) : (
              <text x={0} y={4} textAnchor="middle" fontSize={11} fill="#1e293b" fontFamily="var(--font-mono)">
                — APAGADO —
              </text>
            )}
          </g>
          {/* Testigos */}
          <g transform="translate(450,232)">
            <Lamp x={-180} on={lamps.mil || lamps.milBlink} blink={lamps.milBlink} color="#F59E0B" glyph="⚙" label="CHECK" />
            <Lamp x={-120} on={lamps.battery} color="#EF4444" glyph="▭" label="CARGA" />
            <Lamp x={-60} on={lamps.oil} color="#EF4444" glyph="◖" label="ACEITE" />
            <Lamp x={0} on={lamps.brake} color="#EF4444" glyph="(!)" label="FRENO" />
            <Lamp x={60} on={lamps.abs} color="#F59E0B" glyph="ABS" label="ABS" />
            <Lamp x={120} on={lamps.temp} color="#EF4444" glyph="≋" label="TEMP" />
            {diesel && <Lamp x={180} on={lamps.glow} color="#F59E0B" glyph="ꝏ" label="PRECAL." />}
          </g>
        </svg>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[220px_minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* Llave de contacto */}
        <div className="glass flex flex-col items-center gap-2 p-3">
          <div className="panel-title self-start">Llave de contacto</div>
          <svg viewBox="0 0 160 150" className="w-40">
            <circle cx={80} cy={82} r={52} fill="#0b1120" stroke="#334155" strokeWidth={3} />
            <circle cx={80} cy={82} r={40} fill="#111827" stroke="#1f2937" strokeWidth={2} />
            {(['OFF', 'ACC', 'ON', 'START'] as const).map((p, i) => {
              const a = rad(-150 + i * 40);
              const active = job.key === p;
              return (
                <text key={p} x={80 + 66 * Math.cos(a)} y={82 + 66 * Math.sin(a) + 4} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)" fill={active ? '#F97316' : '#64748b'} fontWeight={active ? 700 : 400}>
                  {p}
                </text>
              );
            })}
            <motion.g animate={{ rotate: ['OFF', 'ACC', 'ON', 'START'].indexOf(job.key) * 40 - 60 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
              <rect x={74} y={44} width={12} height={76} rx={4} fill="#94a3b8" />
              <rect x={60} y={74} width={40} height={16} rx={5} fill="#cbd5e1" />
            </motion.g>
          </svg>
          <div className="grid w-full grid-cols-4 gap-1">
            {(['OFF', 'ACC', 'ON'] as const).map((p) => (
              <button key={p} className={`btn px-1 font-mono text-[10px] ${job.key === p ? 'border-orange-500 text-orange-300' : ''}`} onClick={() => setKey(p)}>
                {p}
              </button>
            ))}
            <button
              className={`btn px-1 font-mono text-[10px] ${job.key === 'START' ? 'border-orange-500 bg-orange-500/20 text-orange-300' : ''}`}
              onPointerDown={startCrank}
              onPointerUp={releaseKey}
              onPointerLeave={releaseKey}
              title="Mantén presionado para dar arranque"
            >
              START
            </button>
          </div>
          <div className="text-center text-[10px] leading-snug text-slate-500">START es momentáneo: mantén presionado para dar arranque.</div>
        </div>

        {/* Pedales */}
        <div className="glass flex flex-col p-3">
          <div className="panel-title">Pedales</div>
          <div className="flex flex-1 items-end justify-center gap-8 pb-2">
            <div className="flex flex-col items-center gap-1">
              <button
                className="relative h-36 w-24 select-none"
                onPointerDown={() => {
                  setPressing(true);
                  pumpBrake();
                }}
                onPointerUp={() => setPressing(false)}
                onPointerLeave={() => setPressing(false)}
                aria-label="Pedal de freno"
              >
                <motion.svg viewBox="0 0 100 150" className="h-full w-full" animate={{ y: pressing ? job.brake.pedalTravel * 34 : 0, scaleY: pressing ? 1 - job.brake.pedalTravel * 0.12 : 1 }} transition={{ type: 'spring', stiffness: 400, damping: 22 }}>
                  <rect x={44} y={0} width={12} height={70} fill="#475569" />
                  <rect x={10} y={66} width={80} height={70} rx={10} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
                  {[80, 92, 104, 116].map((y) => (
                    <rect key={y} x={20} y={y} width={60} height={5} rx={2} fill="#0f172a" />
                  ))}
                </motion.svg>
              </button>
              <span className="text-[11px] font-semibold text-slate-300">FRENO</span>
              <div className="h-1.5 w-24 overflow-hidden rounded bg-slate-800">
                <div className={`h-full ${job.brake.pedalTravel > 0.62 ? 'bg-red-500' : job.brake.pedalTravel > 0.45 ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${job.brake.pedalTravel * 100}%` }} />
              </div>
              <span className="font-mono text-[9px] text-slate-500">recorrido {Math.round(job.brake.pedalTravel * 100)} %</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <button
                className="relative h-36 w-16 select-none disabled:opacity-40"
                onPointerDown={() => setThrottle(0.75)}
                onPointerUp={() => setThrottle(0)}
                onPointerLeave={() => setThrottle(0)}
                disabled={!e.running}
                aria-label="Acelerador"
              >
                <motion.svg viewBox="0 0 60 150" className="h-full w-full" animate={{ rotateX: e.throttle * 25, y: e.throttle * 12 }}>
                  <rect x={12} y={20} width={36} height={120} rx={8} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
                  {[40, 60, 80, 100, 120].map((y) => (
                    <rect key={y} x={18} y={y} width={24} height={4} rx={2} fill="#0f172a" />
                  ))}
                </motion.svg>
              </button>
              <span className="text-[11px] font-semibold text-slate-300">ACELERADOR</span>
              <span className="font-mono text-[9px] text-slate-500">mantener para acelerar</span>
            </div>
          </div>
        </div>

        {/* Monitor de purga / prueba de ruta */}
        <div className="glass flex min-h-0 flex-col p-3">
          {bleedActive ? <BleedMonitor now={now} /> : <RoadTestCard onStart={startRoadTest} />}
        </div>
      </div>
    </div>
  );
}

function RoadTestCard({ onStart }: { onStart: () => void }) {
  const job = useWorkshopStore((s) => s.job)!;
  const last = job.roadTests[0];
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="panel-title">
        <Navigation size={12} /> Prueba de ruta
      </div>
      <p className="text-[12px] leading-snug text-slate-400">Vehículo en el piso, motor en marcha, ruedas apretadas y despiches cerrados. Recorrido: bajada con frenado, curvas cerradas, lomos de toro.</p>
      <button className="btn-primary self-start" onClick={onStart}>
        <Navigation size={14} /> Iniciar prueba de ruta
      </button>
      {last && (
        <div className="scroll-thin mt-1 min-h-0 flex-1 overflow-auto rounded-lg border border-slate-800 bg-slate-950/50 p-2 text-[11px]">
          <div className={`mb-1 font-semibold ${last.ok ? 'text-emerald-400' : 'text-red-400'}`}>Última prueba: {last.ok ? 'sin observaciones' : `${last.findings.length} observación(es)`}</div>
          {last.findings.map((f) => (
            <div key={f} className="text-slate-300">
              • {f}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BleedMonitor({ now }: { now: number }) {
  const job = useWorkshopStore((s) => s.job)!;
  const active = CORNERS.filter((c) => job.parts[`${c}.bleeder`]?.bleeder?.hose || job.parts[`${c}.bleeder`]?.bleeder?.open);
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="panel-title">
        <Thermometer size={12} /> Monitor de purga (vista de las mangueras)
      </div>
      <div className="grid flex-1 grid-cols-2 gap-2">
        {active.map((c) => {
          const bl = job.parts[`${c}.bleeder`].bleeder!;
          const flow = job.brake.lastFlow[c];
          const flowing = !!flow && now - flow.at < 1400 && bl.open;
          const bubbles = flowing && flow!.air;
          return (
            <div key={c} className="relative flex flex-col items-center rounded-lg border border-slate-800 bg-slate-950/60 p-2">
              <div className="flex w-full justify-between font-mono text-[10px]">
                <span className="text-slate-300">{CORNER_SHORT[c]}</span>
                <span className={bl.open ? 'text-amber-400' : 'text-slate-500'}>{bl.open ? 'ABIERTO' : 'cerrado'}</span>
              </div>
              <svg viewBox="0 0 120 110" className="h-24 w-full">
                <path d="M20 4 C 20 40, 60 30, 60 62" stroke={bl.hose ? '#94a3b8' : 'transparent'} strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.35} />
                {flowing && <path d="M20 4 C 20 40, 60 30, 60 62" stroke="#f59e0b" strokeWidth={3.5} fill="none" strokeLinecap="round" opacity={0.9} />}
                {bubbles &&
                  [0, 1, 2, 3].map((i) => (
                    <circle key={i} cx={22 + i * 11} cy={14 + i * 11} r={2.4} fill="#f8fafc" opacity={0.9}>
                      <animate attributeName="opacity" values="0;1;0" dur="0.6s" begin={`${i * 0.12}s`} repeatCount="indefinite" />
                    </circle>
                  ))}
                <rect x={36} y={58} width={48} height={48} rx={6} fill="#0f172a" stroke="#475569" />
                <rect x={39} y={84} width={42} height={19} rx={3} fill="#b45309" opacity={0.7} />
                {!bl.hose && bl.open && flowing && (
                  <text x={60} y={50} textAnchor="middle" fontSize={9} fill="#ef4444">
                    ¡DERRAME!
                  </text>
                )}
              </svg>
              <div className={`font-mono text-[10px] ${bubbles ? 'text-amber-300' : flowing ? 'text-emerald-400' : 'text-slate-500'}`}>
                {bubbles ? 'burbujas de aire' : flowing ? 'líquido limpio' : bl.open ? 'bombea el pedal' : 'despiche cerrado'}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[10px] text-slate-500">Bombea el pedal de freno y observa la manguera. Vigila el testigo FRENO: si se enciende, el depósito está bajo el MIN.</p>
    </div>
  );
}
