'use client';

import { BookOpen, Car, CircleDot, Cpu, Gauge, History, ShoppingCart, Star, Volume2, VolumeX } from 'lucide-react';
import { useUiStore } from '@/store/useUiStore';
import type { ReactNode } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { clp } from '@/lib/format';
import type { StationId } from '@/types/simulator';

export const TABS: { id: StationId; label: string; short: string; icon: ReactNode }[] = [
  { id: 'lift', label: 'Elevador & Chasis', short: 'Elevador', icon: <Car size={18} /> },
  { id: 'wheel', label: 'Rueda, Frenos & Tren', short: 'Rueda', icon: <CircleDot size={18} /> },
  { id: 'engine', label: 'Vano Motor & Autotrónica', short: 'Motor', icon: <Cpu size={18} /> },
  { id: 'cabin', label: 'Cabina & Tablero', short: 'Cabina', icon: <Gauge size={18} /> },
];

export function TopBar() {
  const station = useWorkshopStore((s) => s.station);
  const setStation = useWorkshopStore((s) => s.setStation);
  const balance = useWorkshopStore((s) => s.balance);
  const rep = useWorkshopStore((s) => s.reputation);
  const done = useWorkshopStore((s) => s.jobsCompleted);
  const sound = useWorkshopStore((s) => s.soundOn);
  const toggleSound = useWorkshopStore((s) => s.toggleSound);
  const openModal = useWorkshopStore((s) => s.openModal);
  const pending = useWorkshopStore((s) => s.job?.orders.length ?? 0);
  const logOpen = useUiStore((s) => s.logOpen);
  const setLogOpen = useUiStore((s) => s.setLogOpen);

  return (
    <header className="z-40 flex shrink-0 flex-col gap-2 px-2 pt-2 md:px-3 md:pt-3">
      <div className="hud flex items-center gap-2 px-2 py-1.5 md:gap-3 md:px-3">
        <div className="flex shrink-0 items-center gap-2">
          <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden>
            <defs>
              <linearGradient id="logoG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FF5A1F" />
                <stop offset="100%" stopColor="#FACC15" />
              </linearGradient>
            </defs>
            <path d="M20 3 L36 34 H28 L20 17 L12 34 H4 Z" fill="url(#logoG)" />
            <circle cx={20} cy={29} r={4} fill="#0EA5E9" />
          </svg>
          <div className="leading-tight max-sm:hidden xl:max-2xl:hidden">
            <div className="text-sm font-black tracking-[0.2em] text-white">APEX GARAGE</div>
            <div className="text-sm font-semibold tracking-[0.3em] text-[#FF5A1F]">CHILE</div>
          </div>
        </div>

        <nav className="mx-auto hidden items-center gap-1 md:flex" aria-label="Estaciones del taller">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setStation(t.id)}
              className={`flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition ${
                station === t.id ? 'bg-gradient-to-b from-[#FF5A1F] to-[#d9420c] text-white shadow-[0_0_20px_-6px_#FF5A1F]' : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
              }`}
            >
              {t.icon}
              <span className="hidden xl:inline">{t.label}</span>
              <span className="xl:hidden">{t.short}</span>
            </button>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-0 md:gap-2">
          <div className="flex flex-col items-end leading-tight">
            <span className="font-mono text-sm font-semibold text-emerald-300">{clp(balance)}</span>
            <span className="flex items-center gap-1 text-sm text-[#FACC15]">
              <Star size={14} fill="#FACC15" /> {rep.toFixed(1)} <span className="text-slate-500 max-sm:hidden">· {done} OT</span>
            </span>
          </div>
          <button className="btn px-2.5" onClick={() => openModal('manual')} aria-label="Manual técnico">
            <BookOpen size={18} />
            <span className="max-lg:hidden">Manual</span>
          </button>
          <button className="btn relative px-2.5" onClick={() => openModal('store')} aria-label="Casa de repuestos">
            <ShoppingCart size={18} />
            <span className="max-lg:hidden">Repuestos</span>
            {pending > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF5A1F] px-1 font-mono text-sm text-white">{pending}</span>}
          </button>
          <button className={`btn px-2.5 ${logOpen ? 'border-sky-400' : ''}`} onClick={() => setLogOpen(!logOpen)} aria-label="Registro del taller" title="Registro del taller">
            <History size={18} />
                      </button>
          <button className="btn px-2.5" onClick={toggleSound} aria-label={sound ? 'Silenciar' : 'Activar sonido'}>
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </div>

      <nav className="no-scrollbar flex gap-1.5 overflow-x-auto md:hidden" aria-label="Estaciones del taller">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setStation(t.id)}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${
              station === t.id ? 'border-[#FF5A1F] bg-[#FF5A1F] text-white' : 'border-slate-700/60 bg-[#131C31]/90 text-slate-300'
            }`}
          >
            {t.icon}
            {t.short}
          </button>
        ))}
      </nav>
    </header>
  );
}
