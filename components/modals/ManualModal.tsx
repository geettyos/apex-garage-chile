'use client';

import { BookOpen, CircuitBoard, ListChecks, Table2, TriangleAlert } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { Modal } from '@/components/ui/Modal';
import { ARCHS, DTC_DB } from '@/data/vehicles';
import { diagramsFor, nominalTable, procedures, torqueTable } from '@/data/manual';
import type { Diagram, DiagramNode, SpecRow } from '@/types/simulator';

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
      <div className="scroll-thin overflow-x-auto rounded-xl border border-slate-700/60 bg-[#05080f] p-2">
        <svg viewBox="0 0 900 450" className="w-full min-w-[860px]">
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
                  <text x={(a.x + b.x) / 2} y={Math.min(a.y, b.y) - 4 + (i % 2) * 12} fontSize={11} fill={w.color} fontFamily="var(--font-mono)" textAnchor="middle" opacity={sel && !active ? 0.3 : 1}>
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
                <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={8} fill={st.fill} stroke={sel === n.id ? '#FF5A1F' : st.stroke} strokeWidth={sel === n.id ? 2.5 : 1.4} />
                <text x={n.x + n.w / 2} y={n.y + 16} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="#f1f5f9">
                  {n.label}
                </text>
                {n.sub && (
                  <text x={n.x + n.w / 2} y={n.h < 50 && (n.pinsL?.length || n.pinsR?.length) ? n.y + n.h + 11 : n.y + 29} textAnchor="middle" fontSize={10.5} fill="#94a3b8">
                    {n.sub}
                  </text>
                )}
                {part?.connector && (
                  <text x={n.x + n.w - 6} y={n.y + n.h - 6} textAnchor="end" fontSize={10} fill={part.connector.connected ? '#22C55E' : '#FF5A1F'} fontFamily="var(--font-mono)">
                    {part.connector.connected ? '● conectado' : '○ desconectado'}
                  </text>
                )}
                {(n.pinsL ?? []).map((p, i) => {
                  const q = pinPos(n, 'L', i);
                  return (
                    <g key={`l${i}`}>
                      <circle cx={q.x} cy={q.y} r={4} fill="#0f172a" stroke={st.stroke} strokeWidth={1.5} />
                      <text x={q.x + 7} y={q.y + 3} fontSize={10.5} fill="#cbd5e1" fontFamily="var(--font-mono)">
                        {p}
                      </text>
                    </g>
                  );
                })}
                {(n.pinsR ?? []).map((p, i) => {
                  const q = pinPos(n, 'R', i);
                  return (
                    <g key={`r${i}`}>
                      <circle cx={q.x} cy={q.y} r={4} fill="#0f172a" stroke={st.stroke} strokeWidth={1.5} />
                      <text x={q.x - 7} y={q.y + 3} fontSize={10.5} fill="#cbd5e1" textAnchor="end" fontFamily="var(--font-mono)">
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
      <div className="min-h-[64px] rounded-xl border border-slate-700/60 bg-slate-900/60 p-3 text-sm">
        {selected ? (
          <>
            <div className="font-semibold text-[#FF5A1F]">{selected.label}</div>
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

function SpecTable({ title, rows }: { title: string; rows: SpecRow[] }) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-900/50 p-3">
      <div className="hud-title mb-2 text-sky-300">{title}</div>
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={r.item} className="border-t border-slate-800/70 align-top">
              <td className="py-1.5 pr-2 text-slate-300">{r.item}</td>
              <td className="py-1.5 pr-2 text-right font-mono font-semibold text-[#FACC15]">{r.value}</td>
              {r.note !== undefined && <td className="hidden py-1.5 text-slate-400 lg:table-cell">{r.note}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ManualModal() {
  const open = useWorkshopStore((s) => s.modal === 'manual');
  const openModal = useWorkshopStore((s) => s.openModal);
  const job = useWorkshopStore((s) => s.job);
  const [tab, setTab] = useState<Tab>('diagram');
  const [dIdx, setDIdx] = useState(0);
  const archId = job?.archId ?? 'CITY_14';
  const diagrams = useMemo(() => diagramsFor(archId), [archId]);
  const procs = useMemo(() => procedures(archId), [archId]);
  if (!job) return null;
  const A = ARCHS[archId];
  const d = diagrams[Math.min(dIdx, diagrams.length - 1)];
  const dtcs = Object.values(DTC_DB);
  return (
    <Modal open={open} onClose={() => openModal(null)} title={`Manual técnico — ${A.name} (${A.engineCode})`} icon={<BookOpen size={18} className="text-sky-400" />} wide>
      <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
        {(
          [
            ['diagram', 'Diagramas con pines', <CircuitBoard key="c" size={16} />],
            ['specs', 'Valores nominales y torques', <Table2 key="a" size={16} />],
            ['proc', 'Procedimientos', <ListChecks key="b" size={16} />],
            ['dtc', 'Códigos DTC', <TriangleAlert key="d" size={16} />],
          ] as [Tab, string, ReactNode][]
        ).map(([id, l, ic]) => (
          <button key={id} className={`btn shrink-0 ${tab === id ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-orange-100' : ''}`} onClick={() => setTab(id)}>
            {ic} {l}
          </button>
        ))}
      </div>
      {tab === 'diagram' && d && (
        <div className="flex flex-col gap-2">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {diagrams.map((x, i) => (
              <button key={x.id} className={`chip shrink-0 py-1 ${i === dIdx ? 'border-sky-400 bg-sky-500/15 text-sky-100' : 'border-slate-700 text-slate-300'}`} onClick={() => setDIdx(i)}>
                {x.title}
              </button>
            ))}
          </div>
          <WiringDiagram d={d} />
        </div>
      )}
      {tab === 'specs' && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <SpecTable title="Valores nominales y límites" rows={nominalTable(archId)} />
          <SpecTable title={`Torques de apriete — ${A.short}`} rows={torqueTable(archId)} />
        </div>
      )}
      {tab === 'proc' && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {procs.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-700/60 bg-slate-900/40 p-3">
              <div className="mb-2 font-semibold text-slate-100">{p.title}</div>
              <ol className="flex flex-col gap-1.5 text-sm text-slate-300">
                {p.procedure.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-[#FF5A1F]">{String(i + 1).padStart(2, '0')}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {p.notes && (
                <ul className="mt-2 flex flex-col gap-1 text-sm text-amber-200">
                  {p.notes.map((n) => (
                    <li key={n}>⚠ {n}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
      {tab === 'dtc' && (
        <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
          {dtcs.map((c) => (
            <div key={c.code} className="flex gap-3 rounded-lg border border-slate-700/60 px-3 py-2 text-sm">
              <span className="font-mono font-bold text-[#FACC15]">{c.code}</span>
              <span className="text-slate-300">{c.text}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
