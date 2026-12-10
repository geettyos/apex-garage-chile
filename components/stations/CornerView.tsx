'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import type { Corner, VehiclePart } from '@/types/simulator';
import { CORNER_LABEL } from '@/types/simulator';

const CX = 210;
const CY = 180;

function arcPath(r1: number, r2: number, a1: number, a2: number) {
  const p = (r: number, a: number) => `${CX + r * Math.cos((a * Math.PI) / 180)} ${CY + r * Math.sin((a * Math.PI) / 180)}`;
  return `M ${p(r2, a1)} A ${r2} ${r2} 0 0 1 ${p(r2, a2)} L ${p(r1, a2)} A ${r1} ${r1} 0 0 0 ${p(r1, a1)} Z`;
}

export function CornerView({ corner: c }: { corner: Corner }) {
  const job = useWorkshopStore((s) => s.job)!;
  const selected = useWorkshopStore((s) => s.selectedPartId);
  const apply = useWorkshopStore((s) => s.applyTool);
  const [hover, setHover] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  const P = job.parts;
  const get = (k: string): VehiclePart | undefined => P[`${c}.${k}`];
  const wheel = get('wheel')!;
  const caliper = get('caliper');
  const pads = get('pads');
  const bracket = get('bracket');
  const disc = get('disc');
  const drum = get('drum');
  const shoes = get('shoes');
  const wcyl = get('wcyl');
  const bleeder = get('bleeder')!;
  const line = get('line')!;
  const cv = get('cv');
  const boot = get('boot');
  const bj = get('balljoint');
  const tie = get('tierod');
  const shock = get('shock');
  const front = c[0] === 'F';

  const hit = (p: VehiclePart | undefined, extra = '') =>
    p
      ? {
          className: `part ${selected === p.id ? 'selected' : ''} ${extra}`,
          onClick: (ev: MouseEvent) => {
            ev.stopPropagation();
            apply(p.id);
          },
          onMouseEnter: () => setHover(p.id),
          onMouseLeave: () => setHover((h) => (h === p.id ? null : h)),
        }
      : {};

  const flow = job.brake.lastFlow[c];
  const flowing = !!flow && now - flow.at < 1300 && !!bleeder.bleeder?.open;
  const bubbles = flowing && !!flow?.air;
  const bleederPos = wcyl ? { x: 262, y: 70 } : { x: 330, y: 92 };
  const lugN = wheel.fastener?.count ?? 5;
  const lugColor = wheel.fastener?.state === 'factory' ? '#94a3b8' : wheel.fastener?.state === 'snug' ? (wheel.fastener.torqued ? '#10B981' : '#F59E0B') : '#020617';
  const bench = Object.values(P).filter((p) => p.zone === c && p.removable && !p.installed);
  const hovered = hover ? P[hover] : null;
  const leakCal = caliper && caliper.defects.includes('leak') && !caliper.isNew;
  const leakCyl = wcyl && wcyl.defects.includes('leak') && !wcyl.isNew;
  const padMm = pads ? (pads.isNew ? pads.measurement!.nominal : pads.measurement!.actual) : 0;
  const shoeMm = shoes ? (shoes.isNew ? shoes.measurement!.nominal : shoes.measurement!.actual) : 0;

  return (
    <div className="relative h-full w-full">
      {job.lift === 0 && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/70 backdrop-blur-[2px]">
          <div className="glass max-w-sm p-4 text-center text-sm text-slate-300">
            <div className="mb-1 font-bold text-orange-400">Vehículo apoyado en el piso</div>
            Sube el elevador a media altura para trabajar en ruedas, frenos y tren delantero.
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute left-3 top-2 z-10">
        <div className="panel-title">{CORNER_LABEL[c]}</div>
        {hovered && (
          <div className="mt-1 rounded-md border border-cyan-500/40 bg-slate-950/90 px-2 py-1 font-mono text-[11px] text-cyan-200">
            {hovered.label}
            {hovered.fastener && <span className="ml-2 text-slate-400">[{hovered.fastener.state === 'factory' ? 'apriete fábrica' : hovered.fastener.state === 'removed' ? 'pernos fuera' : hovered.fastener.torqued ? 'con torque ✓' : 'aproximado, sin torque'}]</span>}
            {hovered.hanging && <span className="ml-2 text-amber-300">[colgado]</span>}
          </div>
        )}
      </div>
      {bench.length > 0 && (
        <div className="absolute bottom-2 right-2 z-10 max-w-[260px] rounded-lg border border-slate-800 bg-slate-950/80 p-2">
          <div className="mb-1 text-[9px] uppercase tracking-widest text-slate-500">Banco de trabajo</div>
          <div className="flex flex-wrap gap-1">
            {bench.map((p) => (
              <button key={p.id} className={`chip ${selected === p.id ? 'border-orange-500 text-orange-300' : 'border-slate-700 text-slate-300'} hover:border-cyan-500`} onClick={() => apply(p.id)}>
                {p.label.replace(/ (del|tras)\. (izq|der)\./, '')}
                {p.hanging ? ' (colgado)' : ''}
              </button>
            ))}
          </div>
        </div>
      )}

      <svg viewBox="0 0 760 360" className="h-full w-full">
        <defs>
          <radialGradient id="discG" cx="50%" cy="50%" r="50%">
            <stop offset="55%" stopColor="#6b7280" />
            <stop offset="100%" stopColor="#9ca3af" />
          </radialGradient>
          <radialGradient id="drumG" cx="50%" cy="50%" r="50%">
            <stop offset="40%" stopColor="#374151" />
            <stop offset="100%" stopColor="#4b5563" />
          </radialGradient>
        </defs>

        {/* Plato / mangueta */}
        <circle cx={CX} cy={CY} r={124} fill="#111827" stroke="#1f2937" />
        <circle cx={CX} cy={CY} r={30} fill="#1f2937" stroke="#374151" />

        {/* ---------- Freno de disco ---------- */}
        {disc && (
          <g {...hit(disc, disc.installed ? '' : 'ghost')}>
            <circle cx={CX} cy={CY} r={116} fill={disc.isNew ? '#a1a1aa' : 'url(#discG)'} stroke="#374151" strokeWidth={2} />
            {disc.defects.includes('rust') && <circle cx={CX} cy={CY} r={112} fill="none" stroke="#92400e" strokeWidth={6} opacity={0.35} />}
            {disc.defects.includes('scored') && [72, 80, 88, 95, 103, 108].map((r) => <circle key={r} cx={CX} cy={CY} r={r} fill="none" stroke="#1f2937" strokeWidth={1.3} opacity={0.9} />)}
            {disc.defects.includes('bluish') && <circle cx={CX} cy={CY} r={92} fill="none" stroke="#1d4ed8" strokeWidth={22} opacity={0.22} />}
            {disc.defects.includes('lip') && <circle cx={CX} cy={CY} r={115} fill="none" stroke="#111827" strokeWidth={3} />}
            <circle cx={CX} cy={CY} r={60} fill="#52525b" stroke="#3f3f46" strokeWidth={2} />
            {Array.from({ length: lugN }).map((_, i) => {
              const a = (i / lugN) * Math.PI * 2;
              return <circle key={i} cx={CX + 38 * Math.cos(a)} cy={CY + 38 * Math.sin(a)} r={5} fill="#d4d4d8" />;
            })}
            <circle cx={CX} cy={CY} r={18} fill="#27272a" />
          </g>
        )}
        {bracket && bracket.installed && (
          <g {...hit(bracket)}>
            <path d="M286 92 L346 92 L346 272 L286 272 L286 250 L334 250 L334 114 L286 114 Z" fill="#3f3f46" stroke="#52525b" />
            <text x={316} y={286} textAnchor="middle" fontSize={8} fill="#71717a">
              PORTA-CÁLIPER
            </text>
          </g>
        )}
        {pads && pads.installed && (
          <g {...hit(pads)}>
            <rect x={294} y={118} width={10} height={128} rx={3} fill="#52525b" />
            <rect x={304} y={118} width={Math.max(2, padMm * 1.6)} height={128} rx={2} fill={padMm < 3 ? '#7f1d1d' : '#78716c'} />
            <rect x={318} y={118} width={10} height={128} rx={3} fill="#52525b" opacity={0.6} />
          </g>
        )}
        {caliper && (caliper.installed || caliper.hanging) && (
          <g {...hit(caliper)} transform={caliper.installed ? '' : 'translate(150,-40)'}>
            {!caliper.installed && <path d="M318 96 L300 40" stroke="#a3a3a3" strokeWidth={1.5} strokeDasharray="3 3" />}
            <path d="M282 100 Q282 88 296 88 L352 88 Q366 88 366 102 L366 262 Q366 276 352 276 L296 276 Q282 276 282 262 L282 240 L300 240 L300 124 L282 124 Z" fill={caliper.isNew ? '#0e7490' : '#991b1b'} stroke="#1f2937" strokeWidth={2} />
            <circle cx={334} cy={182} r={22} fill="#7f1d1d" opacity={caliper.isNew ? 0 : 0.6} />
            <text x={334} y={186} textAnchor="middle" fontSize={8} fill="#fecaca" opacity={0.8}>
              CÁLIPER
            </text>
            {leakCal && (
              <g>
                <path d="M300 272 Q296 300 304 312" stroke="#b45309" strokeWidth={5} opacity={0.7} fill="none" />
                <circle cx={304} cy={318} r={4} fill="#d97706" className="drip" />
              </g>
            )}
          </g>
        )}

        {/* ---------- Freno de tambor ---------- */}
        {shoes && (
          <g {...hit(shoes, shoes.installed ? '' : 'ghost')}>
            {[
              [118, 242],
              [-62, 62],
            ].map(([a1, a2], i) => (
              <g key={i}>
                <path d={arcPath(78, 86, a1, a2)} fill="#52525b" />
                <path d={arcPath(86, 86 + Math.max(1.5, shoeMm * 3.5), a1, a2)} fill={shoes.defects.includes('contaminated') ? '#1c1917' : shoeMm < 1.5 ? '#7f1d1d' : '#a8a29e'} />
              </g>
            ))}
            <path d={`M${CX - 70} ${CY + 40} Q ${CX} ${CY + 60} ${CX + 70} ${CY + 40}`} stroke="#ca8a04" strokeWidth={2} fill="none" />
            <text x={CX} y={CY + 76} textAnchor="middle" fontSize={8} fill="#a8a29e">
              BALATAS
            </text>
          </g>
        )}
        {wcyl && (
          <g {...hit(wcyl, wcyl.installed ? '' : 'ghost')}>
            <rect x={176} y={74} width={68} height={22} rx={5} fill={wcyl.isNew ? '#0e7490' : '#57534e'} stroke="#78716c" />
            <rect x={168} y={78} width={10} height={14} fill="#a8a29e" />
            <rect x={242} y={78} width={10} height={14} fill="#a8a29e" />
            {leakCyl && (
              <g>
                <path d="M190 96 Q186 120 196 140" stroke="#b45309" strokeWidth={5} opacity={0.7} fill="none" />
                <circle cx={196} cy={146} r={4} fill="#d97706" className="drip" />
              </g>
            )}
          </g>
        )}
        {drum && drum.installed && (
          <g {...hit(drum)}>
            <circle cx={CX} cy={CY} r={120} fill={drum.isNew ? '#71717a' : 'url(#drumG)'} stroke="#27272a" strokeWidth={3} />
            {Array.from({ length: 24 }).map((_, i) => (
              <line key={i} x1={CX + 104 * Math.cos((i * Math.PI) / 12)} y1={CY + 104 * Math.sin((i * Math.PI) / 12)} x2={CX + 119 * Math.cos((i * Math.PI) / 12)} y2={CY + 119 * Math.sin((i * Math.PI) / 12)} stroke="#27272a" strokeWidth={3} />
            ))}
            {drum.defects.includes('rust') && <circle cx={CX} cy={CY} r={100} fill="none" stroke="#92400e" strokeWidth={8} opacity={0.3} />}
            <circle cx={CX} cy={CY} r={58} fill="#3f3f46" />
            {Array.from({ length: lugN }).map((_, i) => {
              const a = (i / lugN) * Math.PI * 2;
              return <circle key={i} cx={CX + 38 * Math.cos(a)} cy={CY + 38 * Math.sin(a)} r={5} fill="#d4d4d8" />;
            })}
            <text x={CX} y={CY + 92} textAnchor="middle" fontSize={8} fill="#a1a1aa">
              TAMBOR
            </text>
          </g>
        )}
        {drum && !drum.installed && (
          <g {...hit(drum, 'ghost')}>
            <circle cx={CX} cy={CY} r={120} fill="none" stroke="#71717a" strokeWidth={4} strokeDasharray="6 6" />
          </g>
        )}

        {/* ---------- Suspensión y transmisión ---------- */}
        {shock && (
          <g {...hit(shock, shock.installed ? '' : 'ghost')}>
            <rect x={455} y={4} width={30} height={96} rx={6} fill={shock.isNew ? '#0e7490' : '#374151'} stroke="#4b5563" />
            <rect x={464} y={96} width={12} height={34} fill="#9ca3af" />
            <path d="M448 14 L492 26 L448 38 L492 50 L448 62 L492 74 L448 86" stroke="#ea580c" strokeWidth={4} fill="none" opacity={0.8} />
            <text x={500} y={58} fontSize={8} fill="#6b7280">
              AMORTIGUADOR
            </text>
          </g>
        )}
        {front && cv && (
          <g {...hit(cv, cv.installed ? '' : 'ghost')}>
            <rect x={560} y={172} width={200} height={16} rx={4} fill="#4b5563" />
            <circle cx={410} cy={180} r={24} fill={cv.isNew ? '#155e75' : '#52525b'} stroke="#71717a" strokeWidth={2} />
            <circle cx={410} cy={180} r={9} fill="#27272a" />
            {cv.defects.includes('play') && <path d="M388 150 l-8 -8 M432 150 l8 -8" stroke="#f59e0b" strokeWidth={2} />}
            <text x={410} y={146} textAnchor="middle" fontSize={8} fill="#a1a1aa">
              HOMOCINÉTICA
            </text>
          </g>
        )}
        {front && boot && (
          <g {...hit(boot, boot.installed ? '' : 'ghost')}>
            <path d="M434 166 L452 156 L466 170 L482 154 L498 170 L514 156 L530 170 L546 160 L562 172 L562 188 L546 200 L530 190 L514 204 L498 190 L482 206 L466 190 L452 204 L434 194 Z" fill={boot.isNew ? '#155e75' : '#111827'} stroke="#374151" strokeWidth={1.5} />
            {boot.defects.includes('torn') && <path d="M480 158 L486 172 L478 184 L490 200" stroke="#ef4444" strokeWidth={2.5} fill="none" />}
            {boot.defects.includes('greaseThrown') &&
              [
                [470, 216],
                [500, 226],
                [522, 214],
                [455, 230],
                [540, 232],
              ].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} fill="#3f3f46" />)}
            <text x={498} y={248} textAnchor="middle" fontSize={8} fill="#6b7280">
              FUELLE
            </text>
          </g>
        )}
        {front && tie && (
          <g {...hit(tie, tie.installed ? '' : 'ghost')}>
            <rect x={404} y={262} width={356} height={9} rx={4} fill={tie.isNew ? '#0e7490' : '#6b7280'} />
            <circle cx={404} cy={266} r={14} fill={tie.isNew ? '#155e75' : '#4b5563'} stroke="#9ca3af" />
            {tie.defects.includes('rust') && <circle cx={404} cy={266} r={10} fill="#92400e" opacity={0.4} />}
            <text x={620} y={258} fontSize={8} fill="#6b7280">
              TERMINAL DE DIRECCIÓN → AXIAL
            </text>
          </g>
        )}
        {front && bj && (
          <g {...hit(bj, bj.installed ? '' : 'ghost')}>
            <path d="M430 310 L760 296 L760 344 L430 336 Z" fill="#374151" stroke="#4b5563" />
            <circle cx={426} cy={322} r={17} fill={bj.isNew ? '#155e75' : '#52525b'} stroke="#9ca3af" />
            {bj.defects.includes('torn') && <path d="M416 314 L424 322 L418 330" stroke="#ef4444" strokeWidth={2} fill="none" />}
            <text x={600} y={326} fontSize={8} fill="#9ca3af">
              BANDEJA INFERIOR · RÓTULA
            </text>
          </g>
        )}

        {/* ---------- Rueda ---------- */}
        {wheel.installed && (
          <g {...hit(wheel)}>
            <circle cx={CX} cy={CY} r={160} fill="#0b0f17" stroke="#1f2937" strokeWidth={4} />
            <circle cx={CX} cy={CY} r={150} fill="none" stroke="#111827" strokeWidth={10} strokeDasharray="4 6" />
            <circle cx={CX} cy={CY} r={108} fill="#334155" stroke="#64748b" strokeWidth={3} />
            {Array.from({ length: 5 }).map((_, i) => {
              const a = (i / 5) * 360;
              return <path key={i} d={`M${CX} ${CY - 50} L${CX - 16} ${CY - 104} L${CX + 16} ${CY - 104} Z`} fill="#0f172a" opacity={0.8} transform={`rotate(${a} ${CX} ${CY})`} />;
            })}
            {wheel.defects.includes('dust') && <circle cx={CX} cy={CY} r={100} fill="#78350f" opacity={0.18} />}
            {(leakCal || leakCyl) && <circle cx={CX} cy={CY} r={104} fill="none" stroke="#b45309" strokeWidth={6} opacity={0.35} strokeDasharray="10 14" />}
            {front && boot?.defects.includes('greaseThrown') && !boot.isNew && [0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={CX + 80 * Math.cos(i)} cy={CY + 80 * Math.sin(i)} r={3} fill="#18181b" />)}
            <circle cx={CX} cy={CY} r={48} fill="#1e293b" stroke="#475569" />
            {Array.from({ length: lugN }).map((_, i) => {
              const a = (i / lugN) * Math.PI * 2 - Math.PI / 2;
              return <circle key={i} cx={CX + 34 * Math.cos(a)} cy={CY + 34 * Math.sin(a)} r={7} fill={lugColor} stroke="#0f172a" strokeWidth={2} />;
            })}
            <circle cx={CX} cy={CY} r={12} fill="#0f172a" />
            {wheel.fastener?.torqued && (
              <text x={CX} y={CY + 4} textAnchor="middle" fontSize={11} fill="#10B981">
                ✓
              </text>
            )}
          </g>
        )}
        {!wheel.installed && (
          <g {...hit(wheel, 'ghost')}>
            <circle cx={CX} cy={CY} r={160} fill="none" stroke="#475569" strokeWidth={3} strokeDasharray="10 10" />
          </g>
        )}

        {/* ---------- Hidráulica: flexible, despiche, manguera ---------- */}
        <g {...hit(line)}>
          <path d={wcyl ? `M252 74 C 268 40, 300 30, 330 6` : `M352 96 C 380 70, 392 40, 410 6`} stroke="transparent" strokeWidth={16} fill="none" />
          <path d={wcyl ? `M252 74 C 268 40, 300 30, 330 6` : `M352 96 C 380 70, 392 40, 410 6`} stroke={line.fastener?.state === 'removed' ? '#F97316' : '#111827'} strokeWidth={6} fill="none" strokeDasharray={line.fastener?.state === 'removed' ? '6 5' : undefined} />
          <text x={wcyl ? 300 : 392} y={wcyl ? 22 : 30} fontSize={8} fill="#64748b">
            {wcyl ? 'CAÑERÍA' : 'FLEXIBLE'}
          </text>
        </g>
        <g {...hit(bleeder)}>
          <rect x={bleederPos.x - 7} y={bleederPos.y - 7} width={14} height={14} rx={2} fill={bleeder.bleeder?.open ? '#F59E0B' : '#a1a1aa'} stroke="#27272a" />
          <circle cx={bleederPos.x} cy={bleederPos.y} r={2.4} fill="#18181b" />
          <text x={bleederPos.x + 10} y={bleederPos.y + 3} fontSize={8} fill={bleeder.bleeder?.open ? '#fbbf24' : '#94a3b8'}>
            DESPICHE {bleeder.bleeder?.sizeMm} mm
          </text>
        </g>
        {bleeder.bleeder?.hose && (
          <g pointerEvents="none">
            <path d={`M${bleederPos.x} ${bleederPos.y} C ${bleederPos.x + 30} ${bleederPos.y + 60}, 600 40, 640 70`} stroke="#cbd5e1" strokeWidth={6} opacity={0.25} fill="none" />
            {flowing && <path d={`M${bleederPos.x} ${bleederPos.y} C ${bleederPos.x + 30} ${bleederPos.y + 60}, 600 40, 640 70`} stroke="#f59e0b" strokeWidth={3} opacity={0.9} fill="none" />}
            {bubbles &&
              [0.2, 0.4, 0.6, 0.8].map((t, i) => {
                const x = bleederPos.x + (640 - bleederPos.x) * t;
                const y = bleederPos.y + 30 * Math.sin(t * Math.PI) + 10 * t;
                return (
                  <circle key={i} cx={x} cy={y} r={3} fill="#f8fafc">
                    <animate attributeName="opacity" values="0;1;0" dur="0.5s" begin={`${i * 0.1}s`} repeatCount="indefinite" />
                  </circle>
                );
              })}
            <rect x={620} y={60} width={44} height={62} rx={6} fill="#0f172a" stroke="#64748b" />
            <rect x={623} y={98} width={38} height={21} rx={3} fill="#b45309" opacity={0.7} />
            <text x={642} y={134} textAnchor="middle" fontSize={8} fill="#94a3b8">
              BOTELLA
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
