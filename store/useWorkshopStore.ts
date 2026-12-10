/* =====================================================================
 * APEX GARAGE CHILE — Motor lógico del taller (Zustand + Immer + persist)
 * - Validaciones secuenciales de desarme/armado (cero clics mágicos)
 * - Física de aire y nivel en el circuito de frenos
 * - Encendido, arranque, DTC, instrumentos y prueba de ruta
 * - Economía (CLP), Casa de Repuestos con delivery, reputación
 * - Audio sintetizado (Web Audio API) y evaluación detallada al entregar
 * ===================================================================== */
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import type {
  Corner,
  EvaluationReport,
  EvidenceType,
  FindingKind,
  Job,
  JobRecord,
  LogEntry,
  LogLevel,
  MeterMode,
  PartKind,
  RoadTestResult,
  ScopeChannel,
  StationId,
  ToolId,
  VehiclePart,
} from '@/types/simulator';
import { CORNERS, CORNER_SHORT } from '@/types/simulator';
import { ARCHS, CATALOG_MAP, TOOL_MAP, wrenchFor } from '@/data/vehicles';
import { SCENARIO_MAP } from '@/data/scenarios';
import { createJob } from '@/lib/jobFactory';
import { evaluateJob } from '@/lib/evaluation';
import { audio, type Sfx } from '@/lib/audio';
import { clamp, clp, uid } from '@/lib/format';
import { inspectionText, scopeObservation } from '@/lib/inspection';
import {
  activeDtcs,
  analyzeRoadTest,
  batteryOn,
  ckpOk,
  compressionValue,
  cylinderFaults,
  engineProfile,
  glowBadCylinders,
  isBad,
  keyPowered,
  pedalTravelFor,
  readScope,
  readTestPoint,
} from '@/lib/vehicleModel';

// ---------------------------------------------------------------------
// Tipos del store
// ---------------------------------------------------------------------
export interface Probe {
  partId: string;
  tpId: string;
  logged: boolean;
}

export type ModalId = 'manual' | 'store' | 'report' | 'newJob' | null;
export type HandAction = 'remove' | 'installOriginal' | 'installNew' | 'toggleConnector' | 'repair' | 'prime';
export type ActuatorTest = 'inj1' | 'inj2' | 'inj3' | 'inj4' | 'scv' | 'glow' | 'fan' | 'fuelPump';

export interface MeasureReadout {
  label: string;
  partLabel: string;
  value: number;
  nominal: number;
  limit: number;
  limitType: 'min' | 'max';
  out: boolean;
}

export interface WorkshopState {
  shopName: string;
  balance: number;
  reputation: number;
  jobsCompleted: number;
  history: JobRecord[];
  soundOn: boolean;
  job: Job | null;
  station: StationId;
  selectedTool: ToolId;
  torqueSetting: number;
  meterMode: MeterMode;
  selectedCorner: Corner;
  selectedPartId: string | null;
  log: LogEntry[];
  lastReport: EvaluationReport | null;
  // transitorio
  modal: ModalId;
  probeMenu: { partId: string; instrument: 'multimeter' | 'scope' } | null;
  meterProbe: Probe | null;
  scopeProbes: Record<ScopeChannel, Probe | null>;
  scopeChannel: ScopeChannel;
  roadTest: { active: boolean; startedAt: number; result: RoadTestResult } | null;
  lastMeasure: MeasureReadout | null;

  // acciones
  newJob: (scenarioId?: string, variantId?: string) => void;
  abandonJob: () => void;
  resetGame: () => void;
  setStation: (s: StationId) => void;
  selectTool: (t: ToolId) => void;
  setTorque: (nm: number) => void;
  setMeterMode: (m: MeterMode) => void;
  selectCorner: (c: Corner) => void;
  selectPart: (id: string | null) => void;
  openModal: (m: ModalId) => void;
  toggleSound: () => void;
  setShopName: (n: string) => void;
  applyTool: (partId: string) => void;
  handAction: (partId: string, action: HandAction) => void;
  setLift: (level: 0 | 1 | 2) => void;
  setKey: (pos: 'OFF' | 'ACC' | 'ON') => void;
  startCrank: () => void;
  releaseKey: () => void;
  pumpBrake: () => void;
  setThrottle: (v: number) => void;
  orderPart: (catalogId: string) => void;
  scanReadDtc: () => void;
  scanClearDtc: () => void;
  actuatorTest: (t: ActuatorTest) => void;
  attachProbe: (tpId: string) => void;
  detachProbe: (which: 'meter' | ScopeChannel) => void;
  setScopeChannel: (c: ScopeChannel) => void;
  closeProbeMenu: () => void;
  recordMeter: () => void;
  startRoadTest: () => void;
  finishRoadTest: () => void;
  closeRoadTest: () => void;
  deliverVehicle: () => void;
  tick: (dtMs: number) => void;
}

// ---------------------------------------------------------------------
// Utilidades internas
// ---------------------------------------------------------------------
const now = () => Date.now();

function pushLog(s: WorkshopState, level: LogLevel, text: string) {
  s.log.unshift({ id: uid(), t: now(), level, text });
  if (s.log.length > 90) s.log.length = 90;
}

function addFinding(job: Job, kind: FindingKind, text: string, ok?: boolean) {
  job.findings.unshift({ id: uid(), t: now(), kind, text, ok });
  if (job.findings.length > 80) job.findings.length = 80;
}

function addEvidence(p: VehiclePart | undefined, e: EvidenceType) {
  if (p && !p.evidence.includes(e)) p.evidence.push(e);
}

const markWork = (job: Job) => {
  job.lastWorkAt = now();
};

/** Piezas que no se ven sin desmontar lo exterior. */
const HIDDEN_KINDS: PartKind[] = ['pads', 'disc', 'bracket', 'shoes', 'wheelCylinder', 'sparkPlug', 'drum'];

function accessError(job: Job, p: VehiclePart): string | null {
  if (p.zone === 'ENGINE') {
    if (job.lift === 2) return 'Vehículo en altura total: baja a media altura o al piso para trabajar en el vano motor.';
    return null;
  }
  if (job.lift < (p.minLift ?? 1)) return 'Sube el vehículo en el elevador (media altura) para trabajar en ruedas, frenos y tren delantero.';
  return null;
}

function mergeDtcs(job: Job, codes: string[]) {
  for (const c of codes) if (!job.dtcStored.includes(c)) job.dtcStored.push(c);
  job.dtcStored.sort();
}

function fmtNominal(n: [number, number], unit: string) {
  const f = (v: number) => (unit === 'Ω' && v >= 1000 ? `${v / 1000}k` : `${v}`);
  return `${f(n[0])}–${f(n[1])} ${unit}`;
}

function noStartSymptom(job: Job): string {
  if (!ckpOk(job)) return 'Da arranque pero no parte. El tacómetro no se mueve durante el arranque.';
  if (ARCHS[job.archId].fuel === 'diesel' && !job.engine.fuelPrimed) return 'Da arranque pero no parte. El bombín de cebado se siente blando.';
  if (ARCHS[job.archId].fuel === 'diesel' && !job.parts['ENG.fuelFilter']?.installed) return 'Da arranque pero no parte (circuito de combustible abierto).';
  const mf = cylinderFaults(job).filter(Boolean).length;
  if (mf >= 3) return 'Da arranque, intenta partir pero no se sostiene: faltan varios cilindros.';
  return 'Da arranque pero no parte.';
}

const INITIAL = {
  shopName: 'Taller Apex — Maipú',
  balance: 450000,
  reputation: 3,
  jobsCompleted: 0,
  history: [] as JobRecord[],
  soundOn: true,
  job: null as Job | null,
  station: 'reception' as StationId,
  selectedTool: 'hand' as ToolId,
  torqueSetting: 100,
  meterMode: 'VDC' as MeterMode,
  selectedCorner: 'FL' as Corner,
  selectedPartId: null as string | null,
  log: [] as LogEntry[],
  lastReport: null as EvaluationReport | null,
  modal: null as ModalId,
  probeMenu: null as WorkshopState['probeMenu'],
  meterProbe: null as Probe | null,
  scopeProbes: { A: null, B: null } as Record<ScopeChannel, Probe | null>,
  scopeChannel: 'A' as ScopeChannel,
  roadTest: null as WorkshopState['roadTest'],
  lastMeasure: null as MeasureReadout | null,
};

// Almacenamiento con escritura diferida (evita escribir localStorage 10 veces por segundo)
const debouncedStorage: StateStorage = (() => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: [string, string] | null = null;
  const flush = () => {
    if (pending && typeof window !== 'undefined') window.localStorage.setItem(pending[0], pending[1]);
    pending = null;
    timer = null;
  };
  if (typeof window !== 'undefined') window.addEventListener('beforeunload', flush);
  return {
    getItem: (name) => (typeof window === 'undefined' ? null : window.localStorage.getItem(name)),
    setItem: (name, value) => {
      pending = [name, value];
      if (!timer) timer = setTimeout(flush, 1200);
    },
    removeItem: (name) => {
      if (typeof window !== 'undefined') window.localStorage.removeItem(name);
    },
  };
})();

// ---------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------
export const useWorkshopStore = create<WorkshopState>()(
  persist(
    immer((set, get) => {
      /** Ejecuta una mutación y luego reproduce los sonidos solicitados. */
      const act = (fn: (s: WorkshopState, fx: Sfx[]) => void) => {
        const fx: Sfx[] = [];
        set((s) => {
          fn(s as WorkshopState, fx);
        });
        fx.forEach((f) => audio.play(f));
      };
      const warn = (s: WorkshopState, fx: Sfx[], text: string) => {
        pushLog(s, 'warn', text);
        fx.push('error');
      };

      // ---------------- Lógica de piezas ----------------
      function doInspect(s: WorkshopState, job: Job, p: VehiclePart, fx: Sfx[]) {
        if (HIDDEN_KINDS.includes(p.kind)) {
          const blockers = p.blockedBy.filter((id) => job.parts[id]?.installed);
          if (blockers.length && p.installed) {
            warn(s, fx, `No se alcanza a ver ${p.label.toLowerCase()}: primero desmonta ${blockers.map((b) => job.parts[b].label).join(', ')}.`);
            return;
          }
        }
        p.inspected = true;
        addEvidence(p, 'visual');
        if (p.kind === 'wheel') {
          const c = p.zone;
          for (const k of ['balljoint', 'tierod', 'cv', 'boot', 'caliper', 'wcyl']) addEvidence(job.parts[`${c}.${k}`], 'visual');
        }
        const { text, alert } = inspectionText(job, p);
        pushLog(s, alert ? 'warn' : 'data', `👁 ${p.label}: ${text}`);
        if (alert) addFinding(job, 'inspeccion', `${p.label}: ${text}`, false);
        fx.push('click');
      }

      function doMeasure(s: WorkshopState, job: Job, p: VehiclePart, fx: Sfx[]) {
        const m = p.measurement;
        if (!m) {
          warn(s, fx, `El pie de metro no aplica sobre ${p.label.toLowerCase()}.`);
          return;
        }
        const blockers = m.requiresRemoved.filter((id) => job.parts[id]?.installed);
        if (blockers.length) {
          warn(s, fx, `Para medir ${m.label.toLowerCase()} debes desmontar: ${blockers.map((b) => job.parts[b].label).join(', ')}.`);
          return;
        }
        const base = p.isNew ? m.nominal : m.actual;
        const v = Math.round((base + (Math.random() - 0.5) * 0.04) * 100) / 100;
        const out = m.limitType === 'min' ? v < m.limit : v > m.limit;
        p.measuredValue = v;
        addEvidence(p, 'measure');
        s.lastMeasure = { label: m.label, partLabel: p.label, value: v, nominal: m.nominal, limit: m.limit, limitType: m.limitType, out };
        const txt = `${p.label} — ${m.label}: ${v.toFixed(2)} mm (nominal ${m.nominal.toFixed(1)} / ${m.limitType === 'min' ? 'mín.' : 'máx.'} ${m.limit.toFixed(1)} mm) → ${out ? 'FUERA DE NORMA' : 'EN NORMA'}`;
        pushLog(s, out ? 'warn' : 'data', `📏 ${txt}`);
        addFinding(job, 'medicion', txt, !out);
        fx.push('beep');
      }

      function doTorque(s: WorkshopState, job: Job, p: VehiclePart, fx: Sfx[]) {
        const f = p.fastener;
        if (p.kind === 'bleeder') {
          warn(s, fx, `El despiche se aprieta con llave punta corona ${p.bleeder?.sizeMm} mm (${p.bleeder?.torqueNm} Nm, apriete suave).`);
          return;
        }
        if (!f) {
          warn(s, fx, `${p.label} no tiene pernos con torque especificado.`);
          return;
        }
        if (!p.installed) {
          warn(s, fx, 'La pieza está desmontada: móntala y aproxima los pernos antes del torque.');
          return;
        }
        if (f.state === 'removed') {
          warn(s, fx, `Primero presenta y aproxima ${f.label} (${f.tools.map((t) => TOOL_MAP[t].short).join(' / ')}).`);
          return;
        }
        if (f.state === 'factory') {
          pushLog(s, 'info', `${f.label}: conserva el apriete de fábrica (no fue intervenido).`);
          fx.push('click');
          return;
        }
        if (!f.torqueRequired) {
          pushLog(s, 'info', `${f.label}: apriete a mano firme, sin torque especificado.`);
          return;
        }
        const set = s.torqueSetting;
        const spec = f.torqueNm;
        f.appliedNm = set;
        fx.push('torque');
        if (set < spec * 0.92) {
          pushLog(s, 'warn', `Torque insuficiente en ${f.label}: ${set} Nm < ${spec} Nm especificados. El torquímetro hizo click antes de tiempo.`);
          return;
        }
        if (set > spec * 1.12) {
          f.torqued = true;
          if (!f.overTorqued) {
            f.overTorqued = true;
            job.penalties.push({ id: uid(), text: `Sobretorque ${f.label}: ${set} Nm (spec ${spec} Nm)`, points: -2 });
          }
          pushLog(s, 'crit', `¡Sobretorque! ${f.label} a ${set} Nm (especificado ${spec} Nm). Riesgo de estirar o cortar el perno/espárrago.`);
          fx.push('error');
          markWork(job);
          return;
        }
        f.torqued = true;
        markWork(job);
        pushLog(s, 'ok', `✓ Click del torquímetro: ${f.label} (${p.label}) a ${set} Nm.`);
      }

      function openHydraulic(s: WorkshopState, job: Job, c: Corner) {
        job.brake.air[c] = Math.min(100, job.brake.air[c] + 65);
        job.brake.reservoirPct = Math.max(0, job.brake.reservoirPct - 6);
        pushLog(s, 'warn', `Circuito hidráulico ABIERTO en ${CORNER_SHORT[c]}: gotea líquido y entra aire. Deberás purgar.`);
      }

      function doFastener(s: WorkshopState, job: Job, p: VehiclePart, tool: ToolId, fx: Sfx[]) {
        const td = TOOL_MAP[tool];
        // Despiche
        if (p.kind === 'bleeder' && p.bleeder) {
          const need = wrenchFor(p.bleeder.sizeMm);
          if (tool !== need) {
            warn(s, fx, td.sizeMm ? `No calza: el despiche es de ${p.bleeder.sizeMm} mm (tienes ${td.sizeMm} mm).` : `El despiche se abre con llave punta corona ${p.bleeder.sizeMm} mm.`);
            return;
          }
          p.bleeder.open = !p.bleeder.open;
          fx.push('click');
          markWork(job);
          if (p.bleeder.open) {
            if (p.bleeder.hose) pushLog(s, 'info', `Despiche ${CORNER_SHORT[p.zone as Corner]} abierto ¼ de vuelta (manguera a la botella). Ahora bombea el pedal en cabina.`);
            else warn(s, fx, `Despiche ${CORNER_SHORT[p.zone as Corner]} abierto SIN manguera: al bombear se derramará líquido.`);
          } else pushLog(s, 'ok', `Despiche ${CORNER_SHORT[p.zone as Corner]} cerrado (${p.bleeder.torqueNm} Nm).`);
          return;
        }
        // Borne de batería
        if (p.kind === 'battery' && p.connector) {
          if (tool !== 'wrench10') {
            warn(s, fx, 'El borne negativo se suelta con llave punta corona 10 mm.');
            return;
          }
          p.connector.connected = !p.connector.connected;
          fx.push('connector');
          markWork(job);
          if (!p.connector.connected) {
            job.engine.running = false;
            job.engine.cranking = false;
            job.dtcStored = [];
            pushLog(s, 'info', 'Borne negativo desconectado: sistema sin energía. La memoria KAM de la ECU se borró.');
          } else pushLog(s, 'ok', 'Borne negativo conectado y apretado.');
          return;
        }
        const f = p.fastener;
        if (!f) {
          warn(s, fx, `${td.name} no aplica sobre ${p.label.toLowerCase()}.`);
          return;
        }
        if (!f.tools.includes(tool)) {
          if (td.sizeMm && f.sizeMm && td.sizeMm !== f.sizeMm) warn(s, fx, `No calza: ${f.label} es de ${f.sizeMm} mm (tienes ${td.sizeMm} mm).`);
          else warn(s, fx, `${td.short} no sirve para ${f.label.toLowerCase()}. Usa: ${f.tools.map((t) => TOOL_MAP[t].short).join(' / ')}.`);
          return;
        }
        if (!p.installed) {
          warn(s, fx, `${p.label} está desmontada: móntala primero (Mano → Montar).`);
          return;
        }
        const sound: Sfx = tool === 'impact' ? 'impact' : tool === 'screwdriver' ? 'click' : 'ratchet';
        if (f.state === 'removed') {
          f.state = 'snug';
          f.torqued = false;
          f.overTorqued = false;
          f.impactTightened = tool === 'impact';
          fx.push(sound);
          markWork(job);
          pushLog(s, 'ok', `${f.label} aproximado con ${td.short}.${f.torqueRequired ? ` Falta torque final: ${f.torqueNm} Nm (torquímetro).` : ''}`);
          if (p.kind === 'brakeLine') pushLog(s, 'info', 'Flexible reconectado: circuito cerrado (recuerda purgar el aire).');
          return;
        }
        const blockers = p.blockedBy.filter((id) => job.parts[id]?.installed);
        if (blockers.length) {
          warn(s, fx, `No hay acceso a ${f.label.toLowerCase()}: primero desmonta ${blockers.map((b) => job.parts[b].label).join(', ')}.`);
          return;
        }
        if (tool === 'breaker' && p.kind === 'wheel') pushLog(s, 'info', 'Soltando tuercas con barrote… (más lento que la llave de impacto)');
        f.state = 'removed';
        f.torqued = false;
        f.overTorqued = false;
        fx.push(sound);
        markWork(job);
        pushLog(s, 'info', `Soltaste ${f.label.toLowerCase()} (${p.label}).`);
        if (p.kind === 'brakeLine') openHydraulic(s, job, p.zone as Corner);
      }

      return {
        ...INITIAL,

        newJob: (scenarioId, variantId) =>
          act((s, fx) => {
            const job = createJob(scenarioId, variantId);
            const sc = SCENARIO_MAP[job.scenarioId];
            s.job = job;
            s.station = 'reception';
            s.modal = null;
            s.selectedPartId = null;
            s.selectedCorner = 'FL';
            s.probeMenu = null;
            s.meterProbe = null;
            s.scopeProbes = { A: null, B: null };
            s.roadTest = null;
            s.lastMeasure = null;
            s.log = [];
            s.torqueSetting = ARCHS[job.archId].spec.lugTorque;
            pushLog(s, 'info', `Ingreso ${sc.code}: ${job.vehicle.model} ${job.vehicle.year} · patente ${job.vehicle.plate} · ${job.vehicle.km.toLocaleString('es-CL')} km.`);
            pushLog(s, 'data', `Cliente ${job.client.name}: "${job.story}"`);
            fx.push('ok');
          }),

        abandonJob: () =>
          act((s, fx) => {
            if (!s.job) return;
            s.job = null;
            s.reputation = clamp(Math.round((s.reputation - 0.2) * 100) / 100, 0, 5);
            s.roadTest = null;
            s.meterProbe = null;
            s.scopeProbes = { A: null, B: null };
            pushLog(s, 'crit', 'Trabajo abandonado: el cliente se llevó el vehículo sin reparar (−0,2 reputación).');
            fx.push('error');
            audio.setEngine({ running: false, cranking: false, rpm: 0, rough: 0, diesel: false });
          }),

        resetGame: () =>
          set((s) => {
            Object.assign(s, { ...INITIAL, soundOn: s.soundOn });
          }),

        setStation: (st) =>
          act((s, fx) => {
            s.station = st;
            s.probeMenu = null;
            fx.push('click');
          }),

        selectTool: (t) =>
          act((s, fx) => {
            s.selectedTool = t;
            s.probeMenu = null;
            if (t === 'multimeter' && s.meterProbe) {
              const tp = s.job?.parts[s.meterProbe.partId]?.testPoints?.find((x) => x.id === s.meterProbe!.tpId);
              if (tp && tp.mode !== 'SCOPE') s.meterMode = tp.mode;
            }
            fx.push('click');
          }),

        setTorque: (nm) =>
          set((s) => {
            s.torqueSetting = clamp(Math.round(nm), 5, 340);
          }),

        setMeterMode: (m) =>
          act((s, fx) => {
            s.meterMode = m;
            fx.push('click');
          }),

        selectCorner: (c) =>
          act((s, fx) => {
            s.selectedCorner = c;
            fx.push('click');
          }),

        selectPart: (id) =>
          set((s) => {
            s.selectedPartId = id;
          }),

        openModal: (m) =>
          act((s, fx) => {
            s.modal = m;
            fx.push('click');
          }),

        toggleSound: () => {
          set((s) => {
            s.soundOn = !s.soundOn;
          });
          audio.setEnabled(get().soundOn);
          if (get().soundOn) audio.play('ok');
        },

        setShopName: (n) =>
          set((s) => {
            s.shopName = n.slice(0, 40);
          }),

        // ---------------- Herramienta sobre pieza ----------------
        applyTool: (partId) =>
          act((s, fx) => {
            const job = s.job;
            if (!job) return;
            const p = job.parts[partId];
            if (!p) return;
            s.selectedPartId = partId;
            const tool = s.selectedTool;
            if (tool === 'scanner') {
              pushLog(s, 'info', 'El escáner se opera desde el panel de instrumentos (conector OBD2 bajo el tablero).');
              return;
            }
            const err = accessError(job, p);
            if (err) {
              warn(s, fx, err);
              return;
            }
            switch (tool) {
              case 'hand':
                doInspect(s, job, p, fx);
                return;
              case 'vernier':
                doMeasure(s, job, p, fx);
                return;
              case 'torque':
                doTorque(s, job, p, fx);
                return;
              case 'bleedKit': {
                if (p.kind !== 'bleeder' || !p.bleeder) {
                  warn(s, fx, 'La manguera de purga se conecta en el despiche (purgador) del cáliper o cilindro de rueda.');
                  return;
                }
                p.bleeder.hose = !p.bleeder.hose;
                fx.push('click');
                pushLog(s, 'info', p.bleeder.hose ? `Manguera transparente conectada al despiche ${CORNER_SHORT[p.zone as Corner]} → botella recolectora.` : `Manguera retirada del despiche ${CORNER_SHORT[p.zone as Corner]}.`);
                if (!p.bleeder.hose && p.bleeder.open) warn(s, fx, 'Ojo: el despiche sigue abierto sin manguera.');
                return;
              }
              case 'dot4': {
                if (p.kind !== 'brakeReservoir') {
                  warn(s, fx, 'El líquido DOT 4 se vierte en el depósito de la bomba de freno (vano motor).');
                  return;
                }
                const stock = job.inventory['INS-DOT4'] ?? 0;
                if (stock < 50) {
                  warn(s, fx, 'Sin líquido DOT 4 en bodega: pide un bidón en la Casa de Repuestos.');
                  return;
                }
                const ml = 50;
                const cap = ARCHS[job.archId].spec.reservoirMl;
                job.inventory['INS-DOT4'] = stock - ml;
                job.consumablesUsed['INS-DOT4'] = (job.consumablesUsed['INS-DOT4'] ?? 0) + ml;
                job.brake.reservoirPct = Math.min(100, job.brake.reservoirPct + (ml / cap) * 100 * 0.9);
                fx.push('pour');
                const b = job.brake;
                if (b.reservoirPct > b.maxPct) warn(s, fx, `Nivel sobre el MAX (${Math.round(b.reservoirPct)} %): retira el exceso con jeringa.`);
                else pushLog(s, 'ok', `+${ml} ml DOT 4 → nivel ${Math.round(b.reservoirPct)} % ${b.reservoirPct < b.minPct ? '(aún bajo el MIN)' : '(entre MIN y MAX)'}.`);
                return;
              }
              case 'multimeter':
              case 'scope': {
                const tps = (p.testPoints ?? []).filter((tp) => (tool === 'scope' ? tp.mode === 'SCOPE' : tp.mode !== 'SCOPE'));
                if (!tps.length) {
                  warn(s, fx, `No hay puntos de prueba de ${tool === 'scope' ? 'osciloscopio' : 'multímetro'} en ${p.label.toLowerCase()}. Consulta el diagrama eléctrico.`);
                  return;
                }
                s.probeMenu = { partId, instrument: tool };
                fx.push('click');
                return;
              }
              case 'compression': {
                if (p.kind !== 'sparkPlug' && p.kind !== 'glowPlug') {
                  warn(s, fx, 'El compresímetro se rosca en el orificio de la bujía (o bujía incandescente en diésel).');
                  return;
                }
                if (p.installed) {
                  warn(s, fx, `Primero desmonta la ${p.label.toLowerCase()} para roscar el compresímetro.`);
                  return;
                }
                if (job.compression.cyl === p.cylinder) {
                  job.compression.cyl = null;
                  pushLog(s, 'info', 'Compresímetro retirado.');
                } else {
                  job.compression.cyl = p.cylinder ?? null;
                  pushLog(s, 'info', `Compresímetro instalado en cilindro ${p.cylinder}. Inyección deshabilitada: da arranque 2–3 s en cabina.`);
                }
                fx.push('ratchet');
                return;
              }
              case 'fuelGauge': {
                const diesel = ARCHS[job.archId].fuel === 'diesel';
                const target = diesel ? 'fuelFilter' : 'fuelRail';
                if (p.kind !== target) {
                  warn(s, fx, diesel ? 'En diésel el manómetro va en el lado de baja: salida del filtro de petróleo.' : 'Conecta el manómetro en la válvula Schrader del riel de combustible.');
                  return;
                }
                job.fuelGauge = job.fuelGauge ? null : diesel ? 'lowside' : 'rail';
                if (job.fuelGauge) addEvidence(p, 'pressure');
                pushLog(s, 'info', job.fuelGauge ? `Manómetro conectado en ${p.label.toLowerCase()}.` : 'Manómetro desconectado.');
                fx.push('connector');
                return;
              }
              default:
                doFastener(s, job, p, tool, fx);
            }
          }),

        // ---------------- Acciones manuales ----------------
        handAction: (partId, action) =>
          act((s, fx) => {
            const job = s.job;
            if (!job) return;
            const p = job.parts[partId];
            if (!p) return;
            const err = accessError(job, p);
            if (err) {
              warn(s, fx, err);
              return;
            }
            const f = p.fastener;
            switch (action) {
              case 'toggleConnector': {
                if (!p.connector) return;
                p.connector.connected = !p.connector.connected;
                fx.push('connector');
                markWork(job);
                pushLog(s, 'info', `${p.connector.label} ${p.connector.connected ? 'conectado (traba asegurada)' : 'desconectado'}.`);
                return;
              }
              case 'remove': {
                if (!p.removable) return warn(s, fx, `${p.label} no se desmonta en este procedimiento.`);
                if (!p.installed) return warn(s, fx, `${p.label} ya está desmontada.`);
                if (p.connector?.connected) return warn(s, fx, `Desconecta primero el ${p.connector.label.toLowerCase()}.`);
                if (f && f.state !== 'removed')
                  return warn(s, fx, `Primero suelta ${f.label.toLowerCase()} con ${f.tools.map((t) => TOOL_MAP[t].short).join(' / ')}.`);
                const blockers = p.blockedBy.filter((id) => job.parts[id]?.installed);
                if (blockers.length) return warn(s, fx, `Primero desmonta: ${blockers.map((b) => job.parts[b].label).join(', ')}.`);
                const c = p.zone as Corner;
                const lineConnected = job.parts[`${c}.line`]?.fastener?.state !== 'removed';
                if (p.kind === 'wheelCylinder' && lineConnected)
                  return warn(s, fx, 'Desconecta la cañería del cilindro de rueda (llave punta corona) antes de retirarlo.');
                p.installed = false;
                if (p.kind === 'caliper') {
                  p.hanging = lineConnected;
                  pushLog(s, 'info', lineConnected ? 'Cáliper colgado con alambre: nunca dejarlo colgando del flexible.' : 'Cáliper retirado al banco de trabajo.');
                } else pushLog(s, 'info', `${p.label} desmontada${p.kind === 'wheel' ? ' y apoyada en el piso' : ''}.`);
                if (p.kind === 'fuelFilter') {
                  job.engine.fuelPrimed = false;
                  job.engine.primePumps = 0;
                  pushLog(s, 'warn', 'Al abrir el filtro entró aire al circuito de baja presión: habrá que cebar con el bombín.');
                }
                if ((p.kind === 'sparkPlug' || p.kind === 'glowPlug') && p.defects.length) addEvidence(p, 'visual');
                fx.push('click');
                markWork(job);
                return;
              }
              case 'installOriginal':
              case 'installNew': {
                if (p.installed) return warn(s, fx, `${p.label} ya está montada.`);
                const inner = Object.values(job.parts).filter((q) => q.blockedBy.includes(p.id) && !q.installed);
                if (inner.length) return warn(s, fx, `Antes monta: ${inner.map((q) => q.label).join(', ')}.`);
                const isNew = action === 'installNew';
                if (isNew) {
                  if (!p.catalogId) return warn(s, fx, 'No hay repuesto de catálogo para esta pieza.');
                  const needs = (p.replaceRequires ?? []).filter((id) => job.parts[id]?.fastener?.state !== 'removed');
                  if (needs.length)
                    return warn(s, fx, `Para reemplazar ${p.label.toLowerCase()} primero desconecta: ${needs.map((id) => job.parts[id].label).join(', ')} (abre el circuito → luego purgar).`);
                  const stock = job.inventory[p.catalogId] ?? 0;
                  if (stock < 1) return warn(s, fx, `Sin stock en bodega: pide "${CATALOG_MAP[p.catalogId]?.name}" en la Casa de Repuestos.`);
                  job.inventory[p.catalogId] = stock - 1;
                  p.isNew = true;
                  p.defects = [];
                  p.health = 100;
                  p.measuredValue = undefined;
                  addFinding(job, 'reparacion', `Repuesto nuevo instalado: ${p.label}`, true);
                }
                p.installed = true;
                p.hanging = false;
                if (f) {
                  f.state = 'removed';
                  f.torqued = false;
                  f.overTorqued = false;
                }
                if (p.connector && isNew) p.connector.connected = false;
                fx.push('click');
                markWork(job);
                pushLog(s, 'ok', `${isNew ? 'Repuesto NUEVO' : 'Pieza original'} montado: ${p.label}.${f ? ` Ahora aprieta ${f.label.toLowerCase()}.` : ''}${p.connector && !p.connector.connected ? ' Conecta el enchufe.' : ''}`);
                return;
              }
              case 'repair': {
                if (!p.repairKit) return;
                if (p.repaired) return warn(s, fx, 'Ya fue reparado.');
                if (p.repairNeedsUnplugged && job.parts[p.repairNeedsUnplugged]?.connector?.connected)
                  return warn(s, fx, `Desconecta el ${job.parts[p.repairNeedsUnplugged].connector!.label.toLowerCase()} antes de reparar.`);
                if (p.repairNeedsBatteryOff && batteryOn(job))
                  return warn(s, fx, 'Desconecta el borne negativo de la batería (llave 10 mm) antes de reparar el ramal.');
                const stock = job.inventory[p.repairKit] ?? 0;
                if (stock < 1) return warn(s, fx, `Necesitas "${CATALOG_MAP[p.repairKit]?.name}": pídelo en la Casa de Repuestos.`);
                job.inventory[p.repairKit] = stock - 1;
                job.consumablesUsed[p.repairKit] = (job.consumablesUsed[p.repairKit] ?? 0) + 1;
                p.repaired = true;
                p.defects = [];
                if (!p.faulty) job.penalties.push({ id: uid(), text: `Reparación innecesaria: ${p.label}`, points: -3 });
                addFinding(job, 'reparacion', `${p.label}: ${p.repairLabel}`, true);
                pushLog(s, 'ok', `🔧 ${p.label}: ${p.repairLabel}.`);
                fx.push('ratchet');
                markWork(job);
                return;
              }
              case 'prime': {
                if (p.kind !== 'primer') return;
                if (!job.parts['ENG.fuelFilter']?.installed || job.parts['ENG.fuelFilter'].fastener?.state === 'removed')
                  return warn(s, fx, 'Monta y aprieta el filtro antes de cebar.');
                fx.push('pedal');
                if (job.engine.fuelPrimed) {
                  pushLog(s, 'info', 'El bombín está duro: el sistema ya está cebado.');
                  return;
                }
                job.engine.primePumps += 1;
                if (job.engine.primePumps >= 6) {
                  job.engine.fuelPrimed = true;
                  pushLog(s, 'ok', 'Bombín duro: circuito de baja presión cebado, sin aire.');
                  markWork(job);
                } else pushLog(s, 'data', `Bombeando bombín… (${job.engine.primePumps}/6) — aún se siente blando.`);
                return;
              }
            }
          }),

        // ---------------- Elevador ----------------
        setLift: (level) =>
          act((s, fx) => {
            const job = s.job;
            if (!job || job.lift === level) return;
            if (level === 0) {
              for (const c of CORNERS) {
                const w = job.parts[`${c}.wheel`];
                if (!w.installed) return warn(s, fx, `¡No puedes bajar el vehículo! Falta montar la rueda ${CORNER_SHORT[c].toLowerCase()}.`);
                if (w.fastener?.state === 'removed') return warn(s, fx, `¡Peligro! Rueda ${CORNER_SHORT[c].toLowerCase()} con tuercas sin apretar.`);
              }
            }
            if (s.roadTest?.active) return;
            job.lift = level;
            fx.push('lift');
            pushLog(s, 'info', ['Elevador abajo: vehículo apoyado en el piso.', 'Elevador a media altura: ruedas libres, cabina accesible.', 'Elevador en altura total: trabajo bajo el vehículo.'][level]);
          }),

        // ---------------- Cabina ----------------
        setKey: (pos) =>
          act((s, fx) => {
            const job = s.job;
            if (!job) return;
            if (job.lift === 2) return warn(s, fx, 'El vehículo está en altura: baja el elevador para entrar a la cabina.');
            job.key = pos;
            job.engine.cranking = false;
            if ((pos === 'OFF' || pos === 'ACC') && job.engine.running) {
              job.engine.running = false;
              pushLog(s, 'info', 'Motor detenido.');
            }
            if (pos === 'ON' && !batteryOn(job)) pushLog(s, 'warn', 'Tablero apagado: no hay energía (batería desconectada).');
            fx.push('click');
          }),

        startCrank: () =>
          act((s, fx) => {
            const job = s.job;
            if (!job) return;
            if (job.lift === 2) return warn(s, fx, 'El vehículo está en altura: baja el elevador para entrar a la cabina.');
            if (!batteryOn(job)) return warn(s, fx, 'No hay energía: la batería está desconectada.');
            if (job.engine.running) return warn(s, fx, 'El motor ya está en marcha: no accionar el motor de partida.');
            job.key = 'START';
            job.engine.cranking = true;
            job.engine.crankMs = 0;
            job.engine.noStartLogged = false;
          }),

        releaseKey: () =>
          act((s) => {
            const job = s.job;
            if (!job || job.key !== 'START') return;
            job.key = 'ON';
            const e = job.engine;
            if (!e.running && e.crankMs > 500 && !e.noStartLogged && job.compression.cyl == null) {
              const prof = engineProfile(job);
              if (!prof.canStart || e.crankMs < prof.crankMs) pushLog(s, 'warn', prof.canStart ? 'Arranque muy corto: el motor no alcanzó a partir. Mantén la llave en START.' : noStartSymptom(job));
            }
            e.cranking = false;
            e.crankMs = 0;
          }),

        pumpBrake: () =>
          act((s, fx) => {
            const job = s.job;
            if (!job) return;
            if (job.lift === 2) return warn(s, fx, 'No alcanzas el pedal: baja el elevador a media altura.');
            const b = job.brake;
            b.pumps += 1;
            fx.push('pedal');
            const open = CORNERS.filter((c) => job.parts[`${c}.bleeder`]?.bleeder?.open);
            const lineOpen = CORNERS.filter((c) => job.parts[`${c}.line`]?.fastener?.state === 'removed');
            let bubbles = false;
            if (lineOpen.length) {
              b.reservoirPct -= 3 * lineOpen.length;
              job.spills += 1;
              pushLog(s, 'crit', `El pedal se va al fondo y sale líquido a chorro por el flexible desconectado (${lineOpen.map((c) => CORNER_SHORT[c]).join(', ')}).`);
            }
            for (const c of open) {
              const bl = job.parts[`${c}.bleeder`].bleeder!;
              b.reservoirPct -= 3.2;
              const hadAir = b.air[c] > 1;
              if (hadAir) {
                b.air[c] = Math.max(0, b.air[c] - (14 + Math.random() * 8));
                bubbles = true;
              }
              b.lastFlow[c] = { at: now(), air: hadAir };
              if (!bl.hose) {
                job.spills += 1;
                pushLog(s, 'warn', `Líquido de frenos derramado en ${CORNER_SHORT[c]} (sin manguera): ataca la pintura.`);
              }
              if (b.air[c] <= 1) {
                b.air[c] = 0;
                if (!b.bleedSequence.includes(c)) {
                  b.bleedSequence.push(c);
                  pushLog(s, 'ok', `${CORNER_SHORT[c]}: ya sale líquido limpio, sin burbujas. Cierra el despiche.`);
                } else if (!hadAir) pushLog(s, 'data', `${CORNER_SHORT[c]}: sale líquido limpio.`);
              } else pushLog(s, 'data', `${CORNER_SHORT[c]}: salen burbujas de aire por la manguera transparente…`);
            }
            if (open.length || lineOpen.length) {
              if (b.reservoirPct < 12) {
                b.reservoirPct = Math.max(0, b.reservoirPct);
                for (const c of CORNERS) b.air[c] = Math.min(100, b.air[c] + 22);
                b.bleedSequence = [];
                job.penalties.push({ id: uid(), text: 'Depósito vaciado durante la purga (entró aire por la bomba)', points: -2 });
                pushLog(s, 'crit', '¡El depósito quedó bajo el mínimo! La bomba de freno aspiró aire: hay que rellenar y volver a purgar todo.');
                fx.push('error');
              }
              b.pedalTravel = 1;
            } else {
              const travel = pedalTravelFor(job);
              b.pedalTravel = travel;
              pushLog(s, 'data', `Pedal de freno: recorrido ${Math.round(travel * 100)} % — ${travel > 0.62 ? 'esponjoso, se va al fondo' : travel > 0.45 ? 'algo largo' : 'firme y alto'}.`);
            }
            b.reservoirPct = clamp(b.reservoirPct, 0, 100);
            if (b.fluidDark && b.bleedSequence.length >= 4) {
              b.fluidDark = false;
              pushLog(s, 'ok', 'Líquido renovado en todo el circuito (sale ámbar claro en las 4 ruedas).');
            }
            if (bubbles) fx.push('bubbles');
          }),

        setThrottle: (v) =>
          set((s) => {
            if (s.job) s.job.engine.throttle = clamp(v, 0, 1);
          }),

        // ---------------- Casa de repuestos ----------------
        orderPart: (catalogId) =>
          act((s, fx) => {
            const job = s.job;
            const it = CATALOG_MAP[catalogId];
            if (!job || !it) return;
            if (s.balance < it.price) return warn(s, fx, `Saldo insuficiente para ${it.name} (${clp(it.price)}).`);
            s.balance -= it.price;
            job.partsCost += it.price;
            const sec = it.etaSec[0] + Math.random() * (it.etaSec[1] - it.etaSec[0]);
            job.orders.push({ id: uid(), catalogId, name: it.name, units: it.units, cost: it.price, orderedAt: now(), eta: now() + sec * 1000 });
            pushLog(s, 'info', `🛒 Pedido: ${it.name} — ${clp(it.price)}. Delivery en ~${Math.round(sec)} s.`);
            fx.push('cash');
          }),

        // ---------------- Escáner ----------------
        scanReadDtc: () =>
          act((s, fx) => {
            const job = s.job;
            if (!job) return;
            if (!keyPowered(job) && !job.engine.running) return warn(s, fx, 'Sin comunicación: pon el contacto en ON (cabina).');
            job.dtcRead = true;
            fx.push('scan');
            if (!job.dtcStored.length) {
              pushLog(s, 'ok', 'Escáner: sin códigos de falla almacenados.');
              addFinding(job, 'dtc', 'Escáner: sin DTC almacenados', true);
            } else {
              pushLog(s, 'data', `Escáner: ${job.dtcStored.length} DTC → ${job.dtcStored.join(', ')}`);
              addFinding(job, 'dtc', `DTC leídos: ${job.dtcStored.join(', ')}`, false);
            }
          }),

        scanClearDtc: () =>
          act((s, fx) => {
            const job = s.job;
            if (!job) return;
            if (!keyPowered(job) && !job.engine.running) return warn(s, fx, 'Sin comunicación: pon el contacto en ON.');
            job.dtcStored = [];
            job.dtcClearedAt = now();
            job.engine.misfireCounts = [0, 0, 0, 0];
            fx.push('scan');
            pushLog(s, 'ok', 'Códigos DTC borrados. Si la falla persiste, volverán a aparecer al arrancar.');
          }),

        actuatorTest: (t) =>
          act((s, fx) => {
            const job = s.job;
            if (!job) return;
            if (!keyPowered(job) && !job.engine.running) return warn(s, fx, 'Sin comunicación: pon el contacto en ON.');
            fx.push('scan');
            if (t.startsWith('inj')) {
              const n = Number(t.slice(3));
              if (!job.engine.running) return warn(s, fx, 'El test de balance de cilindros requiere el motor en marcha.');
              const dead = !!engineProfile(job).misfire.includes(n);
              job.engine.cutCylinder = n;
              job.engine.cutUntil = now() + 1600;
              const drop = dead ? Math.round(Math.random() * 12) : 95 + Math.round(Math.random() * 45);
              const txt = `Balance de cilindros — corte inyector ${n}: caída de ${drop} rpm ${dead ? '(el cilindro NO aporta)' : '(aporte normal)'}`;
              pushLog(s, dead ? 'warn' : 'data', txt);
              addFinding(job, 'prueba', txt, !dead);
              for (const k of [`ENG.coil${n}`, `ENG.inj${n}`, `ENG.plug${n}`, `ENG.glow${n}`]) addEvidence(job.parts[k], 'scan');
              return;
            }
            if (t === 'scv') {
              if (ARCHS[job.archId].fuel !== 'diesel') return;
              fx.push('relay');
              const bad = isBad(job, 'ENG.scv');
              addEvidence(job.parts['ENG.scv'], 'scan');
              const txt = bad ? 'Test SCV: sin clic audible y la presión de riel no responde al comando.' : 'Test SCV: clic audible, presión de riel responde 32 → 58 MPa.';
              pushLog(s, bad ? 'warn' : 'data', txt);
              addFinding(job, 'prueba', txt, !bad);
              return;
            }
            if (t === 'glow') {
              if (ARCHS[job.archId].fuel !== 'diesel') return;
              fx.push('relay');
              const bad = glowBadCylinders(job).length;
              const amps = (4 - bad) * 13 + Math.round(Math.random() * 3);
              const txt = `Test incandescentes: consumo total ${amps} A (esperado 40–60 A)${bad ? ' → hay bujías sin consumo' : ''}.`;
              pushLog(s, bad ? 'warn' : 'data', txt);
              addFinding(job, 'prueba', txt, !bad);
              return;
            }
            if (t === 'fan') {
              fx.push('relay');
              pushLog(s, 'data', 'Electroventilador activado: gira correctamente.');
              return;
            }
            if (t === 'fuelPump') {
              fx.push('relay');
              pushLog(s, 'data', 'Bomba de combustible activada 5 s: se escucha el zumbido en el estanque.');
            }
          }),

        // ---------------- Puntas de prueba ----------------
        attachProbe: (tpId) =>
          act((s, fx) => {
            const job = s.job;
            const menu = s.probeMenu;
            if (!job || !menu) return;
            const p = job.parts[menu.partId];
            const tp = p?.testPoints?.find((x) => x.id === tpId);
            if (!tp) return;
            if (menu.instrument === 'multimeter') {
              s.meterProbe = { partId: menu.partId, tpId, logged: false };
              if (tp.mode !== 'SCOPE') s.meterMode = tp.mode;
              pushLog(s, 'info', `Puntas del multímetro en: ${p.label} → ${tp.label}.`);
            } else {
              s.scopeProbes[s.scopeChannel] = { partId: menu.partId, tpId, logged: false };
              pushLog(s, 'info', `Osciloscopio canal ${s.scopeChannel}: ${p.label} → ${tp.label}.`);
              s.scopeChannel = s.scopeChannel === 'A' ? 'B' : 'A';
            }
            s.probeMenu = null;
            fx.push('connector');
          }),

        detachProbe: (which) =>
          set((s) => {
            if (which === 'meter') s.meterProbe = null;
            else s.scopeProbes[which] = null;
          }),

        setScopeChannel: (c) =>
          set((s) => {
            s.scopeChannel = c;
          }),

        closeProbeMenu: () =>
          set((s) => {
            s.probeMenu = null;
          }),

        recordMeter: () =>
          act((s, fx) => {
            const job = s.job;
            const mp = s.meterProbe;
            if (!job || !mp) return;
            const p = job.parts[mp.partId];
            const tp = p?.testPoints?.find((x) => x.id === mp.tpId);
            if (!tp) return;
            const r = readTestPoint(job, mp.partId, tp);
            if (!r.valid) return warn(s, fx, r.warn ?? 'Lectura no válida.');
            const ok = typeof r.value === 'number' && r.value >= tp.nominal[0] && r.value <= tp.nominal[1];
            const txt = `${p.label} · ${tp.label}: ${r.display} ${r.unit} (nominal ${fmtNominal(tp.nominal, tp.unit)})`;
            addFinding(job, 'electrico', txt, ok);
            for (const id of [mp.partId, ...tp.dependsOn]) addEvidence(job.parts[id], 'electrical');
            pushLog(s, 'data', `📝 Registrado en OT: ${txt}`);
            fx.push('beep');
          }),

        // ---------------- Prueba de ruta ----------------
        startRoadTest: () =>
          act((s, fx) => {
            const job = s.job;
            if (!job || s.roadTest?.active) return;
            if (job.lift !== 0) return warn(s, fx, 'Baja el vehículo al piso antes de la prueba de ruta.');
            for (const c of CORNERS) {
              const w = job.parts[`${c}.wheel`];
              if (!w.installed || w.fastener?.state === 'removed') return warn(s, fx, `Rueda ${CORNER_SHORT[c].toLowerCase()} no está montada/apretada.`);
              if (job.parts[`${c}.bleeder`]?.bleeder?.open) return warn(s, fx, `Despiche ${CORNER_SHORT[c].toLowerCase()} abierto: ciérralo antes de salir.`);
              if (job.parts[`${c}.line`]?.fastener?.state === 'removed') return warn(s, fx, `Flexible ${CORNER_SHORT[c].toLowerCase()} desconectado: ¡sin frenos!`);
            }
            const missing = Object.values(job.parts).filter((p) => p.removable && !p.installed);
            if (missing.length) return warn(s, fx, `Faltan piezas por montar: ${missing.map((p) => p.label).join(', ')}.`);
            if (!job.engine.running) return warn(s, fx, 'Arranca el motor antes de salir a prueba de ruta (cabina → llave START).');
            const result = analyzeRoadTest(job);
            s.roadTest = { active: true, startedAt: now(), result };
            pushLog(s, 'info', '🚗 Prueba de ruta iniciada…');
            fx.push('ok');
          }),

        finishRoadTest: () =>
          act((s, fx) => {
            const job = s.job;
            const rt = s.roadTest;
            if (!job || !rt || !rt.active) return;
            rt.active = false;
            job.roadTests.unshift(rt.result);
            job.lastRoadTestAt = now();
            mergeDtcs(job, activeDtcs(job, 'run'));
            for (const c of ['FL', 'FR'] as Corner[]) if (isBad(job, `${c}.cv`)) addEvidence(job.parts[`${c}.cv`], 'roadtest');
            if (rt.result.findings.length) for (const f of rt.result.findings) addFinding(job, 'prueba', `Prueba de ruta: ${f}`, false);
            else addFinding(job, 'prueba', 'Prueba de ruta: vehículo sin anomalías', true);
            pushLog(s, rt.result.ok ? 'ok' : 'warn', rt.result.ok ? 'Prueba de ruta OK: sin ruidos, vibraciones ni testigos.' : `Prueba de ruta con observaciones (${rt.result.findings.length}).`);
            fx.push(rt.result.ok ? 'ok' : 'error');
          }),

        closeRoadTest: () =>
          set((s) => {
            s.roadTest = null;
          }),

        // ---------------- Entrega ----------------
        deliverVehicle: () =>
          act((s, fx) => {
            const job = s.job;
            if (!job) return;
            if (s.roadTest?.active) return;
            if (job.lift !== 0) return warn(s, fx, 'Baja el vehículo del elevador antes de entregarlo.');
            const sc = SCENARIO_MAP[job.scenarioId];
            const variant = sc.variants.find((v) => v.id === job.variantId)!;
            const report = evaluateJob(job, sc, variant, s.reputation);
            s.balance += report.paid + report.refund;
            s.reputation = report.reputationAfter;
            s.jobsCompleted += 1;
            s.history.unshift({ id: job.id, scenarioId: sc.id, title: sc.title, plate: job.vehicle.plate, score: report.score, grade: report.grade, profit: report.profit, at: now() });
            if (s.history.length > 40) s.history.length = 40;
            s.lastReport = report;
            s.job = null;
            s.modal = 'report';
            s.station = 'reception';
            s.meterProbe = null;
            s.scopeProbes = { A: null, B: null };
            s.probeMenu = null;
            s.roadTest = null;
            s.selectedPartId = null;
            pushLog(s, report.grade === 'D' ? 'crit' : 'ok', `Vehículo entregado — nota ${report.score}/100 (${report.grade}). Cobro ${clp(report.paid)}.`);
            fx.push('cash');
            audio.setEngine({ running: false, cranking: false, rpm: 0, rough: 0, diesel: false });
          }),

        // ---------------- Bucle de simulación ----------------
        tick: (dt) => {
          const fx: Sfx[] = [];
          let eng: Parameters<typeof audio.setEngine>[0] | null = null;
          set((draft) => {
            const s = draft as WorkshopState;
            const job = s.job;
            if (!job) return;
            const t = now();
            // Delivery de repuestos
            if (job.orders.length && job.orders.some((o) => o.eta <= t)) {
              const arrived = job.orders.filter((o) => o.eta <= t);
              job.orders = job.orders.filter((o) => o.eta > t);
              for (const o of arrived) {
                job.inventory[o.catalogId] = (job.inventory[o.catalogId] ?? 0) + o.units;
                pushLog(s, 'ok', `🛵 Llegó el delivery: ${o.name}${o.units > 1 ? ` (${o.units} ${CATALOG_MAP[o.catalogId]?.unitLabel ?? 'u'})` : ''}.`);
              }
              fx.push('delivery');
            }
            const e = job.engine;
            const A = ARCHS[job.archId];
            const prof = engineProfile(job);
            // Arranque
            if (job.key === 'START' && batteryOn(job) && !e.running) {
              e.cranking = true;
              const prev = e.crankMs;
              e.crankMs += dt;
              e.rpm += ((A.fuel === 'diesel' ? 190 : 240) + Math.random() * 25 - e.rpm) * 0.45;
              const cyl = job.compression.cyl;
              if (cyl != null) {
                if (prev < 1500 && e.crankMs >= 1500) {
                  const v = compressionValue(job, cyl);
                  job.compression.readings[cyl] = v;
                  const ok = v >= A.spec.compMin;
                  const txt = `Compresión cilindro ${cyl}: ${v} ${A.spec.compUnit} (nominal ${A.spec.compNominal} / mín. ${A.spec.compMin})`;
                  pushLog(s, ok ? 'data' : 'warn', `🧭 ${txt}`);
                  addFinding(job, 'medicion', txt, ok);
                  fx.push('beep');
                }
              } else if (prof.canStart && e.crankMs >= prof.crankMs) {
                e.running = true;
                e.cranking = false;
                e.runMs = 0;
                pushLog(s, 'ok', `Motor en marcha tras ${(e.crankMs / 1000).toFixed(1)} s de arranque.`);
                if (prof.smoke) pushLog(s, 'warn', prof.smoke);
                if (prof.misfire.length) pushLog(s, 'warn', 'Ralentí inestable: el motor tiembla.');
              }
              if (!e.running && e.crankMs > 3200 && !e.noStartLogged && cyl == null) {
                e.noStartLogged = true;
                pushLog(s, 'warn', noStartSymptom(job));
              }
              if (prev < 1500 && e.crankMs >= 1500) mergeDtcs(job, activeDtcs(job, 'crank'));
            } else if (e.cranking) {
              e.cranking = false;
            }
            // Motor en marcha
            if (e.running) {
              const stop = !batteryOn(job) || job.key === 'OFF' || job.key === 'ACC' || !prof.canStart;
              if (stop) {
                e.running = false;
                pushLog(s, prof.canStart || !batteryOn(job) ? 'info' : 'warn', prof.canStart || !batteryOn(job) ? 'Motor detenido.' : 'El motor se apagó (calado).');
              } else {
                e.runMs += dt;
                e.coolantC = Math.min(91, e.coolantC + (dt / 1000) * 1.5);
                const maxRpm = prof.limp ? 2500 : A.spec.redline - 300;
                let target = prof.idleRpm + e.throttle * (maxRpm - prof.idleRpm);
                if (e.cutCylinder && t < e.cutUntil) target -= prof.misfire.includes(e.cutCylinder) ? 5 : 120;
                e.rpm += (target - e.rpm) * 0.25 + (Math.random() - 0.5) * (10 + prof.rough * 170);
                e.rpm = Math.max(prof.idleRpm * 0.6, e.rpm);
                for (const n of prof.misfire) if (Math.random() < 0.55) e.misfireCounts[n - 1] = Math.min(9999, e.misfireCounts[n - 1] + 1);
                if (e.runMs > 2500 && e.runMs - dt <= 2500) mergeDtcs(job, activeDtcs(job, 'run'));
              }
            }
            if (!e.running && !e.cranking) {
              e.rpm = e.rpm < 8 ? 0 : e.rpm * 0.55;
              e.coolantC = Math.max(12, e.coolantC - (dt / 1000) * 0.04);
            }
            if (e.cutCylinder && t >= e.cutUntil) e.cutCylinder = null;

            // Registro automático de la primera lectura válida
            const mp = s.meterProbe;
            if (mp && !mp.logged) {
              const p = job.parts[mp.partId];
              const tp = p?.testPoints?.find((x) => x.id === mp.tpId);
              if (tp) {
                const r = readTestPoint(job, mp.partId, tp);
                if (r.valid) {
                  mp.logged = true;
                  const ok = typeof r.value === 'number' && r.value >= tp.nominal[0] && r.value <= tp.nominal[1];
                  for (const id of [mp.partId, ...tp.dependsOn]) addEvidence(job.parts[id], 'electrical');
                  const txt = `${p.label} · ${tp.label}: ${r.display} ${r.unit} (nominal ${fmtNominal(tp.nominal, tp.unit)})`;
                  pushLog(s, ok ? 'data' : 'warn', `🔌 ${txt}`);
                  addFinding(job, 'electrico', txt, ok);
                  if (r.beep) fx.push('cont');
                }
              }
            }
            for (const ch of ['A', 'B'] as ScopeChannel[]) {
              const sp = s.scopeProbes[ch];
              if (!sp || sp.logged) continue;
              const p = job.parts[sp.partId];
              const tp = p?.testPoints?.find((x) => x.id === sp.tpId);
              if (!tp) continue;
              const r = readScope(job, sp.partId, tp);
              if (r.valid && (e.running || e.cranking)) {
                sp.logged = true;
                for (const id of [sp.partId, ...tp.dependsOn]) addEvidence(job.parts[id], 'scope');
                const obs = scopeObservation(r.wave, r.fault);
                const txt = `Osciloscopio canal ${ch} — ${p.label}: ${obs}`;
                pushLog(s, r.fault ? 'warn' : 'data', `📈 ${txt}`);
                addFinding(job, 'electrico', txt, !r.fault);
              }
            }
            eng = { running: e.running, cranking: e.cranking, rpm: e.rpm, rough: prof.rough, diesel: A.fuel === 'diesel' };
          });
          fx.forEach((f) => audio.play(f));
          if (eng) audio.setEngine(eng);
        },
      };
    }),
    {
      name: 'apex-garage-chile-v1',
      version: 1,
      storage: createJSONStorage(() => debouncedStorage),
      partialize: (s) => ({
        shopName: s.shopName,
        balance: s.balance,
        reputation: s.reputation,
        jobsCompleted: s.jobsCompleted,
        history: s.history,
        soundOn: s.soundOn,
        job: s.job,
        station: s.station,
        selectedTool: s.selectedTool,
        torqueSetting: s.torqueSetting,
        meterMode: s.meterMode,
        selectedCorner: s.selectedCorner,
        log: s.log.slice(0, 40),
        lastReport: s.lastReport,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<WorkshopState>;
        let job = p.job ?? null;
        if (job) {
          job = {
            ...job,
            key: job.key === 'START' ? 'ON' : job.key,
            engine: { ...job.engine, running: false, cranking: false, crankMs: 0, rpm: 0, throttle: 0, cutCylinder: null },
          };
        }
        return { ...current, ...p, job };
      },
    },
  ),
);
