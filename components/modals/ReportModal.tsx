'use client';

import { motion } from 'framer-motion';
import { AlertOctagon, ArrowRight, CheckCircle2, ClipboardCheck, Receipt, Search, Trash2, XCircle } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { Modal } from '@/components/ui/Modal';
import type { ReportCategory } from '@/types/simulator';
import { clp } from '@/lib/format';

const CAT_LABEL: Record<ReportCategory, string> = { reparacion: 'Reparación', seguridad: 'Seguridad', etica: 'Ética y cobro', proceso: 'Proceso', bonus: 'Bonus' };
const gradeColor = (g: number) => (g >= 6 ? '#22C55E' : g >= 5 ? '#0EA5E9' : g >= 4 ? '#FACC15' : '#EF4444');

export function ReportModal() {
  const open = useWorkshopStore((s) => s.modal === 'report');
  const openModal = useWorkshopStore((s) => s.openModal);
  const newJob = useWorkshopStore((s) => s.newJob);
  const r = useWorkshopStore((s) => s.lastReport);
  if (!r) return null;
  const gc = gradeColor(r.grade);
  const circ = 2 * Math.PI * 52;
  const gradeStr = r.grade.toFixed(1).replace('.', ',');

  return (
    <Modal
      open={open}
      onClose={() => openModal(null)}
      title={`Informe de entrega · ${r.caseCode}`}
      icon={<ClipboardCheck size={18} className="text-emerald-400" />}
      wide
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button className="btn" onClick={() => openModal(null)}>
            Cerrar
          </button>
          <button className="btn-copper" onClick={() => newJob()}>
            Siguiente cliente <ArrowRight size={18} />
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[240px_1fr_330px]">
        <div className="flex flex-col items-center gap-3">
          <svg viewBox="0 0 130 130" className="w-44">
            <circle cx={65} cy={65} r={52} stroke="#1e293b" strokeWidth={10} fill="none" />
            <motion.circle cx={65} cy={65} r={52} stroke={gc} strokeWidth={10} fill="none" strokeLinecap="round" transform="rotate(-90 65 65)" strokeDasharray={circ} initial={{ strokeDashoffset: circ }} animate={{ strokeDashoffset: circ * (1 - (r.grade - 1) / 6) }} transition={{ duration: 1.3, ease: 'easeOut' }} />
            <text x={65} y={70} textAnchor="middle" fontSize={36} fontWeight={800} fill={gc} fontFamily="var(--font-mono)">
              {gradeStr}
            </text>
            <text x={65} y={92} textAnchor="middle" fontSize={14} fill="#94a3b8">
              {r.score} pts
            </text>
          </svg>
          <div className="text-center text-base font-semibold" style={{ color: gc }}>
            {r.gradeLabel}
          </div>
          <div className="w-full rounded-xl border border-slate-700/60 bg-slate-900/50 p-3 text-sm text-slate-300">
            <div className="font-semibold text-slate-100">{r.caseTitle}</div>
            <div>{r.vehicle}</div>
            <div>{r.client}</div>
            <div className="font-mono text-slate-400">{r.minutes} min de trabajo</div>
            <div className="mt-1 font-mono">
              Reputación {r.reputationBefore.toFixed(1)} → <span style={{ color: r.reputationAfter >= r.reputationBefore ? '#22C55E' : '#EF4444' }}>{r.reputationAfter.toFixed(1)}</span>
            </div>
          </div>
          <div className="grid w-full grid-cols-1 gap-1">
            {(Object.keys(r.breakdown) as ReportCategory[]).map((k) => (
              <div key={k} className="flex justify-between text-sm">
                <span className="text-slate-400">{CAT_LABEL[k]}</span>
                <span className={`font-mono ${r.breakdown[k] < 0 ? 'text-red-300' : 'text-slate-100'}`}>{r.breakdown[k]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {r.criticals.length > 0 && (
            <div className="rounded-xl border border-red-500/60 bg-red-500/10 p-3">
              <div className="mb-1 flex items-center gap-2 font-semibold text-red-200">
                <AlertOctagon size={18} /> Fallas críticas (nota máxima 3,9)
              </div>
              <ul className="flex flex-col gap-1 text-sm text-red-100">
                {r.criticals.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
          )}
          <section>
            <div className="hud-title mb-2">
              <Search size={16} /> ¿Diagnóstico acertado?
            </div>
            <div className="flex flex-col gap-2">
              {r.diagnosis.map((d) => (
                <div key={d.title} className={`rounded-xl border p-3 text-sm ${d.fixed ? 'border-emerald-600/50 bg-emerald-500/5' : d.found ? 'border-amber-500/50 bg-amber-500/5' : 'border-red-500/50 bg-red-500/5'}`}>
                  <div className="flex items-start gap-2">
                    {d.fixed ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" /> : <XCircle size={18} className={`mt-0.5 shrink-0 ${d.found ? 'text-amber-400' : 'text-red-400'}`} />}
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-100">
                        {d.title} <span className="font-normal text-slate-400">· {d.system}</span>
                      </div>
                      <div className="text-slate-300">Causa raíz: {d.rootCause}</div>
                      <div className={d.fixed ? 'text-emerald-300' : d.found ? 'text-amber-300' : 'text-red-300'}>{d.fixed ? 'Diagnosticada y reparada.' : d.found ? 'Encontraste evidencia, pero no quedó reparada.' : 'No se encontró: el cliente vuelve con la misma falla.'}</div>
                      {d.evidence.length > 0 && <div className="mt-1 font-mono text-slate-400">Evidencia: {d.evidence.join(' · ')}</div>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section>
            <div className="hud-title mb-2">Protocolos del taller</div>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {r.protocols.map((p) => (
                <div key={p.label} className="flex items-start gap-2 text-sm">
                  {p.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" /> : <XCircle size={16} className="mt-0.5 shrink-0 text-red-400" />}
                  <span className={p.ok ? 'text-slate-200' : 'text-red-200'}>{p.label}</span>
                </div>
              ))}
            </div>
          </section>
          <section>
            <div className="hud-title mb-2">Detalle de la evaluación</div>
            <ul className="flex flex-col gap-1 text-sm">
              {r.items.map((it, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className={it.status === 'ok' ? 'text-slate-200' : it.status === 'warn' ? 'text-amber-200' : 'text-red-200'}>{it.label}</span>
                  <span className={`shrink-0 font-mono ${it.points < 0 ? 'text-red-300' : 'text-emerald-300'}`}>
                    {it.points > 0 ? '+' : ''}
                    {it.points}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-slate-700/60 bg-slate-900/50 p-3">
            <div className="hud-title mb-2">
              <Receipt size={16} /> Factura al cliente
            </div>
            <table className="w-full text-sm">
              <tbody>
                {r.invoice.map((l, i) => (
                  <tr key={i} className="border-t border-slate-800/70 align-top">
                    <td className="py-1 pr-2 text-slate-300">
                      {l.label}
                      {l.qty > 1 && <span className="text-slate-500"> ×{l.qty}</span>}
                    </td>
                    <td className="py-1 text-right font-mono text-slate-100">{clp(l.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-2 flex justify-between border-t border-slate-600 pt-2 font-semibold">
              <span>Total</span>
              <span className="font-mono">{clp(r.invoiceTotal)}</span>
            </div>
            <div className="mt-1 flex justify-between text-sm text-slate-400">
              <span>Presupuesto del cliente</span>
              <span className="font-mono">{clp(r.budget)}</span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-700/60 bg-slate-900/50 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-400">Cobrado</span>
              <span className="font-mono">{clp(r.paid)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Devolución de repuestos</span>
              <span className="font-mono">{clp(r.refund)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Costo de repuestos</span>
              <span className="font-mono text-red-300">−{clp(r.partsCost)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-600 pt-2 text-base font-bold">
              <span>Ganancia</span>
              <span className={`font-mono ${r.profit >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>{clp(r.profit)}</span>
            </div>
          </div>
          <div className="rounded-xl border border-amber-600/40 bg-amber-500/5 p-3 text-sm">
            <div className="hud-title mb-2 text-amber-300">
              <Trash2 size={16} /> Gasto innecesario
            </div>
            {r.wasted.length === 0 ? (
              <div className="text-emerald-300">Sin piezas cambiadas de más. Bien hecho.</div>
            ) : (
              <>
                {r.wasted.map((w) => (
                  <div key={w.label} className="flex justify-between gap-2">
                    <span className="text-amber-100">{w.label}</span>
                    <span className="shrink-0 font-mono text-amber-200">{clp(w.cost)}</span>
                  </div>
                ))}
                <div className="mt-1 flex justify-between border-t border-amber-700/40 pt-1 font-semibold text-amber-100">
                  <span>Total</span>
                  <span className="font-mono">{clp(r.wastedTotal)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
