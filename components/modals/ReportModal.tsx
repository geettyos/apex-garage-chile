'use client';

import { motion } from 'framer-motion';
import { AlertOctagon, CheckCircle2, ClipboardCheck, Receipt, TriangleAlert, XCircle } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { Modal } from '@/components/ui/Modal';
import type { ReportCategory } from '@/types/simulator';
import { clp } from '@/lib/format';

const CAT: Record<ReportCategory, { label: string; max: number; color: string }> = {
  reparacion: { label: 'Reparación', max: 50, color: '#F97316' },
  seguridad: { label: 'Seguridad', max: 25, color: '#EF4444' },
  etica: { label: 'Ética comercial', max: 15, color: '#10B981' },
  proceso: { label: 'Proceso', max: 10, color: '#06B6D4' },
  bonus: { label: 'Bonus', max: 10, color: '#a78bfa' },
};

const GRADE_COLOR: Record<string, string> = { A: '#10B981', B: '#06B6D4', C: '#F59E0B', D: '#EF4444' };

export function ReportModal() {
  const open = useWorkshopStore((s) => s.modal === 'report');
  const openModal = useWorkshopStore((s) => s.openModal);
  const r = useWorkshopStore((s) => s.lastReport);
  if (!r) return null;
  const gc = GRADE_COLOR[r.grade];
  const circ = 2 * Math.PI * 52;
  return (
    <Modal open={open} onClose={() => openModal(null)} title={`Informe de entrega — ${r.scenarioTitle}`} icon={<ClipboardCheck size={16} className="text-emerald-400" />} wide>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr_320px]">
        {/* Nota */}
        <div className="flex flex-col items-center gap-3">
          <svg viewBox="0 0 130 130" className="w-44">
            <circle cx={65} cy={65} r={52} stroke="#1e293b" strokeWidth={10} fill="none" />
            <motion.circle
              cx={65}
              cy={65}
              r={52}
              stroke={gc}
              strokeWidth={10}
              fill="none"
              strokeLinecap="round"
              transform="rotate(-90 65 65)"
              strokeDasharray={circ}
              initial={{ strokeDashoffset: circ }}
              animate={{ strokeDashoffset: circ * (1 - r.score / 100) }}
              transition={{ duration: 1.4, ease: 'easeOut' }}
            />
            <text x={65} y={62} textAnchor="middle" fontSize={34} fontWeight={800} fill={gc} fontFamily="var(--font-mono)">
              {r.score}
            </text>
            <text x={65} y={84} textAnchor="middle" fontSize={12} fill="#94a3b8">
              Nota {r.grade}
            </text>
          </svg>
          <div className="text-center text-sm font-semibold" style={{ color: gc }}>
            {r.gradeLabel}
          </div>
          <div className="w-full rounded-lg border border-slate-800 bg-slate-900/50 p-2 text-[11px] text-slate-400">
            <div>{r.vehicle}</div>
            <div>Cliente: {r.client}</div>
            <div>Variante: {r.variantLabel}</div>
            <div>Tiempo: {r.minutes.toFixed(1)} min</div>
          </div>
          <div className="w-full">
            {(Object.keys(CAT) as ReportCategory[]).map((k) => {
              const v = r.breakdown[k] ?? 0;
              const c = CAT[k];
              return (
                <div key={k} className="mb-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">{c.label}</span>
                    <span className="font-mono text-slate-200">
                      {Math.round(v)}/{c.max}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <motion.div className="h-full" style={{ background: c.color }} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, (v / c.max) * 100))}%` }} transition={{ duration: 1 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detalle */}
        <div className="flex min-w-0 flex-col gap-3">
          <div className="rounded-lg border border-cyan-700/40 bg-cyan-500/5 p-3">
            <div className="panel-title mb-1 text-cyan-300">Causa raíz real</div>
            <div className="text-[13px] text-slate-200">{r.rootCause}</div>
          </div>
          {r.criticals.length > 0 && (
            <div className="rounded-lg border border-red-600/50 bg-red-500/10 p-3">
              <div className="panel-title mb-1 text-red-300">
                <AlertOctagon size={12} /> Fallas críticas (nota máxima 59)
              </div>
              <ul className="flex flex-col gap-0.5 text-[12px] text-red-200">
                {r.criticals.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-col gap-1">
            {r.items.map((it, i) => (
              <div key={i} className="flex items-center gap-2 rounded-md border border-slate-800/80 bg-slate-900/40 px-2 py-1 text-[12px]">
                {it.status === 'ok' ? (
                  <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
                ) : it.status === 'warn' ? (
                  <TriangleAlert size={14} className="shrink-0 text-amber-400" />
                ) : (
                  <XCircle size={14} className="shrink-0 text-red-400" />
                )}
                <span className="w-20 shrink-0 text-[10px] uppercase tracking-wider text-slate-500">{CAT[it.category].label}</span>
                <span className="flex-1 text-slate-300">{it.label}</span>
                <span className={`font-mono ${it.points > 0 ? 'text-emerald-400' : it.points < 0 ? 'text-red-400' : 'text-slate-500'}`}>
                  {it.points > 0 ? '+' : ''}
                  {it.points}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Factura */}
        <div className="flex flex-col gap-3">
          <div className="glass p-3">
            <div className="panel-title mb-2">
              <Receipt size={12} /> Orden de trabajo / factura
            </div>
            <table className="w-full text-[11px]">
              <tbody>
                {r.invoice.map((l, i) => (
                  <tr key={i} className="border-t border-slate-800/60">
                    <td className="py-0.5 pr-1 text-slate-300">
                      {l.label}
                      {l.qty > 1 && <span className="text-slate-500"> ×{l.qty}</span>}
                    </td>
                    <td className="py-0.5 text-right font-mono text-slate-200">{clp(l.total)}</td>
                  </tr>
                ))}
                <tr className="border-t border-slate-600">
                  <td className="pt-1 font-semibold text-slate-200">Total</td>
                  <td className="pt-1 text-right font-mono font-bold text-orange-300">{clp(r.invoiceTotal)}</td>
                </tr>
              </tbody>
            </table>
            <div className="mt-1 text-[10px] text-slate-500">Presupuesto autorizado: {clp(r.budget)}</div>
          </div>
          <div className="glass flex flex-col gap-1 p-3 text-[12px]">
            <Row k="Pagado por el cliente" v={clp(r.paid)} c="text-emerald-300" />
            <Row k="Devolución repuestos (70 %)" v={clp(r.refund)} c="text-cyan-300" />
            <Row k="Costo repuestos" v={`−${clp(r.partsCost)}`} c="text-red-300" />
            <div className="my-1 border-t border-slate-700" />
            <Row k="Utilidad del trabajo" v={clp(r.profit)} c={r.profit >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'} />
            <Row k="Reputación" v={`${r.reputationBefore.toFixed(2)} → ${r.reputationAfter.toFixed(2)} ★`} c={r.reputationAfter >= r.reputationBefore ? 'text-amber-300' : 'text-red-300'} />
          </div>
          <button className="btn-primary justify-center py-2" onClick={() => openModal('newJob')}>
            Recibir siguiente vehículo
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Row({ k, v, c }: { k: string; v: string; c: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-slate-400">{k}</span>
      <span className={`font-mono ${c}`}>{v}</span>
    </div>
  );
}
