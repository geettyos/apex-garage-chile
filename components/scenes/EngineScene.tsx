'use client';

import { useState, type MouseEvent } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS } from '@/data/vehicles';
import type { VehiclePart } from '@/types/simulator';
import { batteryVoltage, engineProfile, fuelGaugeValue } from '@/lib/vehicleModel';
import { MetalDefs } from '@/components/scenes/MetalDefs';

const CYL_X = [380, 460, 540, 620];
const live = (p?: VehiclePart) => !!p && p.faulty && !p.isNew && !p.repaired;

export function EngineScene() {
  const job = useWorkshopStore((s) => s.job);
  const selected = useWorkshopStore((s) => s.selectedPartId);
  const apply = useWorkshopStore((s) => s.applyTool);
  const setLift = useWorkshopStore((s) => s.setLift);
  const [hover, setHover] = useState<string | null>(null);
  if (!job) return null;
  const A = ARCHS[job.archId];
  const diesel = A.fuel === 'diesel';
  const P = job.parts;
  const e = job.engine;
  const prof = engineProfile(job);

  const hit = (id: string, extra = '') =>
    P[id]
      ? {
          className: `part ${selected === id ? 'selected' : ''} ${extra}`,
          onClick: (ev: MouseEvent) => {
            ev.stopPropagation();
            apply(id);
          },
          onPointerEnter: () => setHover(id),
          onPointerLeave: () => setHover((h) => (h === id ? null : h)),
          role: 'button',
          'aria-label': P[id].label,
        }
      : {};
  const unplugged = (p?: VehiclePart) => !!p?.connector && !p.connector.connected;
  const connColor = (p?: VehiclePart) => (unplugged(p) ? '#FF5A1F' : '#334155');
  const hovered = hover ? P[hover] : null;
  const b = job.brake;
  const resLevel = Math.max(0, Math.min(100, b.reservoirPct));
  const spinDur = e.running ? `${Math.max(0.04, 30 / Math.max(e.rpm, 1))}s` : e.cranking ? `${prof.crankRpm < 150 ? 0.9 : 0.4}s` : '0s';
  const fg = fuelGaugeValue(job);
  const shaking = e.running && prof.rough > 0.25;
  const battOff = !P['ENG.battery'].installed || P['ENG.battery'].connector?.connected === false;
  const termBad = live(P['ENG.battTerm']);

  return (
    <div className="relative h-full w-full">
      <svg viewBox="0 0 1000 620" className="h-full w-full" preserveAspectRatio="xMidYMid meet" onClick={() => setHover(null)}>
        <MetalDefs />
        <defs>
          <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="bayFloor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#111827" />
            <stop offset="100%" stopColor="#030712" />
          </linearGradient>
        </defs>
        <rect width={1000} height={620} fill="#0b1120" />
        {/* Vano: tapabarros y fondo */}
        <path d="M70 20 H930 Q960 20 960 50 V600 H40 V50 Q40 20 70 20 Z" fill="url(#bayFloor)" stroke="#1e293b" strokeWidth={3} />
        <path d="M40 60 L110 60 L130 600 L40 600 Z" fill={job.vehicle.colorHex} opacity={0.75} />
        <path d="M960 60 L890 60 L870 600 L960 600 Z" fill={job.vehicle.colorHex} opacity={0.75} />

        {/* Radiador + electroventilador */}
        <g {...hit('ENG.radiator')}>
          <rect x={220} y={34} width={560} height={58} rx={8} fill="url(#darkSteel)" stroke="#475569" strokeWidth={2} />
          {Array.from({ length: 34 }).map((_, i) => (
            <line key={i} x1={232 + i * 16} y1={40} x2={232 + i * 16} y2={86} stroke="#1f2937" strokeWidth={2} />
          ))}
          <circle cx={500} cy={63} r={24} fill="#111827" stroke="#334155" strokeWidth={2} />
          <g className={e.coolantC > 88 && e.running ? 'spin' : ''} style={{ animationDuration: '0.3s' }}>
            {[0, 120, 240].map((a) => (
              <path key={a} d="M500 63 L500 43 Q512 50 504 63 Z" fill="#475569" transform={`rotate(${a} 500 63)`} />
            ))}
          </g>
        </g>

        <g className={shaking ? 'shake' : ''}>
          {/* Bloque y tapa de válvulas */}
          <rect x={320} y={150} width={380} height={290} rx={22} fill="url(#steel)" stroke="#1e293b" strokeWidth={3} filter="url(#softShadow)" />
          <rect x={340} y={176} width={340} height={150} rx={16} fill="url(#cover)" stroke="#475569" strokeWidth={2} />
          <text x={510} y={318} textAnchor="middle" fontSize={17} fontWeight={800} fill="#64748b" letterSpacing={3}>
            {A.engineCode}
          </text>

          {/* Correa, poleas y alternador */}
          <path d="M260 170 L300 420 L340 470 L230 470 Z" fill="none" stroke="#0a0a0a" strokeWidth={6} strokeLinejoin="round" />
          <g {...hit('ENG.alternator')}>
            <circle cx={250} cy={180} r={42} fill="url(#steel)" stroke="#111827" strokeWidth={2.5} />
            {Array.from({ length: 10 }).map((_, i) => {
              const a = (i / 10) * Math.PI * 2;
              return <line key={i} x1={250 + 16 * Math.cos(a)} y1={180 + 16 * Math.sin(a)} x2={250 + 36 * Math.cos(a)} y2={180 + 36 * Math.sin(a)} stroke="#334155" strokeWidth={3} />;
            })}
            <g className="spin" style={{ animationDuration: spinDur }}>
              <circle cx={250} cy={180} r={14} fill="url(#chrome)" />
              <rect x={248} y={166} width={4} height={10} fill="#1e293b" />
            </g>
            <rect x={284} y={150} width={18} height={14} rx={3} fill={connColor(P['ENG.alternator'])} />
            <text x={256} y={128} textAnchor="middle" fontSize={16} fill="#cbd5e1">
              Alternador
            </text>
          </g>
          <g className="spin" style={{ animationDuration: spinDur }}>
            <circle cx={300} cy={440} r={30} fill="url(#darkSteel)" stroke="#111827" strokeWidth={2} />
            <rect x={297} y={414} width={6} height={12} fill="#94a3b8" />
          </g>

          {/* Bobinas, bujías e inyectores */}
          {CYL_X.map((x, i) => {
            const n = i + 1;
            const plug = P[`ENG.plug${n}`];
            const coil = P[`ENG.coil${n}`];
            const glow = P[`ENG.glow${n}`];
            const inj = P[`ENG.inj${n}`];
            return (
              <g key={n}>
                <text x={x} y={170} textAnchor="middle" fontSize={16} fill="#94a3b8">
                  {n}
                </text>
                {!diesel && plug && (
                  <g {...hit(plug.id)}>
                    <circle cx={x} cy={228} r={17} fill={plug.installed ? '#0f172a' : '#000'} stroke="#475569" strokeWidth={2} />
                    {plug.installed ? (
                      <g>
                        <circle cx={x} cy={228} r={9} fill="url(#chrome)" />
                        {live(plug) && plug.defects.includes('carbon') && !coil?.installed && <circle cx={x} cy={228} r={6} fill="#0a0a0a" />}
                      </g>
                    ) : (
                      <circle cx={x} cy={228} r={9} fill="#020617" stroke={job.compression.cyl === n ? '#0EA5E9' : '#1e293b'} strokeWidth={3} />
                    )}
                  </g>
                )}
                {coil && coil.installed && (
                  <g {...hit(coil.id)}>
                    <rect x={x - 22} y={196} width={44} height={70} rx={8} fill="url(#plastic)" stroke="#0f172a" strokeWidth={2} />
                    <rect x={x - 14} y={190} width={28} height={14} rx={3} fill={connColor(coil)} />
                    {coil.defects.includes('carbonTrack') && !coil.isNew && <path d={`M${x - 8} 230 l6 10 l-4 8 l8 10`} stroke="#fde68a" strokeWidth={1.8} fill="none" />}
                  </g>
                )}
                {diesel && glow && (
                  <g {...hit(glow.id)}>
                    <rect x={x + 18} y={232} width={10} height={44} rx={3} fill={glow.installed ? 'url(#copperG)' : '#020617'} stroke="#475569" />
                    <circle cx={x + 23} cy={232} r={6} fill={glow.connector?.connected === false ? '#FF5A1F' : '#94a3b8'} />
                  </g>
                )}
                {inj && (
                  <g {...hit(inj.id, inj.installed ? '' : 'ghost')}>
                    <rect x={x - 13} y={diesel ? 196 : 350} width={26} height={diesel ? 80 : 48} rx={6} fill={diesel ? 'url(#steel)' : 'url(#plastic)'} stroke="#0f172a" strokeWidth={2} />
                    <rect x={x - 9} y={diesel ? 190 : 344} width={18} height={10} rx={2} fill={connColor(inj)} />
                    {diesel && <path d={`M${x} 196 Q${x} 140 ${x + 40} 132`} stroke="url(#chrome)" strokeWidth={5} fill="none" />}
                  </g>
                )}
              </g>
            );
          })}
          {/* Paquete de bobinas (Citycar) */}
          {P['ENG.coilpack'] && P['ENG.coilpack'].installed && (
            <g {...hit('ENG.coilpack')}>
              {CYL_X.map((x) => (
                <path key={x} d={`M${x} 214 Q${x} 280 ${500} 296`} stroke="#111827" strokeWidth={6} fill="none" />
              ))}
              <rect x={440} y={270} width={120} height={50} rx={8} fill="url(#plastic)" stroke="#0f172a" strokeWidth={2} />
              <rect x={548} y={278} width={18} height={14} rx={3} fill={connColor(P['ENG.coilpack'])} />
              <text x={500} y={300} textAnchor="middle" fontSize={16} fill="#cbd5e1">
                Bobinas
              </text>
            </g>
          )}

          {/* Riel de combustible */}
          {!diesel && (
            <g {...hit('ENG.fuelRail')}>
              <rect x={350} y={398} width={300} height={16} rx={6} fill="url(#chrome)" stroke="#334155" />
              <rect x={650} y={394} width={18} height={24} rx={3} fill={job.fuelGauge ? '#0EA5E9' : '#FACC15'} />
              <text x={690} y={412} fontSize={16} fill="#94a3b8">
                Schrader
              </text>
            </g>
          )}
          {diesel && P['ENG.rps'] && (
            <g>
              <rect x={410} y={124} width={260} height={16} rx={6} fill="url(#chrome)" stroke="#334155" />
              <g {...hit('ENG.rps')}>
                <rect x={670} y={118} width={30} height={28} rx={5} fill="url(#plastic)" stroke="#0f172a" />
                <rect x={698} y={124} width={12} height={14} rx={2} fill={connColor(P['ENG.rps'])} />
                <text x={716} y={137} fontSize={16} fill="#cbd5e1">
                  Sensor de riel
                </text>
              </g>
            </g>
          )}

          {/* Tapa de aceite y varilla */}
          <g {...hit('ENG.oil')}>
            <circle cx={660} cy={210} r={16} fill="#FACC15" stroke="#a16207" strokeWidth={2} />
            <path d="M652 210 h16 M660 202 v16" stroke="#713f12" strokeWidth={3} />
            <rect x={706} y={300} width={14} height={30} rx={6} fill="#FACC15" />
            <text x={692} y={196} fontSize={16} fill="#fde68a">
              Aceite
            </text>
          </g>

          {/* CMP */}
          <g {...hit('ENG.cmp')}>
            <rect x={700} y={236} width={34} height={26} rx={5} fill="url(#plastic)" stroke="#0f172a" />
            <rect x={732} y={242} width={14} height={14} rx={2} fill={connColor(P['ENG.cmp'])} />
            <text x={752} y={256} fontSize={16} fill="#cbd5e1">
              CMP
            </text>
          </g>

          {/* Escape + sonda lambda / turbo */}
          <path d="M370 452 Q510 492 650 452 L690 470 L690 520 L640 520" fill="none" stroke="#78350f" strokeWidth={22} strokeLinecap="round" opacity={0.85} />
          {P['ENG.o2'] && (
            <g {...hit('ENG.o2')}>
              <rect x={560} y={448} width={20} height={34} rx={4} fill="url(#chrome)" stroke="#111827" />
              <path d="M570 448 Q575 420 600 420" stroke="#111827" strokeWidth={4} fill="none" />
              <rect x={600} y={412} width={18} height={14} rx={2} fill={connColor(P['ENG.o2'])} />
              <text x={590} y={505} fontSize={16} fill="#cbd5e1">
                Sonda O2
              </text>
            </g>
          )}
          {P['ENG.turbo'] && (
            <g {...hit('ENG.turbo')}>
              <circle cx={720} cy={500} r={30} fill="url(#steel)" stroke="#111827" strokeWidth={2} />
              <circle cx={720} cy={500} r={12} fill="#1f2937" />
              <text x={760} y={526} fontSize={16} fill="#cbd5e1">
                Turbo
              </text>
            </g>
          )}

          {/* CKP + enchufe + ramal */}
          <g {...hit('ENG.ckp')}>
            <rect x={340} y={480} width={34} height={30} rx={5} fill="url(#plastic)" stroke="#0f172a" strokeWidth={2} />
            <text x={357} y={534} textAnchor="middle" fontSize={16} fill="#cbd5e1">
              CKP
            </text>
          </g>
          <g {...hit('ENG.ckpConn')}>
            <rect x={380} y={486} width={22} height={18} rx={3} fill={connColor(P['ENG.ckp'])} stroke={live(P['ENG.ckpConn']) ? '#86efac' : '#0f172a'} strokeWidth={2} />
            {live(P['ENG.ckpConn']) && <circle cx={391} cy={495} r={5} fill="#86efac" opacity={0.6} />}
          </g>
          <g {...hit('ENG.ckpHarness')}>
            <path d="M402 495 Q520 560 820 560 L840 480" stroke="#0f172a" strokeWidth={9} fill="none" />
            <path d="M402 495 Q520 560 820 560 L840 480" stroke={P['ENG.ckpHarness'].repaired ? '#334155' : '#1f2937'} strokeWidth={6} fill="none" strokeDasharray={live(P['ENG.ckpHarness']) ? '60 10 400' : undefined} />
            {live(P['ENG.ckpHarness']) && (
              <g>
                <circle cx={466} cy={533} r={4} fill="#f59e0b" />
                <circle cx={474} cy={536} r={4} fill="#f59e0b" />
              </g>
            )}
            {P['ENG.ckpHarness'].repaired && <rect x={456} y={526} width={26} height={14} rx={3} fill="#0f172a" stroke="#64748b" />}
            <text x={560} y={590} fontSize={16} fill="#94a3b8">
              Ramal CKP → ECU
            </text>
          </g>
        </g>

        {/* Admisión: caja de aire, MAF y cuerpo de aceleración */}
        {!diesel ? (
          <g>
            <rect x={140} y={270} width={110} height={90} rx={12} fill="url(#plastic)" stroke="#0f172a" strokeWidth={2} />
            <text x={195} y={320} textAnchor="middle" fontSize={16} fill="#64748b">
              Filtro aire
            </text>
            <path d="M250 315 H330" stroke="#111827" strokeWidth={34} />
            {P['ENG.maf'] && (
              <g {...hit('ENG.maf')}>
                <rect x={256} y={296} width={46} height={38} rx={6} fill="url(#plastic)" stroke={live(P['ENG.maf']) ? '#a16207' : '#475569'} strokeWidth={2} />
                <rect x={270} y={286} width={18} height={12} rx={2} fill={connColor(P['ENG.maf'])} />
                <text x={279} y={356} textAnchor="middle" fontSize={16} fill="#cbd5e1">
                  MAF
                </text>
              </g>
            )}
            {P['ENG.throttle'] && (
              <g {...hit('ENG.throttle')}>
                <circle cx={330} cy={315} r={24} fill="url(#chrome)" stroke="#111827" strokeWidth={2} />
                <ellipse cx={330} cy={315} rx={16} ry={5} fill={live(P['ENG.throttle']) ? '#0a0a0a' : '#475569'} transform={`rotate(${-30 + e.throttle * 70} 330 315)`} />
                <rect x={318} y={340} width={24} height={12} rx={2} fill={connColor(P['ENG.throttle'])} />
              </g>
            )}
          </g>
        ) : (
          <g>
            {P['ENG.fuelFilter'] && (
              <g {...hit('ENG.fuelFilter', P['ENG.fuelFilter'].installed ? '' : 'ghost')}>
                <rect x={150} y={270} width={70} height={110} rx={14} fill="url(#steel)" stroke="#111827" strokeWidth={2} />
                {live(P['ENG.fuelFilter']) && <rect x={156} y={340} width={58} height={32} rx={8} fill="#78350f" opacity={0.7} />}
                <text x={185} y={400} textAnchor="middle" fontSize={16} fill="#cbd5e1">
                  Filtro
                </text>
              </g>
            )}
            {P['ENG.primer'] && (
              <g {...hit('ENG.primer')}>
                <ellipse cx={185} cy={240} rx={22} ry={16} fill={job.engine.fuelPrimed ? '#1f2937' : '#334155'} stroke="#64748b" strokeWidth={2} />
                <text x={220} y={236} fontSize={16} fill="#cbd5e1">
                  Bombín
                </text>
              </g>
            )}
            {P['ENG.scv'] && (
              <g {...hit('ENG.scv')}>
                <rect x={236} y={300} width={60} height={50} rx={8} fill="url(#steel)" stroke="#111827" strokeWidth={2} />
                <rect x={290} y={310} width={14} height={14} rx={2} fill={connColor(P['ENG.scv'])} />
                <text x={266} y={370} textAnchor="middle" fontSize={16} fill="#cbd5e1">
                  SCV
                </text>
              </g>
            )}
          </g>
        )}

        {/* Motor de partida */}
        <g {...hit('ENG.starter', P['ENG.starter'].installed ? '' : 'ghost')}>
          <rect x={190} y={470} width={110} height={44} rx={20} fill="url(#steel)" stroke="#111827" strokeWidth={2} />
          <circle cx={290} cy={480} r={12} fill="url(#copperG)" />
          <text x={245} y={540} textAnchor="middle" fontSize={16} fill="#cbd5e1">
            Motor de partida
          </text>
        </g>

        {/* Depósito de frenos */}
        <g {...hit('ENG.brakeRes')}>
          <rect x={120} y={110} width={70} height={90} rx={10} fill="#e0f2fe" fillOpacity={0.12} stroke="#cbd5e1" strokeOpacity={0.6} strokeWidth={2} />
          <rect x={124} y={196 - (82 * resLevel) / 100} width={62} height={(82 * resLevel) / 100} rx={6} fill={b.fluidDark ? 'url(#fluidDark)' : 'url(#fluidAmber)'} opacity={0.85} />
          <line x1={120} y1={196 - 82 * 0.9} x2={196} y2={196 - 82 * 0.9} stroke="#f8fafc" strokeWidth={1.5} />
          <line x1={120} y1={196 - 82 * 0.3} x2={196} y2={196 - 82 * 0.3} stroke="#f8fafc" strokeWidth={1.5} />
          <text x={114} y={126} textAnchor="end" fontSize={16} fill="#e2e8f0">
            MAX
          </text>
          <text x={114} y={176} textAnchor="end" fontSize={16} fill="#e2e8f0">
            MIN
          </text>
          <rect x={138} y={100} width={34} height={14} rx={4} fill="#FACC15" />
          <text x={155} y={222} textAnchor="middle" fontSize={16} fill="#fde68a">
            DOT 4
          </text>
        </g>

        {/* Batería + bornes */}
        <g {...hit('ENG.battery', P['ENG.battery'].installed ? '' : 'ghost')}>
          <rect x={760} y={110} width={150} height={110} rx={10} fill="url(#plastic)" stroke="#0f172a" strokeWidth={2.5} filter="url(#softShadow)" />
          <rect x={770} y={160} width={130} height={36} rx={4} fill="#111827" />
          <text x={835} y={184} textAnchor="middle" fontSize={16} fontWeight={700} fill="#e2e8f0">
            12V {A.spec.batteryAh}Ah
          </text>
          <circle cx={892} cy={128} r={6} fill={job.engine.batterySoc > 60 ? '#22C55E' : '#1f2937'} />
        </g>
        <g {...hit('ENG.battTerm')}>
          <rect x={776} y={98} width={26} height={22} rx={4} fill="#b91c1c" stroke="#111827" />
          <rect x={866} y={98} width={26} height={22} rx={4} fill={battOff ? '#FF5A1F' : '#111827'} stroke="#334155" />
          {termBad && (
            <g>
              <circle cx={782} cy={98} r={8} fill="#d1fae5" opacity={0.85} />
              <circle cx={794} cy={94} r={6} fill="#a7f3d0" opacity={0.85} />
              <circle cx={872} cy={96} r={7} fill="#f0fdf4" opacity={0.8} />
            </g>
          )}
          <path d="M789 98 Q760 60 700 80" stroke="#b91c1c" strokeWidth={7} fill="none" />
          <path d="M879 98 Q900 60 930 70" stroke="#111827" strokeWidth={7} fill="none" strokeDasharray={battOff ? '10 8' : undefined} />
          <text x={834} y={92} textAnchor="middle" fontSize={16} fill="#cbd5e1">
            Bornes
          </text>
        </g>

        {/* Caja de fusibles y relés */}
        <rect x={770} y={250} width={140} height={130} rx={10} fill="url(#plastic)" stroke="#475569" strokeWidth={2} />
        <text x={840} y={272} textAnchor="middle" fontSize={16} fill="#94a3b8">
          Fusibles / relés
        </text>
        <g {...hit('ENG.fuseMain', P['ENG.fuseMain'].installed ? '' : 'ghost')}>
          <rect x={786} y={284} width={26} height={40} rx={4} fill="#ef4444" opacity={0.9} />
          <rect x={792} y={300} width={14} height={8} fill={live(P['ENG.fuseMain']) && !P['ENG.fuseMain'].installed ? '#0a0a0a' : '#fecaca'} />
          <text x={799} y={342} textAnchor="middle" fontSize={16} fill="#e2e8f0">
            F1
          </text>
        </g>
        {P['ENG.fusePump'] && (
          <g {...hit('ENG.fusePump', P['ENG.fusePump'].installed ? '' : 'ghost')}>
            <rect x={822} y={284} width={26} height={40} rx={4} fill="#FACC15" opacity={0.9} />
            <rect x={828} y={300} width={14} height={8} fill={live(P['ENG.fusePump']) && !P['ENG.fusePump'].installed ? '#0a0a0a' : '#fef9c3'} />
            <text x={835} y={342} textAnchor="middle" fontSize={16} fill="#e2e8f0">
              F18
            </text>
          </g>
        )}
        {P['ENG.relayPump'] && (
          <g {...hit('ENG.relayPump', P['ENG.relayPump'].installed ? '' : 'ghost')}>
            <rect x={858} y={284} width={40} height={40} rx={5} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
            <text x={878} y={309} textAnchor="middle" fontSize={16} fill="#e2e8f0">
              R4
            </text>
          </g>
        )}

        {/* ECU */}
        <g {...hit('ENG.ecu')}>
          <rect x={780} y={400} width={120} height={70} rx={8} fill="url(#darkSteel)" stroke="#0EA5E9" strokeOpacity={0.5} strokeWidth={2} />
          {Array.from({ length: 6 }).map((_, i) => (
            <rect key={i} x={792 + i * 17} y={448} width={10} height={14} fill="#0f172a" />
          ))}
          <text x={840} y={430} textAnchor="middle" fontSize={16} fontWeight={700} fill="#7dd3fc">
            ECU
          </text>
        </g>

        {/* Bomba de combustible (bajo el asiento trasero) */}
        {P['ENG.fuelPump'] && (
          <g {...hit('ENG.fuelPump', P['ENG.fuelPump'].installed ? '' : 'ghost')}>
            <rect x={60} y={420} width={120} height={60} rx={10} fill="#131C31" stroke="#475569" strokeDasharray="6 4" strokeWidth={2} />
            <circle cx={90} cy={450} r={16} fill="url(#steel)" />
            <rect x={110} y={442} width={14} height={14} rx={2} fill={connColor(P['ENG.fuelPump'])} />
            <text x={120} y={500} textAnchor="middle" fontSize={16} fill="#94a3b8">
              Bomba (estanque)
            </text>
          </g>
        )}
      </svg>

      {job.lift === 2 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0B1120]/80 backdrop-blur-sm">
          <div className="hud max-w-sm p-5 text-center">
            <div className="mb-1 text-lg font-bold text-[#FF5A1F]">Vehículo en altura total</div>
            <p className="mb-3 text-sm text-slate-300">El capó no es accesible desde abajo. Baja el elevador.</p>
            <button className="btn-copper w-full" onClick={() => setLift(1)}>
              Bajar a media altura
            </button>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-2 right-2 z-10 flex flex-col items-end gap-1.5 md:bottom-[92px] md:right-3">
        {hovered && <div className="hud max-w-[300px] px-3 py-1.5 text-sm text-sky-100">{hovered.label}</div>}
        <div className="hud flex flex-wrap justify-end gap-x-3 gap-y-0.5 px-3 py-1.5 font-mono text-sm">
          <span className={e.running ? 'text-emerald-300' : e.cranking ? 'text-amber-300' : 'text-slate-400'}>{e.running ? `● ${Math.round(e.rpm)} rpm` : e.cranking ? '● arrancando' : '○ detenido'}</span>
          <span className="text-slate-300">{batteryVoltage(job).toFixed(1)} V</span>
          <span className="text-slate-400">{Math.round(e.coolantC)} °C</span>
          {job.fuelGauge && fg.valid && <span className="text-sky-300">{fg.value.toFixed(2)} bar</span>}
        </div>
      </div>
    </div>
  );
}
