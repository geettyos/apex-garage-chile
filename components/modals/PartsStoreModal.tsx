'use client';

import { motion } from 'framer-motion';
import { Search, ShoppingCart, Truck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import { Modal } from '@/components/ui/Modal';
import { catalogFor } from '@/data/vehicles';
import type { CatalogCategory } from '@/types/simulator';
import { clp } from '@/lib/format';

export function PartsStoreModal() {
  const open = useWorkshopStore((s) => s.modal === 'store');
  const openModal = useWorkshopStore((s) => s.openModal);
  const job = useWorkshopStore((s) => s.job);
  const balance = useWorkshopStore((s) => s.balance);
  const order = useWorkshopStore((s) => s.orderPart);
  const [q, setQ] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!open) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [open]);

  const items = useMemo(() => (job ? catalogFor(job.archId) : []), [job?.archId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!job) return null;
  const filtered = items.filter((i) => i.name.toLowerCase().includes(q.toLowerCase()) || i.ref.toLowerCase().includes(q.toLowerCase()));
  const cats = Array.from(new Set(filtered.map((i) => i.category))) as CatalogCategory[];

  return (
    <Modal open={open} onClose={() => openModal(null)} title="Casa de Repuestos — Delivery en moto" icon={<Truck size={18} className="text-sky-400" />} wide>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="flex flex-1 items-center gap-2 min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3">
              <Search size={16} className="text-slate-500" />
              <input className="w-full bg-transparent py-2 text-sm outline-none" placeholder="Buscar repuesto o código…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <span className="font-mono text-sm text-emerald-400">Saldo {clp(balance)}</span>
          </div>
          {cats.map((c) => (
            <div key={c} className="mb-3">
              <div className="hud-title mb-1.5">{c}</div>
              <div className="flex flex-col gap-1">
                {filtered
                  .filter((i) => i.category === c)
                  .map((i) => {
                    const stock = job.inventory[i.id] ?? 0;
                    return (
                      <div key={i.id} className="flex items-center gap-3 rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-sm text-slate-100">{i.name}</div>
                          <div className="font-mono text-sm text-slate-400">
                            REF {i.ref}
                            {i.units > 1 && ` · ${i.units} ${i.unitLabel ?? 'u'}`}
                            {stock > 0 && <span className="ml-2 text-sky-300">bodega: {stock}</span>}
                          </div>
                        </div>
                        <div className="font-mono text-sm font-semibold text-slate-100">{clp(i.price)}</div>
                        <button className="btn-electric shrink-0 px-3" disabled={balance < i.price} onClick={() => order(i.id)}>
                          <ShoppingCart size={16} /> Pedir
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <div className="rounded-xl border border-slate-700/60 bg-slate-900/50 p-3">
            <div className="hud-title mb-2">
              <Truck size={16} /> Pedidos en camino
            </div>
            {job.orders.length === 0 && <div className="text-sm text-slate-400">Sin pedidos pendientes.</div>}
            {job.orders.map((o) => {
              const pct = Math.min(100, ((now - o.orderedAt) / (o.eta - o.orderedAt)) * 100);
              return (
                <div key={o.id} className="mb-2">
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="text-slate-300">{o.name}</span>
                    <span className="font-mono shrink-0 text-sky-300">{Math.max(0, Math.ceil((o.eta - now) / 1000))} s</span>
                  </div>
                  <div className="relative mt-1 h-2 overflow-hidden rounded-full bg-slate-800">
                    <motion.div className="h-full bg-sky-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="rounded-lg border border-amber-600/40 bg-amber-500/5 p-3 text-sm leading-relaxed text-amber-100/90">
            Los precios son costo taller (IVA incl.). Al cliente se le factura con recargo de 35 %. Lo que no uses se devuelve al 70 % al entregar el vehículo. Cambiar piezas sanas
            penaliza tu reputación.
          </div>
        </div>
      </div>
    </Modal>
  );
}
