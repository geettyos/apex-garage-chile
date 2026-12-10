'use client';

import { Activity } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { mmss } from '@/lib/format';

const COLOR = {
  info: 'text-slate-300',
  ok: 'text-emerald-300',
  warn: 'text-amber-300',
  crit: 'text-red-400',
  data: 'text-cyan-200',
};
const DOT = { info: 'bg-slate-500', ok: 'bg-emerald-500', warn: 'bg-amber-400', crit: 'bg-red-500', data: 'bg-cyan-400' };

export function EventLog() {
  const log = useWorkshopStore((s) => s.log);
  const startedAt = useWorkshopStore((s) => s.job?.startedAt);
  return (
    <div className="glass flex min-h-0 flex-col p-3">
      <div className="panel-title mb-1.5">
        <Activity size={12} /> Telemetría del taller
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-auto pr-1">
        {log.length === 0 && <div className="text-[11px] text-slate-600">Sin eventos.</div>}
        <ul className="flex flex-col gap-0.5">
          {log.map((l) => (
            <li key={l.id} className="flex gap-2 text-[11px] leading-snug">
              <span className="shrink-0 font-mono text-[10px] text-slate-600">{startedAt ? mmss(l.t - startedAt) : '--:--'}</span>
              <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${DOT[l.level]}`} />
              <span className={COLOR[l.level]}>{l.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
