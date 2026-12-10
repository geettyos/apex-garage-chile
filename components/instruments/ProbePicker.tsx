'use client';

import { Cable, X } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';

const MODE_LABEL: Record<string, string> = { SCOPE: 'OSC', OHM: 'Ω', CONT: '·))', VDC: 'V⎓' };

/** Selector de punto de prueba: aparece al tocar una pieza con multímetro u osciloscopio. */
export function ProbePicker({ instrument }: { instrument: 'multimeter' | 'scope' }) {
  const menu = useWorkshopStore((s) => s.probeMenu);
  const part = useWorkshopStore((s) => (s.probeMenu && s.job ? s.job.parts[s.probeMenu.partId] : null));
  const attach = useWorkshopStore((s) => s.attachProbe);
  const close = useWorkshopStore((s) => s.closeProbeMenu);
  const channel = useWorkshopStore((s) => s.scopeChannel);
  if (!menu || !part || menu.instrument !== instrument) return null;
  const tps = (part.testPoints ?? []).filter((tp) => (instrument === 'scope' ? tp.mode === 'SCOPE' : tp.mode !== 'SCOPE'));
  return (
    <div className="mb-3 rounded-xl border border-sky-500/60 bg-sky-500/10 p-2">
      <div className="mb-2 flex items-start gap-2">
        <Cable size={18} className="mt-0.5 shrink-0 text-sky-300" />
        <div className="min-w-0 flex-1 text-sm text-sky-100">
          <div className="font-semibold">¿Dónde pones las puntas?</div>
          <div className="text-slate-300">
            {part.label}
            {instrument === 'scope' && <span className="text-orange-300"> · canal {channel}</span>}
          </div>
        </div>
        <button onClick={close} className="rounded-lg p-1 text-slate-400 hover:text-white" aria-label="Cerrar selector">
          <X size={18} />
        </button>
      </div>
      <div className="flex flex-col gap-1.5">
        {tps.map((tp) => (
          <button key={tp.id} onClick={() => attach(tp.id)} className="flex items-start gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-2 py-2 text-left text-sm text-slate-100 hover:border-sky-400">
            <span className="shrink-0 rounded-md bg-slate-800 px-1.5 font-mono text-sm text-sky-300">{MODE_LABEL[tp.mode]}</span>
            <span className="min-w-0 break-words">{tp.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
