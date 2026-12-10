/* =====================================================================
 * Motor de audio sintetizado (Web Audio API) — sin archivos externos.
 * Efectos de taller + sonido continuo de motor/arranque según RPM.
 * ===================================================================== */
export type Sfx =
  | 'click'
  | 'impact'
  | 'ratchet'
  | 'torque'
  | 'beep'
  | 'cont'
  | 'error'
  | 'ok'
  | 'lift'
  | 'pedal'
  | 'bubbles'
  | 'pour'
  | 'delivery'
  | 'cash'
  | 'connector'
  | 'relay'
  | 'scan'
  | 'starterClick'
  | 'spray'
  | 'tape'
  | 'nut'
  | 'toggle';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private enabled = true;
  private eng: {
    osc1: OscillatorNode;
    osc2: OscillatorNode;
    noise: AudioBufferSourceNode;
    nFilter: BiquadFilterNode;
    lp: BiquadFilterNode;
    gain: GainNode;
    nGain: GainNode;
  } | null = null;

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.45 : 0;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 1.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  unlock() {
    this.ensure();
  }

  setEnabled(v: boolean) {
    this.enabled = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v ? 0.45 : 0, this.ctx.currentTime, 0.05);
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.3, delay = 0, slideTo?: number) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, freq: number, q = 1, vol = 0.3, delay = 0, type: BiquadFilterType = 'bandpass') {
    const ctx = this.ensure();
    if (!ctx || !this.master || !this.noiseBuf) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.2);
    src.stop(t + dur + 0.02);
  }

  play(s: Sfx) {
    if (!this.enabled) return;
    switch (s) {
      case 'click':
        this.noise(0.03, 3500, 2, 0.25);
        break;
      case 'impact':
        for (let i = 0; i < 14; i++) {
          this.noise(0.03, 1700 + Math.random() * 400, 3, 0.35, i * 0.028);
          this.tone(90, 0.03, 'square', 0.08, i * 0.028);
        }
        this.noise(0.5, 600, 0.5, 0.08, 0, 'lowpass');
        break;
      case 'ratchet':
        for (let i = 0; i < 7; i++) this.noise(0.018, 4200, 4, 0.3, i * 0.055);
        break;
      case 'torque':
        this.noise(0.02, 3000, 6, 0.6);
        this.tone(2300, 0.05, 'square', 0.12, 0.005);
        break;
      case 'beep':
        this.tone(2000, 0.07, 'square', 0.12);
        break;
      case 'cont':
        this.tone(2700, 0.3, 'square', 0.1);
        break;
      case 'error':
        this.tone(220, 0.14, 'sawtooth', 0.15);
        this.tone(170, 0.2, 'sawtooth', 0.15, 0.13);
        break;
      case 'ok':
        this.tone(660, 0.1, 'sine', 0.2);
        this.tone(990, 0.16, 'sine', 0.2, 0.09);
        break;
      case 'lift':
        this.tone(85, 1.6, 'sawtooth', 0.08);
        this.tone(170, 1.6, 'triangle', 0.04);
        this.noise(1.6, 400, 0.7, 0.05);
        break;
      case 'pedal':
        this.tone(110, 0.12, 'sine', 0.3, 0, 60);
        this.noise(0.06, 900, 1, 0.08);
        break;
      case 'bubbles':
        for (let i = 0; i < 6; i++) this.tone(400 + Math.random() * 600, 0.05, 'sine', 0.12, 0.05 + i * 0.07 + Math.random() * 0.03, 900 + Math.random() * 400);
        break;
      case 'pour':
        this.noise(0.9, 900, 0.8, 0.12);
        this.noise(0.9, 2400, 2, 0.05);
        break;
      case 'delivery':
        this.tone(880, 0.22, 'sine', 0.2);
        this.tone(660, 0.35, 'sine', 0.2, 0.2);
        break;
      case 'cash':
        this.noise(0.05, 5000, 2, 0.3);
        this.tone(1320, 0.15, 'square', 0.1, 0.04);
        this.tone(1760, 0.35, 'square', 0.1, 0.12);
        break;
      case 'connector':
        this.noise(0.025, 2600, 3, 0.4);
        this.noise(0.02, 4000, 3, 0.3, 0.05);
        break;
      case 'relay':
        this.noise(0.015, 2000, 5, 0.5);
        break;
      case 'scan':
        this.tone(1400, 0.05, 'square', 0.08);
        this.tone(1800, 0.05, 'square', 0.08, 0.07);
        break;
      case 'starterClick':
        this.noise(0.03, 1400, 3, 0.7);
        this.tone(70, 0.08, 'square', 0.15);
        break;
      case 'spray':
        this.noise(0.7, 6000, 0.6, 0.18, 0, 'highpass');
        break;
      case 'tape':
        for (let i = 0; i < 5; i++) this.noise(0.08, 2500 + i * 200, 1.5, 0.12, i * 0.09);
        break;
      case 'nut':
        this.tone(900, 0.05, 'triangle', 0.15);
        this.noise(0.02, 5000, 4, 0.2, 0.01);
        break;
      case 'toggle':
        this.noise(0.012, 3000, 4, 0.3);
        break;
    }
  }

  /** Sonido continuo del motor. */
  setEngine(p: { running: boolean; cranking: boolean; rpm: number; rough: number; diesel: boolean; crankRpm?: number }) {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noiseBuf) return;
    const active = p.running || p.cranking;
    if (!this.eng) {
      if (!active) return;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuf;
      noise.loop = true;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.Q.value = 1.2;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 500;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const nGain = ctx.createGain();
      nGain.gain.value = 0;
      osc1.connect(lp);
      osc2.connect(lp);
      lp.connect(gain).connect(this.master);
      noise.connect(nFilter).connect(nGain).connect(this.master);
      osc1.start();
      osc2.start();
      noise.start();
      this.eng = { osc1, osc2, noise, nFilter, lp, gain, nGain };
    }
    const e = this.eng;
    const t = ctx.currentTime;
    if (!active) {
      e.gain.gain.setTargetAtTime(0, t, 0.08);
      e.nGain.gain.setTargetAtTime(0, t, 0.08);
      return;
    }
    if (p.cranking && !p.running) {
      const slow = (p.crankRpm ?? 240) < 150;
      const f = (slow ? 95 : 160) + Math.random() * 10;
      e.osc1.frequency.setTargetAtTime(f, t, 0.05);
      e.osc2.frequency.setTargetAtTime((slow ? 3.2 : 7) + Math.random() * 1.5, t, 0.05);
      e.lp.frequency.setTargetAtTime(slow ? 600 : 900, t, 0.05);
      e.gain.gain.setTargetAtTime(0.09 * (0.6 + 0.4 * Math.sin(t * (slow ? 18 : 40))), t, 0.03);
      e.nFilter.frequency.value = 1800;
      e.nGain.gain.setTargetAtTime(0.05, t, 0.05);
      return;
    }
    const fire = (p.rpm / 60) * 2;
    const roughDip = p.rough > 0 && Math.random() < p.rough * 0.6 ? 0.35 : 1;
    e.osc1.frequency.setTargetAtTime(fire * 2, t, 0.06);
    e.osc2.frequency.setTargetAtTime(fire, t, 0.06);
    e.lp.frequency.setTargetAtTime(280 + p.rpm * 0.35, t, 0.08);
    e.gain.gain.setTargetAtTime(0.12 * roughDip * (p.diesel ? 1.1 : 1), t, 0.04);
    e.nFilter.frequency.value = p.diesel ? 2600 : 1200;
    e.nGain.gain.setTargetAtTime((p.diesel ? 0.07 : 0.02) + p.rpm / 60000, t, 0.06);
  }
}

export const audio = new AudioEngine();
