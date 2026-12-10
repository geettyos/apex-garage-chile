'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

export function Modal({ open, onClose, title, icon, children, wide, footer }: { open: boolean; onClose: () => void; title: string; icon?: ReactNode; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/65 backdrop-blur-sm md:items-center md:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`hud flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-b-none bg-[#0f172a]/95 md:rounded-2xl ${wide ? 'md:max-w-6xl' : 'md:max-w-3xl'}`}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-700/60 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2 text-base font-semibold text-slate-100">
                {icon}
                <span className="min-w-0">{title}</span>
              </div>
              <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white" onClick={onClose} aria-label="Cerrar">
                <X size={20} />
              </button>
            </div>
            <div className="scroll-thin min-h-0 flex-1 overflow-auto p-3 md:p-4">{children}</div>
            {footer && <div className="border-t border-slate-700/60 p-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
