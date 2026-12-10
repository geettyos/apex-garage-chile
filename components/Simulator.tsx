'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { audio } from '@/lib/audio';
import { TopHud } from '@/components/hud/TopHud';
import { StationNav } from '@/components/nav/StationNav';
import { ReceptionStation } from '@/components/stations/ReceptionStation';
import { CabinStation } from '@/components/stations/CabinStation';
import { EngineStation } from '@/components/stations/EngineStation';
import { LiftStation } from '@/components/stations/LiftStation';
import { JobBoard } from '@/components/stations/JobBoard';
import { RoadTestOverlay } from '@/components/stations/RoadTestOverlay';
import { Toolbox } from '@/components/tools/Toolbox';
import { InstrumentPanel } from '@/components/tools/InstrumentPanel';
import { PartInspector } from '@/components/panels/PartInspector';
import { EventLog } from '@/components/panels/EventLog';
import { ManualModal } from '@/components/modals/ManualModal';
import { PartsStoreModal } from '@/components/modals/PartsStoreModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { NewJobModal } from '@/components/modals/NewJobModal';
import type { StationId } from '@/types/simulator';

const KEYS: Record<string, StationId> = { '1': 'reception', '2': 'cabin', '3': 'engine', '4': 'lift' };

export default function Simulator() {
  const hasJob = useWorkshopStore((s) => !!s.job);
  const station = useWorkshopStore((s) => s.station);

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

  // Atajos de teclado: 1–4 estaciones, Esc cierra modales
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const st = useWorkshopStore.getState();
      if (e.key === 'Escape') {
        if (st.modal) st.openModal(null);
        else if (st.probeMenu) st.closeProbeMenu();
        return;
      }
      if (KEYS[e.key] && st.job) st.setStation(KEYS[e.key]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden text-slate-200 max-lg:h-auto max-lg:min-h-screen max-lg:overflow-auto">
      <TopHud />
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 p-2 lg:grid-cols-[236px_minmax(0,1fr)_340px]">
        <StationNav />
        <main className="flex min-h-0 flex-col gap-2">
          <section className="glass relative min-h-[460px] flex-1 overflow-hidden">
            {hasJob ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={station}
                  className="absolute inset-0"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                >
                  {station === 'reception' && <ReceptionStation />}
                  {station === 'cabin' && <CabinStation />}
                  {station === 'engine' && <EngineStation />}
                  {station === 'lift' && <LiftStation />}
                </motion.div>
              </AnimatePresence>
            ) : (
              <JobBoard />
            )}
          </section>
          <div className="grid h-[178px] shrink-0 grid-cols-1 gap-2 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <PartInspector />
            <EventLog />
          </div>
        </main>
        <aside className="flex min-h-0 flex-col gap-2">
          <Toolbox />
          <InstrumentPanel />
        </aside>
      </div>
      <ManualModal />
      <PartsStoreModal />
      <ReportModal />
      <NewJobModal />
      <RoadTestOverlay />
    </div>
  );
}
