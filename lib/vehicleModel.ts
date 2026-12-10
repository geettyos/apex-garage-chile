/* =====================================================================
 * Modelo físico/derivado del vehículo: arranque, DTC, datos en vivo,
 * lecturas de instrumentos, pedal de freno, testigos y prueba de ruta.
 * Todo se calcula a partir del estado de las piezas (verdad de terreno).
 * ===================================================================== */
import type { Corner, FaultMode, Job, LiveRow, MeterReading, RoadTestResult, TestPoint, VehiclePart, WaveType } from '@/types/simulator';
import { CORNERS } from '@/types/simulator';
import { ARCHS } from '@/data/vehicles';
import { formatOhm } from '@/lib/format';

export const partBad = (p?: VehiclePart) => !!p && p.faulty && !p.isNew && !p.repaired;
export const isBad = (job: Job, id: string) => partBad(job.parts[id]);
const missing = (job: Job, id: string) => !!job.parts[id] && !job.parts[id].installed;
const unplugged = (job: Job, id: string) => !!job.parts[id]?.connector && !job.parts[id].connector!.connected;
const broken = (job: Job, id: string) => isBad(job, id) || missing(job, id) || unplugged(job, id);

export const batteryOn = (job: Job) => job.parts['ENG.battery']?.connector?.connected !== false;
export const keyPowered = (job: Job) => batteryOn(job) && (job.key === 'ON' || job.key === 'START');
export const isDiesel = (job: Job) => ARCHS[job.archId].fuel === 'diesel';

export function ckpOk(job: Job) {
  return !['ENG.ckp', 'ENG.ckpConn', 'ENG.ckpHarness'].some((id) => broken(job, id));
}

/** Motivo de falla por cilindro (null = cilindro sano). */
export function cylinderFaults(job: Job): (string | null)[] {
  const A = ARCHS[job.archId];
  const out: (string | null)[] = [];
  for (let n = 1; n <= 4; n++) {
    let r: string | null = null;
    if (A.fuel === 'diesel') {
      if (broken(job, `ENG.inj${n}`)) r = 'inyector';
    } else {
      if (broken(job, `ENG.inj${n}`)) r = 'inyector';
      if (A.ignition === 'cop' && broken(job, `ENG.coil${n}`)) r = 'bobina';
      if (A.ignition === 'coilPack' && broken(job, 'ENG.coilpack')) r = 'bobina';
      if (broken(job, `ENG.plug${n}`)) r = 'bujía';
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

export interface EngineProfile {
  canCrank: boolean;
  canStart: boolean;
  reason?: string;
  crankMs: number;
  idleRpm: number;
  rough: number;
  misfire: number[];
  limp: boolean;
  railDesired: number;
  railActual: number;
  smoke: string | null;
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
  const base: EngineProfile = {
    canCrank: batteryOn(job),
    canStart: false,
    crankMs: diesel ? 1300 : 900,
    idleRpm: A.spec.idleRpm,
    rough: 0,
    misfire: effMisfire,
    limp: false,
    railDesired: 0,
    railActual: 0,
    smoke: null,
  };
  if (!batteryOn(job)) return { ...base, reason: 'Batería desconectada: no hay energía.' };
  if (!ckpOk(job)) return { ...base, canCrank: true, reason: 'Sin señal de RPM (CKP): la ECU no comanda inyección ni encendido.' };
  if (diesel && missing(job, 'ENG.fuelFilter')) return { ...base, canCrank: true, reason: 'Filtro de petróleo desmontado.' };
  if (diesel && !job.engine.fuelPrimed) return { ...base, canCrank: true, reason: 'Aire en el sistema de baja presión (falta cebar con el bombín).' };
  if (misfire.length >= 3) return { ...base, canCrank: true, reason: 'Demasiados cilindros sin aporte.' };

  let crankMs = base.crankMs;
  if (broken(job, 'ENG.cmp')) crankMs += 1500;
  let railDesired = 0;
  let railActual = 0;
  let limp = false;
  let smoke: string | null = null;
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
  const rough = Math.min(1, effMisfire.length * 0.4);
  return { ...base, canStart: true, crankMs, rough, limp, railDesired, railActual, smoke, misfire: effMisfire };
}

/** DTC activos según la fase: estáticos (KOEO), en arranque o con motor en marcha. */
export function activeDtcs(job: Job, phase: 'static' | 'crank' | 'run'): string[] {
  const A = ARCHS[job.archId];
  const codes = new Set<string>();
  if (!ckpOk(job) && phase !== 'static') codes.add('P0335');
  if (!ckpOk(job) && phase === 'static') codes.add('P0335');
  if (broken(job, 'ENG.cmp')) codes.add('P0340');
  for (let n = 1; n <= 4; n++) {
    if (A.fuel === 'bencina') {
      if (A.ignition === 'cop' && (isBad(job, `ENG.coil${n}`) || unplugged(job, `ENG.coil${n}`))) codes.add(`P035${n}`);
      if (isBad(job, `ENG.inj${n}`) || unplugged(job, `ENG.inj${n}`)) codes.add(`P020${n}`);
    } else {
      if (isBad(job, `ENG.inj${n}`) || unplugged(job, `ENG.inj${n}`)) codes.add(`P020${n}`);
      if (isBad(job, `ENG.glow${n}`) || unplugged(job, `ENG.glow${n}`)) codes.add(`P067${n}`);
    }
  }
  if (phase === 'run' || phase === 'static') {
    const mf = cylinderFaults(job);
    let any = false;
    mf.forEach((r, i) => {
      if (r) {
        codes.add(`P030${i + 1}`);
        any = true;
      }
    });
    if (any) codes.add('P0300');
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

export function batteryVoltage(job: Job): number {
  if (!batteryOn(job)) return 12.6;
  const n = (Math.random() - 0.5) * 0.06;
  if (job.engine.cranking) return 10.3 + n * 4;
  if (job.engine.running) return 14.15 + n;
  if (job.key === 'ON') return 12.32 + n;
  return 12.62 + n;
}

const jitter = (v: number, pct = 0.012) => v * (1 + (Math.random() - 0.5) * 2 * pct);

export function readTestPoint(job: Job, partId: string, tp: TestPoint): MeterReading {
  const part = job.parts[partId];
  const unit = tp.unit;
  const res = (r: Partial<MeterReading>): MeterReading => ({ valid: false, value: null, display: '----', unit, ...r });
  const connPart = job.parts[tp.connectorOf ?? partId];
  const onBench = part && !part.installed && (tp.mode === 'OHM' || tp.mode === 'CONT') && tp.dependsOn.length === 1 && tp.dependsOn[0] === partId;

  if (!onBench) {
    if (part && !part.installed) return res({ warn: 'La pieza está desmontada: este punto de prueba requiere la pieza montada.' });
    if (tp.needs?.connector && connPart?.connector) {
      const isConn = connPart.connector.connected;
      if (tp.needs.connector === 'connected' && !isConn) return res({ warn: `Conecta el ${connPart.connector.label} para esta medición.` });
      if (tp.needs.connector === 'disconnected' && isConn) return res({ warn: `Desconecta el ${connPart.connector.label} para medir en el terminal.` });
    }
    const powered = keyPowered(job) || job.engine.running;
    if ((tp.mode === 'OHM' || tp.mode === 'CONT') && powered && tp.needs?.connector !== 'disconnected')
      return res({ warn: 'No midas resistencia en un circuito energizado: lleva el contacto a OFF.' });
    if (tp.needs?.key === 'OFF' && powered) return res({ warn: 'Esta prueba se hace con contacto OFF.' });
    if (tp.needs?.key === 'ON' && !powered) return res({ warn: 'Pon el contacto en ON para medir alimentación.' });
    if (tp.needs?.engine === 'running' && !job.engine.running) return res({ warn: 'Arranca el motor para esta medición.' });
    if (tp.needs?.engine === 'crankOrRun' && !job.engine.running && !job.engine.cranking)
      return res({ warn: 'Da arranque (llave en START) o mantén el motor en marcha.' });
  }

  if (tp.dynamic === 'battery') {
    const v = batteryVoltage(job);
    return { valid: true, value: v, display: v.toFixed(2), unit: 'V' };
  }
  if ((tp.mode === 'VDC' || tp.mode === 'SCOPE') && !batteryOn(job)) {
    return { valid: true, value: 0, display: '0.00', unit };
  }
  if (tp.dynamic === 'rps') {
    const prof = engineProfile(job);
    const v = isBad(job, 'ENG.rps') ? 0.3 + Math.random() * 3.8 : 0.5 + (prof.railActual / 180) * 4;
    return { valid: true, value: v, display: v.toFixed(2), unit: 'V' };
  }
  const bad = tp.dependsOn.find((id) => isBad(job, id));
  const raw: number | 'OL' = bad ? tp.badValues?.[bad] ?? 'OL' : jitter(tp.good);
  if (raw === 'OL') return { valid: true, value: 'OL', display: 'O.L', unit, beep: false };
  const v = bad ? jitter(raw, 0.04) : raw;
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

export function readScope(job: Job, partId: string, tp: TestPoint): ScopeReading {
  const r = readTestPoint(job, partId, { ...tp, mode: 'VDC', dynamic: undefined });
  if (!r.valid) return { valid: false, warn: r.warn, fault: null };
  if (!batteryOn(job)) return { valid: true, wave: tp.wave, fault: 'open' };
  const badId = tp.dependsOn.find((id) => isBad(job, id));
  const fault = badId ? job.parts[badId].faultMode ?? 'open' : null;
  return { valid: true, wave: tp.wave, fault, cylinder: job.parts[partId]?.cylinder };
}

/** Recorrido del pedal 0..1 (1 = al fondo). */
export function pedalTravelFor(job: Job): number {
  const lineOpen = CORNERS.some((c) => job.parts[`${c}.line`]?.fastener?.state === 'removed');
  if (lineOpen) return 1;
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
}

export function warningLamps(job: Job, now: number): Lamps {
  const off: Lamps = { mil: false, milBlink: false, battery: false, oil: false, brake: false, glow: false, abs: false, temp: false };
  if (!keyPowered(job) && !job.engine.running) return off;
  const running = job.engine.running;
  const diesel = isDiesel(job);
  const lowFluid = job.brake.reservoirPct < job.brake.minPct;
  if (!running) {
    const glowPhase = diesel && job.engine.coolantC < 60;
    return { mil: true, milBlink: false, battery: true, oil: true, brake: true, glow: glowPhase, abs: true, temp: false };
  }
  const prof = engineProfile(job);
  return {
    mil: job.dtcStored.length > 0,
    milBlink: prof.misfire.length > 0 && job.engine.throttle > 0.2 && Math.floor(now / 300) % 2 === 0,
    battery: false,
    oil: false,
    brake: lowFluid,
    glow: false,
    abs: false,
    temp: job.engine.coolantC > 108,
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
    { label: 'Sincronismo CKP / CMP', value: ckpOk(job) ? (e.running || e.cranking ? 'SÍ' : '—') : 'NO', warn: !ckpOk(job) && (e.cranking || e.running) },
    { label: 'Temp. refrigerante (ECT)', value: e.coolantC.toFixed(0), unit: '°C' },
    { label: 'Voltaje sistema', value: batteryVoltage(job).toFixed(1), unit: 'V' },
    { label: 'Pedal acelerador', value: (e.throttle * 100).toFixed(0), unit: '%' },
  ];
  if (A.fuel === 'bencina') {
    const map = running ? 32 + e.throttle * 55 + prof.rough * 8 : 101;
    const stft = running ? (prof.misfire.some((n) => cylinderFaults(job)[n - 1] === 'inyector') ? 9.4 : prof.misfire.length ? -6.2 : 0.8) : 0;
    rows.push(
      { label: 'Presión absoluta múltiple (MAP)', value: map.toFixed(0), unit: 'kPa' },
      { label: 'Ancho de pulso inyección', value: running ? (2.9 + e.throttle * 4).toFixed(2) : '0.00', unit: 'ms' },
      { label: 'Avance de encendido', value: running ? (10 + e.throttle * 18).toFixed(1) : '0.0', unit: '°APMS' },
      { label: 'Corrección corto plazo (STFT B1)', value: stft.toFixed(1), unit: '%', warn: Math.abs(stft) > 8 },
      { label: 'Corrección largo plazo (LTFT B1)', value: running ? (stft * 0.6).toFixed(1) : '0.0', unit: '%' },
    );
  } else {
    rows.push(
      { label: 'Presión riel DESEADA', value: running || e.cranking ? prof.railDesired.toFixed(1) : '0.0', unit: 'MPa' },
      { label: 'Presión riel REAL', value: running || e.cranking ? prof.railActual.toFixed(1) : '0.0', unit: 'MPa', warn: running && prof.railDesired - prof.railActual > 6 },
      { label: 'Ciclo de trabajo SCV', value: running ? (prof.limp ? 78 : 38 + e.throttle * 20).toFixed(0) : '0', unit: '%', warn: running && prof.limp },
      { label: 'Presión turbo (MAP)', value: running ? (101 + e.throttle * (prof.limp ? 15 : 95)).toFixed(0) : '101', unit: 'kPa' },
      { label: 'Caudal de inyección', value: running ? (6 + e.throttle * 38).toFixed(1) : '0.0', unit: 'mm³/c' },
      { label: 'Bujías incandescentes', value: e.coolantC < 60 && keyPowered(job) ? 'ACTIVAS' : 'INACTIVAS' },
      { label: 'Modo emergencia (limp)', value: running && prof.limp ? 'ACTIVO' : 'NO', warn: running && prof.limp },
    );
  }
  for (let n = 1; n <= 4; n++) rows.push({ label: `Contador falla encendido cil. ${n}`, value: String(e.misfireCounts[n - 1]), warn: e.misfireCounts[n - 1] > 5 });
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
  // Motor
  if (prof.misfire.length) add(1.6, `Tironeo y vibración del motor al acelerar; el check parpadea (falla de encendido cil. ${prof.misfire.join(', ')}).`, 'crit');
  else if (prof.limp) add(1.6, 'Sobre 2.500 rpm el motor se queda sin fuerza: entra en modo emergencia.', 'crit');
  else add(1.6, 'Aceleración pareja, sin tirones ni pérdida de potencia.', 'ok');
  if (prof.smoke && A.fuel === 'diesel' && job.engine.coolantC < 45) add(2.2, prof.smoke, 'warn');
  // Frenos
  const travel = pedalTravelFor(job);
  if (travel > 0.62) add(3.2, 'Frenando en bajada: el pedal se va largo y esponjoso, la distancia de frenado aumenta.', 'crit');
  const padsBad = CORNERS.some((c) => job.parts[`${c}.pads`] && isBad(job, `${c}.pads`));
  const discBad = CORNERS.some((c) => job.parts[`${c}.disc`] && isBad(job, `${c}.disc`));
  const caliperBad = CORNERS.filter((c) => job.parts[`${c}.caliper`] && isBad(job, `${c}.caliper`));
  const rearBad = CORNERS.some((c) => isBad(job, `${c}.shoes`) || isBad(job, `${c}.wcyl`) || isBad(job, `${c}.drum`));
  if (padsBad) add(3.8, 'Chillido metálico agudo al frenar (testigo acústico de pastillas).', 'warn');
  if (discBad) add(4.2, 'Vibración en el manubrio y pedal pulsante al frenar fuerte.', 'warn');
  if (caliperBad.length) add(4.5, `Al frenar el vehículo tira hacia el lado ${caliperBad[0][1] === 'L' ? 'derecho' : 'izquierdo'}.`, 'warn');
  if (rearBad) add(4.8, 'Ruido metálico atrás y el freno de mano no sujeta en pendiente.', 'warn');
  if (travel <= 0.62 && !padsBad && !discBad && !caliperBad.length && !rearBad) add(4.2, 'Frenado firme y recto, pedal alto. Freno de mano sujeta.', 'ok');
  // Tren delantero
  const cvBad = (['FL', 'FR'] as Corner[]).filter((c) => isBad(job, `${c}.cv`));
  if (cvBad.length) add(5.8, `Curva cerrada en el estacionamiento: CLAC-CLAC-CLAC adelante, más fuerte al doblar a la ${cvBad[0] === 'FL' ? 'derecha' : 'izquierda'}.`, 'crit');
  const bjBad = (['FL', 'FR'] as Corner[]).some((c) => isBad(job, `${c}.balljoint`));
  if (bjBad) add(6.4, 'Golpe seco en la dirección al pasar un lomo de toro.', 'warn');
  if (!cvBad.length && !bjBad) add(6.0, 'Curvas cerradas y lomos de toro: sin ruidos en el tren delantero.', 'ok');
  // Torque de ruedas
  const looseWheels = CORNERS.filter((c) => {
    const f = job.parts[`${c}.wheel`]?.fastener;
    return f && f.state === 'snug' && !f.torqued;
  });
  if (looseWheels.length) add(7.0, 'Se percibe un leve "tac" en una rueda al partir: revisar apriete de tuercas.', 'warn');
  // Testigos
  const lamps = warningLamps(job, Date.now());
  const lit = [lamps.mil && 'Check engine', lamps.brake && 'Freno', lamps.temp && 'Temperatura'].filter(Boolean);
  if (lit.length) add(8.0, `Testigos encendidos en el tablero: ${lit.join(', ')}.`, 'warn');
  else add(8.0, 'Tablero sin testigos encendidos.', 'ok');
  add(9.0, ok ? 'Regreso al taller: vehículo OK para entrega.' : 'Regreso al taller: el vehículo NO está listo para entregar.', ok ? 'ok' : 'crit');
  return { at: Date.now(), ok, events, findings };
}

export function compressionValue(job: Job, cyl: number): number {
  const s = ARCHS[job.archId].spec;
  const seed = (cyl * 37 + job.id.charCodeAt(0)) % 7;
  return Math.round(s.compNominal * (0.95 + seed * 0.011) * 10) / 10;
}

export function fuelGaugeValue(job: Job): { valid: boolean; value: number; unit: string; warn?: string } {
  const A = ARCHS[job.archId];
  if (!job.fuelGauge) return { valid: false, value: 0, unit: 'bar', warn: 'Conecta el manómetro: haz clic en el riel (bencina) o en el filtro (diésel).' };
  if (A.fuel === 'bencina') {
    if (!batteryOn(job)) return { valid: true, value: 0.4, unit: 'bar' };
    const base = (A.spec.fuelBar?.[0] ?? 3) + 0.45;
    if (job.engine.running) return { valid: true, value: base - 0.1 + Math.random() * 0.04, unit: 'bar' };
    if (job.key === 'ON' || job.engine.cranking) return { valid: true, value: base + Math.random() * 0.03, unit: 'bar' };
    return { valid: true, value: 2.7, unit: 'bar' };
  }
  if (!job.engine.running && !job.engine.cranking) return { valid: true, value: 0, unit: 'bar' };
  const clogged = isBad(job, 'ENG.fuelFilter');
  return { valid: true, value: (clogged ? -0.55 : -0.12) - job.engine.throttle * (clogged ? 0.2 : 0.06) + (Math.random() - 0.5) * 0.02, unit: 'bar' };
}
