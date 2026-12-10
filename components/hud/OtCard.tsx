'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ChevronDown, ChevronUp, ClipboardList, Flag, RefreshCw, TriangleAlert, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { useUiStore } from '@/store/useUiStore';
import { ARCHS } from '@/data/vehicles';
import { clp, mmss } from '@/lib/format';

const KIND_ICON: Record<string, string> = { inspeccion: '👁', medicion: '📏', dtc: '🖥', electrico: '⚡', prueba: '🚗', reparacion: '🔧', alerta: '⚠' };

function Timer({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="font-mono text-sm text-slate-300">{mmss(now - since)}</span>;
}

export function OtCard({ mobile }: { mobile: boolean }) {
  const job = useWorkshopStore((s) => s.job);
  const openModal = useWorkshopStore((s) => s.openModal);
  const deliver = useWorkshopStore((s) => s.deliverVehicle);
  const open = useUiStore((s) => s.otOpen);
  const setOpen = useUiStore((s) => s.setOtOpen);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (mobile) setOpen(false);
  }, [mobile, setOpen]);
  if (!job) return null;
  const A = ARCHS[job.archId];
  const cs = job.case;
  const v = job.vehicle;

  return (
    <div className={`pointer-events-auto absolute left-2 top-2 z-20 flex max-h-[calc(100%-16px)] flex-col md:left-3 md:top-3 md:max-h-[calc(100%-24px)] ${open ? (mobile ? 'right-2' : 'w-[350px]') : ''}`}>
      <div className="hud flex min-h-0 flex-col overflow-hidden">
        <button className="flex w-full shrink-0 items-center gap-2 px-3 py-2 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
          <ClipboardList size={18} className="shrink-0 text-[#FF5A1F]" />
          <span className="shrink-0 whitespace-nowrap font-mono text-sm font-bold text-[#FF5A1F]">{cs.code}</span>
          <span className={`min-w-0 text-sm font-semibold text-white ${open ? '' : 'max-md:hidden'}`}>{open ? cs.title : v.plate}</span>
          <span className="ml-auto flex shrink-0 items-center gap-2 pl-2">
            <Timer since={job.startedAt} />
            {open ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
          </span>
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="flex min-h-0 flex-col overflow-hidden">
              <div className="scroll-thin flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto border-t border-slate-700/60 px-3 pb-3 pt-2 text-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-sky-800 font-bold text-white">{job.client.initials}</div>
                  <div className="min-w-0">
                    <div className="font-semibold text-white">{job.client.name}</div>
                    <div className="text-slate-400">
                      {job.client.occupation} · {job.client.comuna}
                    </div>
                    <div className={`mt-0.5 ${job.client.urgency === 'alta' ? 'text-red-300' : job.client.urgency === 'media' ? 'text-amber-300' : 'text-slate-400'}`}>
                      Urgencia {job.client.urgency}: {job.client.urgencyNote}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-700/60 bg-slate-950/40 p-2">
                  <span className="h-9 w-9 shrink-0 rounded-lg border border-slate-500" style={{ background: v.colorHex }} title={v.color} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-100">
                      {v.model} · {v.year}
                    </div>
                    <div className="text-slate-400">
                      {v.color} · {v.km.toLocaleString('es-CL')} km · {A.fuel === 'diesel' ? 'Diésel' : 'Bencina'}
                    </div>
                  </div>
                  <div className="shrink-0 rounded-md border-2 border-slate-800 bg-white px-1.5 font-mono text-sm font-bold tracking-wider text-slate-900">{v.plate}</div>
                </div>

                <blockquote className="border-l-2 border-[#FF5A1F] pl-3 italic leading-relaxed text-slate-200">
                  <User size={14} className="mr-1 inline text-slate-400" />
                  “{job.story}”
                </blockquote>

                <div className="flex flex-wrap gap-1.5">
                  {job.symptoms.map((s) => (
                    <span key={s} className="rounded-lg border border-amber-600/40 bg-amber-500/10 px-2 py-0.5 text-amber-100">
                      {s}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-400">
                  <span>
                    Presupuesto: <span className="font-mono text-slate-100">{clp(job.client.budget)}</span>
                  </span>
                  <span>
                    Tiempo ref.: <span className="font-mono text-slate-100">{cs.targetMinutes} min</span>
                  </span>
                  <span>
                    Dificultad: <span className="text-[#FACC15]">{'●'.repeat(cs.difficulty)}{'○'.repeat(3 - cs.difficulty)}</span>
                  </span>
                </div>
                {job.history.length > 0 && (
                  <div className="text-slate-400">
                    <span className="text-slate-300">Historial: </span>
                    {job.history.join(' · ')}
                  </div>
                )}

                <div>
                  <div className="hud-title mb-1.5 text-sky-300">Bitácora de mediciones</div>
                  {job.findings.length === 0 ? (
                    <p className="text-slate-500">Aún sin registros. Inspecciones, mediciones (V, Ω, mm, PSI) y pruebas se anotan solas aquí.</p>
                  ) : (
                    <ul className="flex flex-col gap-1.5">
                      {job.findings.map((f) => (
                        <li key={f.id} className={`flex gap-2 rounded-lg border px-2 py-1.5 leading-snug ${f.ok === false ? 'border-amber-600/40 bg-amber-500/5 text-amber-100' : f.ok ? 'border-emerald-700/40 bg-emerald-500/5 text-emerald-100' : 'border-slate-700/60 text-slate-200'}`}>
                          <span className="shrink-0">{KIND_ICON[f.kind] ?? '•'}</span>
                          <span className="min-w-0 break-words font-mono">{f.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2 border-t border-slate-700/60 p-2">
                <button className="btn flex-1" onClick={() => openModal('newJob')}>
                  <RefreshCw size={16} /> Nuevo Cliente / Otro Auto
                </button>
                {!confirm ? (
                  <button className="btn-copper flex-1" onClick={() => setConfirm(true)}>
                    <Flag size={16} /> Entregar vehículo
                  </button>
                ) : (
                  <div className="flex w-full flex-col gap-2 rounded-xl border border-orange-500/50 bg-orange-500/10 p-2">
                    <div className="flex gap-2 text-orange-100">
                      <TriangleAlert size={18} className="shrink-0" />
                      <span>¿Entregar ahora? Se evaluará la reparación, la seguridad y el cobro. Asegúrate de haber hecho la prueba de ruta.</span>
                    </div>
                    <div className="flex gap-2">
                      <button className="btn flex-1" onClick={() => setConfirm(false)}>
                        Seguir trabajando
                      </button>
                      <button
                        className="btn-copper flex-1"
                        onClick={() => {
                          setConfirm(false);
                          deliver();
                        }}
                      >
                        <CheckCircle2 size={16} /> Confirmar entrega
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
