'use client';

import { Minus, Plus } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { TOOLS, TOOL_MAP } from '@/data/vehicles';
import type { ToolId } from '@/types/simulator';
import { ToolIcon } from '@/components/ui/ToolIcon';

const MAIN: ToolId[] = ['hand', 'impact', 'ratchet', 'breaker', 'screwdriver', 'torque', 'vernier', 'bleedKit', 'dot4'];
const WRENCHES: ToolId[] = ['wrench8', 'wrench10', 'wrench12', 'wrench14', 'wrench17'];
const DIAG = TOOLS.filter((t) => t.category === 'diagnostico').map((t) => t.id);

export function Toolbox() {
  const tool = useWorkshopStore((s) => s.selectedTool);
  const select = useWorkshopStore((s) => s.selectTool);
  const torque = useWorkshopStore((s) => s.torqueSetting);
  const setTorque = useWorkshopStore((s) => s.setTorque);
  const selPart = useWorkshopStore((s) => (s.selectedPartId && s.job ? s.job.parts[s.selectedPartId] : null));

  const Btn = ({ id }: { id: ToolId }) => {
    const t = TOOL_MAP[id];
    const active = tool === id;
    return (
      <button
        onClick={() => select(id)}
        title={`${t.name} — ${t.description}`}
        className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border px-1 py-1.5 transition ${
          active ? 'border-orange-500 bg-orange-500/15 text-orange-300 shadow-[0_0_14px_-4px_rgba(249,115,22,0.9)]' : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-cyan-600/60 hover:text-cyan-300'
        }`}
      >
        <ToolIcon id={id} size={20} />
        <span className="w-full truncate text-center text-[9px] leading-none">{t.short}</span>
      </button>
    );
  };

  return (
    <div className="glass p-2">
      <div className="panel-title mb-1.5 px-0.5">Herramientas manuales</div>
      <div className="grid grid-cols-5 gap-1">
        {MAIN.map((id) => (
          <Btn key={id} id={id} />
        ))}
        <div className="col-span-1" />
      </div>
      <div className="mt-1.5 flex items-center gap-1">
        <span className="w-14 shrink-0 text-[9px] uppercase leading-tight tracking-wider text-slate-500">Punta corona</span>
        {WRENCHES.map((id) => (
          <button
            key={id}
            onClick={() => select(id)}
            className={`flex-1 rounded-md border py-1 font-mono text-[11px] transition ${tool === id ? 'border-orange-500 bg-orange-500/15 text-orange-300' : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-cyan-600/60'}`}
          >
            {TOOL_MAP[id].sizeMm}
          </button>
        ))}
      </div>
      {tool === 'torque' && (
        <div className="mt-2 rounded-lg border border-orange-500/40 bg-orange-500/5 p-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-orange-300">Torquímetro</span>
            {selPart?.fastener?.torqueRequired && (
              <button className="font-mono text-[10px] text-cyan-300 underline-offset-2 hover:underline" onClick={() => setTorque(selPart.fastener!.torqueNm)} title="Usar valor del manual">
                Manual: {selPart.fastener.torqueNm} Nm
              </button>
            )}
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            <button className="btn px-1.5" onClick={() => setTorque(torque - 5)}>
              <Minus size={12} />
            </button>
            <input
              type="number"
              className="lcd w-full px-2 py-1 text-center text-lg text-orange-300 outline-none"
              value={torque}
              onChange={(e) => setTorque(Number(e.target.value) || 0)}
            />
            <span className="font-mono text-xs text-slate-400">Nm</span>
            <button className="btn px-1.5" onClick={() => setTorque(torque + 5)}>
              <Plus size={12} />
            </button>
          </div>
          <input type="range" min={5} max={340} step={1} value={torque} onChange={(e) => setTorque(Number(e.target.value))} className="mt-1 w-full accent-orange-500" />
        </div>
      )}
      <div className="panel-title mb-1.5 mt-2 px-0.5">Instrumentos de diagnóstico</div>
      <div className="grid grid-cols-5 gap-1">
        {DIAG.map((id) => (
          <Btn key={id} id={id} />
        ))}
      </div>
    </div>
  );
}
