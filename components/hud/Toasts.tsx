'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { useUiStore } from '@/store/useUiStore';
import { useIsMobile } from '@/components/ui/useIsMobile';

const LEVEL: Record<string, string> = {
  info: 'border-slate-600/70 text-slate-100',
  ok: 'border-emerald-600/60 text-emerald-100',
  warn: 'border-amber-500/70 text-amber-100',
  crit: 'border-red-500/80 text-red-100',
  data: 'border-sky-600/60 text-sky-100',
};
const DOT: Record<string, string> = { info: '#94a3b8', ok: '#22C55E', warn: '#FACC15', crit: '#EF4444', data: '#0EA5E9' };

/** Avisos del taller: los 3 más recientes se muestran unos segundos; el historial completo se abre aparte. */
export function Toasts() {
  const log = useWorkshopStore((s) => s.log);
  const open = useUiStore((s) => s.logOpen);
  const setOpen = useUiStore((s) => s.setLogOpen);
  const mobile = useIsMobile();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const recent = log.filter((l) => now - l.t < (l.level === 'warn' || l.level === 'crit' ? 7000 : mobile ? 3500 : 5000)).slice(0, mobile ? 1 : 3);

  return (
    <div className="pointer-events-none absolute left-1/2 top-14 z-[45] flex w-[min(480px,calc(100%-16px))] -translate-x-1/2 flex-col-reverse gap-1.5 md:bottom-3 md:top-auto">
      {open && (
        <div className="hud pointer-events-auto flex max-h-[42dvh] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-700/60 px-3 py-2">
            <span className="hud-title">Registro del taller</span>
            <button className="rounded-lg p-1 text-slate-400 hover:text-white" onClick={() => setOpen(false)} aria-label="Cerrar registro">
              <X size={18} />
            </button>
          </div>
          <ul className="scroll-thin flex flex-col gap-1 overflow-y-auto p-2 text-sm">
            {log.map((l) => (
              <li key={l.id} className="flex gap-2 leading-snug">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: DOT[l.level] }} />
                <span className="min-w-0 break-words text-slate-200">{l.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <AnimatePresence initial={false}>
        {!open &&
          recent
            .slice()
            .reverse()
            .map((l) => (
              <motion.div key={l.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className={`hud rounded-xl border px-3 py-2 text-sm leading-snug shadow-lg ${LEVEL[l.level]}`}>
                {l.text}
              </motion.div>
            ))}
      </AnimatePresence>
    </div>
  );
}
