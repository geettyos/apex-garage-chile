'use client';

import { motion, useDragControls } from 'framer-motion';
import { GripHorizontal, X } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import { useUiStore, type SheetId } from '@/store/useUiStore';

/**
 * Ventana flotante arrastrable (escritorio). En teléfono el contenido se
 * muestra en la hoja inferior (ver InstrumentLayer), no aquí.
 */
export function FloatingWindow({
  id,
  title,
  icon,
  accent = '#0EA5E9',
  x,
  y,
  width,
  bounds,
  onClose,
  children,
}: {
  id: SheetId;
  title: string;
  icon?: ReactNode;
  accent?: string;
  x: number;
  y: number;
  width: number;
  bounds: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  children: ReactNode;
}) {
  const controls = useDragControls();
  const order = useUiStore((s) => s.order);
  const focus = useUiStore((s) => s.focus);
  const z = 30 + Math.max(0, order.indexOf(id));
  return (
    <motion.div
      drag
      dragControls={controls}
      dragListener={false}
      dragMomentum={false}
      dragConstraints={bounds}
      dragElastic={0.04}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      onPointerDown={() => focus(id)}
      className="hud absolute flex max-h-[calc(100%-16px)] flex-col overflow-hidden"
      style={{ left: x, top: y, width, zIndex: z, borderColor: `${accent}66` }}
    >
      <div
        className="flex cursor-grab touch-none select-none items-center gap-2 border-b border-slate-700/60 px-3 py-2 active:cursor-grabbing"
        style={{ background: `linear-gradient(90deg, ${accent}22, transparent)` }}
        onPointerDown={(e) => controls.start(e)}
      >
        <GripHorizontal size={16} className="text-slate-500" />
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-100" style={{ color: accent }}>
          {icon}
          {title}
        </span>
        <button className="ml-auto rounded-lg p-1 text-slate-400 hover:bg-slate-700/60 hover:text-white" onClick={onClose} aria-label={`Cerrar ${title}`}>
          <X size={18} />
        </button>
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-auto p-3">{children}</div>
    </motion.div>
  );
}
