'use client';

import { Dices, LayoutGrid } from 'lucide-react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { Modal } from '@/components/ui/Modal';
import { JobBoard } from '@/components/stations/JobBoard';

export function NewJobModal() {
  const open = useWorkshopStore((s) => s.modal === 'newJob');
  const openModal = useWorkshopStore((s) => s.openModal);
  const newJob = useWorkshopStore((s) => s.newJob);
  const hasJob = useWorkshopStore((s) => !!s.job);
  const abandon = useWorkshopStore((s) => s.abandonJob);
  return (
    <Modal open={open} onClose={() => openModal(null)} title="Tablero de trabajos" icon={<LayoutGrid size={16} className="text-orange-400" />} wide>
      {hasJob && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
          Hay un vehículo en el taller. Tomar otro trabajo abandona el actual (−0,2 reputación).
          <button
            className="btn border-red-500/60"
            onClick={() => {
              if (window.confirm('¿Abandonar el trabajo actual? El cliente se llevará el vehículo sin reparar.')) abandon();
            }}
          >
            Abandonar trabajo
          </button>
        </div>
      )}
      {!hasJob && (
        <div className="mb-3 flex justify-end">
          <button className="btn-primary" onClick={() => newJob()}>
            <Dices size={14} /> Cliente aleatorio
          </button>
        </div>
      )}
      {!hasJob && <JobBoard compact />}
    </Modal>
  );
}
