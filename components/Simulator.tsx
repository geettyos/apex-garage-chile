'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Wrench } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { audio } from '@/lib/audio';
import { useIsMobile } from '@/components/ui/useIsMobile';
import { useUiStore } from '@/store/useUiStore';
import { FloatingWindow } from '@/components/ui/FloatingWindow';
import { TopBar } from '@/components/hud/TopBar';
import { OtCard } from '@/components/hud/OtCard';
import { Toasts } from '@/components/hud/Toasts';
import { PartPanelBody } from '@/components/hud/PartPanel';
import { Dock } from '@/components/dock/Dock';
import { DesktopInstruments, MobileSheet } from '@/components/instruments/InstrumentLayer';
import { LiftScene } from '@/components/scenes/LiftScene';
import { WheelScene } from '@/components/scenes/WheelScene';
import { EngineScene } from '@/components/scenes/EngineScene';
import { CabinScene } from '@/components/scenes/CabinScene';
import { RoadTestOverlay } from '@/components/scenes/RoadTestOverlay';
import { ManualModal } from '@/components/modals/ManualModal';
import { PartsStoreModal } from '@/components/modals/PartsStoreModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { NewJobModal } from '@/components/modals/NewJobModal';
import type { StationId } from '@/types/simulator';

const KEYS: Record<string, StationId> = { '1': 'lift', '2': 'wheel', '3': 'engine', '4': 'cabin' };
/** Ancho de los mandos laterales de cada escena (la ficha de pieza se abre a su izquierda). */
const SIDE: Record<StationId, number> = { lift: 190, wheel: 200, engine: 0, cabin: 312 };

export default function Simulator() {
  const hasJob = useWorkshopStore((s) => !!s.job);
  const station = useWorkshopStore((s) => s.station);
  const selected = useWorkshopStore((s) => s.selectedPartId);
  const selectPart = useWorkshopStore((s) => s.selectPart);
  const partLabel = useWorkshopStore((s) => (s.selectedPartId ? s.job?.parts[s.selectedPartId]?.label : undefined));
  const mobile = useIsMobile();
  const otOpen = useUiStore((s) => s.otOpen);
  const viewRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1200);
  const sceneLeft = !mobile && otOpen && width > 900 ? 372 : 0;

  // Siempre hay un auto en el elevador: sin formularios previos.
  useEffect(() => {
    if (!useWorkshopStore.getState().job) useWorkshopStore.getState().newJob();
  }, []);

  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Al cambiar de estación se cierra la ficha de la pieza anterior.
  useEffect(() => {
    useWorkshopStore.getState().selectPart(null);
  }, [station]);

  // Bucle de simulación a 10 Hz
  useEffect(() => {
    let last = performance.now();
    const id = window.setInterval(() => {
      const t = performance.now();
      useWorkshopStore.getState().tick(Math.min(250, t - last));
      last = t;
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  // Audio: se habilita con el primer gesto del usuario
  useEffect(() => {
    audio.setEnabled(useWorkshopStore.getState().soundOn);
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Atajos: 1–4 estaciones, Esc cierra modales / menús
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const st = useWorkshopStore.getState();
      if (e.key === 'Escape') {
        if (st.modal) st.openModal(null);
        else if (st.probeMenu) st.closeProbeMenu();
        else if (st.selectedPartId) st.selectPart(null);
        return;
      }
      if (KEYS[e.key] && st.job) st.setStation(KEYS[e.key]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const partW = Math.min(360, width - 24);

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#0B1120] text-slate-200">
      <TopBar />
      <main ref={viewRef} className="relative min-h-0 flex-1 overflow-hidden">
        {hasJob && (
          <motion.div key={station} className="absolute inset-y-0 right-0 transition-[left] duration-300" style={{ left: sceneLeft }} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
            {station === 'lift' && <LiftScene />}
            {station === 'wheel' && <WheelScene />}
            {station === 'engine' && <EngineScene />}
            {station === 'cabin' && <CabinScene />}
          </motion.div>
        )}
        <OtCard mobile={mobile} />
        <Toasts />
        {!mobile && (
          <>
            <DesktopInstruments bounds={viewRef} width={width} />
            <AnimatePresence>
              {selected && (
                <FloatingWindow key={`part-${station}`} id="part" title={partLabel ?? 'Pieza'} icon={<Wrench size={16} />} accent="#FF5A1F" x={Math.max(12, width - partW - 12 - SIDE[station])} y={12} width={partW} bounds={viewRef} onClose={() => selectPart(null)}>
                  <PartPanelBody />
                </FloatingWindow>
              )}
            </AnimatePresence>
          </>
        )}
      </main>
      {mobile && <MobileSheet />}
      <Dock mobile={mobile} />
      <ManualModal />
      <PartsStoreModal />
      <ReportModal />
      <NewJobModal />
      <RoadTestOverlay />
    </div>
  );
}
