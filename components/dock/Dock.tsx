'use client';

import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { ARCHS, TOOLS, TOOL_MAP } from '@/data/vehicles';
import { TOOL_SIZES, type ToolId } from '@/types/simulator';
import { ToolIcon } from '@/components/ui/ToolIcon';

/** Etiquetas del dock con cortes de sílaba suaves (nunca se truncan). */
const DOCK_LABEL: Partial<Record<ToolId, string>> = {
  ratchet: 'Chi­charra',
  wrench: 'Punta corona',
  torque: 'Torquí­metro',
  vernier: 'Pie de metro',
  bleedKit: 'Kit de purga',
  dot4: 'Bidón DOT 4',
  oil: 'Aceite',
  cleaner: 'Limpia­contactos',
  tape: 'Huincha',
  multimeter: 'Multí­metro',
  scope: 'Oscilos­copio',
  compression: 'Compresí­metro',
  fuelGauge: 'Manó­metro',
};

const GROUPS: { id: 'mecanica' | 'diagnostico'; label: string; color: string }[] = [
  { id: 'mecanica', label: 'Mecánica e insumos', color: '#FF5A1F' },
  { id: 'diagnostico', label: 'Diagnóstico electrónico', color: '#0EA5E9' },
];

function ToolContext({ hover, compact }: { hover: ToolId | null; compact?: boolean }) {
  const tool = useWorkshopStore((s) => s.selectedTool);
  const size = useWorkshopStore((s) => s.toolSize);
  const setSize = useWorkshopStore((s) => s.setToolSize);
  const torque = useWorkshopStore((s) => s.torqueSetting);
  const setTorque = useWorkshopStore((s) => s.setTorque);
  const job = useWorkshopStore((s) => s.job);
  const shown = hover ?? tool;
  const t = TOOL_MAP[shown];
  const sel = TOOL_MAP[tool];
  return (
    <div className={`hud flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 ${compact ? '' : 'min-h-[62px]'}`}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className={hover ? 'text-sky-300' : 'text-[#FF5A1F]'}>
          <ToolIcon id={shown} size={compact ? 20 : 26} />
        </span>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white">{t.name}</div>
          {!compact && <div className="text-sm leading-snug text-slate-400">{t.description}</div>}
        </div>
      </div>
      {!hover && sel.sized && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm text-slate-400">{tool === 'ratchet' ? 'Dado' : 'Llave'}</span>
          {TOOL_SIZES.map((mm) => (
            <button key={mm} onClick={() => setSize(mm)} className={`min-h-[36px] min-w-[40px] rounded-lg border font-mono text-sm ${size === mm ? 'border-[#FF5A1F] bg-[#FF5A1F]/25 text-orange-100' : 'border-slate-600 bg-slate-900/70 text-slate-300 hover:border-slate-400'}`}>
              {mm}
            </button>
          ))}
          <span className="font-mono text-sm text-slate-400">mm</span>
        </div>
      )}
      {!hover && tool === 'torque' && (
        <div className="flex items-center gap-2">
          <button className="btn h-10 w-10 p-0" onClick={() => setTorque(torque - 5)} aria-label="Bajar torque">
            <Minus size={16} />
          </button>
          <div className="lcd min-w-[96px] px-3 py-1.5 text-center text-lg text-[#FACC15]">{torque} Nm</div>
          <button className="btn h-10 w-10 p-0" onClick={() => setTorque(torque + 5)} aria-label="Subir torque">
            <Plus size={16} />
          </button>
          <input type="range" min={5} max={260} step={1} value={torque} onChange={(e) => setTorque(Number(e.target.value))} className="w-32 accent-[#FF5A1F] max-sm:hidden" aria-label="Torque en Nm" />
          {job && (
            <button className="btn" onClick={() => setTorque(ARCHS[job.archId].spec.lugTorque)}>
              Ruedas {ARCHS[job.archId].spec.lugTorque} Nm
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function Dock({ mobile }: { mobile: boolean }) {
  const tool = useWorkshopStore((s) => s.selectedTool);
  const select = useWorkshopStore((s) => s.selectTool);
  const [hover, setHover] = useState<ToolId | null>(null);
  return (
    <div className={`relative shrink-0 ${mobile ? 'px-2 pb-2' : 'px-3 pb-3'}`}>
      <div className={mobile ? 'mb-1.5' : 'mb-2 min-h-[62px]'}>
        <ToolContext hover={mobile ? null : hover} compact={mobile} />
      </div>
      <div className="hud no-scrollbar flex items-stretch gap-3 overflow-x-auto px-2 py-2" onPointerLeave={() => setHover(null)}>
        {GROUPS.map((g, gi) => (
          <div key={g.id} className={`flex shrink-0 flex-col gap-1 ${gi ? 'border-l border-slate-700/70 pl-3' : ''}`}>
            <div className={`px-1 text-sm font-semibold uppercase tracking-wider ${mobile ? 'hidden' : ''}`} style={{ color: g.color }}>
              {g.label}
            </div>
            <div className="flex gap-1.5">
              {TOOLS.filter((t) => t.category === g.id).map((t) => {
                const active = tool === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => select(t.id)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(t.id)}
                    aria-pressed={active}
                    aria-label={t.name}
                    className={`flex shrink-0 flex-col items-center gap-1 rounded-xl border px-1 transition ${mobile ? 'w-[74px] py-1' : 'w-[78px] py-1.5'} ${
                      active ? 'border-[#FF5A1F] bg-gradient-to-b from-[#FF5A1F]/30 to-[#FF5A1F]/5 text-white shadow-[0_0_18px_-6px_#FF5A1F]' : 'border-slate-700/60 bg-slate-900/50 text-slate-300 hover:border-sky-500/60 hover:text-white'
                    }`}
                  >
                    <span style={{ color: active ? '#FF5A1F' : g.color }}>
                      <ToolIcon id={t.id} size={26} />
                    </span>
                    <span className="w-full break-words text-center text-sm leading-tight" style={{ hyphens: 'manual' }}>
                      {DOCK_LABEL[t.id] ?? t.short}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
