'use client';

import { useEffect, useRef, useState } from 'react';
import { useWorkshopStore } from '@/store/useWorkshopStore';
import type { ScopeChannel, TestPoint } from '@/types/simulator';
import { engineProfile, readScope } from '@/lib/vehicleModel';
import { sampleWave, wavePeriod, WAVE_DEFAULTS } from '@/lib/waveforms';

const VDIVS = [0.5, 1, 2, 5, 10, 20, 50, 100];
const MSDIVS = [0.5, 1, 2, 5, 10, 20, 50];
const COLORS: Record<ScopeChannel, string> = { A: '#06B6D4', B: '#F97316' };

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
  const holdRef = useRef(false);
  holdRef.current = hold;
  const cfg = useRef({ vdiv, msdiv });
  cfg.current = { vdiv, msdiv };

  const tpOf = (ch: ScopeChannel): TestPoint | undefined => {
    const p = probes[ch];
    return p && parts ? parts[p.partId]?.testPoints?.find((t) => t.id === p.tpId) : undefined;
  };

  // Autoajuste al conectar un canal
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
    if (b?.wave) setVdiv((v) => ({ ...v, B: WAVE_DEFAULTS[b.wave!].vdiv }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyB]);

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
      ctx.fillStyle = '#03060c';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(100,116,139,0.18)';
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
        const zeroY = ch === 'A' ? H * 0.5 : H * 0.75;
        const pxPerV = H / 8 / cfg.current.vdiv[ch];
        ctx.strokeStyle = COLORS[ch];
        ctx.lineWidth = 1.6;
        ctx.shadowColor = COLORS[ch];
        ctx.shadowBlur = 6;
        ctx.beginPath();
        const period = wavePeriod(tp.wave, rpm || 1);
        const t0 = rpm > 20 ? Math.floor(tNow / period) * period : tNow - windowS;
        for (let x = 0; x <= W; x++) {
          const t = t0 + (x / W) * windowS;
          const v = r.valid ? sampleWave(tp.wave, t, { rpm, fault: r.fault, railMPa: prof.railActual, cylinder: r.cylinder }) : 0;
          const y = Math.max(1, Math.min(H - 1, zeroY - v * pxPerV));
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = COLORS[ch];
        ctx.font = '10px monospace';
        ctx.fillText(`${ch} ${cfg.current.vdiv[ch]} V/div`, 6, ch === 'A' ? 12 : 24);
        ctx.fillRect(0, zeroY - 1, 5, 2);
        if (!r.valid) {
          ctx.fillStyle = '#f59e0b';
          ctx.fillText(`${ch}: ${r.warn ?? ''}`.slice(0, 70), 6, ch === 'A' ? H - 22 : H - 8);
        }
      });
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.fillText(`${cfg.current.msdiv} ms/div · ${Math.round(rpm)} rpm`, W - 150, 12);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <canvas ref={canvasRef} width={640} height={320} className="w-full rounded-md border border-slate-700" />
      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
        {(['A', 'B'] as ScopeChannel[]).map((ch) => {
          const tp = tpOf(ch);
          const p = probes[ch];
          return (
            <div key={ch} className={`rounded-md border p-1.5 ${channel === ch ? 'border-slate-500' : 'border-slate-800'}`}>
              <div className="flex items-center justify-between">
                <button onClick={() => setChannel(ch)} className="font-mono font-bold" style={{ color: COLORS[ch] }}>
                  CANAL {ch} {channel === ch ? '◀' : ''}
                </button>
                {p && (
                  <button className="text-slate-500 hover:text-red-400" onClick={() => detach(ch)}>
                    ✕
                  </button>
                )}
              </div>
              <div className="truncate text-slate-400" title={tp?.label}>
                {tp ? `${parts?.[p!.partId]?.label.split(' (')[0]} · ${tp.label}` : 'sin sonda'}
              </div>
              <div className="mt-1 flex items-center gap-1">
                <span className="text-slate-500">V/div</span>
                <select
                  className="rounded border border-slate-700 bg-slate-900 px-1 font-mono text-[10px]"
                  value={vdiv[ch]}
                  onChange={(e) => setVdiv((v) => ({ ...v, [ch]: Number(e.target.value) }))}
                >
                  {VDIVS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2 text-[10px]">
        <span className="text-slate-500">Base de tiempo</span>
        <select className="rounded border border-slate-700 bg-slate-900 px-1 font-mono text-[10px]" value={msdiv} onChange={(e) => setMsdiv(Number(e.target.value))}>
          {MSDIVS.map((v) => (
            <option key={v} value={v}>
              {v} ms/div
            </option>
          ))}
        </select>
        <button className={`btn ml-auto px-2 py-0.5 text-[10px] ${hold ? 'border-orange-500 text-orange-300' : ''}`} onClick={() => setHold((h) => !h)}>
          {hold ? 'RUN' : 'HOLD'}
        </button>
      </div>
      <p className="text-[10px] text-slate-500">Elige el canal activo y haz clic en un sensor/actuador del vano motor. La señal requiere dar arranque o motor en marcha.</p>
    </div>
  );
}
