/* =====================================================================
 * APEX GARAGE CHILE — Modelo de dominio del simulador
 * Vehículos, componentes, desgaste, herramientas, mediciones,
 * órdenes de trabajo, generador de casos y evaluación.
 * ===================================================================== */

// ---------------------------------------------------------------------
// Identificadores base
// ---------------------------------------------------------------------
export type ArchId = 'CITY_14' | 'SEDAN_16T' | 'SUV_20' | 'PICKUP_28D';
export type FuelType = 'bencina' | 'diesel';
export type BodyType = 'hatch' | 'sedan' | 'suv' | 'pickup';
export type StationId = 'lift' | 'wheel' | 'engine' | 'cabin';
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
export type ToolId =
  | 'hand'
  | 'impact'
  | 'ratchet'
  | 'wrench'
  | 'torque'
  | 'vernier'
  | 'bleedKit'
  | 'dot4'
  | 'oil'
  | 'cleaner'
  | 'tape'
  | 'scanner'
  | 'multimeter'
  | 'scope'
  | 'compression'
  | 'fuelGauge';

export type ToolCategory = 'mecanica' | 'diagnostico';

export interface ToolDef {
  id: ToolId;
  name: string;
  short: string;
  category: ToolCategory;
  description: string;
  /** Usa el selector de medida (dados / punta corona). */
  sized?: boolean;
}

export const TOOL_SIZES = [8, 10, 12, 13, 14, 16, 17, 19] as const;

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
  | 'innerTieRod'
  | 'shock'
  | 'battery'
  | 'batteryTerminal'
  | 'alternator'
  | 'starter'
  | 'fuse'
  | 'relay'
  | 'brakeReservoir'
  | 'oilLevel'
  | 'radiator'
  | 'ckp'
  | 'cmp'
  | 'connector'
  | 'harness'
  | 'maf'
  | 'o2'
  | 'throttle'
  | 'fuelPump'
  | 'sparkPlug'
  | 'coil'
  | 'coilPack'
  | 'injector'
  | 'fuelRail'
  | 'cylinder'
  | 'glowPlug'
  | 'fuelFilter'
  | 'primer'
  | 'scv'
  | 'railSensor'
  | 'ecu'
  | 'turbo';

/** Modo de falla real (verdad de terreno del caso). */
export type FaultMode =
  | 'worn'
  | 'scored'
  | 'warped'
  | 'leak'
  | 'seized'
  | 'torn'
  | 'play'
  | 'open'
  | 'short'
  | 'sulfated'
  | 'chafed'
  | 'cracked'
  | 'carbon'
  | 'clogged'
  | 'stuck'
  | 'erratic'
  | 'contaminated'
  | 'oversize'
  | 'discharged'
  | 'weak'
  | 'blown'
  | 'low';

/** Modos que alteran lecturas eléctricas (multímetro / osciloscopio). */
export const ELECTRICAL_MODES: FaultMode[] = ['open', 'short', 'sulfated', 'chafed', 'cracked', 'erratic', 'blown'];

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
  | 'carbon'
  | 'clogged'
  | 'rust'
  | 'dust'
  | 'seized'
  | 'darkFluid'
  | 'oilLeak'
  | 'burnt'
  | 'dirty'
  | 'swollen'
  | 'kinked';

export type EvidenceType = 'visual' | 'measure' | 'electrical' | 'scope' | 'scan' | 'pressure' | 'roadtest' | 'compression';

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
  | 'pwm'
  | 'o2'
  | 'alternator';

export type DynamicReading = 'battery' | 'rps' | 'charging' | 'starter50' | 'termDrop' | 'maf' | 'tps' | 'pumpSupply' | 'o2v';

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
    engine?: 'running' | 'crankOrRun' | 'crank';
  };
  /** Pieza dueña del enchufe que condiciona la medición (por defecto, la misma pieza). */
  connectorOf?: string;
  wave?: WaveType;
  dynamic?: DynamicReading;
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

export type RepairTool = 'cleaner' | 'tape';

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
  minLift?: LiftLevel;
  fastener?: Fastener;
  connector?: ConnectorState;
  bleeder?: BleederState;
  measurement?: Measurement;
  testPoints?: TestPoint[];
  catalogId?: string;
  /** Reparación sin repuesto: limpiacontactos o huincha aisladora. */
  repairTool?: RepairTool;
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
  /** Cantidad de aire por rueda 0..100 (oculto: se infiere por burbujas y pedal). */
  air: Record<Corner, number>;
  lastFlow: Record<Corner, BrakeFlowSample | null>;
  bleedSequence: Corner[];
  pedalTravel: number;
  pumps: number;
  fluidDark: boolean;
  lastPumpAt: number;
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
  /** Carga de batería 0..100 (cae si el alternador no carga). */
  batterySoc: number;
  oilPct: number;
  /** Intentos de arranque (bornes sulfatados: arranque intermitente). */
  crankAttempts: number;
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
  colorHex: string;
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
  value?: string;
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

// ---------------------------------------------------------------------
// Casos procedurales
// ---------------------------------------------------------------------
export type RepairType = 'replace' | 'repair' | 'bleed' | 'refill' | 'prime' | 'oil' | 'diagnose';

export interface RequiredRepair {
  type: RepairType;
  parts?: string[];
  label: string;
  weight: number;
}

export type FaultSystem = 'Frenos' | 'Tren delantero' | 'Suspensión' | 'Eléctrico' | 'Encendido' | 'Inyección' | 'Sensores' | 'Motor' | 'Diésel';

/** Una falla ya resuelta (sin placeholders) dentro del caso. */
export interface CaseFault {
  defId: string;
  title: string;
  system: FaultSystem;
  rootCause: string;
  /** Piezas realmente defectuosas de esta falla. */
  parts: string[];
  /** Etiquetas de las reparaciones requeridas por esta falla. */
  repairs: string[];
}

export interface CaseInfo {
  code: string;
  title: string;
  faults: CaseFault[];
  required: RequiredRepair[];
  acceptable: string[];
  focus: StationId;
  flatRateHours: number;
  targetMinutes: number;
  difficulty: 1 | 2 | 3;
  needsScan: boolean;
}

export interface Job {
  id: string;
  archId: ArchId;
  case: CaseInfo;
  startedAt: number;
  lastWorkAt: number;
  lastRoadTestAt: number | null;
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
  handbrake: boolean;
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
  innerTieRodTorque: number;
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
  batteryAh: number;
  batteryCca: number;
  alternatorA: number;
  oilLiters: number;
  oilSpec: string;
  mafIdleGs?: [number, number];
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
  turbo: boolean;
  etc: boolean;
  suspension: string;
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
  units: number;
  unitLabel?: string;
  etaSec: [number, number];
}

// ---------------------------------------------------------------------
// Manual técnico
// ---------------------------------------------------------------------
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
  system: string;
  nodes: DiagramNode[];
  wires: DiagramWire[];
}

export interface ManualSection {
  id: string;
  title: string;
  procedure: string[];
  notes?: string[];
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

export interface DiagnosisItem {
  title: string;
  system: FaultSystem;
  rootCause: string;
  found: boolean;
  fixed: boolean;
  evidence: string[];
}

export interface EvaluationReport {
  jobId: string;
  caseTitle: string;
  caseCode: string;
  vehicle: string;
  client: string;
  score: number;
  /** Nota chilena 1,0 – 7,0 (exigencia 60 %). */
  grade: number;
  gradeLabel: string;
  passed: boolean;
  breakdown: Record<ReportCategory, number>;
  items: ReportItem[];
  criticals: string[];
  diagnosis: DiagnosisItem[];
  wasted: { label: string; cost: number }[];
  wastedTotal: number;
  protocols: { label: string; ok: boolean }[];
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
  title: string;
  plate: string;
  score: number;
  grade: number;
  profit: number;
  at: number;
}
