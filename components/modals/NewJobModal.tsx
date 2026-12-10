'use client';

import { Car, Dices, RefreshCw, Wrench } from 'lucide-react';
import { useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { Modal } from '@/components/ui/Modal';
import { ARCHS, ARCH_LIST } from '@/data/vehicles';
import { SYSTEM_FILTERS } from '@/data/faults';
import type { ArchId } from '@/types/simulator';

export function NewJobModal() {
  const open = useWorkshopStore((s) => s.modal === 'newJob');
  const openModal = useWorkshopStore((s) => s.openModal);
  const newJob = useWorkshopStore((s) => s.newJob);
  const job = useWorkshopStore((s) => s.job);
  const [arch, setArch] = useState<ArchId | 'any'>('any');
  const [system, setSystem] = useState('any');
  const started = !!job && (job.findings.length > 0 || job.partsCost > 0 || job.lastWorkAt > job.startedAt);
  const sysOk = (id: string) => !(id === 'diesel' && arch !== 'any' && ARCHS[arch].fuel !== 'diesel');

  return (
    <Modal
      open={open}
      onClose={() => openModal(null)}
      title="Nuevo cliente / otro auto"
      icon={<RefreshCw size={18} className="text-[#FF5A1F]" />}
      footer={
        <div className="flex flex-col gap-2 sm:flex-row">
          <button className="btn flex-1" onClick={() => newJob()}>
            <Dices size={18} /> Cliente al azar
          </button>
          <button className="btn-copper flex-1" onClick={() => newJob({ archId: arch, system: sysOk(system) ? system : 'any' })}>
            <Wrench size={18} /> Recibir este trabajo
          </button>
        </div>
      }
    >
      {started && (
        <div className="mb-3 rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-amber-100">
          Ya empezaste a trabajar en {job?.vehicle.plate}. Si cambias de cliente, se lo lleva sin terminar (−0,1 reputación).
        </div>
      )}
      <div className="hud-title mb-2">Vehículo</div>
      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-5">
        <button className={`btn min-h-[64px] flex-col ${arch === 'any' ? 'border-[#FF5A1F] bg-[#FF5A1F]/15' : ''}`} onClick={() => setArch('any')}>
          <Dices size={18} /> Cualquiera
        </button>
        {ARCH_LIST.map((id) => (
          <button key={id} className={`btn min-h-[64px] flex-col text-center ${arch === id ? 'border-[#FF5A1F] bg-[#FF5A1F]/15' : ''}`} onClick={() => setArch(id)}>
            <Car size={18} />
            <span>{ARCHS[id].short}</span>
          </button>
        ))}
      </div>
      <div className="hud-title mb-2">Sistema a diagnosticar</div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SYSTEM_FILTERS.map((f) => (
          <button key={f.id} disabled={!sysOk(f.id)} className={`btn justify-start text-left ${system === f.id ? 'border-sky-400 bg-sky-500/15' : ''}`} onClick={() => setSystem(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-400">Cada caso se genera al azar: 1 a 3 fallas combinables, cliente, patente, kilometraje y relato distintos.</p>
    </Modal>
  );
}
