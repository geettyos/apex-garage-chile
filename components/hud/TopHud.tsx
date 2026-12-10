'use client';

import { BookOpen, CheckCircle2, Star, Timer, Truck, Volume2, VolumeX, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { clp, mmss } from '@/lib/format';

function Stars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5" title={`Reputación ${value.toFixed(2)} / 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block h-3.5 w-3.5">
            <Star size={14} className="absolute text-slate-700" fill="currentColor" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={14} className="text-amber-400" fill="currentColor" />
            </span>
          </span>
        );
      })}
    </div>
  );
}

function JobTimer() {
  const startedAt = useWorkshopStore((s) => s.job?.startedAt);
  const [t, setT] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setT(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!startedAt) return <span className="font-mono text-slate-600">--:--</span>;
  return <span className="font-mono text-cyan-300">{mmss(t - startedAt)}</span>;
}

export function TopHud() {
  const shopName = useWorkshopStore((s) => s.shopName);
  const setShopName = useWorkshopStore((s) => s.setShopName);
  const balance = useWorkshopStore((s) => s.balance);
  const reputation = useWorkshopStore((s) => s.reputation);
  const soundOn = useWorkshopStore((s) => s.soundOn);
  const toggleSound = useWorkshopStore((s) => s.toggleSound);
  const openModal = useWorkshopStore((s) => s.openModal);
  const deliver = useWorkshopStore((s) => s.deliverVehicle);
  const hasJob = useWorkshopStore((s) => !!s.job);
  const pending = useWorkshopStore((s) => s.job?.orders.length ?? 0);
  const jobs = useWorkshopStore((s) => s.jobsCompleted);

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-800/80 bg-slate-950/70 px-3 backdrop-blur-md">
      <div className="flex items-center gap-2.5">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-orange-500/50 bg-gradient-to-br from-orange-500/30 to-slate-900">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#F97316" strokeWidth="2" strokeLinecap="round">
            <path d="M3 20L12 4l9 16" />
            <path d="M7.5 13h9" stroke="#06B6D4" />
          </svg>
        </div>
        <div className="leading-tight">
          <div className="text-[13px] font-black tracking-[0.22em] text-white">
            APEX <span className="text-orange-500">GARAGE</span> <span className="text-cyan-400">CHILE</span>
          </div>
          <input
            className="w-48 bg-transparent font-mono text-[10px] text-slate-400 outline-none focus:text-slate-200"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            aria-label="Nombre del taller"
          />
        </div>
      </div>

      <div className="mx-2 hidden h-8 w-px bg-slate-800 md:block" />

      <div className="hidden items-center gap-4 md:flex">
        <div className="flex flex-col">
          <span className="text-[9px] uppercase tracking-widest text-slate-500">Reputación</span>
          <Stars value={reputation} />
        </div>
        <div className="flex flex-col">
          <span className="flex items-center gap-1 text-[9px] uppercase tracking-widest text-slate-500">
            <Wallet size={10} /> Saldo taller
          </span>
          <span className={`font-mono text-sm font-semibold ${balance < 0 ? 'text-red-400' : 'text-emerald-400'}`}>{clp(balance)}</span>
        </div>
        <div className="flex flex-col">
          <span className="flex items-center gap-1 text-[9px] uppercase tracking-widest text-slate-500">
            <Timer size={10} /> Cronómetro OT
          </span>
          <JobTimer />
        </div>
        <div className="flex flex-col">
          <span className="text-[9px] uppercase tracking-widest text-slate-500">Trabajos</span>
          <span className="font-mono text-sm text-slate-300">{jobs}</span>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button className="btn" onClick={() => openModal('manual')} disabled={!hasJob} title="Manual técnico y diagramas eléctricos">
          <BookOpen size={15} /> <span className="hidden xl:inline">Manual / Diagramas</span>
        </button>
        <button className="btn relative" onClick={() => openModal('store')} disabled={!hasJob} title="Casa de repuestos">
          <Truck size={15} /> <span className="hidden xl:inline">Casa de Repuestos</span>
          {pending > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-cyan-500 px-1 font-mono text-[9px] font-bold text-slate-950">{pending}</span>}
        </button>
        <button className="btn" onClick={toggleSound} title="Sonido (Web Audio)">
          {soundOn ? <Volume2 size={15} className="text-cyan-400" /> : <VolumeX size={15} className="text-slate-500" />}
        </button>
        <button
          className="btn-primary"
          onClick={() => {
            if (window.confirm('¿Entregar el vehículo al cliente? Se evaluará el trabajo y se emitirá la factura.')) deliver();
          }}
          disabled={!hasJob}
        >
          <CheckCircle2 size={15} /> Entregar vehículo
        </button>
      </div>
    </header>
  );
}
