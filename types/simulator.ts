/* =====================================================================
 * APEX GARAGE CHILE — Modelo de dominio del simulador
 * Vehículos, componentes, desgaste, herramientas, mediciones,
 * órdenes de trabajo, escenarios clínicos y evaluación.
 * ===================================================================== */

// ---------------------------------------------------------------------
// Identificadores base
// ---------------------------------------------------------------------
export type ArchId = 'CITY_14' | 'SUV_20' | 'PICKUP_28D';
export type FuelType = 'bencina' | 'diesel';
export type BodyType = 'hatch' | 'suv' | 'pickup';
export type StationId = 'reception' | 'cabin' | 'engine' | 'lift';
export type Corner = 'FL' | 'FR' | 'RL' | 'RR';
export type Zone = Corner | 'ENGINE';
/** 0 = piso · 1 = media altura (ruedas libres, cabina accesible) · 2 = altura total */
export type LiftLevel = 0 | 1 | 2;
export type KeyPosition = 'OFF' | 'ACC' | 'ON' | 'START';
export type MeterMode = 'VDC' | 'OHM' | 'CONT';
export type ProbeMode = MeterMode | 'SCOPE';
export type ScopeChannel = 'A' | 'B';

export const CORNERS: Corner[] = ['FL', 'FR', 'RL', 'RR'];
export const CORNER_LABEL: Record<Corner, string> = {
  FL: 'Delantera izquierda',
  FR: 'Delantera derecha',
  RL: 'Trasera izquierda',
  RR: 'Trasera derecha',
};
export const CORNER_SHORT: Record<Corner, string> = {
  FL: 'Del. izq.',
  FR: 'Del. der.',
  RL: 'Tras. izq.',
  RR: 'Tras. der.',
};

// ---------------------------------------------------------------------
// Herramientas e instrumentos
// ---------------------------------------------------------------------
export type WrenchTool = 'wrench8' | 'wrench10' | 'wrench12' | 'wrench14' | 'wrench17';
export type ToolId =
  | 'hand'
  | 'impact'
  | 'ratchet'
  | WrenchTool
  | 'breaker'
  | 'screwdriver'
  | 'torque'
  | 'vernier'
  | 'bleedKit'
  | 'dot4'
  | 'scanner'
  | 'multimeter'
  | 'scope'
  | 'compression'
  | 'fuelGauge';

export type ToolCategory = 'manual' | 'diagnostico';

export interface ToolDef {
  id: ToolId;
  name: string;
  short: string;
  category: ToolCategory;
  description: string;
  sizeMm?: number;
}

// ---------------------------------------------------------------------
// Componentes del vehículo
// ---------------------------------------------------------------------
export type PartKind =
  | 'wheel'
  | 'caliper'
  | 'pads'
  | 'bracket'
  | 'disc'
  | 'bleeder'
  | 'brakeLine'
  | 'drum'
  | 'shoes'
  | 'wheelCylinder'
  | 'cvJoint'
  | 'cvBoot'
  | 'ballJoint'
  | 'tieRod'
  | 'shock'
  | 'battery'
  | 'brakeReservoir'
  | 'ckp'
  | 'cmp'
  | 'connector'
  | 'harness'
  | 'sparkPlug'
  | 'coil'
  | 'coilPack'
  | 'injector'
  | 'fuelRail'
  | 'glowPlug'
  | 'fuelFilter'
  | 'primer'
  | 'scv'
  | 'railSensor'
  | 'ecu'
  | 'turbo';

/** Modo de falla real (verdad de terreno del escenario). */
export type FaultMode =
  | 'worn'
  | 'scored'
  | 'leak'
  | 'seized'
  | 'torn'
  | 'play'
  | 'open'
  | 'short'
  | 'sulfated'
  | 'chafed'
  | 'cracked'
  | 'clogged'
  | 'stuck'
  | 'erratic'
  | 'contaminated'
  | 'oversize';

/** Defectos visibles al inspeccionar. */
export type DefectTag =
  | 'worn'
  | 'scored'
  | 'bluish'
  | 'lip'
  | 'leak'
  | 'wet'
  | 'contaminated'
  | 'torn'
  | 'greaseThrown'
  | 'play'
  | 'sulfated'
  | 'chafed'
  | 'cracked'
  | 'carbonTrack'
  | 'clogged'
  | 'rust'
  | 'dust'
  | 'seized'
  | 'darkFluid';

export type EvidenceType = 'visual' | 'measure' | 'electrical' | 'scope' | 'scan' | 'pressure' | 'roadtest';

export type FastenerState = 'factory' | 'removed' | 'snug';

export interface Fastener {
  label: string;
  count: number;
  tools: ToolId[];
  sizeMm?: number;
  state: FastenerState;
  torqueNm: number;
  torqueRequired: boolean;
  torqued: boolean;
  overTorqued: boolean;
  appliedNm?: number;
  impactTightened?: boolean;
}

export interface Measurement {
  label: string;
  unit: 'mm';
  nominal: number;
  limit: number;
  limitType: 'min' | 'max';
  /** Valor real de la pieza original. */
  actual: number;
  /** Piezas que deben estar desmontadas para poder medir. */
  requiresRemoved: string[];
}

export type WaveType =
  | 'ckpInductive'
  | 'ckpHall'
  | 'cmpHall'
  | 'injectorGas'
  | 'injectorDiesel'
  | 'ignitionPrimary'
  | 'railSensor'
  | 'pwm';

export interface TestPoint {
  id: string;
  label: string;
  mode: ProbeMode;
  unit: string;
  nominal: [number, number];
  good: number;
  /** Lectura cuando la pieza indicada (clave) está con falla. Por defecto 'OL'. */
  badValues?: Record<string, number | 'OL'>;
  /** Piezas cuyo estado altera la medición. */
  dependsOn: string[];
  needs?: {
    connector?: 'connected' | 'disconnected';
    key?: 'OFF' | 'ON';
    engine?: 'running' | 'crankOrRun';
  };
  /** Pieza dueña del enchufe que condiciona la medición (por defecto, la misma pieza). */
  connectorOf?: string;
  wave?: WaveType;
  dynamic?: 'battery' | 'rps';
  hint?: string;
}

export interface ConnectorState {
  label: string;
  connected: boolean;
}

export interface BleederState {
  sizeMm: number;
  torqueNm: number;
  open: boolean;
  hose: boolean;
}

export interface VehiclePart {
  id: string;
  kind: PartKind;
  label: string;
  zone: Zone;
  cylinder?: number;
  /** Verdad de terreno: la pieza ORIGINAL está defectuosa. */
  faulty: boolean;
  faultMode?: FaultMode;
  defects: DefectTag[];
  health: number;
  installed: boolean;
  removable: boolean;
  /** Piezas exteriores que deben estar desmontadas antes de intervenir esta. */
  blockedBy: string[];
  /** Condiciones extra para montar un repuesto nuevo (p. ej. flexible desconectado). */
  replaceRequires?: string[];
  /** Altura mínima del elevador para trabajar la pieza. */
  minLift?: LiftLevel;
  fastener?: Fastener;
  connector?: ConnectorState;
  bleeder?: BleederState;
  measurement?: Measurement;
  testPoints?: TestPoint[];
  catalogId?: string;
  repairKit?: string;
  repairLabel?: string;
  /** Para reparar se requiere esta pieza con enchufe desconectado. */
  repairNeedsUnplugged?: string;
  repairNeedsBatteryOff?: boolean;
  isNew: boolean;
  repaired: boolean;
  hanging?: boolean;
  inspected: boolean;
  evidence: EvidenceType[];
  measuredValue?: number;
  note?: string;
}

// ---------------------------------------------------------------------
// Sistemas dinámicos
// ---------------------------------------------------------------------
export interface BrakeFlowSample {
  at: number;
  air: boolean;
}

export interface BrakeSystemState {
  reservoirPct: number;
  minPct: number;
  maxPct: number;
  /** Cantidad de aire por rueda 0..100 (oculto al alumno: se infiere por burbujas y pedal). */
  air: Record<Corner, number>;
  lastFlow: Record<Corner, BrakeFlowSample | null>;
  bleedSequence: Corner[];
  pedalTravel: number;
  pumps: number;
  fluidDark: boolean;
}

export interface EngineState {
  running: boolean;
  cranking: boolean;
  crankMs: number;
  runMs: number;
  rpm: number;
  throttle: number;
  coolantC: number;
  fuelPrimed: boolean;
  primePumps: number;
  misfireCounts: [number, number, number, number];
  noStartLogged: boolean;
  cutCylinder: number | null;
  cutUntil: number;
}

// ---------------------------------------------------------------------
// Cliente, vehículo y orden de trabajo
// ---------------------------------------------------------------------
export type Urgency = 'baja' | 'media' | 'alta';

export interface Client {
  name: string;
  comuna: string;
  phone: string;
  occupation: string;
  urgency: Urgency;
  urgencyNote: string;
  budget: number;
  initials: string;
}

export interface VehicleInfo {
  model: string;
  year: number;
  km: number;
  color: string;
  plate: string;
  vin: string;
}

export interface PartOrder {
  id: string;
  catalogId: string;
  name: string;
  units: number;
  cost: number;
  orderedAt: number;
  eta: number;
}

export type FindingKind = 'inspeccion' | 'medicion' | 'dtc' | 'electrico' | 'prueba' | 'reparacion' | 'alerta';

export interface Finding {
  id: string;
  t: number;
  kind: FindingKind;
  text: string;
  ok?: boolean;
}

export type LogLevel = 'info' | 'ok' | 'warn' | 'crit' | 'data';

export interface LogEntry {
  id: string;
  t: number;
  level: LogLevel;
  text: string;
}

export interface RoadTestEvent {
  at: number;
  text: string;
  level: LogLevel;
}

export interface RoadTestResult {
  at: number;
  ok: boolean;
  events: RoadTestEvent[];
  findings: string[];
}

export interface LivePenalty {
  id: string;
  text: string;
  points: number;
}

export interface Placeholders {
  S: 'L' | 'R';
  O: 'L' | 'R';
  N: number;
  M: number;
}

export interface Job {
  id: string;
  scenarioId: string;
  variantId: string;
  archId: ArchId;
  startedAt: number;
  lastWorkAt: number;
  lastRoadTestAt: number | null;
  placeholders: Placeholders;
  client: Client;
  vehicle: VehicleInfo;
  story: string;
  symptoms: string[];
  history: string[];
  parts: Record<string, VehiclePart>;
  brake: BrakeSystemState;
  lift: LiftLevel;
  key: KeyPosition;
  engine: EngineState;
  dtcStored: string[];
  dtcRead: boolean;
  dtcClearedAt: number | null;
  inventory: Record<string, number>;
  orders: PartOrder[];
  partsCost: number;
  consumablesUsed: Record<string, number>;
  findings: Finding[];
  roadTests: RoadTestResult[];
  compression: { cyl: number | null; readings: Record<number, number> };
  fuelGauge: 'rail' | 'lowside' | null;
  penalties: LivePenalty[];
  spills: number;
}

// ---------------------------------------------------------------------
// Arquitecturas vehiculares y catálogo
// ---------------------------------------------------------------------
export interface ArchSpec {
  lugCount: number;
  lugSize: number;
  lugTorque: number;
  frontDiscNominal: number;
  frontDiscMin: number;
  padNominal: number;
  padMin: number;
  caliperBoltSize: number;
  caliperBoltTorque: number;
  bracketBoltTorque: number;
  rearDiscNominal?: number;
  rearDiscMin?: number;
  rearPadNominal?: number;
  rearCaliperBoltTorque?: number;
  rearBracketBoltTorque?: number;
  bleederSize: number;
  bleederTorque: number;
  lineSize: number;
  lineTorque: number;
  drumNominal?: number;
  drumMax?: number;
  shoeNominal?: number;
  shoeMin?: number;
  wcylTorque?: number;
  axleNutSize: number;
  axleNutTorque: number;
  ballJointTorque: number;
  tieRodTorque: number;
  shockTorque: number;
  plugTorque?: number;
  plugGap?: string;
  coilPrimaryR?: [number, number];
  coilSecondaryR?: [number, number];
  injR: [number, number];
  ckpR?: [number, number];
  fuelBar?: [number, number];
  glowR?: [number, number];
  glowTorque?: number;
  scvR?: [number, number];
  railIdleMPa?: [number, number];
  lowSideBar?: [number, number];
  compNominal: number;
  compMin: number;
  compUnit: 'psi' | 'bar';
  idleRpm: number;
  redline: number;
  tachMax: number;
  reservoirMl: number;
}

export interface VehicleArchitecture {
  id: ArchId;
  name: string;
  short: string;
  body: BodyType;
  fuel: FuelType;
  engineCode: string;
  power: string;
  models: string[];
  yearRange: [number, number];
  kmRange: [number, number];
  rearBrake: 'drum' | 'disc';
  frontDisc: 'solid' | 'vented';
  ignition: 'coilPack' | 'cop' | 'none';
  ckpType: 'inductive' | 'hall';
  layout: Record<string, string>;
  spec: ArchSpec;
}

export type CatalogCategory = 'Frenos' | 'Suspensión y dirección' | 'Encendido e inyección' | 'Sensores y eléctrico' | 'Diésel' | 'Insumos';

export interface CatalogItem {
  id: string;
  archIds: ArchId[] | 'all';
  name: string;
  ref: string;
  category: CatalogCategory;
  /** Costo para el taller (CLP, IVA incl.). */
  price: number;
  /** Unidades que entrega el paquete (p. ej. juego de pastillas = 2 lados, DOT4 = 500 ml). */
  units: number;
  unitLabel?: string;
  etaSec: [number, number];
}

// ---------------------------------------------------------------------
// Escenarios clínicos
// ---------------------------------------------------------------------
export interface FaultInjection {
  part: string;
  faultMode: FaultMode;
  defects?: DefectTag[];
  /** Rango [min, max] del valor real medido con pie de metro. */
  measure?: [number, number];
  health?: number;
  /** Si es false, sólo agrega defectos cosméticos (distractor) sin marcar falla. */
  faulty?: boolean;
}

export type RepairType = 'replace' | 'repair' | 'bleed' | 'refill' | 'prime';

export interface RequiredRepair {
  type: RepairType;
  parts?: string[];
  label: string;
  weight: number;
}

export interface ScenarioVariant {
  id: string;
  label: string;
  rootCause: string;
  faults: FaultInjection[];
  brake?: { reservoirPct?: number; air?: Record<string, number>; fluidDark?: boolean };
  required: RequiredRepair[];
  /** Piezas cuyo reemplazo extra no se penaliza (pares por eje, mantención preventiva). */
  acceptable?: string[];
  stories?: string[];
}

export interface SpecRow {
  item: string;
  value: string;
  note?: string;
}

export type DiagramNodeKind = 'ecu' | 'sensor' | 'actuator' | 'power' | 'ground' | 'hydraulic' | 'mech' | 'relay';

export interface DiagramNode {
  id: string;
  label: string;
  sub?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: DiagramNodeKind;
  pinsL?: string[];
  pinsR?: string[];
  info: string;
  partId?: string;
}

export interface DiagramWire {
  from: [string, 'L' | 'R', number];
  to: [string, 'L' | 'R', number];
  color: string;
  label?: string;
  dashed?: boolean;
}

export interface Diagram {
  id: string;
  title: string;
  nodes: DiagramNode[];
  wires: DiagramWire[];
}

export interface TechManual {
  title: string;
  specs: SpecRow[];
  procedure: string[];
  diagram: Diagram;
  dtcs?: string[];
  notes?: string[];
}

export interface ScenarioDef {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  archId: ArchId;
  system: string;
  focus: StationId;
  difficulty: 1 | 2 | 3;
  flatRateHours: number;
  targetMinutes: number;
  budgetRange: [number, number];
  stories: string[];
  symptoms: string[];
  history: string[];
  skills: string[];
  variants: ScenarioVariant[];
  manual: TechManual;
}

// ---------------------------------------------------------------------
// Datos en vivo, DTC y evaluación
// ---------------------------------------------------------------------
export interface LiveRow {
  label: string;
  value: string;
  unit?: string;
  warn?: boolean;
}

export interface DtcDef {
  code: string;
  text: string;
}

export interface MeterReading {
  valid: boolean;
  warn?: string;
  value: number | 'OL' | null;
  display: string;
  unit: string;
  beep?: boolean;
}

export type ReportCategory = 'reparacion' | 'seguridad' | 'etica' | 'proceso' | 'bonus';

export interface ReportItem {
  category: ReportCategory;
  label: string;
  points: number;
  status: 'ok' | 'warn' | 'fail';
}

export interface InvoiceLine {
  label: string;
  qty: number;
  unit: number;
  total: number;
}

export interface EvaluationReport {
  jobId: string;
  scenarioTitle: string;
  variantLabel: string;
  rootCause: string;
  vehicle: string;
  client: string;
  score: number;
  grade: 'A' | 'B' | 'C' | 'D';
  gradeLabel: string;
  breakdown: Record<ReportCategory, number>;
  items: ReportItem[];
  criticals: string[];
  invoice: InvoiceLine[];
  invoiceTotal: number;
  budget: number;
  paid: number;
  refund: number;
  partsCost: number;
  profit: number;
  minutes: number;
  reputationBefore: number;
  reputationAfter: number;
  deliveredAt: number;
}

export interface JobRecord {
  id: string;
  scenarioId: string;
  title: string;
  plate: string;
  score: number;
  grade: string;
  profit: number;
  at: number;
}
