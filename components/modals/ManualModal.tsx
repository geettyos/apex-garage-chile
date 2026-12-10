'use client';

import { BookOpen, CircuitBoard, ListChecks, Table2, TriangleAlert } from 'lucide-react';
import React, { useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { Modal } from '@/components/ui/Modal';
import { SCENARIO_MAP } from '@/data/scenarios';
import { ARCHS, DTC_DB } from '@/data/vehicles';
import type { Diagram, DiagramNode } from '@/types/simulator';

const KIND_STYLE: Record<DiagramNode['kind'], { fill: string; stroke: string }> = {
  ecu: { fill: '#0c1a2b', stroke: '#06B6D4' },
  sensor: { fill: '#13261f', stroke: '#10B981' },
  actuator: { fill: '#2a1a0c', stroke: '#F97316' },
  power: { fill: '#2a0f12', stroke: '#EF4444' },
  ground: { fill: '#111827', stroke: '#64748b' },
  hydraulic: { fill: '#1f1a0a', stroke: '#eab308' },
  mech: { fill: '#111827', stroke: '#94a3b8' },
  relay: { fill: '#1a1433', stroke: '#a78bfa' },
};

function pinPos(n: DiagramNode, side: 'L' | 'R', i: number) {
  const pins = (side === 'L' ? n.pinsL : n.pinsR) ?? [''];
  const step = n.h / (pins.length + 1);
  return { x: side === 'L' ? n.x : n.x + n.w, y: n.y + step * (i + 1) };
}

export function WiringDiagram({ d }: { d: Diagram }) {
  const [sel, setSel] = useState<string | null>(null);
  const nodes = Object.fromEntries(d.nodes.map((n) => [n.id, n]));
  const selected = sel ? nodes[sel] : null;
  const job = useWorkshopStore((s) => s.job);
  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-lg border border-slate-800 bg-[#05080f] p-2">
        <svg viewBox="0 0 900 450" className="w-full">
          <defs>
            <pattern id="dgrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" fill="none" stroke="#0f172a" strokeWidth={1} />
            </pattern>
          </defs>
          <rect width={900} height={450} fill="url(#dgrid)" />
          {d.wires.map((w, i) => {
            const a = pinPos(nodes[w.from[0]], w.from[1], w.from[2]);
            const b = pinPos(nodes[w.to[0]], w.to[1], w.to[2]);
            const d1 = w.from[1] === 'R' ? 1 : -1;
            const d2 = w.to[1] === 'R' ? 1 : -1;
            let path: string;
            if (d1 === 1 && d2 === -1 && b.x > a.x + 30) {
              const mx = (a.x + b.x) / 2 + (i % 3) * 6;
              path = `M${a.x} ${a.y} H${mx} V${b.y} H${b.x}`;
            } else {
              const ax = a.x + d1 * (18 + (i % 3) * 5);
              const bx = b.x + d2 * 18;
              const my = Math.max(a.y, b.y) + 26;
              path = `M${a.x} ${a.y} H${ax} V${my} H${bx} V${b.y} H${b.x}`;
            }
            const active = sel && (w.from[0] === sel || w.to[0] === sel);
            return (
              <g key={i}>
                <path d={path} stroke={w.color} strokeWidth={active ? 3.2 : 2} fill="none" opacity={sel && !active ? 0.25 : 0.95} strokeDasharray={w.dashed ? '6 4' : undefined} />
                {w.label && (
                  <text x={(a.x + b.x) / 2} y={Math.min(a.y, b.y) - 4 + (i % 2) * 12} fontSize={9} fill={w.color} fontFamily="var(--font-mono)" textAnchor="middle" opacity={sel && !active ? 0.3 : 1}>
                    {w.label}
                  </text>
                )}
              </g>
            );
          })}
          {d.nodes.map((n) => {
            const st = KIND_STYLE[n.kind];
            const part = n.partId && job ? job.parts[n.partId] : null;
            return (
              <g key={n.id} className="cursor-pointer" onClick={() => setSel(sel === n.id ? null : n.id)}>
                <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={8} fill={st.fill} stroke={sel === n.id ? '#F97316' : st.stroke} strokeWidth={sel === n.id ? 2.5 : 1.4} />
                <text x={n.x + n.w / 2} y={n.y + 16} textAnchor="middle" fontSize={11} fontWeight={700} fill="#e2e8f0">
                  {n.label}
                </text>
                {n.sub && (
                  <text x={n.x + n.w / 2} y={n.h < 50 && (n.pinsL?.length || n.pinsR?.length) ? n.y + n.h + 11 : n.y + 29} textAnchor="middle" fontSize={9} fill="#94a3b8">
                    {n.sub}
                  </text>
                )}
                {part?.connector && (
                  <text x={n.x + n.w - 6} y={n.y + n.h - 6} textAnchor="end" fontSize={8} fill={part.connector.connected ? '#10B981' : '#F97316'} fontFamily="var(--font-mono)">
                    {part.connector.connected ? '● conectado' : '○ desconectado'}
                  </text>
                )}
                {(n.pinsL ?? []).map((p, i) => {
                  const q = pinPos(n, 'L', i);
                  return (
                    <g key={`l${i}`}>
                      <circle cx={q.x} cy={q.y} r={3.2} fill="#0f172a" stroke={st.stroke} />
                      <text x={q.x + 7} y={q.y + 3} fontSize={8.5} fill="#cbd5e1" fontFamily="var(--font-mono)">
                        {p}
                      </text>
                    </g>
                  );
                })}
                {(n.pinsR ?? []).map((p, i) => {
                  const q = pinPos(n, 'R', i);
                  return (
                    <g key={`r${i}`}>
                      <circle cx={q.x} cy={q.y} r={3.2} fill="#0f172a" stroke={st.stroke} />
                      <text x={q.x - 7} y={q.y + 3} fontSize={8.5} fill="#cbd5e1" textAnchor="end" fontFamily="var(--font-mono)">
                        {p}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="min-h-[56px] rounded-lg border border-slate-800 bg-slate-900/60 p-2 text-[12px]">
        {selected ? (
          <>
            <div className="font-semibold text-orange-300">{selected.label}</div>
            <div className="text-slate-300">{selected.info}</div>
          </>
        ) : (
          <span className="text-slate-500">Haz clic en un componente del diagrama para ver pines, valores nominales y notas de diagnóstico.</span>
        )}
      </div>
    </div>
  );
}

type Tab = 'specs' | 'proc' | 'diagram' | 'dtc';

export function ManualModal() {
  const open = useWorkshopStore((s) => s.modal === 'manual');
  const openModal = useWorkshopStore((s) => s.openModal);
  const job = useWorkshopStore((s) => s.job);
  const [tab, setTab] = useState<Tab>('specs');
  if (!job) return null;
  const sc = SCENARIO_MAP[job.scenarioId];
  const A = ARCHS[job.archId];
  const m = sc.manual;
  const archRows: [string, string][] = [
    ['Tuercas de rueda', `${A.spec.lugTorque} Nm (${A.spec.lugCount} × ${A.spec.lugSize} mm)`],
    ['Pernos guía cáliper', `${A.spec.caliperBoltTorque} Nm (${A.spec.caliperBoltSize} mm)`],
    ['Pernos porta-cáliper', `${A.spec.bracketBoltTorque} Nm (17 mm)`],
    ['Despiche', `${A.spec.bleederTorque} Nm (${A.spec.bleederSize} mm)`],
    ['Tuerca punta de eje', `${A.spec.axleNutTorque} Nm (${A.spec.axleNutSize} mm)`],
    ['Rótula – bandeja', `${A.spec.ballJointTorque} Nm`],
    ['Terminal de dirección', `${A.spec.tieRodTorque} Nm`],
    ['Amortiguador inferior', `${A.spec.shockTorque} Nm`],
    ...(A.spec.plugTorque ? ([['Bujías', `${A.spec.plugTorque} Nm · ${A.spec.plugGap}`]] as [string, string][]) : []),
    ...(A.spec.glowTorque ? ([['Bujías incandescentes', `${A.spec.glowTorque} Nm`]] as [string, string][]) : []),
    ['Ralentí', `${A.spec.idleRpm} rpm`],
  ];
  return (
    <Modal open={open} onClose={() => openModal(null)} title={m.title} icon={<BookOpen size={16} className="text-cyan-400" />} wide>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(
          [
            ['specs', 'Valores nominales y torques', <Table2 key="a" size={13} />],
            ['proc', 'Procedimiento', <ListChecks key="b" size={13} />],
            ['diagram', 'Diagrama interactivo', <CircuitBoard key="c" size={13} />],
            ['dtc', 'Códigos DTC', <TriangleAlert key="d" size={13} />],
          ] as [Tab, string, React.ReactNode][]
        ).map(([id, l, ic]) => (
          <button key={id} className={`btn ${tab === id ? 'border-orange-500 text-orange-300' : ''}`} onClick={() => setTab(id)}>
            {ic} {l}
          </button>
        ))}
      </div>
      {tab === 'specs' && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.3fr_1fr]">
          <table className="w-full text-[12px]">
            <thead className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="pb-1">Ítem</th>
                <th className="pb-1">Valor</th>
                <th className="pb-1">Nota</th>
              </tr>
            </thead>
            <tbody>
              {m.specs.map((r) => (
                <tr key={r.item} className="border-t border-slate-800/70">
                  <td className="py-1 pr-2 text-slate-300">{r.item}</td>
                  <td className="py-1 pr-2 font-mono font-semibold text-orange-300">{r.value}</td>
                  <td className="py-1 text-slate-500">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
            <div className="panel-title mb-2">Tabla general de torques — {A.short}</div>
            <table className="w-full text-[11px]">
              <tbody>
                {archRows.map(([k, v]) => (
                  <tr key={k} className="border-t border-slate-800/60">
                    <td className="py-0.5 text-slate-400">{k}</td>
                    <td className="py-0.5 text-right font-mono text-cyan-300">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {m.notes && (
              <ul className="mt-3 flex flex-col gap-1 text-[11px] text-amber-200/90">
                {m.notes.map((n) => (
                  <li key={n}>⚠ {n}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {tab === 'proc' && (
        <ol className="flex flex-col gap-1.5">
          {m.procedure.map((p, i) => (
            <li key={i} className="flex gap-3 rounded-lg border border-slate-800 bg-slate-900/40 px-3 py-2 text-[13px] text-slate-300">
              <span className="font-mono text-orange-400">{String(i + 1).padStart(2, '0')}</span>
              {p}
            </li>
          ))}
        </ol>
      )}
      {tab === 'diagram' && (
        <div>
          <div className="mb-2 text-sm font-semibold text-slate-200">{m.diagram.title}</div>
          <WiringDiagram d={m.diagram} />
        </div>
      )}
      {tab === 'dtc' && (
        <div className="flex flex-col gap-1">
          {(m.dtcs ?? []).length === 0 && <div className="text-sm text-slate-500">Este sistema no genera DTC de motor: diagnóstico mecánico/hidráulico.</div>}
          {(m.dtcs ?? []).map((c) => (
            <div key={c} className="flex gap-3 rounded-md border border-slate-800 px-3 py-1.5 text-[12px]">
              <span className="font-mono font-bold text-amber-400">{c}</span>
              <span className="text-slate-300">{DTC_DB[c]?.text ?? 'Ver manual del fabricante'}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
