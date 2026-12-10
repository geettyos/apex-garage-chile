'use client';

import { motion } from 'framer-motion';
import { Droplets, Hand } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS } from '@/data/vehicles';
import type { Corner, VehiclePart } from '@/types/simulator';
import { CORNER_LABEL, CORNER_SHORT } from '@/types/simulator';
import { MetalDefs } from '@/components/scenes/MetalDefs';

const CX = 330;
const CY = 300;

function arcPath(r1: number, r2: number, a1: number, a2: number, cx = CX, cy = CY) {
  const p = (r: number, a: number) => `${cx + r * Math.cos((a * Math.PI) / 180)} ${cy + r * Math.sin((a * Math.PI) / 180)}`;
  return `M ${p(r2, a1)} A ${r2} ${r2} 0 0 1 ${p(r2, a2)} L ${p(r1, a2)} A ${r1} ${r1} 0 0 0 ${p(r1, a1)} Z`;
}

const live = (p?: VehiclePart) => !!p && p.faulty && !p.isNew && !p.repaired;

export function WheelScene() {
  const job = useWorkshopStore((s) => s.job);
  const c = useWorkshopStore((s) => s.selectedCorner);
  const selectCorner = useWorkshopStore((s) => s.selectCorner);
  const selected = useWorkshopStore((s) => s.selectedPartId);
  const apply = useWorkshopStore((s) => s.applyTool);
  const pump = useWorkshopStore((s) => s.pumpBrake);
  const setLift = useWorkshopStore((s) => s.setLift);
  const [now, setNow] = useState(Date.now());
  const [spinKey, setSpinKey] = useState(0);
  const [vibrate, setVibrate] = useState(false);
  const prevLug = useRef<string | undefined>(undefined);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 150);
    return () => clearInterval(id);
  }, []);

  const lugState = job?.parts[`${c}.wheel`]?.fastener?.state;
  useEffect(() => {
    if (prevLug.current && prevLug.current !== lugState) {
      setSpinKey((k) => k + 1);
      setVibrate(true);
      const t = setTimeout(() => setVibrate(false), 600);
      prevLug.current = lugState;
      return () => clearTimeout(t);
    }
    prevLug.current = lugState;
  }, [lugState, c]);

  if (!job) return null;
  const A = ARCHS[job.archId];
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
  const axial = get('axial');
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
          role: 'button',
          'aria-label': p.label,
        }
      : {};

  const flow = job.brake.lastFlow[c];
  const flowing = !!flow && now - flow.at < 1300 && !!bleeder.bleeder?.open;
  const bubbles = flowing && !!flow?.air;
  const bleederPos = wcyl ? { x: 392, y: 168 } : { x: 520, y: 196 };
  const bottle = { x: 590, y: 470 };
  const lugN = wheel.fastener?.count ?? 5;
  const lugColor = wheel.fastener?.state === 'factory' ? '#cbd5e1' : wheel.fastener?.state === 'snug' ? (wheel.fastener.torqued ? '#22C55E' : '#FACC15') : '#cbd5e1';
  const padMm = pads?.measurement ? (pads.isNew ? pads.measurement.nominal : pads.measurement.actual) : 0;
  const shoeMm = shoes?.measurement ? (shoes.isNew ? shoes.measurement.nominal : shoes.measurement.actual) : 0;
  const leakCal = caliper?.defects.includes('leak') && !caliper.isNew;
  const leakCyl = wcyl?.defects.includes('leak') && !wcyl.isNew;
  const bench = Object.values(P).filter((p) => p.zone === c && p.removable && !p.installed && !p.hanging);
  const b = job.brake;
  const pedalPct = Math.round(b.pedalTravel * 100);
  const issues = (k: Corner) => {
    const w = P[`${k}.wheel`];
    return !w.installed || w.fastener?.state === 'removed' || (w.fastener?.state === 'snug' && !w.fastener.torqued) || !!P[`${k}.bleeder`]?.bleeder?.open;
  };
  const discFill = disc?.isNew ? 'url(#discMetal)' : disc?.defects.includes('bluish') ? 'url(#discBlue)' : 'url(#discMetal)';

  // Elementos del tren (panel derecho)
  const knX = 770;
  const knY = 300;

  return (
    <div className="flex h-full w-full flex-col md:flex-row">
      <div className="relative min-h-0 flex-1">
      <svg viewBox="0 0 1000 620" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
        <MetalDefs />
        <rect width={1000} height={620} fill="#0b1120" />
        <radialGradient id="spot" cx="35%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0b1120" />
        </radialGradient>
        <rect width={1000} height={620} fill="url(#spot)" />
        <text x={24} y={40} fontSize={20} fontWeight={800} fill="#e2e8f0">
          {CORNER_LABEL[c]}
        </text>
        <text x={24} y={64} fontSize={17} fill="#94a3b8">
          {front ? (A.frontDisc === 'vented' ? 'Disco ventilado' : 'Disco sólido') : A.rearBrake === 'drum' ? 'Freno de tambor' : 'Disco trasero'} · tuercas {A.spec.lugSize} mm · {A.spec.lugTorque} Nm
        </text>

        {/* Mangueta y masa */}
        <circle cx={CX} cy={CY} r={172} fill="#111827" stroke="#1f2937" strokeWidth={2} />
        <circle cx={CX} cy={CY} r={46} fill="url(#darkSteel)" stroke="#334155" strokeWidth={2} />

        {/* ---------- Freno de disco ---------- */}
        {disc && disc.installed && (
          <g {...hit(disc)}>
            <circle cx={CX} cy={CY} r={155} fill={discFill} stroke="#374151" strokeWidth={3} />
            {A.frontDisc === 'vented' && front && <circle cx={CX} cy={CY} r={155} fill="none" stroke="#1f2937" strokeWidth={6} strokeDasharray="4 7" opacity={0.6} />}
            {disc.defects.includes('rust') && <circle cx={CX} cy={CY} r={150} fill="url(#rust)" />}
            {disc.defects.includes('scored') && [92, 102, 112, 120, 130, 140, 146].map((r) => <circle key={r} cx={CX} cy={CY} r={r} fill="none" stroke="#111827" strokeWidth={1.8} opacity={0.85} />)}
            {disc.defects.includes('bluish') && <circle cx={CX} cy={CY} r={122} fill="none" stroke="#4338ca" strokeWidth={36} opacity={0.25} />}
            {disc.defects.includes('lip') && <circle cx={CX} cy={CY} r={153} fill="none" stroke="#030712" strokeWidth={4} />}
            <circle cx={CX} cy={CY} r={76} fill="url(#steel)" stroke="#334155" strokeWidth={2} />
            {Array.from({ length: lugN }).map((_, i) => {
              const a = (i / lugN) * Math.PI * 2;
              return <circle key={i} cx={CX + 50 * Math.cos(a)} cy={CY + 50 * Math.sin(a)} r={7} fill="url(#chrome)" />;
            })}
            <circle cx={CX} cy={CY} r={24} fill="#1f2937" />
          </g>
        )}
        {bracket && bracket.installed && (
          <g {...hit(bracket)}>
            <path d="M462 150 L532 150 L532 450 L462 450 L462 420 L516 420 L516 180 L462 180 Z" fill="url(#darkSteel)" stroke="#475569" strokeWidth={2} />
          </g>
        )}
        {pads && pads.installed && (
          <g {...hit(pads)}>
            <rect x={462} y={186} width={12} height={228} rx={3} fill="url(#steel)" />
            <rect x={474} y={186} width={Math.max(2.5, padMm * 2.2)} height={228} rx={2} fill={padMm < (pads.measurement?.limit ?? 3) ? '#7f1d1d' : '#78716c'} />
            <rect x={496} y={186} width={12} height={228} rx={3} fill="url(#steel)" opacity={0.7} />
          </g>
        )}
        {caliper && (caliper.installed || caliper.hanging) && (
          <g {...hit(caliper)} transform={caliper.installed ? undefined : 'translate(70,-120)'}>
            {!caliper.installed && <path d="M500 160 L500 60" stroke="#a3a3a3" strokeWidth={2} strokeDasharray="5 4" />}
            <path d="M452 168 Q452 148 474 148 L548 148 Q570 148 570 170 L570 430 Q570 452 548 452 L474 452 Q452 452 452 430 L452 396 L478 396 L478 204 L452 204 Z" fill={caliper.isNew ? 'url(#copperG)' : 'url(#caliperRed)'} stroke="#111827" strokeWidth={2.5} filter="url(#innerShadow)" />
            <circle cx={526} cy={300} r={30} fill="#000" opacity={0.25} />
            <text x={526} y={305} textAnchor="middle" fontSize={16} fontWeight={700} fill="#fee2e2" opacity={0.9}>
              CÁLIPER
            </text>
            {leakCal && (
              <g>
                <path d="M470 448 Q462 490 474 512" stroke="#b45309" strokeWidth={7} opacity={0.75} fill="none" />
                <circle cx={474} cy={520} r={5} fill="#d97706" className="drip" />
              </g>
            )}
          </g>
        )}

        {/* ---------- Freno de tambor ---------- */}
        {shoes && shoes.installed && (
          <g {...hit(shoes)}>
            {[
              [120, 240],
              [-60, 60],
            ].map(([a1, a2], i) => (
              <g key={i}>
                <path d={arcPath(104, 116, a1, a2)} fill="url(#steel)" />
                <path d={arcPath(116, 116 + Math.max(2, shoeMm * 4.5), a1, a2)} fill={shoes.defects.includes('contaminated') ? '#1c1917' : shoeMm < (shoes.measurement?.limit ?? 1.5) ? '#7f1d1d' : '#a8a29e'} />
              </g>
            ))}
            <path d={`M${CX - 90} ${CY + 56} Q ${CX} ${CY + 84} ${CX + 90} ${CY + 56}`} stroke="#ca8a04" strokeWidth={3} fill="none" />
            <text x={CX} y={CY + 108} textAnchor="middle" fontSize={16} fill="#d6d3d1">
              BALATAS
            </text>
          </g>
        )}
        {wcyl && wcyl.installed && (
          <g {...hit(wcyl)}>
            <rect x={282} y={154} width={96} height={30} rx={7} fill={wcyl.isNew ? 'url(#copperG)' : 'url(#steel)'} stroke="#57534e" strokeWidth={2} />
            <rect x={270} y={160} width={14} height={18} fill="#a8a29e" />
            <rect x={376} y={160} width={14} height={18} fill="#a8a29e" />
            {leakCyl && (
              <g>
                <path d="M300 184 Q294 214 306 240" stroke="#b45309" strokeWidth={7} opacity={0.75} fill="none" />
                <circle cx={306} cy={248} r={5} fill="#d97706" className="drip" />
              </g>
            )}
          </g>
        )}
        {drum && drum.installed && (
          <g {...hit(drum)}>
            <circle cx={CX} cy={CY} r={162} fill="url(#darkSteel)" stroke="#475569" strokeWidth={3} />
            {Array.from({ length: 24 }).map((_, i) => {
              const a = (i / 24) * Math.PI * 2;
              return <line key={i} x1={CX + 140 * Math.cos(a)} y1={CY + 140 * Math.sin(a)} x2={CX + 160 * Math.cos(a)} y2={CY + 160 * Math.sin(a)} stroke="#1f2937" strokeWidth={3} />;
            })}
            {drum.defects.includes('rust') && <circle cx={CX} cy={CY} r={158} fill="url(#rust)" />}
            <circle cx={CX} cy={CY} r={80} fill="url(#steel)" />
            {Array.from({ length: lugN }).map((_, i) => {
              const a = (i / lugN) * Math.PI * 2;
              return <circle key={i} cx={CX + 52 * Math.cos(a)} cy={CY + 52 * Math.sin(a)} r={7} fill="url(#chrome)" />;
            })}
            <text x={CX} y={CY + 125} textAnchor="middle" fontSize={16} fill="#94a3b8">
              TAMBOR
            </text>
          </g>
        )}

        {/* ---------- Flexible y despiche ---------- */}
        <g {...hit(line)}>
          <path
            d={wcyl ? 'M420 30 Q440 90 400 150' : 'M560 30 Q600 90 548 150'}
            stroke={line.fastener?.state === 'removed' ? '#475569' : '#111827'}
            strokeWidth={line.defects.includes('swollen') && !line.isNew ? 14 : 10}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={line.fastener?.state === 'removed' ? '8 6' : undefined}
          />
          {line.defects.includes('swollen') && !line.isNew && <ellipse cx={wcyl ? 428 : 575} cy={90} rx={11} ry={17} fill="#111827" />}
          <rect x={wcyl ? 410 : 548} y={20} width={22} height={16} rx={3} fill="url(#chrome)" />
          <text x={wcyl ? 446 : 584} y={36} fontSize={16} fill="#94a3b8">
            Flexible
          </text>
        </g>
        <g {...hit(bleeder)}>
          <rect x={bleederPos.x - 9} y={bleederPos.y - 18} width={18} height={20} rx={3} fill="url(#chrome)" stroke="#334155" />
          <circle cx={bleederPos.x} cy={bleederPos.y - 18} r={6} fill={bleeder.bleeder?.open ? '#FACC15' : '#64748b'} />
          <text x={bleederPos.x + 14} y={bleederPos.y - 22} fontSize={16} fill={bleeder.bleeder?.open ? '#FACC15' : '#94a3b8'}>
            Despiche {bleeder.bleeder?.open ? 'ABIERTO' : ''}
          </text>
        </g>
        {bleeder.bleeder?.hose && (
          <g pointerEvents="none">
            <path d={`M${bleederPos.x} ${bleederPos.y - 22} Q ${bleederPos.x + 60} ${bleederPos.y - 80} ${bottle.x} ${bottle.y - 40}`} stroke="#e0f2fe" strokeOpacity={0.35} strokeWidth={10} fill="none" strokeLinecap="round" />
            {flowing && <path d={`M${bleederPos.x} ${bleederPos.y - 22} Q ${bleederPos.x + 60} ${bleederPos.y - 80} ${bottle.x} ${bottle.y - 40}`} stroke={b.fluidDark ? '#92400e' : '#f59e0b'} strokeOpacity={0.7} strokeWidth={5} fill="none" />}
            {bubbles &&
              [0, 0.25, 0.5, 0.75].map((d) => (
                <circle
                  key={d}
                  cx={bleederPos.x}
                  cy={bleederPos.y - 22}
                  r={4}
                  fill="#f8fafc"
                  className="hose-bubble"
                  style={{ animationDelay: `${d}s`, ['--bx' as string]: `${bottle.x - bleederPos.x}px`, ['--by' as string]: `${bottle.y - 40 - bleederPos.y + 22}px` }}
                />
              ))}
            <rect x={bottle.x - 26} y={bottle.y - 40} width={52} height={80} rx={8} fill="#e0f2fe" fillOpacity={0.12} stroke="#e0f2fe" strokeOpacity={0.5} strokeWidth={2} />
            <rect x={bottle.x - 22} y={bottle.y + 6} width={44} height={30} rx={4} fill={b.fluidDark ? 'url(#fluidDark)' : 'url(#fluidAmber)'} opacity={0.85} />
            <text x={bottle.x} y={bottle.y + 60} textAnchor="middle" fontSize={16} fill="#94a3b8">
              Botella
            </text>
          </g>
        )}

        {/* ---------- Rueda ---------- */}
        {wheel.installed && (
          <g {...hit(wheel)} className={`${hit(wheel).className} ${vibrate ? 'vibrate' : ''}`}>
            <circle cx={CX} cy={CY} r={236} fill="url(#rubber)" stroke="#020617" strokeWidth={3} filter="url(#softShadow)" />
            {Array.from({ length: 40 }).map((_, i) => {
              const a = (i / 40) * Math.PI * 2;
              return <line key={i} x1={CX + 222 * Math.cos(a)} y1={CY + 222 * Math.sin(a)} x2={CX + 234 * Math.cos(a)} y2={CY + 234 * Math.sin(a)} stroke="#0f172a" strokeWidth={5} />;
            })}
            <circle cx={CX} cy={CY} r={166} fill="url(#rim)" stroke="#1e293b" strokeWidth={3} />
            {Array.from({ length: 6 }).map((_, i) => {
              const a = (i / 6) * Math.PI * 2 + 0.26;
              return (
                <path
                  key={i}
                  d={`M${CX + 70 * Math.cos(a - 0.18)} ${CY + 70 * Math.sin(a - 0.18)} L${CX + 150 * Math.cos(a - 0.1)} ${CY + 150 * Math.sin(a - 0.1)} L${CX + 150 * Math.cos(a + 0.1)} ${CY + 150 * Math.sin(a + 0.1)} L${CX + 70 * Math.cos(a + 0.18)} ${CY + 70 * Math.sin(a + 0.18)} Z`}
                  fill="#0b1120"
                  opacity={0.75}
                />
              );
            })}
            <circle cx={CX} cy={CY} r={72} fill="url(#chrome)" stroke="#334155" strokeWidth={2} />
            {wheel.defects.includes('dust') && <circle cx={CX} cy={CY} r={150} fill="#3f3f46" opacity={0.25} />}
            <motion.g key={spinKey}>
              {Array.from({ length: lugN }).map((_, i) => {
                const a = (i / lugN) * Math.PI * 2;
                const x = CX + 46 * Math.cos(a);
                const y = CY + 46 * Math.sin(a);
                const out = wheel.fastener?.state === 'removed';
                return (
                  <motion.g
                    key={i}
                    initial={spinKey ? { x: out ? 0 : Math.cos(a) * 30, y: out ? 0 : Math.sin(a) * 30, rotate: 0 } : false}
                    animate={{ x: out ? Math.cos(a) * 30 : 0, y: out ? Math.sin(a) * 30 : 0, rotate: spinKey ? (out ? -720 : 720) : 0 }}
                    transition={{ duration: 0.55, delay: i * 0.06, ease: 'easeOut' }}
                    style={{ transformOrigin: `${x}px ${y}px` }}
                  >
                    <polygon points={Array.from({ length: 6 }, (_, k) => `${x + 11 * Math.cos((k * Math.PI) / 3)},${y + 11 * Math.sin((k * Math.PI) / 3)}`).join(' ')} fill={out ? '#64748b' : lugColor} stroke="#0f172a" strokeWidth={1.5} />
                    <circle cx={x} cy={y} r={4} fill="#1e293b" />
                  </motion.g>
                );
              })}
            </motion.g>
            {live(get('caliper')) && leakCal && <path d={`M${CX - 120} ${CY + 120} q 10 30 0 50`} stroke="#b45309" strokeWidth={6} opacity={0.5} fill="none" />}
            {front && live(boot) && (
              <g opacity={0.9}>
                {[
                  [-120, -60],
                  [-90, 90],
                  [80, 110],
                  [130, -40],
                ].map(([dx, dy], i) => (
                  <circle key={i} cx={CX + dx} cy={CY + dy} r={7 - (i % 2) * 2} fill="#0a0a0a" />
                ))}
              </g>
            )}
          </g>
        )}

        {/* ---------- Tren / suspensión (vista posterior) ---------- */}
        <g>
          <rect x={640} y={90} width={345} height={455} rx={18} fill="#0f172a" opacity={0.7} stroke="#1e293b" />
          <text x={660} y={118} fontSize={17} fontWeight={700} fill="#94a3b8">
            {front ? 'TREN DELANTERO (vista posterior)' : 'SUSPENSIÓN TRASERA'}
          </text>
          {shock && (
            <g {...hit(shock)}>
              <rect x={knX - 14} y={140} width={28} height={110} rx={6} fill={live(shock) && shock.defects.includes('oilLeak') ? '#3f2a0b' : 'url(#steel)'} stroke="#111827" strokeWidth={2} />
              <rect x={knX - 5} y={128} width={10} height={24} fill="url(#chrome)" />
              <path d={`M${knX - 26} 150 ${Array.from({ length: 7 }, (_, i) => `L${knX + (i % 2 ? 26 : -26)} ${160 + i * 12}`).join(' ')}`} stroke="#FACC15" strokeWidth={4} fill="none" opacity={0.85} />
              {live(shock) && <circle cx={knX + 10} cy={256} r={4} fill="#a16207" className="drip" />}
              <text x={knX + 36} y={200} fontSize={16} fill="#cbd5e1">
                Amortiguador
              </text>
            </g>
          )}
          <rect x={knX - 32} y={256} width={64} height={110} rx={14} fill="url(#darkSteel)" stroke="#475569" strokeWidth={2} />
          <text x={knX} y={318} textAnchor="middle" fontSize={16} fill="#94a3b8">
            Mangueta
          </text>
          {front && bj && (
            <g {...hit(bj)}>
              <line x1={knX} y1={392} x2={960} y2={430} stroke="url(#steel)" strokeWidth={18} strokeLinecap="round" />
              <circle cx={knX} cy={390} r={20} fill="url(#chrome)" stroke="#111827" strokeWidth={2} />
              <path d={`M${knX - 16} 372 q16 -16 32 0`} stroke={bj.defects.includes('torn') && !bj.isNew ? '#7f1d1d' : '#111827'} strokeWidth={6} fill="none" />
              <text x={knX + 30} y={466} fontSize={16} fill="#cbd5e1">
                Rótula / bandeja
              </text>
            </g>
          )}
          {front && cv && (
            <g {...hit(cv)}>
              <rect x={knX + 32} y={290} width={180} height={14} fill="url(#steel)" />
              <circle cx={knX + 50} cy={297} r={24} fill="url(#chrome)" stroke="#111827" strokeWidth={2} />
              <text x={knX + 150} y={282} fontSize={16} fill="#cbd5e1">
                Homocinética
              </text>
            </g>
          )}
          {front && boot && (
            <g {...hit(boot)}>
              <path d={`M${knX + 72} 281 ${Array.from({ length: 6 }, (_, i) => `L${knX + 80 + i * 10} ${i % 2 ? 279 : 285}`).join(' ')} L${knX + 136} 290 L${knX + 136} 304 ${Array.from({ length: 6 }, (_, i) => `L${knX + 130 - i * 10} ${i % 2 ? 315 : 309}`).join(' ')} L${knX + 72} 313 Z`} fill="#111827" stroke="#334155" strokeWidth={1.5} />
              {live(boot) && (
                <g>
                  <path d={`M${knX + 92} 283 l 8 10 l -6 10 l 10 8`} stroke="#ef4444" strokeWidth={2.5} fill="none" />
                  <circle cx={knX + 104} cy={326} r={5} fill="#0a0a0a" />
                  <circle cx={knX + 118} cy={334} r={3.5} fill="#0a0a0a" />
                </g>
              )}
            </g>
          )}
          {front && tie && (
            <g {...hit(tie)}>
              <line x1={knX + 20} y1={350} x2={knX + 120} y2={350} stroke="url(#steel)" strokeWidth={14} strokeLinecap="round" />
              <circle cx={knX + 22} cy={350} r={13} fill="url(#chrome)" stroke="#111827" />
              {tie.defects.includes('torn') && !tie.isNew && <path d={`M${knX + 12} 336 l 10 8 l 8 -6`} stroke="#ef4444" strokeWidth={2.5} fill="none" />}
              <text x={knX + 40} y={380} fontSize={16} fill="#cbd5e1">
                Terminal
              </text>
            </g>
          )}
          {front && axial && (
            <g {...hit(axial)}>
              <line x1={knX + 124} y1={350} x2={970} y2={350} stroke="url(#chrome)" strokeWidth={10} strokeLinecap="round" />
              <circle cx={knX + 124} cy={350} r={10} fill="url(#steel)" />
              <text x={knX + 140} y={380} fontSize={16} fill="#cbd5e1">
                Axial
              </text>
            </g>
          )}
          {!front && (
            <g>
              <line x1={knX} y1={366} x2={960} y2={400} stroke="url(#steel)" strokeWidth={20} strokeLinecap="round" />
              <text x={knX + 30} y={440} fontSize={16} fill="#94a3b8">
                {A.body === 'pickup' ? 'Eje rígido + ballesta' : A.rearBrake === 'drum' ? 'Eje torsional' : 'Multilink'}
              </text>
            </g>
          )}
        </g>

        {/* ---------- Banco de trabajo ---------- */}
        <g>
          <rect x={20} y={556} width={600} height={56} rx={12} fill="#131C31" stroke="#334155" />
          <text x={36} y={590} fontSize={17} fontWeight={700} fill="#94a3b8">
            Banco
          </text>
          {bench.length === 0 && (
            <text x={100} y={590} fontSize={16} fill="#64748b">
              Las piezas desmontadas quedan aquí
            </text>
          )}
          {bench.slice(0, 5).map((p, i) => (
            <g key={p.id} {...hit(p)} transform={`translate(${100 + i * 104}, 566)`}>
              <rect width={98} height={36} rx={8} fill={selected === p.id ? '#FF5A1F' : '#1e293b'} fillOpacity={selected === p.id ? 0.3 : 1} stroke="#475569" />
              <text x={49} y={23} textAnchor="middle" fontSize={16} fill="#e2e8f0">
                {p.label.split(' ')[0]}
              </text>
            </g>
          ))}
          {bench.length > 5 && (
            <text x={612} y={590} textAnchor="end" fontSize={16} fill="#94a3b8">
              +{bench.length - 5}
            </text>
          )}
        </g>
      </svg>

      {job.lift === 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0B1120]/75 backdrop-blur-[2px]">
          <div className="hud max-w-sm p-5 text-center">
            <div className="mb-1 text-lg font-bold text-[#FF5A1F]">El vehículo está en el piso</div>
            <p className="mb-3 text-sm text-slate-300">Sube el elevador a media altura para dejar las ruedas libres.</p>
            <button className="btn-copper w-full" onClick={() => setLift(1)}>
              Subir a media altura
            </button>
          </div>
        </div>
      )}

      </div>
      <aside className="hud z-10 flex shrink-0 items-stretch gap-2 p-1.5 max-md:absolute max-md:inset-x-2 max-md:bottom-2 md:mr-3 md:w-[190px] md:flex-col md:self-center md:p-2">
        <div className="hud-title px-1 max-md:hidden">Rueda</div>
        <div className="grid shrink-0 grid-cols-4 gap-1 md:grid-cols-2 md:gap-1.5">
          {(['FL', 'FR', 'RL', 'RR'] as Corner[]).map((k) => (
            <button key={k} onClick={() => selectCorner(k)} className={`relative min-h-[44px] rounded-xl border px-1 text-sm font-semibold max-md:min-w-[48px] ${c === k ? 'border-[#FF5A1F] bg-[#FF5A1F]/25 text-white' : 'border-slate-700 bg-slate-900/60 text-slate-300'}`}>
              <span className="whitespace-pre-line leading-tight max-md:block md:whitespace-normal">{CORNER_SHORT[k].replace(' ', '\n')}</span>
              {issues(k) && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#FACC15]" />}
            </button>
          ))}
        </div>
        <button className="btn-copper min-w-0 px-2 max-md:flex-1 md:w-full" onClick={pump}>
          <Hand size={18} className="shrink-0" />
          <span className="leading-tight max-md:hidden">Ayudante: Bombear Freno</span>
          <span className="leading-tight md:hidden">Bombear</span>
        </button>
        <div className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-2 text-sm max-md:hidden">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Droplets size={16} className="text-[#FACC15]" /> Depósito DOT 4
          </div>
          <div className="relative mt-1.5 h-4 overflow-hidden rounded-full bg-slate-800">
            <div className="absolute inset-y-0 left-0 rounded-full transition-all" style={{ width: `${Math.min(100, b.reservoirPct)}%`, background: b.reservoirPct < b.minPct ? '#EF4444' : b.fluidDark ? '#92400e' : '#f59e0b' }} />
            <div className="absolute inset-y-0 w-0.5 bg-white/70" style={{ left: `${b.minPct}%` }} />
            <div className="absolute inset-y-0 w-0.5 bg-white/70" style={{ left: `${b.maxPct}%` }} />
          </div>
          <div className="mt-1 font-mono text-slate-300">
            {Math.round(b.reservoirPct)} % {b.reservoirPct < b.minPct ? '· bajo MIN' : ''}
          </div>
          <div className="mt-1 font-mono text-slate-400">Pedal: {pedalPct} %</div>
        </div>
      </aside>
    </div>
  );
}

