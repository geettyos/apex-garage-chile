'use client';

import { AnimatePresence } from 'framer-motion';
import { Activity, Gauge, ScanLine, Wrench, X } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import { useEffect } from 'react';
import { useWorkshopStore, type PanelId } from '@/store/useWorkshopStore';
import { useUiStore, type SheetId } from '@/store/useUiStore';
import { FloatingWindow } from '@/components/ui/FloatingWindow';
import { Multimeter } from '@/components/instruments/Multimeter';
import { Oscilloscope } from '@/components/instruments/Oscilloscope';
import { Scanner } from '@/components/instruments/Scanner';
import { GaugePanel } from '@/components/instruments/GaugePanel';
import { PartPanelBody } from '@/components/hud/PartPanel';

export const PANEL_META: Record<PanelId, { title: string; icon: ReactNode; accent: string; width: number }> = {
  multimeter: { title: 'Multímetro digital', icon: <Activity size={16} />, accent: '#FACC15', width: 380 },
  scope: { title: 'Osciloscopio 2 canales', icon: <Activity size={16} />, accent: '#22C55E', width: 560 },
  scanner: { title: 'Escáner OBD2 Pro', icon: <ScanLine size={16} />, accent: '#0EA5E9', width: 430 },
  gauge: { title: 'Manómetro · compresímetro', icon: <Gauge size={16} />, accent: '#FF5A1F', width: 360 },
};

const BODY: Record<PanelId, () => ReactNode> = {
  multimeter: () => <Multimeter />,
  scope: () => <Oscilloscope />,
  scanner: () => <Scanner />,
  gauge: () => <GaugePanel />,
};

/** Abre/enfoca la ventana cuando el store la marca abierta. */
function useFocusOnOpen() {
  const panels = useWorkshopStore((s) => s.panels);
  const probeMenu = useWorkshopStore((s) => s.probeMenu);
  const selected = useWorkshopStore((s) => s.selectedPartId);
  const focus = useUiStore((s) => s.focus);
  useEffect(() => {
    (Object.keys(panels) as PanelId[]).forEach((p) => {
      if (panels[p] && !useUiStore.getState().order.includes(p)) focus(p);
    });
  }, [panels, focus]);
  useEffect(() => {
    if (probeMenu) focus(probeMenu.instrument);
  }, [probeMenu, focus]);
  useEffect(() => {
    if (selected) focus('part');
  }, [selected, focus]);
}

/** Ventanas flotantes arrastrables (tablet / escritorio). */
export function DesktopInstruments({ bounds, width }: { bounds: RefObject<HTMLDivElement | null>; width: number }) {
  const panels = useWorkshopStore((s) => s.panels);
  const toggle = useWorkshopStore((s) => s.togglePanel);
  useFocusOnOpen();
  // Entre la tarjeta OT (izquierda) y la ficha de pieza (derecha): multímetro y escáner a la izquierda, osciloscopio y manómetro a su lado.
  const at = (w: number, x: number, y: number) => ({ x: Math.max(12, Math.min(x, width - w - 12)), y });
  const pos: Record<PanelId, { x: number; y: number }> = {
    multimeter: at(PANEL_META.multimeter.width, 376, 12),
    scope: at(PANEL_META.scope.width, 376 + PANEL_META.multimeter.width + 12, 12),
    scanner: at(PANEL_META.scanner.width, 404, 48),
    gauge: at(PANEL_META.gauge.width, 376 + PANEL_META.scanner.width + 40, 48),
  };
  return (
    <AnimatePresence>
      {(Object.keys(panels) as PanelId[])
        .filter((p) => panels[p])
        .map((p) => (
          <FloatingWindow key={p} id={p} title={PANEL_META[p].title} icon={PANEL_META[p].icon} accent={PANEL_META[p].accent} x={pos[p].x} y={pos[p].y} width={Math.min(PANEL_META[p].width, width - 24)} bounds={bounds} onClose={() => toggle(p, false)}>
            {BODY[p]()}
          </FloatingWindow>
        ))}
    </AnimatePresence>
  );
}

/** Hoja inferior (teléfono): pieza seleccionada + instrumentos abiertos, uno a la vez. */
export function MobileSheet() {
  const panels = useWorkshopStore((s) => s.panels);
  const toggle = useWorkshopStore((s) => s.togglePanel);
  const selected = useWorkshopStore((s) => s.selectedPartId);
  const selectPart = useWorkshopStore((s) => s.selectPart);
  const order = useUiStore((s) => s.order);
  const focus = useUiStore((s) => s.focus);
  useFocusOnOpen();
  const available: SheetId[] = [...(selected ? (['part'] as SheetId[]) : []), ...(Object.keys(panels) as PanelId[]).filter((p) => panels[p])];
  if (!available.length) return null;
  const active = [...order].reverse().find((x) => available.includes(x)) ?? available[0];
  const close = (id: SheetId) => (id === 'part' ? selectPart(null) : toggle(id, false));
  return (
    <div className="hud mx-2 mb-1 flex max-h-[34dvh] min-h-0 shrink-0 flex-col overflow-hidden rounded-b-xl">
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-slate-700/60 px-2 py-1.5">
        {available.map((id) => (
          <button key={id} onClick={() => focus(id)} className={`flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm ${active === id ? 'bg-slate-700/80 text-white' : 'text-slate-400'}`}>
            {id === 'part' ? <Wrench size={15} /> : PANEL_META[id].icon}
            {id === 'part' ? 'Pieza' : PANEL_META[id].title.split(' ')[0]}
          </button>
        ))}
        <button className="ml-auto shrink-0 rounded-lg p-2 text-slate-400" onClick={() => close(active)} aria-label="Cerrar hoja">
          <X size={18} />
        </button>
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-auto p-3">{active === 'part' ? <PartPanelBody /> : BODY[active]()}</div>
    </div>
  );
}
