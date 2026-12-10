'use client';

import { useEffect, useRef, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import type { ScopeChannel, TestPoint } from '@/types/simulator';
import { engineProfile, readScope } from '@/lib/vehicleModel';
import { sampleWave, wavePeriod, WAVE_DEFAULTS } from '@/lib/waveforms';
import { scopeObservation } from '@/lib/inspection';
import { ProbePicker } from '@/components/instruments/ProbePicker';

const VDIVS = [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
const MSDIVS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200];
const COLORS: Record<ScopeChannel, string> = { A: '#FACC15', B: '#0EA5E9' };

export function Oscilloscope() {
  const probes = useWorkshopStore((s) => s.scopeProbes);
  const channel = useWorkshopStore((s) => s.scopeChannel);
  const setChannel = useWorkshopStore((s) => s.setScopeChannel);
  const detach = useWorkshopStore((s) => s.detachProbe);
  const parts = useWorkshopStore((s) => s.job?.parts);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [vdiv, setVdiv] = useState<Record<ScopeChannel, number>>({ A: 2, B: 20 });
  const [msdiv, setMsdiv] = useState(10);
  const [hold, setHold] = useState(false);
  const [, tick] = useState(0);
  const holdRef = useRef(false);
  holdRef.current = hold;
  const cfg = useRef({ vdiv, msdiv });
  cfg.current = { vdiv, msdiv };

  const tpOf = (ch: ScopeChannel): TestPoint | undefined => {
    const p = probes[ch];
    return p && parts ? parts[p.partId]?.testPoints?.find((t) => t.id === p.tpId) : undefined;
  };

  const keyA = probes.A ? `${probes.A.partId}:${probes.A.tpId}` : '';
  const keyB = probes.B ? `${probes.B.partId}:${probes.B.tpId}` : '';
  useEffect(() => {
    const a = tpOf('A');
    if (a?.wave) {
      setVdiv((v) => ({ ...v, A: WAVE_DEFAULTS[a.wave!].vdiv }));
      setMsdiv(WAVE_DEFAULTS[a.wave].msdiv);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyA]);
  useEffect(() => {
    const b = tpOf('B');
    if (b?.wave) {
      setVdiv((v) => ({ ...v, B: WAVE_DEFAULTS[b.wave!].vdiv }));
      if (!probes.A) setMsdiv(WAVE_DEFAULTS[b.wave].msdiv);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyB]);

  // Texto de observación: refresco suave
  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const cv = canvasRef.current;
      if (!cv || holdRef.current) return;
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      const W = cv.width;
      const H = cv.height;
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#04110d');
      bg.addColorStop(1, '#020806');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(34,197,94,0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo((W / 10) * i, 0);
        ctx.lineTo((W / 10) * i, H);
        ctx.stroke();
      }
      for (let i = 1; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (H / 8) * i);
        ctx.lineTo(W, (H / 8) * i);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(34,197,94,0.3)';
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
      const st = useWorkshopStore.getState();
      const job = st.job;
      if (!job) return;
      const prof = engineProfile(job);
      const rpm = job.engine.running || job.engine.cranking ? job.engine.rpm : 0;
      const windowS = (cfg.current.msdiv * 10) / 1000;
      const tNow = performance.now() / 1000;
      (['A', 'B'] as ScopeChannel[]).forEach((ch) => {
        const pr = st.scopeProbes[ch];
        if (!pr) return;
        const tp = job.parts[pr.partId]?.testPoints?.find((t) => t.id === pr.tpId);
        if (!tp?.wave) return;
        const r = readScope(job, pr.partId, tp);
        const zeroY = ch === 'A' ? H * 0.55 : H * 0.85;
        const pxPerV = H / 8 / cfg.current.vdiv[ch];
        const offset = tp.wave === 'alternator' ? 13 : tp.wave === 'o2' ? 0.45 : 0;
        ctx.strokeStyle = COLORS[ch];
        ctx.lineWidth = 2;
        ctx.shadowColor = COLORS[ch];
        ctx.shadowBlur = 8;
        ctx.beginPath();
        const period = wavePeriod(tp.wave, rpm || 1);
        const t0 = rpm > 20 && tp.wave !== 'o2' ? Math.floor(tNow / period) * period : tNow - windowS;
        for (let x = 0; x <= W; x += 1) {
          const t = t0 + (x / W) * windowS;
          const v = r.valid ? sampleWave(tp.wave, t, { rpm, fault: r.fault, railMPa: prof.railActual, cylinder: r.cylinder }) - offset : 0;
          const y = Math.max(1, Math.min(H - 1, zeroY - v * pxPerV));
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = COLORS[ch];
        ctx.fillRect(0, zeroY - 2, 8, 4);
        ctx.font = '15px monospace';
        ctx.fillText(`${ch}: ${cfg.current.vdiv[ch]} V/div${offset ? ` (−${offset} V)` : ''}`, 10, ch === 'A' ? 20 : 40);
      });
      ctx.fillStyle = '#86efac';
      ctx.font = '15px monospace';
      const txt = `${cfg.current.msdiv} ms/div · ${Math.round(rpm)} rpm`;
      ctx.fillText(txt, W - ctx.measureText(txt).width - 10, 20);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const job = useWorkshopStore.getState().job;

  return (
    <div className="flex flex-col gap-3">
      <ProbePicker instrument="scope" />
      <div className="rounded-2xl border-4 border-slate-600 bg-gradient-to-b from-slate-700 to-slate-900 p-2 shadow-[inset_0_2px_0_rgba(255,255,255,0.12)]">
        <canvas ref={canvasRef} width={640} height={330} className="block w-full rounded-lg border border-slate-950" />
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {(['A', 'B'] as ScopeChannel[]).map((ch) => {
          const tp = tpOf(ch);
          const p = probes[ch];
          const r = job && p && tp ? readScope(job, p.partId, tp) : null;
          return (
            <div key={ch} className={`rounded-xl border p-2 text-sm ${channel === ch ? 'border-slate-400 bg-slate-800/50' : 'border-slate-700/70'}`}>
              <div className="flex items-center justify-between gap-2">
                <button onClick={() => setChannel(ch)} className="font-mono font-bold" style={{ color: COLORS[ch] }}>
                  CANAL {ch} {channel === ch ? '◀ activo' : ''}
                </button>
                {p && (
                  <button className="rounded-md px-1.5 text-slate-400 hover:text-red-300" onClick={() => detach(ch)} aria-label={`Retirar sonda ${ch}`}>
                    ✕
                  </button>
                )}
              </div>
              <div className="mt-1 break-words text-slate-300">{tp && p ? `${parts?.[p.partId]?.label} · ${tp.label}` : 'Sin sonda conectada'}</div>
              {r && (r.valid ? <div className={`mt-1 ${r.fault ? 'text-amber-300' : 'text-emerald-300'}`}>{job && (job.engine.running || job.engine.cranking) ? scopeObservation(r.wave, r.fault) : 'Da arranque o arranca el motor para ver la señal.'}</div> : <div className="mt-1 text-amber-300">{r.warn}</div>)}
              <label className="mt-2 flex items-center gap-2 text-slate-400">
                V/div
                <select className="rounded-lg border border-slate-600 bg-slate-900 px-2 py-1 font-mono text-sm text-slate-100" value={vdiv[ch]} onChange={(e) => setVdiv((v) => ({ ...v, [ch]: Number(e.target.value) }))}>
                  {VDIVS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-2 text-slate-400">
          Base de tiempo
          <select className="rounded-lg border border-slate-600 bg-slate-900 px-2 py-1 font-mono text-sm text-slate-100" value={msdiv} onChange={(e) => setMsdiv(Number(e.target.value))}>
            {MSDIVS.map((v) => (
              <option key={v} value={v}>
                {v} ms/div
              </option>
            ))}
          </select>
        </label>
        <button className={`btn ml-auto ${hold ? 'border-orange-500 text-orange-200' : ''}`} onClick={() => setHold((h) => !h)}>
          {hold ? 'RUN' : 'HOLD'}
        </button>
      </div>
    </div>
  );
}
