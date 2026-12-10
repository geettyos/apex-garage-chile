'use client';

import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS } from '@/data/vehicles';
import type { BodyType, Corner } from '@/types/simulator';
import { CORNERS, CORNER_SHORT } from '@/types/simulator';
import { CornerView } from '@/components/stations/CornerView';

const BODY: Record<BodyType, { path: string; win: string[]; wheels: [number, number]; wy: number; r: number }> = {
  hatch: {
    path: 'M60 150 L62 118 Q70 100 110 96 L190 92 Q230 60 280 52 L420 50 Q470 52 500 90 L520 104 Q532 110 532 128 L530 150 L482 150 A40 40 0 0 0 400 150 L172 150 A40 40 0 0 0 90 150 Z',
    win: ['M205 92 L285 60 L350 58 L350 92 Z', 'M360 58 L415 58 Q450 62 475 92 L360 92 Z'],
    wheels: [131, 441],
    wy: 150,
    r: 32,
  },
  suv: {
    path: 'M50 148 L52 110 Q58 92 100 88 L175 84 Q210 48 250 40 L450 38 Q500 40 520 80 L540 95 Q550 102 550 122 L548 148 L497 148 A44 44 0 0 0 405 148 L177 148 A44 44 0 0 0 85 148 Z',
    win: ['M190 84 L252 48 L340 46 L340 84 Z', 'M350 46 L448 46 Q490 48 510 82 L350 84 Z'],
    wheels: [131, 451],
    wy: 148,
    r: 36,
  },
  pickup: {
    path: 'M40 142 L42 105 Q48 88 90 84 L170 80 Q200 46 240 40 L335 40 L345 84 L565 84 L567 142 L512 142 A46 46 0 0 0 420 142 L182 142 A46 46 0 0 0 90 142 Z',
    win: ['M184 80 L238 48 L278 48 L278 80 Z', 'M286 48 L330 48 L338 80 L286 80 Z'],
    wheels: [136, 466],
    wy: 142,
    r: 38,
  },
};

const LIFT_Y = [0, -46, -100];

export function LiftStation() {
  const job = useWorkshopStore((s) => s.job)!;
  const setLift = useWorkshopStore((s) => s.setLift);
  const corner = useWorkshopStore((s) => s.selectedCorner);
  const selectCorner = useWorkshopStore((s) => s.selectCorner);
  const A = ARCHS[job.archId];
  const body = BODY[A.body];
  const y = LIFT_Y[job.lift];

  const cornerStatus = (c: Corner) => {
    const w = job.parts[`${c}.wheel`];
    const bl = job.parts[`${c}.bleeder`]?.bleeder;
    const issues: string[] = [];
    if (!w.installed) issues.push('sin rueda');
    else if (w.fastener?.state === 'removed') issues.push('tuercas sueltas');
    else if (w.fastener?.state === 'snug' && !w.fastener.torqued) issues.push('sin torque');
    if (bl?.open) issues.push('despiche abierto');
    if (job.parts[`${c}.line`]?.fastener?.state === 'removed') issues.push('flexible fuera');
    return issues;
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-stretch gap-3 border-b border-slate-800/80 p-3">
        <div className="relative h-[150px] flex-1 overflow-hidden rounded-lg border border-slate-800 bg-slate-950/50">
          <svg viewBox="0 0 620 230" className="h-full w-full" preserveAspectRatio="xMidYMax meet">
            <line x1={0} y1={222} x2={620} y2={222} stroke="#334155" strokeWidth={2} />
            {/* Columna trasera del elevador */}
            <rect x={290} y={20} width={34} height={202} rx={3} fill="#1e293b" stroke="#334155" />
            <rect x={296} y={26} width={22} height={190} fill="#0f172a" />
            <text x={307} y={14} textAnchor="middle" fontSize={8} fill="#475569">
              ELEVADOR 2 COLUMNAS · 4 T
            </text>
            <motion.g animate={{ y }} transition={{ type: 'spring', stiffness: 40, damping: 14 }}>
              {/* Carro y brazos */}
              <rect x={286} y={170} width={42} height={30} rx={3} fill="#F97316" opacity={0.85} />
              <path d={`M300 192 L${body.wheels[0] + 40} 192 M314 192 L${body.wheels[1] - 40} 192`} stroke="#F97316" strokeWidth={7} strokeLinecap="round" />
              <rect x={body.wheels[0] + 34} y={182} width={14} height={8} fill="#fbbf24" />
              <rect x={body.wheels[1] - 48} y={182} width={14} height={8} fill="#fbbf24" />
              {/* Carrocería */}
              <g transform={`translate(0, ${32 + (150 - body.wy)})`}>
                <path d={body.path} fill="#1f2937" stroke="#64748b" strokeWidth={2} />
                {body.win.map((w) => (
                  <path key={w} d={w} fill="#0c4a6e" opacity={0.55} />
                ))}
                {body.wheels.map((wx, i) => {
                  const c: Corner = i === 0 ? (corner === 'FR' ? 'FR' : 'FL') : corner === 'RR' ? 'RR' : 'RL';
                  const on = job.parts[`${c}.wheel`].installed;
                  return (
                    <g key={wx} className="cursor-pointer" onClick={() => selectCorner(c)}>
                      <circle cx={wx} cy={body.wy} r={body.r} fill={on ? '#0b0f17' : 'transparent'} stroke={on ? '#334155' : '#F97316'} strokeWidth={on ? 6 : 2} strokeDasharray={on ? undefined : '5 4'} />
                      {on && <circle cx={wx} cy={body.wy} r={body.r * 0.55} fill="#475569" />}
                      {!on && <circle cx={wx} cy={body.wy} r={body.r * 0.38} fill="#64748b" />}
                    </g>
                  );
                })}
                <text x={body.wheels[0]} y={body.wy + body.r + 16} textAnchor="middle" fontSize={9} fill="#64748b">
                  DEL.
                </text>
                <text x={body.wheels[1]} y={body.wy + body.r + 16} textAnchor="middle" fontSize={9} fill="#64748b">
                  TRAS.
                </text>
              </g>
            </motion.g>
          </svg>
          <div className="absolute left-2 top-2 font-mono text-[10px] text-slate-400">
            ALTURA: <span className="text-orange-300">{['PISO', 'MEDIA ALTURA', 'ALTURA TOTAL'][job.lift]}</span>
          </div>
        </div>

        <div className="flex w-44 shrink-0 flex-col gap-1.5">
          <div className="panel-title">Control hidráulico</div>
          <button className={`btn justify-start ${job.lift === 2 ? 'border-orange-500 text-orange-300' : ''}`} onClick={() => setLift(2)}>
            <ArrowUp size={14} /> Altura total
          </button>
          <button className={`btn justify-start ${job.lift === 1 ? 'border-orange-500 text-orange-300' : ''}`} onClick={() => setLift(1)}>
            <Minus size={14} /> Media altura
          </button>
          <button className={`btn justify-start ${job.lift === 0 ? 'border-orange-500 text-orange-300' : ''}`} onClick={() => setLift(0)}>
            <ArrowDown size={14} /> Bajar a piso
          </button>
          <p className="text-[10px] leading-snug text-slate-500">Media altura: ruedas libres y cabina accesible para bombear el pedal.</p>
        </div>
      </div>

      <div className="flex shrink-0 gap-1.5 px-3 pt-2">
        {CORNERS.map((c) => {
          const iss = cornerStatus(c);
          return (
            <button
              key={c}
              onClick={() => selectCorner(c)}
              className={`flex flex-1 flex-col items-start rounded-lg border px-2 py-1 text-left transition ${corner === c ? 'border-orange-500/70 bg-orange-500/10' : 'border-slate-800 bg-slate-900/40 hover:border-cyan-600/50'}`}
            >
              <span className="text-[11px] font-semibold text-slate-200">{CORNER_SHORT[c]}</span>
              <span className={`truncate font-mono text-[9px] ${iss.length ? 'text-amber-400' : 'text-slate-500'}`}>{iss.length ? iss.join(' · ') : 'OK'}</span>
            </button>
          );
        })}
      </div>
      <div className="relative min-h-0 flex-1">
        <CornerView corner={corner} />
      </div>
    </div>
  );
}
