'use client';

import { useState, type MouseEvent } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS, TOOL_MAP } from '@/data/vehicles';
import type { VehiclePart } from '@/types/simulator';
import { engineProfile, fuelGaugeValue } from '@/lib/vehicleModel';

const CYL_X = [330, 400, 470, 540];

export function EngineStation() {
  const job = useWorkshopStore((s) => s.job)!;
  const selected = useWorkshopStore((s) => s.selectedPartId);
  const apply = useWorkshopStore((s) => s.applyTool);
  const tool = useWorkshopStore((s) => s.selectedTool);
  const [hover, setHover] = useState<string | null>(null);
  const A = ARCHS[job.archId];
  const diesel = A.fuel === 'diesel';
  const P = job.parts;
  const e = job.engine;
  const prof = engineProfile(job);

  const hit = (id: string, extra = '') => ({
    className: `part ${selected === id ? 'selected' : ''} ${extra}`,
    onClick: (ev: MouseEvent) => {
      ev.stopPropagation();
      apply(id);
    },
    onMouseEnter: () => setHover(id),
    onMouseLeave: () => setHover((h) => (h === id ? null : h)),
  });
  const plugged = (p?: VehiclePart) => p?.connector?.connected !== false;
  const connColor = (p?: VehiclePart) => (plugged(p) ? '#475569' : '#F97316');
  const hovered = hover ? P[hover] : null;
  const b = job.brake;
  const resLevel = Math.max(0, Math.min(100, b.reservoirPct));
  const spinDur = e.running ? `${Math.max(0.05, 40 / Math.max(e.rpm, 1))}s` : e.cranking ? '0.35s' : '0s';
  const fg = fuelGaugeValue(job);

  return (
    <div className="relative h-full w-full">
      {job.lift === 2 && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
          <div className="glass max-w-sm p-5 text-center text-sm text-slate-300">
            <div className="mb-1 text-lg font-bold text-orange-400">Vehículo en altura total</div>
            El capó no es accesible. Baja el elevador a media altura o al piso.
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-col gap-1">
        <div className="panel-title">Vano motor · {A.engineCode}</div>
        <div className="font-mono text-[11px] text-slate-400">
          Herramienta: <span className="text-orange-300">{TOOL_MAP[tool].name}</span>
        </div>
        {hovered && (
          <div className="mt-1 rounded-md border border-cyan-500/40 bg-slate-950/90 px-2 py-1 font-mono text-[11px] text-cyan-200 shadow-lg">
            {hovered.label}
            {hovered.connector && <span className="ml-2 text-slate-400">[{hovered.connector.connected ? 'enchufe conectado' : 'enchufe DESCONECTADO'}]</span>}
            {!hovered.installed && <span className="ml-2 text-orange-300">[desmontada]</span>}
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute right-3 top-3 z-10 flex flex-col items-end gap-1 font-mono text-[10px]">
        <span className={e.running ? 'text-emerald-400' : e.cranking ? 'text-amber-300' : 'text-slate-500'}>
          {e.running ? `● MOTOR ${Math.round(e.rpm)} rpm` : e.cranking ? '● ARRANCANDO' : '○ MOTOR DETENIDO'}
        </span>
        <span className="text-slate-500">ECT {Math.round(e.coolantC)} °C</span>
        {job.fuelGauge && fg.valid && <span className="text-cyan-300">Manómetro: {fg.value.toFixed(2)} bar</span>}
      </div>

      <svg viewBox="0 0 860 520" className="h-full w-full" onClick={() => setHover(null)}>
        <defs>
          <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1f2937" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <pattern id="fins" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M0 4h8" stroke="#334155" strokeWidth={1} />
          </pattern>
        </defs>

        {/* Carrocería del vano */}
        <path d="M30 40 Q30 20 60 20 L800 20 Q830 20 830 40 L830 500 L30 500 Z" fill="#0b1120" stroke="#1e293b" strokeWidth={2} />
        <rect x={40} y={26} width={780} height={22} rx={4} fill="#111827" />
        <text x={430} y={41} textAnchor="middle" fontSize={10} fill="#475569" letterSpacing={4}>
          CORTAFUEGO · CABINA
        </text>
        <rect x={120} y={480} width={620} height={18} fill="url(#fins)" stroke="#334155" />
        <text x={430} y={474} textAnchor="middle" fontSize={9} fill="#334155" letterSpacing={4}>
          RADIADOR · FRENTE DEL VEHÍCULO
        </text>

        {/* Depósito de frenos + bomba */}
        <g {...hit('ENG.brakeRes')}>
          <rect x={70} y={70} width={110} height={48} rx={6} fill="url(#metal)" />
          <rect x={86} y={118} width={78} height={34} rx={4} fill="#334155" />
          <rect x={80} y={42 + 30} width={90} height={42} rx={6} fill="#e2e8f0" opacity={0.12} stroke="#94a3b8" />
          <rect x={82} y={112 - (resLevel / 100) * 38} width={86} height={(resLevel / 100) * 38} rx={4} fill={b.fluidDark ? '#78350f' : '#f59e0b'} opacity={0.75} />
          <line x1={78} y1={112 - 0.9 * 38} x2={172} y2={112 - 0.9 * 38} stroke="#e2e8f0" strokeDasharray="3 2" />
          <line x1={78} y1={112 - 0.3 * 38} x2={172} y2={112 - 0.3 * 38} stroke="#ef4444" strokeDasharray="3 2" />
          <text x={176} y={112 - 0.9 * 38 + 3} fontSize={8} fill="#cbd5e1">
            MAX
          </text>
          <text x={176} y={112 - 0.3 * 38 + 3} fontSize={8} fill="#f87171">
            MIN
          </text>
          <rect x={110} y={60} width={30} height={12} rx={3} fill="#facc15" />
          <text x={125} y={166} textAnchor="middle" fontSize={9} fill="#94a3b8">
            DOT 4
          </text>
        </g>

        {/* Bloque motor */}
        <g className={e.running && prof.rough > 0 ? 'shake' : ''}>
          <rect x={250} y={120} width={360} height={300} rx={18} fill="url(#metal)" stroke="#475569" />
          <rect x={272} y={190} width={316} height={150} rx={14} fill="url(#cover)" stroke="#334155" />
          <text x={430} y={330} textAnchor="middle" fontSize={11} fill="#334155" letterSpacing={5}>
            {diesel ? 'COMMON RAIL 2.8 CRDi' : A.engineCode}
          </text>
          {/* Polea + rueda fónica */}
          <g transform="translate(300,430)">
            <circle r={34} fill="#0f172a" stroke="#475569" strokeWidth={3} />
            <g className={spinDur !== '0s' ? 'spin' : ''} style={{ animationDuration: spinDur }}>
              {Array.from({ length: 30 }).map((_, i) =>
                i >= 28 ? null : <rect key={i} x={-1.5} y={-33} width={3} height={6} fill="#94a3b8" transform={`rotate(${i * 12})`} />,
              )}
              <circle r={14} fill="#1e293b" />
              <line x1={0} y1={0} x2={0} y2={-14} stroke="#f97316" strokeWidth={2} />
            </g>
          </g>
          {/* Correa */}
          <path d="M300 396 L560 380 M300 464 L560 450" stroke="#111827" strokeWidth={6} />
          <circle cx={570} cy={415} r={28} fill="#1e293b" stroke="#475569" strokeWidth={2} />
          <text x={570} y={419} textAnchor="middle" fontSize={8} fill="#64748b">
            ALT.
          </text>

          {/* Cilindros */}
          {CYL_X.map((x, i) => {
            const n = i + 1;
            const plug = P[`ENG.plug${n}`];
            const glow = P[`ENG.glow${n}`];
            const coil = P[`ENG.coil${n}`];
            const inj = P[`ENG.inj${n}`];
            const compHere = job.compression.cyl === n;
            return (
              <g key={n}>
                <text x={x} y={206} textAnchor="middle" fontSize={9} fill="#475569" fontFamily="var(--font-mono)">
                  CIL {n}
                </text>
                {!diesel && (
                  <>
                    {/* Pozo de bujía */}
                    <circle cx={x} cy={262} r={15} fill="#020617" stroke="#334155" />
                    {plug && plug.installed && (
                      <g {...hit(plug.id)}>
                        <circle cx={x} cy={262} r={10} fill="#e2e8f0" />
                        <polygon points={`${x - 7},${262 - 4} ${x},${262 - 8} ${x + 7},${262 - 4} ${x + 7},${262 + 4} ${x},${262 + 8} ${x - 7},${262 + 4}`} fill="#94a3b8" />
                        {plug.defects.includes('cracked') && <path d={`M${x - 4} ${258} L${x + 1} ${263} L${x - 2} ${267}`} stroke="#0f172a" strokeWidth={1.6} fill="none" />}
                      </g>
                    )}
                    {plug && !plug.installed && (
                      <g {...hit(plug.id, 'ghost')}>
                        <circle cx={x} cy={262} r={10} fill="#e2e8f0" />
                      </g>
                    )}
                    {compHere && (
                      <g>
                        <line x1={x} y1={262} x2={x} y2={224} stroke="#94a3b8" strokeWidth={4} />
                        <circle cx={x} cy={214} r={14} fill="#0f172a" stroke="#06b6d4" strokeWidth={2} />
                        <line x1={x} y1={214} x2={x + 7} y2={208} stroke="#f97316" strokeWidth={2} />
                      </g>
                    )}
                    {/* COP */}
                    {coil && (
                      <g {...hit(coil.id, coil.installed ? '' : 'ghost')} transform={coil.installed ? '' : 'translate(0,-6)'}>
                        <rect x={x - 22} y={228} width={44} height={60} rx={8} fill={coil.isNew ? '#164e63' : '#111827'} stroke="#475569" />
                        <rect x={x - 14} y={236} width={28} height={10} rx={3} fill={connColor(coil)} />
                        <text x={x} y={276} textAnchor="middle" fontSize={8} fill="#64748b">
                          COP
                        </text>
                        {coil.defects.includes('carbonTrack') && <path d={`M${x - 10} 286 l6 -8 l4 6 l6 -9`} stroke="#0f172a" strokeWidth={1.5} fill="none" />}
                      </g>
                    )}
                    {/* Inyector (lado admisión) */}
                    {inj && (
                      <g {...hit(inj.id, inj.installed ? '' : 'ghost')}>
                        <rect x={x - 7} y={150} width={14} height={30} rx={4} fill={inj.isNew ? '#164e63' : '#1f2937'} stroke="#64748b" />
                        <rect x={x - 10} y={150} width={20} height={8} rx={2} fill={connColor(inj)} />
                      </g>
                    )}
                  </>
                )}
                {diesel && (
                  <>
                    {inj && (
                      <g {...hit(inj.id, inj.installed ? '' : 'ghost')}>
                        <rect x={x - 11} y={222} width={22} height={62} rx={6} fill={inj.isNew ? '#164e63' : '#1f2937'} stroke="#64748b" />
                        <rect x={x - 13} y={226} width={26} height={10} rx={3} fill={connColor(inj)} />
                        <path d={`M${x} 222 L${x} 176`} stroke="#f97316" strokeWidth={3} />
                      </g>
                    )}
                    <circle cx={x + 26} cy={304} r={12} fill="#020617" stroke="#334155" />
                    {glow && (
                      <g {...hit(glow.id, glow.installed ? '' : 'ghost')}>
                        <circle cx={x + 26} cy={304} r={8} fill={glow.isNew ? '#a5f3fc' : '#cbd5e1'} />
                        <circle cx={x + 26} cy={304} r={3} fill={connColor(glow)} />
                      </g>
                    )}
                    {compHere && (
                      <g>
                        <circle cx={x + 26} cy={304} r={14} fill="#0f172a" stroke="#06b6d4" strokeWidth={2} />
                        <line x1={x + 26} y1={304} x2={x + 33} y2={298} stroke="#f97316" strokeWidth={2} />
                      </g>
                    )}
                  </>
                )}
              </g>
            );
          })}
          {diesel && <path d="M352 304 L592 304" stroke={P['ENG.glow1']?.connector?.connected === false ? '#f97316' : '#64748b'} strokeWidth={3} opacity={0.6} />}

          {/* Paquete de bobinas citycar */}
          {P['ENG.coilpack'] && (
            <g {...hit('ENG.coilpack', P['ENG.coilpack'].installed ? '' : 'ghost')}>
              {P['ENG.coilpack'].installed &&
                CYL_X.map((x, i) => <path key={i} d={`M262 ${242 + i * 10} C 300 ${230 + i * 8}, ${x - 20} 244, ${x} 252`} stroke="#0ea5e9" strokeWidth={3} fill="none" opacity={0.8} />)}
              <rect x={196} y={220} width={66} height={70} rx={8} fill={P['ENG.coilpack'].isNew ? '#164e63' : '#111827'} stroke="#475569" />
              <rect x={206} y={276} width={46} height={10} rx={3} fill={connColor(P['ENG.coilpack'])} />
              <text x={229} y={258} textAnchor="middle" fontSize={8} fill="#64748b">
                BOBINAS
              </text>
            </g>
          )}

          {/* Riel de combustible bencina */}
          {P['ENG.fuelRail'] && (
            <g {...hit('ENG.fuelRail')}>
              <rect x={300} y={136} width={270} height={14} rx={6} fill="#64748b" />
              <circle cx={580} cy={143} r={7} fill="#94a3b8" stroke="#e2e8f0" />
              {job.fuelGauge === 'rail' && (
                <g>
                  <line x1={580} y1={143} x2={620} y2={110} stroke="#94a3b8" strokeWidth={3} />
                  <circle cx={632} cy={100} r={18} fill="#0f172a" stroke="#06b6d4" strokeWidth={2} />
                  <text x={632} y={104} textAnchor="middle" fontSize={9} fill="#06b6d4" fontFamily="var(--font-mono)">
                    {fg.value.toFixed(1)}
                  </text>
                </g>
              )}
            </g>
          )}
          {/* Riel diésel + RPS */}
          {diesel && (
            <>
              <rect x={300} y={166} width={270} height={18} rx={8} fill="#7c2d12" stroke="#f97316" />
              {P['ENG.rps'] && (
                <g {...hit('ENG.rps', P['ENG.rps'].installed ? '' : 'ghost')}>
                  <rect x={570} y={164} width={26} height={22} rx={4} fill={P['ENG.rps'].isNew ? '#164e63' : '#1f2937'} stroke="#64748b" />
                  <rect x={596} y={168} width={12} height={14} rx={2} fill={connColor(P['ENG.rps'])} />
                </g>
              )}
            </>
          )}

          {/* CMP */}
          <g {...hit('ENG.cmp', P['ENG.cmp'].installed ? '' : 'ghost')}>
            <rect x={590} y={226} width={26} height={30} rx={5} fill={P['ENG.cmp'].isNew ? '#164e63' : '#1f2937'} stroke="#64748b" />
            <rect x={616} y={232} width={12} height={16} rx={2} fill={connColor(P['ENG.cmp'])} />
            <text x={603} y={268} textAnchor="middle" fontSize={8} fill="#64748b">
              CMP
            </text>
          </g>
        </g>

        {/* CKP + enchufe + ramal */}
        <g {...hit('ENG.ckpHarness')}>
          <path d="M398 452 C 480 470, 560 478, 640 420 S 700 360, 712 352" stroke="transparent" strokeWidth={16} fill="none" />
          <path d="M398 452 C 480 470, 560 478, 640 420 S 700 360, 712 352" stroke={P['ENG.ckpHarness'].repaired ? '#0ea5e9' : '#1e293b'} strokeWidth={7} fill="none" strokeLinecap="round" />
          <path d="M398 452 C 480 470, 560 478, 640 420 S 700 360, 712 352" stroke="#facc15" strokeWidth={1.6} fill="none" strokeDasharray="5 4" opacity={0.7} />
          {P['ENG.ckpHarness'].defects.includes('chafed') && (
            <g>
              <circle cx={512} cy={471} r={7} fill="#b45309" opacity={0.9} />
              <path d="M506 466 l4 4 l-3 3 M516 466 l-3 5 l4 2" stroke="#fde68a" strokeWidth={1.2} />
            </g>
          )}
          <text x={520} y={492} textAnchor="middle" fontSize={8} fill="#475569">
            ramal CKP
          </text>
        </g>
        <g {...hit('ENG.ckp', P['ENG.ckp'].installed ? '' : 'ghost')}>
          <rect x={340} y={430} width={26} height={34} rx={6} fill={P['ENG.ckp'].isNew ? '#164e63' : '#1f2937'} stroke="#64748b" />
          <circle cx={353} cy={432} r={4} fill="#94a3b8" />
          <text x={353} y={476} textAnchor="middle" fontSize={8} fill="#64748b">
            CKP
          </text>
        </g>
        <g {...hit('ENG.ckpConn')}>
          <rect x={372} y={441} width={26} height={18} rx={3} fill={P['ENG.ckp'].connector?.connected ? '#334155' : '#7c2d12'} stroke={P['ENG.ckp'].connector?.connected ? '#64748b' : '#F97316'} transform={P['ENG.ckp'].connector?.connected ? '' : 'translate(10,6)'} />
          {P['ENG.ckpConn'].defects.includes('sulfated') && (
            <g>
              <circle cx={380} cy={446} r={2.4} fill="#4ade80" />
              <circle cx={388} cy={452} r={2} fill="#86efac" />
              <circle cx={384} cy={455} r={1.6} fill="#bbf7d0" />
            </g>
          )}
        </g>

        {/* Diésel: filtro, bombín, bomba AP + SCV, turbo */}
        {diesel && (
          <>
            {P['ENG.fuelFilter'] && (
              <g {...hit('ENG.fuelFilter', P['ENG.fuelFilter'].installed ? '' : 'ghost')}>
                <rect x={78} y={250} width={64} height={110} rx={14} fill={P['ENG.fuelFilter'].isNew ? '#164e63' : '#1f2937'} stroke="#64748b" />
                <rect x={86} y={320} width={48} height={32} rx={8} fill={P['ENG.fuelFilter'].defects.includes('clogged') ? '#713f12' : '#0f172a'} opacity={0.9} />
                <text x={110} y={300} textAnchor="middle" fontSize={8} fill="#94a3b8">
                  FILTRO
                </text>
                {job.fuelGauge === 'lowside' && (
                  <g>
                    <line x1={142} y1={270} x2={176} y2={250} stroke="#94a3b8" strokeWidth={3} />
                    <circle cx={188} cy={242} r={18} fill="#0f172a" stroke="#06b6d4" strokeWidth={2} />
                    <text x={188} y={246} textAnchor="middle" fontSize={8} fill="#06b6d4" fontFamily="var(--font-mono)">
                      {fg.value.toFixed(2)}
                    </text>
                  </g>
                )}
              </g>
            )}
            <g {...hit('ENG.primer')}>
              <ellipse cx={110} cy={238} rx={18} ry={12} fill={job.engine.fuelPrimed ? '#991b1b' : '#ef4444'} stroke="#fecaca" strokeWidth={1} />
              <text x={110} y={226} textAnchor="middle" fontSize={8} fill="#fca5a5">
                BOMBÍN
              </text>
            </g>
            <path d="M142 300 C 180 320, 190 380, 214 394" stroke="#38bdf8" strokeWidth={3} fill="none" />
            <g>
              <rect x={196} y={380} width={70} height={54} rx={10} fill="#1f2937" stroke="#64748b" />
              <text x={231} y={426} textAnchor="middle" fontSize={8} fill="#64748b">
                BOMBA AP
              </text>
              <path d="M266 396 C 300 300, 290 190, 300 176" stroke="#f97316" strokeWidth={3} fill="none" />
            </g>
            {P['ENG.scv'] && (
              <g {...hit('ENG.scv', P['ENG.scv'].installed ? '' : 'ghost')}>
                <rect x={204} y={364} width={28} height={22} rx={4} fill={P['ENG.scv'].isNew ? '#164e63' : '#334155'} stroke="#94a3b8" />
                <rect x={208} y={356} width={20} height={9} rx={2} fill={connColor(P['ENG.scv'])} />
                <text x={218} y={352} textAnchor="middle" fontSize={8} fill="#94a3b8">
                  SCV
                </text>
              </g>
            )}
            {P['ENG.turbo'] && (
              <g {...hit('ENG.turbo')}>
                <circle cx={690} cy={210} r={42} fill="#292524" stroke="#78716c" strokeWidth={3} />
                <circle cx={690} cy={210} r={18} fill="#1c1917" stroke="#a8a29e" />
                <g className={e.running ? 'spin' : ''} style={{ animationDuration: '0.2s' }}>
                  {[0, 60, 120, 180, 240, 300].map((r) => (
                    <path key={r} d="M690 210 L690 194" stroke="#d6d3d1" strokeWidth={2} transform={`rotate(${r} 690 210)`} />
                  ))}
                </g>
                <text x={690} y={266} textAnchor="middle" fontSize={8} fill="#78716c">
                  TURBO VGT
                </text>
              </g>
            )}
          </>
        )}

        {/* ECU */}
        <g {...hit('ENG.ecu')}>
          <rect x={660} y={300} width={130} height={60} rx={6} fill="#0f172a" stroke="#06b6d4" strokeOpacity={0.4} />
          <rect x={670} y={312} width={40} height={36} rx={3} fill="#1e293b" />
          <text x={750} y={334} textAnchor="middle" fontSize={11} fill="#06b6d4" fontFamily="var(--font-mono)">
            ECU
          </text>
        </g>

        {/* Batería */}
        <g {...hit('ENG.battery')}>
          <rect x={660} y={384} width={130} height={84} rx={6} fill="#111827" stroke="#475569" />
          <rect x={672} y={376} width={18} height={10} rx={2} fill="#ef4444" />
          <rect x={760} y={376} width={18} height={10} rx={2} fill="#64748b" transform={P['ENG.battery'].connector?.connected ? '' : 'translate(6,-12) rotate(-25 769 381)'} />
          <text x={681} y={372} textAnchor="middle" fontSize={10} fill="#f87171">
            +
          </text>
          <text x={769} y={372} textAnchor="middle" fontSize={10} fill="#94a3b8">
            −
          </text>
          <text x={725} y={432} textAnchor="middle" fontSize={11} fill="#64748b" fontFamily="var(--font-mono)">
            12V 60Ah
          </text>
        </g>
      </svg>
    </div>
  );
}
