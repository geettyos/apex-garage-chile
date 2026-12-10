/* =====================================================================
 * Modelo físico/derivado del vehículo: carga y arranque, inyección,
 * DTC, datos en vivo, lecturas de instrumentos, pedal, testigos y
 * prueba de ruta. Todo se calcula desde el estado real de las piezas.
 * ===================================================================== */
import type { Corner, FaultMode, Job, LiveRow, MeterReading, RoadTestResult, TestPoint, VehiclePart, WaveType } from '@/types/simulator';
import { CORNERS, ELECTRICAL_MODES } from '@/types/simulator';
import { ARCHS } from '@/data/vehicles';
import { formatOhm } from '@/lib/format';

export const partBad = (p?: VehiclePart) => !!p && p.faulty && !p.isNew && !p.repaired;
export const isBad = (job: Job, id: string) => partBad(job.parts[id]);
const missing = (job: Job, id: string) => !!job.parts[id] && !job.parts[id].installed;
const unplugged = (job: Job, id: string) => !!job.parts[id]?.connector && !job.parts[id].connector!.connected;
const broken = (job: Job, id: string) => isBad(job, id) || missing(job, id) || unplugged(job, id);
const modeOf = (job: Job, id: string): FaultMode | undefined => (isBad(job, id) ? job.parts[id].faultMode : undefined);

export const isDiesel = (job: Job) => ARCHS[job.archId].fuel === 'diesel';
export const batteryOn = (job: Job) => !!job.parts['ENG.battery']?.installed && job.parts['ENG.battery']?.connector?.connected !== false;
export const keyPowered = (job: Job) => batteryOn(job) && (job.key === 'ON' || job.key === 'START');
/** La ECU recibe alimentación (fusible F1 sano y montado). */
export const ecuPowered = (job: Job) => batteryOn(job) && !broken(job, 'ENG.fuseMain');
export const ecuOnline = (job: Job) => (keyPowered(job) || job.engine.running) && ecuPowered(job);

export function ckpOk(job: Job) {
  return !['ENG.ckp', 'ENG.ckpConn', 'ENG.ckpHarness'].some((id) => broken(job, id));
}

/** Bomba de combustible alimentada (bencina). */
export function fuelSupplyOk(job: Job) {
  if (isDiesel(job)) return true;
  return !broken(job, 'ENG.fusePump') && !broken(job, 'ENG.relayPump') && !missing(job, 'ENG.fuelPump') && !unplugged(job, 'ENG.fuelPump');
}

// ---------------------------------------------------------------------
// Batería, arranque y carga
// ---------------------------------------------------------------------
const restVoltage = (job: Job) => 11.55 + job.engine.batterySoc * 0.0108;

function crankPostVoltage(job: Job) {
  const discharged = modeOf(job, 'ENG.battery') === 'discharged';
  const sulfTerm = isBad(job, 'ENG.battTerm');
  let drop = discharged ? 3.5 : job.engine.batterySoc < 50 ? 2.7 : 2.1;
  if (sulfTerm) drop *= 0.55; // la mala conexión limita la corriente: en los postes cae menos
  return restVoltage(job) - drop;
}

/** Tensión que realmente llega al motor de partida dando arranque. */
function starterVoltage(job: Job) {
  return crankPostVoltage(job) - (isBad(job, 'ENG.battTerm') ? 1.7 : 0.05);
}

export function chargingVoltage(job: Job) {
  if (isBad(job, 'ENG.alternator') || missing(job, 'ENG.alternator') || unplugged(job, 'ENG.alternator')) return restVoltage(job) - 0.35;
  return 14.18;
}

export function batteryVoltage(job: Job): number {
  const n = (Math.random() - 0.5) * 0.05;
  if (!batteryOn(job)) return restVoltage(job) + n;
  if (job.engine.cranking) return crankPostVoltage(job) + n * 4;
  if (job.engine.running) return chargingVoltage(job) + n;
  if (job.key === 'ON') return restVoltage(job) - 0.28 + n;
  return restVoltage(job) + n;
}

// ---------------------------------------------------------------------
// Cilindros
// ---------------------------------------------------------------------
/** Motivo de falla por cilindro (null = cilindro sano). */
export function cylinderFaults(job: Job): (string | null)[] {
  const A = ARCHS[job.archId];
  const out: (string | null)[] = [];
  for (let n = 1; n <= 4; n++) {
    let r: string | null = null;
    if (isBad(job, `ENG.cyl${n}`)) r = 'compresión';
    if (broken(job, `ENG.inj${n}`)) r = 'inyector';
    if (A.fuel === 'bencina') {
      if (A.ignition === 'cop' && broken(job, `ENG.coil${n}`)) r = 'bobina';
      if (A.ignition === 'coilPack' && (missing(job, 'ENG.coilpack') || unplugged(job, 'ENG.coilpack'))) r = 'bobina';
      if (A.ignition === 'coilPack' && isBad(job, 'ENG.coilpack') && (n === 1 || n === 4)) r = 'bobina';
      const plug = job.parts[`ENG.plug${n}`];
      if (plug && (!plug.installed || (partBad(plug) && plug.faultMode !== 'carbon'))) r = 'bujía';
    }
    out.push(r);
  }
  return out;
}

export function glowBadCylinders(job: Job): number[] {
  if (!isDiesel(job)) return [];
  const r: number[] = [];
  for (let n = 1; n <= 4; n++) if (broken(job, `ENG.glow${n}`)) r.push(n);
  return r;
}

const carbonPlugs = (job: Job) => [1, 2, 3, 4].filter((n) => modeOf(job, `ENG.plug${n}`) === 'carbon').length;

export interface EngineProfile {
  canCrank: boolean;
  clickOnly: boolean;
  crankRpm: number;
  canStart: boolean;
  reason?: string;
  crankMs: number;
  idleRpm: number;
  rough: number;
  misfire: number[];
  limp: boolean;
  hesitation: boolean;
  railDesired: number;
  railActual: number;
  smoke: string | null;
  stft: number;
}

export function engineProfile(job: Job): EngineProfile {
  const A = ARCHS[job.archId];
  const diesel = A.fuel === 'diesel';
  const cyl = cylinderFaults(job);
  const misfire = cyl.map((r, i) => (r ? i + 1 : 0)).filter(Boolean);
  const cold = job.engine.coolantC < 45;
  const glowBad = glowBadCylinders(job);
  const coldDead = diesel && cold ? glowBad.filter((n) => !misfire.includes(n)) : [];
  const effMisfire = [...misfire, ...coldDead];
  const sv = starterVoltage(job);
  const slow = sv < 8.9;
  const base: EngineProfile = {
    canCrank: batteryOn(job),
    clickOnly: false,
    crankRpm: slow ? 105 : diesel ? 190 : 240,
    canStart: false,
    crankMs: diesel ? 1300 : 900,
    idleRpm: A.spec.idleRpm,
    rough: 0,
    misfire: effMisfire,
    limp: false,
    hesitation: false,
    railDesired: 0,
    railActual: 0,
    smoke: null,
    stft: 0,
  };
  if (!batteryOn(job)) return { ...base, canCrank: false, reason: 'Sin energía: batería desconectada o desmontada.' };
  if (broken(job, 'ENG.starter')) return { ...base, canCrank: false, clickOnly: true, reason: 'El motor de partida no gira (solo clic del solenoide).' };
  const attemptClick = isBad(job, 'ENG.battTerm') && job.engine.crankAttempts % 3 === 1;
  if (sv < 7.6 || attemptClick) return { ...base, canCrank: false, clickOnly: true, reason: 'Tensión insuficiente en el motor de partida: solo hace clic.' };
  if (!ecuPowered(job)) return { ...base, reason: 'La ECU no tiene alimentación: no comanda inyección ni encendido.' };
  if (!ckpOk(job)) return { ...base, reason: 'Sin señal de RPM (CKP): la ECU no comanda inyección ni encendido.' };
  if (!fuelSupplyOk(job)) return { ...base, reason: 'Sin presión de combustible: la bomba no recibe alimentación.' };
  if (diesel && missing(job, 'ENG.fuelFilter')) return { ...base, reason: 'Filtro de petróleo desmontado.' };
  if (diesel && !job.engine.fuelPrimed) return { ...base, reason: 'Aire en el sistema de baja presión (falta cebar con el bombín).' };
  if (misfire.length >= 3) return { ...base, reason: 'Demasiados cilindros sin aporte.' };

  let crankMs = base.crankMs + (slow ? 1600 : 0);
  if (broken(job, 'ENG.cmp')) crankMs += 1500;
  const carbon = carbonPlugs(job);
  if (carbon) crankMs += 900;
  const pumpWeak = modeOf(job, 'ENG.fuelPump') === 'weak';
  if (pumpWeak) crankMs += 600;
  let idleRpm = A.spec.idleRpm;
  let rough = Math.min(1, effMisfire.length * 0.4 + carbon * 0.06);
  let stft = 0.8;
  let hesitation = false;
  if (!diesel) {
    if (isBad(job, 'ENG.maf') || pumpWeak) {
      stft = isBad(job, 'ENG.maf') ? 17 : 14;
      hesitation = true;
      rough += 0.08;
    }
    if (isBad(job, 'ENG.throttle') || unplugged(job, 'ENG.throttle')) {
      idleRpm -= 170;
      rough += 0.18;
    }
    if (effMisfire.some((n) => cyl[n - 1] === 'inyector')) stft = 9.5;
    else if (effMisfire.length) stft = -6.2;
  }
  let railDesired = 0;
  let railActual = 0;
  let limp = false;
  let smoke: string | null = null;
  if (effMisfire.some((n) => cyl[n - 1] === 'compresión')) smoke = 'Humo azulado por el escape (consumo de aceite)';
  if (diesel) {
    const filter = isBad(job, 'ENG.fuelFilter');
    const scv = broken(job, 'ENG.scv');
    const rps = broken(job, 'ENG.rps');
    if (cold && glowBad.length) {
      crankMs += 1300 * glowBad.length;
      smoke = 'Humo blanco (combustible sin quemar en cilindros fríos)';
    }
    if (filter) crankMs += 1700;
    if (scv) crankMs += 2000;
    const rpm = Math.max(job.engine.rpm, 200);
    railDesired = Math.min(160, 28 + (rpm - 700) * 0.035 + job.engine.throttle * 70);
    const factor = filter ? 0.7 : scv ? 0.55 : 1;
    railActual = railDesired * factor;
    limp = filter || scv || rps;
    if (limp && !smoke) smoke = 'Humo gris al acelerar';
  }
  return { ...base, canStart: true, crankMs, idleRpm, rough: Math.min(1, rough), limp, hesitation, railDesired, railActual, smoke, misfire: effMisfire, stft };
}

/** DTC activos según la fase: estáticos (KOEO), en arranque o con motor en marcha. */
export function activeDtcs(job: Job, phase: 'static' | 'crank' | 'run'): string[] {
  const A = ARCHS[job.archId];
  const codes = new Set<string>();
  if (!ecuPowered(job)) return [];
  if (!ckpOk(job)) codes.add('P0335');
  if (broken(job, 'ENG.cmp')) codes.add('P0340');
  for (let n = 1; n <= 4; n++) {
    const injElec = modeOf(job, `ENG.inj${n}`) === 'open' || unplugged(job, `ENG.inj${n}`);
    if (injElec) codes.add(`P020${n}`);
    if (A.fuel === 'bencina') {
      if (A.ignition === 'cop' && (isBad(job, `ENG.coil${n}`) || unplugged(job, `ENG.coil${n}`))) codes.add(`P035${n}`);
    } else if (isBad(job, `ENG.glow${n}`) || unplugged(job, `ENG.glow${n}`)) codes.add(`P067${n}`);
  }
  if (A.ignition === 'coilPack' && isBad(job, 'ENG.coilpack')) {
    codes.add('P0351');
  }
  if (A.fuel === 'bencina' && (broken(job, 'ENG.fusePump') || broken(job, 'ENG.relayPump'))) codes.add('P0627');
  if (phase === 'run' || phase === 'static') {
    let any = false;
    cylinderFaults(job).forEach((r, i) => {
      if (r) {
        codes.add(`P030${i + 1}`);
        any = true;
      }
    });
    if (any || carbonPlugs(job) >= 3) codes.add('P0300');
    if (A.fuel === 'bencina') {
      if (isBad(job, 'ENG.maf')) {
        codes.add('P0101');
        codes.add('P0171');
      }
      if (modeOf(job, 'ENG.fuelPump') === 'weak') codes.add('P0171');
      if (isBad(job, 'ENG.o2')) codes.add('P0133');
      if (isBad(job, 'ENG.throttle')) codes.add('P0506');
    }
    if (isBad(job, 'ENG.alternator')) codes.add('P0562');
  }
  if (A.fuel === 'diesel') {
    if (isBad(job, 'ENG.fuelFilter')) codes.add('P0087');
    if (broken(job, 'ENG.scv')) {
      codes.add('P0251');
      codes.add('P0087');
    }
    if (broken(job, 'ENG.rps')) codes.add('P0191');
  }
  return [...codes].sort();
}

const jitter = (v: number, pct = 0.012) => v * (1 + (Math.random() - 0.5) * 2 * pct);

function dynamicValue(job: Job, tp: TestPoint): number | null {
  const e = job.engine;
  switch (tp.dynamic) {
    case 'battery':
      return batteryVoltage(job);
    case 'termDrop':
      return isBad(job, 'ENG.battTerm') ? 1.45 + Math.random() * 0.4 : 0.05 + Math.random() * 0.03;
    case 'starter50':
      return crankPostVoltage(job) - 0.35 + (Math.random() - 0.5) * 0.1;
    case 'charging':
      return chargingVoltage(job) + (Math.random() - 0.5) * 0.05;
    case 'maf': {
      const f = isBad(job, 'ENG.maf') ? 0.68 : 1;
      return (1.12 + e.throttle * 2.6) * f + (Math.random() - 0.5) * 0.03;
    }
    case 'tps':
      return 0.62 + (e.running ? e.throttle * 3.6 : 0) + (Math.random() - 0.5) * 0.01;
    case 'pumpSupply':
      return fuelSupplyOk(job) || unplugged(job, 'ENG.fuelPump') ? 12.1 - (job.engine.running ? 0 : 0.2) : 0;
    case 'rps': {
      const prof = engineProfile(job);
      return isBad(job, 'ENG.rps') ? 0.3 + Math.random() * 3.8 : 0.5 + (prof.railActual / 180) * 4;
    }
    default:
      return null;
  }
}

export function readTestPoint(job: Job, partId: string, tp: TestPoint): MeterReading {
  const part = job.parts[partId];
  const unit = tp.unit;
  const res = (r: Partial<MeterReading>): MeterReading => ({ valid: false, value: null, display: '----', unit, ...r });
  const connPart = job.parts[tp.connectorOf ?? partId];
  const onBench = part && !part.installed && (tp.mode === 'OHM' || tp.mode === 'CONT') && tp.dependsOn.length === 1 && tp.dependsOn[0] === partId;

  if (!onBench) {
    if (part && !part.installed) {
      if ((part.kind === 'fuse' || part.kind === 'relay') && (tp.mode === 'OHM' || tp.mode === 'CONT'))
        return res({ warn: 'Este punto se mide con la pieza retirada.' });
      return res({ warn: 'La pieza está desmontada: este punto de prueba requiere la pieza montada.' });
    }
    if ((part?.kind === 'fuse' || part?.kind === 'relay') && (tp.mode === 'OHM' || tp.mode === 'CONT'))
      return res({ warn: 'Retira la pieza de la caja (Mano → Desmontar) para medirla en el banco.' });
    if (tp.needs?.connector && connPart?.connector) {
      const isConn = connPart.connector.connected;
      if (tp.needs.connector === 'connected' && !isConn) return res({ warn: `Conecta el ${connPart.connector.label.toLowerCase()} para esta medición.` });
      if (tp.needs.connector === 'disconnected' && isConn) return res({ warn: `Desconecta el ${connPart.connector.label.toLowerCase()} para medir en el terminal.` });
    }
    const powered = keyPowered(job) || job.engine.running;
    if ((tp.mode === 'OHM' || tp.mode === 'CONT') && powered && tp.needs?.connector !== 'disconnected')
      return res({ warn: 'No midas resistencia en un circuito energizado: lleva el contacto a OFF.' });
    if (tp.needs?.key === 'OFF' && powered) return res({ warn: 'Esta prueba se hace con el contacto en OFF.' });
    if (tp.needs?.key === 'ON' && !powered) return res({ warn: 'Pon el contacto en ON (cabina) para medir alimentación.' });
    if (tp.needs?.engine === 'running' && !job.engine.running) return res({ warn: 'Arranca el motor para esta medición.' });
    if (tp.needs?.engine === 'crank' && job.key !== 'START') return res({ warn: 'Esta medición se toma mientras alguien da arranque (llave en START).' });
    if (tp.needs?.engine === 'crankOrRun' && !job.engine.running && !job.engine.cranking) return res({ warn: 'Da arranque (llave en START) o mantén el motor en marcha.' });
  }

  if (tp.dynamic) {
    if (tp.dynamic !== 'battery' && !batteryOn(job)) return { valid: true, value: 0, display: '0.00', unit };
    const bad = tp.dependsOn.find((id) => isBad(job, id) && tp.badValues?.[id] != null);
    const v = bad ? (tp.badValues![bad] as number) : dynamicValue(job, tp);
    if (v != null) return { valid: true, value: v, display: v.toFixed(2), unit: 'V' };
  }
  if ((tp.mode === 'VDC' || tp.mode === 'SCOPE') && !batteryOn(job)) return { valid: true, value: 0, display: '0.00', unit };
  // Referencias de 5 V salen de la ECU
  if (tp.mode === 'VDC' && tp.nominal[0] >= 4.5 && tp.nominal[1] <= 5.5 && !ecuPowered(job)) return { valid: true, value: 0, display: '0.00', unit };

  const badId = tp.dependsOn.find((id) => isBad(job, id) && (tp.badValues?.[id] != null || ELECTRICAL_MODES.includes(job.parts[id].faultMode ?? 'worn')));
  const raw: number | 'OL' = badId ? tp.badValues?.[badId] ?? 'OL' : jitter(tp.good);
  if (raw === 'OL') return { valid: true, value: 'OL', display: 'O.L', unit, beep: false };
  const v = badId ? jitter(raw, 0.04) : raw;
  let display: string;
  if (unit === 'Ω') display = formatOhm(v).replace(' Ω', '').replace(' kΩ', 'k');
  else display = v.toFixed(2);
  return { valid: true, value: v, display, unit, beep: tp.mode === 'CONT' && v < 1.5 };
}

export interface ScopeReading {
  valid: boolean;
  warn?: string;
  wave?: WaveType;
  fault: FaultMode | 'unplugged' | null;
  cylinder?: number;
}

const SCOPE_VISIBLE: FaultMode[] = [...ELECTRICAL_MODES, 'stuck', 'weak'];

export function readScope(job: Job, partId: string, tp: TestPoint): ScopeReading {
  const r = readTestPoint(job, partId, { ...tp, mode: 'VDC', dynamic: undefined });
  if (!r.valid) return { valid: false, warn: r.warn, fault: null };
  if (!batteryOn(job)) return { valid: true, wave: tp.wave, fault: 'open' };
  const badId = tp.dependsOn.find((id) => isBad(job, id) && SCOPE_VISIBLE.includes(job.parts[id].faultMode ?? 'worn'));
  let fault: ScopeReading['fault'] = badId ? job.parts[badId].faultMode ?? 'open' : null;
  const cyl = job.parts[partId]?.cylinder;
  if (tp.wave === 'ignitionPrimary' && partId === 'ENG.coilpack' && fault) fault = 'open';
  return { valid: true, wave: tp.wave, fault, cylinder: cyl };
}

// ---------------------------------------------------------------------
// Frenos, testigos y datos en vivo
// ---------------------------------------------------------------------
export const hydraulicOpen = (job: Job, c: Corner) => {
  const l = job.parts[`${c}.line`];
  return !!l && (!l.installed || l.fastener?.state === 'removed');
};

/** Recorrido del pedal 0..1 (1 = al fondo). */
export function pedalTravelFor(job: Job): number {
  if (CORNERS.some((c) => hydraulicOpen(job, c))) return 1;
  const maxAir = Math.max(...CORNERS.map((c) => job.brake.air[c]));
  const avgAir = CORNERS.reduce((a, c) => a + job.brake.air[c], 0) / 4;
  const leak = CORNERS.some((c) => isBad(job, `${c}.caliper`) || isBad(job, `${c}.wcyl`)) ? 0.08 : 0;
  return Math.min(1, 0.3 + maxAir * 0.0045 + avgAir * 0.0025 + leak);
}

export interface Lamps {
  mil: boolean;
  milBlink: boolean;
  battery: boolean;
  oil: boolean;
  brake: boolean;
  glow: boolean;
  abs: boolean;
  temp: boolean;
  eps: boolean;
}

export function warningLamps(job: Job, now: number): Lamps {
  const off: Lamps = { mil: false, milBlink: false, battery: false, oil: false, brake: false, glow: false, abs: false, temp: false, eps: false };
  if (!keyPowered(job) && !job.engine.running) return off;
  const running = job.engine.running;
  const diesel = isDiesel(job);
  const lowFluid = job.brake.reservoirPct < job.brake.minPct;
  if (!running) {
    const glowPhase = diesel && job.engine.coolantC < 60 && ecuPowered(job);
    return { mil: ecuPowered(job), milBlink: false, battery: true, oil: true, brake: true, glow: glowPhase, abs: true, temp: false, eps: true };
  }
  const prof = engineProfile(job);
  const altBad = chargingVoltage(job) < 13;
  const lowOil = job.engine.oilPct < 22 && job.engine.rpm < 1100 && job.engine.coolantC > 40 && Math.floor(now / 450) % 3 !== 0;
  return {
    mil: job.dtcStored.length > 0,
    milBlink: prof.misfire.length > 0 && job.engine.throttle > 0.2 && Math.floor(now / 300) % 2 === 0,
    battery: altBad,
    oil: lowOil || job.engine.oilPct < 8,
    brake: lowFluid || job.handbrake,
    glow: false,
    abs: false,
    temp: job.engine.coolantC > 108,
    eps: false,
  };
}

/** Datos en vivo del escáner. */
export function liveData(job: Job): LiveRow[] {
  const A = ARCHS[job.archId];
  const e = job.engine;
  const prof = engineProfile(job);
  const running = e.running;
  const rows: LiveRow[] = [
    { label: 'RPM motor', value: running || e.cranking ? (ckpOk(job) ? Math.round(e.rpm).toString() : '0') : '0', unit: 'rpm', warn: e.cranking && !ckpOk(job) },
    { label: 'Sincronismo CKP / CMP', value: ckpOk(job) ? (e.running || e.cranking ? (broken(job, 'ENG.cmp') ? 'SOLO CKP' : 'SÍ') : '—') : 'NO', warn: (!ckpOk(job) || broken(job, 'ENG.cmp')) && (e.cranking || e.running) },
    { label: 'Temp. refrigerante (ECT)', value: e.coolantC.toFixed(0), unit: '°C' },
    { label: 'Voltaje del sistema', value: batteryVoltage(job).toFixed(1), unit: 'V', warn: running && chargingVoltage(job) < 13.3 },
    { label: 'Pedal acelerador / TPS', value: (e.throttle * 100).toFixed(0), unit: '%' },
  ];
  if (A.fuel === 'bencina') {
    const mafGs = running ? ((A.spec.mafIdleGs?.[0] ?? 3) + 0.6 + e.throttle * 38) * (isBad(job, 'ENG.maf') ? 0.66 : 1) : 0;
    const o2 = running ? (isBad(job, 'ENG.o2') ? 0.44 + Math.random() * 0.03 : 0.1 + Math.random() * 0.8) : 0.45;
    rows.push(
      { label: 'Flujo de aire (MAF)', value: mafGs.toFixed(1), unit: 'g/s', warn: running && isBad(job, 'ENG.maf') },
      { label: 'Presión absoluta múltiple (MAP)', value: (running ? 32 + e.throttle * 55 + prof.rough * 8 : 101).toFixed(0), unit: 'kPa' },
      { label: 'Ralentí deseado / real', value: running ? `${A.spec.idleRpm} / ${Math.round(e.rpm)}` : '—', unit: 'rpm', warn: running && e.throttle < 0.05 && e.rpm < A.spec.idleRpm - 90 },
      { label: 'Ancho de pulso de inyección', value: running ? (2.9 + e.throttle * 4 + (prof.stft > 10 ? 0.5 : 0)).toFixed(2) : '0.00', unit: 'ms' },
      { label: 'Avance de encendido', value: running ? (10 + e.throttle * 18).toFixed(1) : '0.0', unit: '°APMS' },
      { label: 'Sonda lambda B1S1', value: o2.toFixed(2), unit: 'V', warn: running && isBad(job, 'ENG.o2') },
      { label: 'Corrección corto plazo (STFT)', value: running ? prof.stft.toFixed(1) : '0.0', unit: '%', warn: running && Math.abs(prof.stft) > 8 },
      { label: 'Corrección largo plazo (LTFT)', value: running ? (prof.stft * 0.7).toFixed(1) : '0.0', unit: '%', warn: running && Math.abs(prof.stft) > 10 },
    );
  } else {
    rows.push(
      { label: 'Presión de riel DESEADA', value: running || e.cranking ? prof.railDesired.toFixed(1) : '0.0', unit: 'MPa' },
      { label: 'Presión de riel REAL', value: running || e.cranking ? prof.railActual.toFixed(1) : '0.0', unit: 'MPa', warn: running && prof.railDesired - prof.railActual > 6 },
      { label: 'Ciclo de trabajo SCV', value: running ? (prof.limp ? 78 : 38 + e.throttle * 20).toFixed(0) : '0', unit: '%', warn: running && prof.limp },
      { label: 'Presión turbo (MAP)', value: running ? (101 + e.throttle * (prof.limp ? 15 : 95)).toFixed(0) : '101', unit: 'kPa' },
      { label: 'Caudal de inyección', value: running ? (6 + e.throttle * 38).toFixed(1) : '0.0', unit: 'mm³/c' },
      { label: 'Bujías incandescentes', value: e.coolantC < 60 && keyPowered(job) ? 'ACTIVAS' : 'INACTIVAS' },
      { label: 'Modo emergencia (limp)', value: running && prof.limp ? 'ACTIVO' : 'NO', warn: running && prof.limp },
    );
  }
  for (let n = 1; n <= 4; n++) rows.push({ label: `Contador de fallas de encendido cil. ${n}`, value: String(e.misfireCounts[n - 1]), warn: e.misfireCounts[n - 1] > 5 });
  return rows;
}

/** Resultado de la prueba de ruta según el estado real del vehículo. */
export function analyzeRoadTest(job: Job): RoadTestResult {
  const A = ARCHS[job.archId];
  const events: RoadTestResult['events'] = [];
  const findings: string[] = [];
  const prof = engineProfile(job);
  let ok = true;
  const add = (at: number, text: string, level: 'info' | 'ok' | 'warn' | 'crit' = 'info') => {
    events.push({ at, text, level });
    if (level === 'warn' || level === 'crit') {
      findings.push(text);
      ok = false;
    }
  };
  add(0.4, 'Saliendo del taller… motor en marcha, cinturón puesto.');
  if (job.handbrake) add(0.9, 'Partiste con el freno de mano puesto: huele a balata recalentada.', 'warn');
  // Motor
  if (prof.misfire.length) add(1.6, `Tironeo y vibración al acelerar; el check parpadea (falla de encendido en cil. ${prof.misfire.join(', ')}).`, 'crit');
  else if (prof.limp) add(1.6, 'Sobre 2.500 rpm el motor se queda sin fuerza: entra en modo emergencia.', 'crit');
  else if (prof.hesitation) add(1.6, 'Al acelerar a fondo el motor se ahoga un instante y en la subida le falta fuerza.', 'crit');
  else add(1.6, 'Aceleración pareja, sin tirones ni pérdida de potencia.', 'ok');
  if (carbonPlugs(job) >= 3) add(1.9, 'Respuesta perezosa del motor y leve tironeo en baja.', 'warn');
  if (prof.smoke && (A.fuel === 'diesel' ? job.engine.coolantC < 45 : true) && prof.smoke.includes('azul')) add(2.2, prof.smoke, 'warn');
  else if (prof.smoke && A.fuel === 'diesel' && job.engine.coolantC < 45) add(2.2, prof.smoke, 'warn');
  if (chargingVoltage(job) < 13) add(2.6, 'El testigo de carga (batería) se enciende andando y las luces bajan de intensidad.', 'crit');
  // Frenos
  const travel = pedalTravelFor(job);
  if (travel > 0.62) add(3.2, 'Frenando en bajada: el pedal se va largo y esponjoso, la distancia de frenado aumenta.', 'crit');
  const has = (k: string) => CORNERS.filter((c) => job.parts[`${c}.${k}`] && isBad(job, `${c}.${k}`));
  const padsBad = has('pads');
  const discBad = has('disc');
  const warped = discBad.filter((c) => job.parts[`${c}.disc`].faultMode === 'warped');
  const caliperBad = has('caliper');
  const flexBad = has('line');
  const rearBad = CORNERS.some((c) => isBad(job, `${c}.shoes`) || isBad(job, `${c}.wcyl`) || isBad(job, `${c}.drum`));
  if (padsBad.length) add(3.8, 'Chillido metálico agudo al frenar (testigo acústico de pastillas).', 'warn');
  if (warped.length) add(4.0, 'Al frenar fuerte vibra el volante y el pedal pulsa (discos alabeados).', 'warn');
  else if (discBad.length) add(4.0, 'Raspado metálico al frenar y frenada más larga.', 'warn');
  if (caliperBad.length) add(4.4, `Al frenar el vehículo tira hacia el lado ${caliperBad[0][1] === 'L' ? 'derecho' : 'izquierdo'}.`, 'warn');
  if (flexBad.length) add(4.5, `Al frenar tira hacia el lado ${flexBad[0][1] === 'L' ? 'izquierdo' : 'derecho'} y esa rueda queda caliente y frenada.`, 'warn');
  if (rearBad) add(4.8, 'Ruido atrás y el freno de mano no sujeta en la pendiente.', 'warn');
  if (travel <= 0.62 && !padsBad.length && !discBad.length && !caliperBad.length && !flexBad.length && !rearBad) add(4.2, 'Frenado firme y recto, pedal alto. Freno de mano sujeta.', 'ok');
  // Tren delantero y suspensión
  const cvBad = (['FL', 'FR'] as Corner[]).filter((c) => isBad(job, `${c}.cv`));
  if (cvBad.length) add(5.6, 'Curva cerrada en el estacionamiento: CLAC-CLAC-CLAC adelante.', 'crit');
  const steer = (['FL', 'FR'] as Corner[]).some((c) => isBad(job, `${c}.tierod`) || isBad(job, `${c}.axial`));
  if (steer) add(5.9, 'El volante tiene juego y en calles con hoyos se siente un golpeteo en la dirección.', 'warn');
  const bjBad = (['FL', 'FR'] as Corner[]).some((c) => isBad(job, `${c}.balljoint`));
  if (bjBad) add(6.3, 'Golpe seco adelante al pasar un lomo de toro.', 'warn');
  const shockBad = CORNERS.filter((c) => isBad(job, `${c}.shock`));
  if (shockBad.length) add(6.6, 'Después del lomo de toro la carrocería rebota varias veces y se inclina en las curvas.', 'warn');
  if (!cvBad.length && !steer && !bjBad && !shockBad.length) add(6.0, 'Curvas cerradas y lomos de toro: sin ruidos ni rebotes.', 'ok');
  // Ralentí al detenerse
  if (isBad(job, 'ENG.throttle')) add(7.2, 'En el semáforo las RPM caen bajo lo normal y el motor casi se apaga.', 'warn');
  if (job.engine.oilPct < 22) add(7.4, 'Detenido en ralentí, el testigo de aceite parpadea.', 'crit');
  // Torque de ruedas
  const looseWheels = CORNERS.filter((c) => {
    const f = job.parts[`${c}.wheel`]?.fastener;
    return f && f.state === 'snug' && !f.torqued;
  });
  if (looseWheels.length) add(7.8, 'Se siente un leve "tac" en una rueda al partir: revisar apriete de tuercas.', 'warn');
  // Testigos
  const lit = [job.dtcStored.length > 0 && 'Check engine', job.brake.reservoirPct < job.brake.minPct && 'Freno'].filter(Boolean);
  if (lit.length) add(8.4, `Testigos encendidos en el tablero: ${lit.join(', ')}.`, 'warn');
  else add(8.4, 'Tablero sin testigos encendidos.', 'ok');
  add(9.2, ok ? 'Regreso al taller: vehículo OK para entrega.' : 'Regreso al taller: el vehículo NO está listo para entregar.', ok ? 'ok' : 'crit');
  return { at: Date.now(), ok, events, findings };
}

export function compressionValue(job: Job, cyl: number): number {
  const s = ARCHS[job.archId].spec;
  const seed = (cyl * 37 + job.id.charCodeAt(0)) % 7;
  const base = s.compNominal * (0.95 + seed * 0.011);
  return Math.round((isBad(job, `ENG.cyl${cyl}`) ? s.compNominal * 0.6 : base) * 10) / 10;
}

export function fuelPressure(job: Job): number {
  const A = ARCHS[job.archId];
  if (!batteryOn(job)) return 0.4;
  if (!fuelSupplyOk(job)) return 0;
  const weak = modeOf(job, 'ENG.fuelPump') === 'weak';
  const base = weak ? 2.1 : (A.spec.fuelBar?.[0] ?? 3) + 0.45;
  if (job.engine.running) return base - 0.1 - (weak ? job.engine.throttle * 0.6 : 0) + Math.random() * 0.04;
  if (job.key === 'ON' || job.engine.cranking) return base + Math.random() * 0.03;
  return weak ? 1.2 : 2.7;
}

export function fuelGaugeValue(job: Job): { valid: boolean; value: number; unit: string; warn?: string } {
  const A = ARCHS[job.archId];
  if (!job.fuelGauge) return { valid: false, value: 0, unit: 'bar', warn: 'Conecta el manómetro: haz clic en el riel (bencina) o en el filtro (diésel).' };
  if (A.fuel === 'bencina') return { valid: true, value: fuelPressure(job), unit: 'bar' };
  if (!job.engine.running && !job.engine.cranking) return { valid: true, value: 0, unit: 'bar' };
  const clogged = isBad(job, 'ENG.fuelFilter');
  return { valid: true, value: (clogged ? -0.55 : -0.12) - job.engine.throttle * (clogged ? 0.2 : 0.06) + (Math.random() - 0.5) * 0.02, unit: 'bar' };
}
