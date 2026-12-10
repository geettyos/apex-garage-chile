'use client';

import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS } from '@/data/vehicles';
import type { BodyType, Corner, Job } from '@/types/simulator';
import { CORNER_SHORT } from '@/types/simulator';
import { isBad } from '@/lib/vehicleModel';
import { GarageBackdrop, MetalDefs } from '@/components/scenes/MetalDefs';
import { useIsMobile } from '@/components/ui/useIsMobile';

const BODY: Record<BodyType, { path: string; win: string[]; wheels: [number, number]; wy: number; r: number; sill: number }> = {
  hatch: {
    path: 'M60 150 L62 118 Q70 100 110 96 L190 92 Q230 60 280 52 L420 50 Q470 52 500 90 L520 104 Q532 110 532 128 L530 150 L482 150 A40 40 0 0 0 400 150 L172 150 A40 40 0 0 0 90 150 Z',
    win: ['M205 92 L285 60 L350 58 L350 92 Z', 'M360 58 L415 58 Q450 62 475 92 L360 92 Z'],
    wheels: [131, 441],
    wy: 150,
    r: 32,
    sill: 150,
  },
  sedan: {
    path: 'M40 146 L42 122 Q46 106 80 102 L170 96 Q215 60 265 54 L380 52 Q430 56 465 92 L540 102 Q560 108 562 126 L560 146 L512 146 A40 40 0 0 0 430 146 L168 146 A40 40 0 0 0 86 146 Z',
    win: ['M185 96 L266 62 L330 60 L330 96 Z', 'M340 60 L380 60 Q420 64 450 94 L340 96 Z'],
    wheels: [127, 471],
    wy: 146,
    r: 32,
    sill: 146,
  },
  suv: {
    path: 'M50 148 L52 110 Q58 92 100 88 L175 84 Q210 48 250 40 L450 38 Q500 40 520 80 L540 95 Q550 102 550 122 L548 148 L497 148 A44 44 0 0 0 405 148 L177 148 A44 44 0 0 0 85 148 Z',
    win: ['M190 84 L252 48 L340 46 L340 84 Z', 'M350 46 L448 46 Q490 48 510 82 L350 84 Z'],
    wheels: [131, 451],
    wy: 148,
    r: 36,
    sill: 148,
  },
  pickup: {
    path: 'M40 142 L42 105 Q48 88 90 84 L170 80 Q200 46 240 40 L335 40 L345 84 L565 84 L567 142 L512 142 A46 46 0 0 0 420 142 L182 142 A46 46 0 0 0 90 142 Z',
    win: ['M184 80 L238 48 L278 48 L278 80 Z', 'M286 48 L330 48 L338 80 L286 80 Z'],
    wheels: [136, 466],
    wy: 142,
    r: 38,
    sill: 142,
  },
};

const LIFT_Y = [0, -90, -175];
const SCALE = 1.22;
const W = 1000;
const H = 620;
const FLOOR = 505;

function cornerIssues(job: Job, c: Corner) {
  const w = job.parts[`${c}.wheel`];
  const out: string[] = [];
  if (!w.installed) out.push('sin rueda');
  else if (w.fastener?.state === 'removed') out.push('tuercas sueltas');
  else if (w.fastener?.state === 'snug' && !w.fastener.torqued) out.push('sin torque');
  if (job.parts[`${c}.bleeder`]?.bleeder?.open) out.push('despiche abierto');
  if (job.parts[`${c}.line`]?.fastener?.state === 'removed') out.push('flexible suelto');
  return out;
}

function SideWheel({ job, c, cx, cy, r, far, onClick }: { job: Job; c: Corner; cx: number; cy: number; r: number; far?: boolean; onClick: () => void }) {
  const w = job.parts[`${c}.wheel`];
  const A = ARCHS[job.archId];
  const drum = c[0] === 'R' && A.rearBrake === 'drum';
  const leak = isBad(job, `${c}.caliper`) || isBad(job, `${c}.wcyl`);
  const lugs = A.spec.lugCount;
  return (
    <g className="part" onClick={onClick} opacity={far ? 0.55 : 1} role="button" aria-label={`Rueda ${CORNER_SHORT[c]}`}>
      {w.installed ? (
        <>
          <circle cx={cx} cy={cy} r={r} fill="url(#rubber)" stroke="#020617" strokeWidth={2} />
          <circle cx={cx} cy={cy} r={r * 0.66} fill="url(#rim)" stroke="#1e293b" strokeWidth={1.5} />
          {Array.from({ length: 5 }).map((_, i) => {
            const a = (i / 5) * Math.PI * 2;
            return <line key={i} x1={cx + Math.cos(a) * r * 0.2} y1={cy + Math.sin(a) * r * 0.2} x2={cx + Math.cos(a) * r * 0.6} y2={cy + Math.sin(a) * r * 0.6} stroke="#334155" strokeWidth={r * 0.12} strokeLinecap="round" />;
          })}
          {Array.from({ length: lugs }).map((_, i) => {
            const a = (i / lugs) * Math.PI * 2;
            const loose = w.fastener?.state === 'removed';
            return <circle key={i} cx={cx + Math.cos(a) * r * 0.26} cy={cy + Math.sin(a) * r * 0.26} r={r * 0.055} fill={loose ? '#f59e0b' : '#e2e8f0'} />;
          })}
          <circle cx={cx} cy={cy} r={r * 0.12} fill="url(#chrome)" />
        </>
      ) : (
        <>
          <circle cx={cx} cy={cy} r={r * 0.78} fill={drum ? 'url(#darkSteel)' : 'url(#discMetal)'} stroke="#1f2937" strokeWidth={2} />
          {!drum && <circle cx={cx} cy={cy} r={r * 0.78} fill="url(#scoreLines)" opacity={0.6} />}
          <circle cx={cx} cy={cy} r={r * 0.3} fill="url(#steel)" />
          {!drum && <path d={`M${cx + r * 0.35} ${cy - r * 0.62} a ${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.4} ${r * 0.4} l -${r * 0.2} ${r * 0.18} a ${r * 0.45} ${r * 0.45} 0 0 0 -${r * 0.3} -${r * 0.3} z`} fill="url(#caliperRed)" />}
        </>
      )}
      {leak && !far && (
        <g>
          <circle cx={cx} cy={cy + r + 6} r={3.5} fill="#d97706" className="drip" />
          <ellipse cx={cx} cy={cy + r + 30} rx={16} ry={3} fill="#d97706" opacity={0.35} />
        </g>
      )}
    </g>
  );
}

export function LiftScene() {
  const job = useWorkshopStore((s) => s.job);
  const setLift = useWorkshopStore((s) => s.setLift);
  const selectCorner = useWorkshopStore((s) => s.selectCorner);
  const mobile = useIsMobile();
  const setStation = useWorkshopStore((s) => s.setStation);
  if (!job) return null;
  const A = ARCHS[job.archId];
  const body = BODY[A.body];
  const carW = 600 * SCALE;
  const offX = (W - carW) / 2 + 60;
  const posts = [offX - 40, offX + carW - 10];
  const groundY = FLOOR - (body.wy + body.r) * SCALE;
  const y = LIFT_Y[job.lift];
  const go = (c: Corner) => {
    selectCorner(c);
    setStation('wheel');
  };
  // Lado cercano = izquierdo del vehículo (frente hacia la derecha)
  const near: [Corner, number][] = [
    ['RL', body.wheels[0]],
    ['FL', body.wheels[1]],
  ];
  const far: [Corner, number][] = [
    ['RR', body.wheels[0]],
    ['FR', body.wheels[1]],
  ];
  const shockLeak = (['FL', 'FR', 'RL', 'RR'] as Corner[]).filter((c) => isBad(job, `${c}.shock`));
  const bootTorn = (['FL', 'FR'] as Corner[]).filter((c) => isBad(job, `${c}.boot`));

  return (
    <div className="flex h-full w-full flex-col md:flex-row">
      <div className="relative min-h-0 flex-1">
      <svg viewBox={mobile ? `${posts[0] - 30} 140 ${posts[1] - posts[0] + 100} ${H - 140}` : `0 0 ${W} ${H}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet">
        <MetalDefs />
        <GarageBackdrop w={W} h={H} floorY={FLOOR} />
        {/* Columnas del elevador */}
        {posts.map((x) => (
          <g key={x}>
            <rect x={x} y={90} width={40} height={FLOOR - 90} rx={4} fill="url(#steel)" stroke="#1e293b" />
            <rect x={x + 8} y={100} width={8} height={FLOOR - 110} fill="#0f172a" opacity={0.5} />
            <rect x={x - 10} y={FLOOR - 8} width={60} height={12} rx={2} fill="#334155" />
            <rect x={x + 4} y={110} width={32} height={30} rx={3} fill="#FACC15" opacity={0.85} />
            <text x={x + 20} y={131} textAnchor="middle" fontSize={16} fontWeight={800} fill="#111827">
              4T
            </text>
          </g>
        ))}
        <ellipse cx={offX + carW / 2} cy={FLOOR + 8} rx={carW * 0.45 - job.lift * 40} ry={14 - job.lift * 3} fill="#000" opacity={0.5 - job.lift * 0.12} />

        <motion.g animate={{ y }} transition={{ type: 'spring', stiffness: 40, damping: 14 }}>
          {/* Brazos del elevador */}
          {posts.map((x, i) => (
            <g key={x}>
              <rect x={i ? offX + body.wheels[1] * SCALE + 30 : x + 40} y={groundY + body.sill * SCALE + 4} width={i ? x - (offX + body.wheels[1] * SCALE + 30) : offX + body.wheels[0] * SCALE - 30 - x - 40} height={12} fill="url(#steel)" stroke="#1e293b" />
              <rect x={x - 4} y={groundY + body.sill * SCALE - 6} width={48} height={30} rx={4} fill="url(#darkSteel)" stroke="#FACC15" strokeWidth={2} />
            </g>
          ))}
          <g transform={`translate(${offX},${groundY})`}>
            {/* Ruedas lado lejano */}
            {far.map(([c, x]) => (
              <SideWheel key={c} job={job} c={c} cx={x * SCALE + 20} cy={body.wy * SCALE - 12} r={body.r * SCALE} far onClick={() => go(c)} />
            ))}
            {/* Carrocería */}
            <g transform={`scale(${SCALE})`} filter="url(#softShadow)">
              <path d={body.path} fill={job.vehicle.colorHex} stroke="#020617" strokeWidth={1.4} />
              <path d={body.path} fill="url(#glass)" opacity={0.08} />
              {body.win.map((d, i) => (
                <path key={i} d={d} fill="url(#glass)" stroke="#0f172a" strokeWidth={1.2} />
              ))}
              <path d={`M${body.wheels[0] + 50} ${body.sill - 22} H${body.wheels[1] - 50}`} stroke="#000" strokeOpacity={0.25} strokeWidth={2} />
              <rect x={body.wheels[1] + 70} y={body.sill - 34} width={20} height={9} rx={3} fill="#fef3c7" opacity={0.9} />
              <rect x={body.wheels[0] - 82} y={body.sill - 40} width={14} height={10} rx={3} fill="#ef4444" opacity={0.9} />
            </g>
            {/* Bajo el auto: escape y fugas visibles con el vehículo arriba */}
            {job.lift > 0 && (
              <g>
                <path d={`M${body.wheels[0] * SCALE - 40} ${body.sill * SCALE + 6} H${body.wheels[1] * SCALE - 70}`} stroke="#57534e" strokeWidth={7} strokeLinecap="round" />
                {shockLeak.map((c) => (
                  <circle key={c} cx={(c[0] === 'F' ? body.wheels[1] : body.wheels[0]) * SCALE + (c[1] === 'R' ? 18 : -8)} cy={body.sill * SCALE + 10} r={3} fill="#a16207" className="drip" />
                ))}
                {bootTorn.map((c) => (
                  <g key={c}>
                    <circle cx={body.wheels[1] * SCALE - 40 + (c === 'FR' ? 20 : 0)} cy={body.sill * SCALE + 4} r={4} fill="#111827" />
                    <circle cx={body.wheels[1] * SCALE - 30 + (c === 'FR' ? 20 : 0)} cy={body.sill * SCALE + 10} r={2.5} fill="#111827" />
                  </g>
                ))}
              </g>
            )}
            {/* Ruedas lado cercano */}
            {near.map(([c, x]) => (
              <SideWheel key={c} job={job} c={c} cx={x * SCALE} cy={body.wy * SCALE} r={body.r * SCALE} onClick={() => go(c)} />
            ))}
            {/* Etiquetas de esquina */}
            {[...near, ...far].map(([c, x], i) => {
              const issues = cornerIssues(job, c);
              const isFar = i >= 2;
              const lx = x * SCALE + (isFar ? 20 : 0);
              const ly = isFar ? body.wy * SCALE - body.r * SCALE - 60 : body.wy * SCALE + body.r * SCALE + 26;
              return (
                <g key={c} pointerEvents="none">
                  <text x={lx} y={ly} textAnchor="middle" fontSize={16} fontWeight={700} fill={issues.length ? '#FACC15' : '#cbd5e1'}>
                    {CORNER_SHORT[c]}
                  </text>
                  {issues.length > 0 && (
                    <text x={lx} y={ly + 18} textAnchor="middle" fontSize={16} fill="#FACC15">
                      {issues.join(' · ')}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </motion.g>
      </svg>
      </div>

      <aside className="hud z-10 flex shrink-0 items-center gap-1.5 p-1.5 max-md:absolute max-md:inset-x-2 max-md:bottom-2 md:mr-3 md:w-[176px] md:flex-col md:items-stretch md:gap-2 md:self-center md:p-2">
        <div className="hud-title px-1 text-[#FACC15] max-md:hidden">Elevador</div>
        {(
          [
            [2, 'Altura total', <ArrowUp key="u" size={18} />],
            [1, 'Media altura', <Minus key="m" size={18} />],
            [0, 'Piso', <ArrowDown key="d" size={18} />],
          ] as [0 | 1 | 2, string, ReactNode][]
        ).map(([lvl, label, icon]) => (
          <button key={lvl} onClick={() => setLift(lvl)} className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold max-md:flex-1 md:justify-start ${job.lift === lvl ? 'border-[#FACC15] bg-[#FACC15]/20 text-yellow-100' : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-500'}`}>
            {icon}
            <span>{label}</span>
          </button>
        ))}
        <div className="px-1 text-sm leading-snug text-slate-400 max-md:hidden">Toca una rueda para trabajarla.</div>
      </aside>
    </div>
  );
}
