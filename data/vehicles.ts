/* =====================================================================
 * Flota vehicular, herramientas, catálogo de repuestos y
 * constructor de componentes por arquitectura.
 * ===================================================================== */
import type {
  ArchId,
  CatalogItem,
  Corner,
  DtcDef,
  Fastener,
  TestPoint,
  ToolDef,
  ToolId,
  VehicleArchitecture,
  VehiclePart,
} from '@/types/simulator';
import { CORNERS, CORNER_SHORT } from '@/types/simulator';

// ---------------------------------------------------------------------
// Arquitecturas
// ---------------------------------------------------------------------
export const ARCHS: Record<ArchId, VehicleArchitecture> = {
  CITY_14: {
    id: 'CITY_14',
    name: 'Citycar Bencinero 1.4L',
    short: 'Citycar 1.4',
    body: 'hatch',
    fuel: 'bencina',
    engineCode: '1.4L 16V MPI',
    power: '95 hp @ 6.000 rpm',
    models: ['Hatchback 1.4 GL', 'Hatchback 1.4 GLS', 'Sedán 1.4 Comfort'],
    yearRange: [2014, 2021],
    kmRange: [68000, 185000],
    rearBrake: 'drum',
    frontDisc: 'solid',
    ignition: 'coilPack',
    ckpType: 'inductive',
    layout: {
      'Freno delantero': 'Disco sólido + cáliper flotante 1 pistón',
      'Freno trasero': 'Tambor con balatas autoajustables',
      Encendido: 'Paquete de bobinas (chispa perdida) + cables',
      Inyección: 'Multipunto secuencial (MPI)',
      Dirección: 'Asistida eléctrica (EPS)',
      Suspensión: 'McPherson del. / eje torsional tras.',
      Tracción: 'Delantera',
    },
    spec: {
      lugCount: 4,
      lugSize: 19,
      lugTorque: 100,
      frontDiscNominal: 13.0,
      frontDiscMin: 11.0,
      padNominal: 10.0,
      padMin: 3.0,
      caliperBoltSize: 12,
      caliperBoltTorque: 28,
      bracketBoltTorque: 90,
      bleederSize: 8,
      bleederTorque: 7,
      lineSize: 10,
      lineTorque: 15,
      drumNominal: 200.0,
      drumMax: 201.0,
      shoeNominal: 4.5,
      shoeMin: 1.5,
      wcylTorque: 10,
      axleNutSize: 30,
      axleNutTorque: 210,
      ballJointTorque: 60,
      tieRodTorque: 45,
      shockTorque: 110,
      plugTorque: 25,
      plugGap: '1.0 – 1.1 mm',
      coilPrimaryR: [0.5, 0.9],
      coilSecondaryR: [10000, 14000],
      injR: [11, 16],
      ckpR: [600, 900],
      fuelBar: [3.0, 3.8],
      compNominal: 180,
      compMin: 145,
      compUnit: 'psi',
      idleRpm: 780,
      redline: 6500,
      tachMax: 8000,
      reservoirMl: 250,
    },
  },
  SUV_20: {
    id: 'SUV_20',
    name: 'SUV Bencinera 2.0L',
    short: 'SUV 2.0',
    body: 'suv',
    fuel: 'bencina',
    engineCode: '2.0L DOHC 16V ETC',
    power: '155 hp @ 6.200 rpm',
    models: ['SUV 2.0 4x2 GL', 'SUV 2.0 AWD Limited', 'SUV 2.0 4x2 Full'],
    yearRange: [2016, 2023],
    kmRange: [45000, 160000],
    rearBrake: 'disc',
    frontDisc: 'vented',
    ignition: 'cop',
    ckpType: 'hall',
    layout: {
      'Freno delantero': 'Disco ventilado + cáliper flotante',
      'Freno trasero': 'Disco ventilado + cáliper flotante',
      Encendido: 'Bobinas individuales COP',
      Inyección: 'Multipunto + cuerpo de aceleración electrónico (ETC)',
      Dirección: 'Asistida eléctrica en columna',
      Suspensión: 'McPherson independiente del. / multilink tras.',
      Tracción: 'Delantera / AWD',
    },
    spec: {
      lugCount: 5,
      lugSize: 21,
      lugTorque: 120,
      frontDiscNominal: 28.0,
      frontDiscMin: 26.0,
      padNominal: 11.0,
      padMin: 3.0,
      caliperBoltSize: 14,
      caliperBoltTorque: 35,
      bracketBoltTorque: 110,
      rearDiscNominal: 20.0,
      rearDiscMin: 18.0,
      rearPadNominal: 10.0,
      rearCaliperBoltTorque: 30,
      rearBracketBoltTorque: 90,
      bleederSize: 10,
      bleederTorque: 9,
      lineSize: 10,
      lineTorque: 18,
      axleNutSize: 32,
      axleNutTorque: 230,
      ballJointTorque: 100,
      tieRodTorque: 50,
      shockTorque: 140,
      plugTorque: 20,
      plugGap: '0.8 – 0.9 mm (iridio)',
      coilSecondaryR: [6000, 9000],
      injR: [11.5, 14.5],
      fuelBar: [3.5, 4.2],
      compNominal: 190,
      compMin: 160,
      compUnit: 'psi',
      idleRpm: 720,
      redline: 6300,
      tachMax: 8000,
      reservoirMl: 300,
    },
  },
  PICKUP_28D: {
    id: 'PICKUP_28D',
    name: 'Camioneta Diésel 2.8L Turbo',
    short: 'Camioneta 2.8D',
    body: 'pickup',
    fuel: 'diesel',
    engineCode: '2.8L CRDi VGT',
    power: '177 hp @ 3.400 rpm · 450 Nm',
    models: ['Doble Cabina 2.8 4x4 SR', 'Doble Cabina 2.8 4x2 DX', 'Doble Cabina 2.8 4x4 SRV'],
    yearRange: [2016, 2023],
    kmRange: [60000, 240000],
    rearBrake: 'drum',
    frontDisc: 'vented',
    ignition: 'none',
    ckpType: 'hall',
    layout: {
      'Freno delantero': 'Disco ventilado + cáliper de 2 pistones',
      'Freno trasero': 'Tambor con balatas (LSPV)',
      Inyección: 'Common Rail alta presión (hasta 200 MPa)',
      Arranque: 'Bujías incandescentes de calentamiento rápido',
      Sobrealimentación: 'Turbo de geometría variable (VGT) + intercooler',
      Suspensión: 'Doble bandeja (superior / inferior) reforzada',
      Tracción: '4x4 conectable',
    },
    spec: {
      lugCount: 6,
      lugSize: 21,
      lugTorque: 130,
      frontDiscNominal: 30.0,
      frontDiscMin: 28.0,
      padNominal: 12.0,
      padMin: 3.0,
      caliperBoltSize: 14,
      caliperBoltTorque: 34,
      bracketBoltTorque: 125,
      bleederSize: 10,
      bleederTorque: 11,
      lineSize: 10,
      lineTorque: 20,
      drumNominal: 295.0,
      drumMax: 297.0,
      shoeNominal: 5.5,
      shoeMin: 1.5,
      wcylTorque: 15,
      axleNutSize: 36,
      axleNutTorque: 240,
      ballJointTorque: 120,
      tieRodTorque: 90,
      shockTorque: 75,
      injR: [0.25, 0.6],
      glowR: [0.6, 1.2],
      glowTorque: 15,
      scvR: [2.6, 3.4],
      railIdleMPa: [30, 38],
      lowSideBar: [-0.25, -0.05],
      compNominal: 32,
      compMin: 25,
      compUnit: 'bar',
      idleRpm: 750,
      redline: 4400,
      tachMax: 6000,
      reservoirMl: 350,
    },
  },
};

// ---------------------------------------------------------------------
// Herramientas
// ---------------------------------------------------------------------
export const TOOLS: ToolDef[] = [
  { id: 'hand', name: 'Mano / Inspección visual', short: 'Mano', category: 'manual', description: 'Inspecciona, desmonta y monta piezas. Revisa juego en 12–6 y 3–9, fugas y fuelles.' },
  { id: 'impact', name: 'Llave de impacto neumática', short: 'Impacto', category: 'manual', description: 'Suelta y aproxima tuercas de rueda y tuerca de punta de eje. NO reemplaza el torque final.' },
  { id: 'ratchet', name: 'Chicharra + dados', short: 'Chicharra', category: 'manual', description: 'Pernos de cáliper, porta-cáliper, bandeja, bobinas, bujías y sensores.' },
  { id: 'wrench8', name: 'Llave punta corona 8 mm', short: '8 mm', category: 'manual', sizeMm: 8, description: 'Despiches de cáliper / cilindro de rueda (citycar).' },
  { id: 'wrench10', name: 'Llave punta corona 10 mm', short: '10 mm', category: 'manual', sizeMm: 10, description: 'Despiches, uniones de flexible, borne de batería, sensores.' },
  { id: 'wrench12', name: 'Llave punta corona 12 mm', short: '12 mm', category: 'manual', sizeMm: 12, description: 'Pernos guía de cáliper (citycar).' },
  { id: 'wrench14', name: 'Llave punta corona 14 mm', short: '14 mm', category: 'manual', sizeMm: 14, description: 'Pernos guía de cáliper (SUV / camioneta).' },
  { id: 'wrench17', name: 'Llave punta corona 17 mm', short: '17 mm', category: 'manual', sizeMm: 17, description: 'Porta-cáliper, rótulas, terminales y amortiguadores.' },
  { id: 'breaker', name: 'Barrote de fuerza + dado', short: 'Barrote', category: 'manual', description: 'Para tuercas de alto torque: punta de eje, tuercas de rueda agarrotadas.' },
  { id: 'screwdriver', name: 'Destornilladores', short: 'Destorn.', category: 'manual', description: 'Tornillos de retención de disco/tambor, abrazaderas de fuelle, resortes de balatas.' },
  { id: 'torque', name: 'Llave de torque (torquímetro)', short: 'Torque', category: 'manual', description: 'Apriete final según manual. Ajusta los Nm antes de aplicar.' },
  { id: 'vernier', name: 'Pie de metro digital', short: 'Pie metro', category: 'manual', description: 'Mide pastillas, discos, balatas y diámetro de tambor con resolución 0.01 mm.' },
  { id: 'bleedKit', name: 'Kit de purga (manguera + botella)', short: 'Purga', category: 'manual', description: 'Conecta la manguera transparente al despiche para capturar líquido y ver burbujas.' },
  { id: 'dot4', name: 'Bidón líquido de frenos DOT 4', short: 'DOT 4', category: 'manual', description: 'Rellena el depósito entre MIN y MAX. No lo dejes vaciar durante la purga.' },
  { id: 'scanner', name: 'Escáner automotriz OBD2 Pro', short: 'Escáner', category: 'diagnostico', description: 'DTC, Freeze Frame, datos en vivo y test de actuadores. Requiere contacto ON.' },
  { id: 'multimeter', name: 'Multímetro digital TRMS', short: 'Multímetro', category: 'diagnostico', description: 'VDC, Ohm y continuidad con pitido. Haz clic en un componente para elegir el punto de medición.' },
  { id: 'scope', name: 'Osciloscopio automotriz 2 canales', short: 'Osciloscopio', category: 'diagnostico', description: 'Formas de onda sincronizadas con RPM. Asigna canal A/B a un punto de prueba.' },
  { id: 'compression', name: 'Compresímetro de cilindros', short: 'Compresión', category: 'diagnostico', description: 'Retira la bujía (o incandescente), instala el compresímetro y da arranque.' },
  { id: 'fuelGauge', name: 'Manómetro de presión de combustible', short: 'Manómetro', category: 'diagnostico', description: 'Bencina: válvula Schrader del riel. Diésel: lado de baja presión en el filtro.' },
];

export const TOOL_MAP: Record<ToolId, ToolDef> = TOOLS.reduce(
  (acc, t) => ({ ...acc, [t.id]: t }),
  {} as Record<ToolId, ToolDef>,
);

export const wrenchFor = (size: number): ToolId | null =>
  ([8, 10, 12, 14, 17].includes(size) ? (`wrench${size}` as ToolId) : null);

// ---------------------------------------------------------------------
// Catálogo — Casa de repuestos (precios CLP, costo taller IVA incl.)
// ---------------------------------------------------------------------
const PFX: Record<ArchId, string> = { CITY_14: 'C14', SUV_20: 'S20', PICKUP_28D: 'P28' };
export const catId = (arch: ArchId, key: string) => `${PFX[arch]}-${key}`;

type PriceRow = [number | null, number | null, number | null];
const ARCH_ORDER: ArchId[] = ['CITY_14', 'SUV_20', 'PICKUP_28D'];

const CATALOG_SPEC: { key: string; name: string; category: CatalogItem['category']; prices: PriceRow; units?: number; unitLabel?: string }[] = [
  { key: 'PADF', name: 'Juego pastillas de freno delanteras (2 ruedas)', category: 'Frenos', prices: [24990, 38990, 45990], units: 2, unitLabel: 'lados' },
  { key: 'PADR', name: 'Juego pastillas de freno traseras (2 ruedas)', category: 'Frenos', prices: [null, 32990, null], units: 2, unitLabel: 'lados' },
  { key: 'DISCF', name: 'Disco de freno delantero', category: 'Frenos', prices: [29990, 54990, 69990] },
  { key: 'DISCR', name: 'Disco de freno trasero ventilado', category: 'Frenos', prices: [null, 44990, null] },
  { key: 'CALF', name: 'Cáliper (mordaza) delantero remanufacturado', category: 'Frenos', prices: [59990, 89990, 119990] },
  { key: 'CALR', name: 'Cáliper (mordaza) trasero', category: 'Frenos', prices: [null, 79990, null] },
  { key: 'DRUM', name: 'Tambor de freno trasero', category: 'Frenos', prices: [39990, null, 79990] },
  { key: 'SHOES', name: 'Juego de balatas traseras (2 ruedas)', category: 'Frenos', prices: [26990, null, 42990], units: 2, unitLabel: 'lados' },
  { key: 'WCYL', name: 'Cilindro de rueda trasero', category: 'Frenos', prices: [14990, null, 22990] },
  { key: 'CV', name: 'Homocinética exterior', category: 'Suspensión y dirección', prices: [49990, 69990, 99990] },
  { key: 'BOOT', name: 'Kit fuelle homocinética (fuelle + abrazaderas + grasa)', category: 'Suspensión y dirección', prices: [12990, 14990, 17990] },
  { key: 'BJ', name: 'Rótula de bandeja', category: 'Suspensión y dirección', prices: [19990, 29990, 39990] },
  { key: 'TIEROD', name: 'Terminal de dirección', category: 'Suspensión y dirección', prices: [15990, 22990, 29990] },
  { key: 'SHOCK', name: 'Amortiguador', category: 'Suspensión y dirección', prices: [49990, 79990, 99990] },
  { key: 'PLUG', name: 'Bujía de encendido (chispero)', category: 'Encendido e inyección', prices: [4990, 12990, null] },
  { key: 'COILPACK', name: 'Paquete de bobinas (chispa perdida)', category: 'Encendido e inyección', prices: [54990, null, null] },
  { key: 'COIL', name: 'Bobina individual COP', category: 'Encendido e inyección', prices: [null, 39990, null] },
  { key: 'INJ', name: 'Inyector de combustible', category: 'Encendido e inyección', prices: [59990, 79990, 389990] },
  { key: 'CKP', name: 'Sensor CKP (posición cigüeñal)', category: 'Sensores y eléctrico', prices: [27990, 34990, 45990] },
  { key: 'CMP', name: 'Sensor CMP (posición árbol de levas)', category: 'Sensores y eléctrico', prices: [29990, 32990, 42990] },
  { key: 'GLOW', name: 'Bujía incandescente', category: 'Diésel', prices: [null, null, 18990] },
  { key: 'FFILTER', name: 'Filtro de petróleo con separador de agua', category: 'Diésel', prices: [null, null, 24990] },
  { key: 'SCV', name: 'Válvula SCV (reguladora de caudal) bomba alta presión', category: 'Diésel', prices: [null, null, 129990] },
  { key: 'RPS', name: 'Sensor de presión de riel (Common Rail)', category: 'Diésel', prices: [null, null, 159990] },
];

export const CATALOG: CatalogItem[] = [
  ...CATALOG_SPEC.flatMap((row) =>
    ARCH_ORDER.flatMap((arch, i) => {
      const price = row.prices[i];
      if (price == null) return [];
      return [
        {
          id: catId(arch, row.key),
          archIds: [arch],
          name: row.name,
          ref: `${PFX[arch]}-${row.key}-${(price % 997).toString().padStart(3, '0')}`,
          category: row.category,
          price,
          units: row.units ?? 1,
          unitLabel: row.unitLabel,
          etaSec: [4, 9] as [number, number],
        },
      ];
    }),
  ),
  { id: 'INS-DOT4', archIds: 'all', name: 'Líquido de frenos DOT 4 (500 ml)', ref: 'INS-DOT4-500', category: 'Insumos', price: 5990, units: 500, unitLabel: 'ml', etaSec: [3, 5] },
  { id: 'INS-CONNKIT', archIds: 'all', name: 'Kit reparación enchufe (terminales + limpiacontactos)', ref: 'INS-CONN-02', category: 'Insumos', price: 9990, units: 1, etaSec: [3, 6] },
  { id: 'INS-HARNKIT', archIds: 'all', name: 'Kit reparación ramal (cable, soldadura, termorretráctil, huincha aisladora)', ref: 'INS-HARN-07', category: 'Insumos', price: 7990, units: 1, etaSec: [3, 6] },
];

export const CATALOG_MAP: Record<string, CatalogItem> = CATALOG.reduce(
  (acc, c) => ({ ...acc, [c.id]: c }),
  {} as Record<string, CatalogItem>,
);

export const catalogFor = (arch: ArchId) => CATALOG.filter((c) => c.archIds === 'all' || c.archIds.includes(arch));

export const LABOR_RATE_CLP = 28000;
export const CLIENT_MARKUP = 1.35;

// ---------------------------------------------------------------------
// DTC — Diccionario (SAE J2012, descripción en español)
// ---------------------------------------------------------------------
export const DTC_DB: Record<string, DtcDef> = {
  P0087: { code: 'P0087', text: 'Presión del riel de combustible demasiado baja' },
  P0191: { code: 'P0191', text: 'Sensor de presión de riel – rango/rendimiento' },
  P0201: { code: 'P0201', text: 'Circuito inyector cilindro 1 – mal funcionamiento' },
  P0202: { code: 'P0202', text: 'Circuito inyector cilindro 2 – mal funcionamiento' },
  P0203: { code: 'P0203', text: 'Circuito inyector cilindro 3 – mal funcionamiento' },
  P0204: { code: 'P0204', text: 'Circuito inyector cilindro 4 – mal funcionamiento' },
  P0251: { code: 'P0251', text: 'Control de dosificación bomba de inyección "A" (SCV) – mal funcionamiento' },
  P0300: { code: 'P0300', text: 'Falla de encendido aleatoria/múltiple detectada' },
  P0301: { code: 'P0301', text: 'Falla de encendido detectada – cilindro 1' },
  P0302: { code: 'P0302', text: 'Falla de encendido detectada – cilindro 2' },
  P0303: { code: 'P0303', text: 'Falla de encendido detectada – cilindro 3' },
  P0304: { code: 'P0304', text: 'Falla de encendido detectada – cilindro 4' },
  P0335: { code: 'P0335', text: 'Circuito sensor de posición del cigüeñal (CKP) "A"' },
  P0340: { code: 'P0340', text: 'Circuito sensor de posición del árbol de levas (CMP) "A"' },
  P0351: { code: 'P0351', text: 'Circuito primario/secundario bobina de encendido "A" (cil. 1)' },
  P0352: { code: 'P0352', text: 'Circuito primario/secundario bobina de encendido "B" (cil. 2)' },
  P0353: { code: 'P0353', text: 'Circuito primario/secundario bobina de encendido "C" (cil. 3)' },
  P0354: { code: 'P0354', text: 'Circuito primario/secundario bobina de encendido "D" (cil. 4)' },
  P0671: { code: 'P0671', text: 'Circuito bujía incandescente cilindro 1' },
  P0672: { code: 'P0672', text: 'Circuito bujía incandescente cilindro 2' },
  P0673: { code: 'P0673', text: 'Circuito bujía incandescente cilindro 3' },
  P0674: { code: 'P0674', text: 'Circuito bujía incandescente cilindro 4' },
};

// ---------------------------------------------------------------------
// Constructor de componentes
// ---------------------------------------------------------------------
type PartInit = Omit<VehiclePart, 'faulty' | 'defects' | 'health' | 'installed' | 'isNew' | 'repaired' | 'inspected' | 'evidence' | 'removable' | 'blockedBy'> &
  Partial<Pick<VehiclePart, 'removable' | 'blockedBy' | 'defects' | 'health'>>;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const r2 = (x: number) => Math.round(x * 100) / 100;

function fast(label: string, count: number, tools: ToolId[], torqueNm: number, sizeMm?: number, torqueRequired = true): Fastener {
  return { label, count, tools, sizeMm, torqueNm, torqueRequired, state: 'factory', torqued: false, overTorqued: false };
}

function mk(p: PartInit): VehiclePart {
  return {
    faulty: false,
    defects: [],
    health: 100,
    installed: true,
    isNew: false,
    repaired: false,
    inspected: false,
    evidence: [],
    removable: false,
    blockedBy: [],
    ...p,
  };
}

const wt = (size: number): ToolId[] => {
  const w = wrenchFor(size);
  return w ? ['ratchet', w] : ['ratchet'];
};

export function buildVehicleParts(archId: ArchId): Record<string, VehiclePart> {
  const A = ARCHS[archId];
  const s = A.spec;
  const parts: Record<string, VehiclePart> = {};
  const add = (p: VehiclePart) => {
    parts[p.id] = p;
  };

  for (const c of CORNERS) {
    const front = c[0] === 'F';
    const cn = CORNER_SHORT[c].toLowerCase();
    const drum = !front && A.rearBrake === 'drum';

    add(
      mk({
        id: `${c}.wheel`,
        kind: 'wheel',
        label: `Rueda ${cn}`,
        zone: c,
        removable: true,
        minLift: 1,
        fastener: fast(`${s.lugCount} tuercas de rueda (${s.lugSize} mm)`, s.lugCount, ['impact', 'breaker'], s.lugTorque, s.lugSize),
      }),
    );

    if (!drum) {
      const rearDisc = !front;
      const discNom = rearDisc ? s.rearDiscNominal ?? s.frontDiscNominal : s.frontDiscNominal;
      const discMin = rearDisc ? s.rearDiscMin ?? s.frontDiscMin : s.frontDiscMin;
      const padNom = rearDisc ? s.rearPadNominal ?? s.padNominal : s.padNominal;
      add(
        mk({
          id: `${c}.caliper`,
          kind: 'caliper',
          label: `Cáliper (mordaza) ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.wheel`],
          replaceRequires: [`${c}.line`],
          fastener: fast('2 pernos guía del cáliper', 2, wt(s.caliperBoltSize), rearDisc ? s.rearCaliperBoltTorque ?? s.caliperBoltTorque : s.caliperBoltTorque, s.caliperBoltSize),
          catalogId: catId(archId, rearDisc ? 'CALR' : 'CALF'),
        }),
      );
      add(
        mk({
          id: `${c}.pads`,
          kind: 'pads',
          label: `Pastillas de freno ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.caliper`],
          measurement: {
            label: 'Espesor material de fricción',
            unit: 'mm',
            nominal: padNom,
            limit: s.padMin,
            limitType: 'min',
            actual: r2(rnd(s.padMin + 2.6, padNom - 0.8)),
            requiresRemoved: [`${c}.caliper`],
          },
          catalogId: catId(archId, rearDisc ? 'PADR' : 'PADF'),
        }),
      );
      add(
        mk({
          id: `${c}.bracket`,
          kind: 'bracket',
          label: `Porta-cáliper (soporte) ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.caliper`, `${c}.pads`],
          fastener: fast('2 pernos porta-cáliper (17 mm)', 2, wt(17), rearDisc ? s.rearBracketBoltTorque ?? s.bracketBoltTorque : s.bracketBoltTorque, 17),
        }),
      );
      add(
        mk({
          id: `${c}.disc`,
          kind: 'disc',
          label: `Disco de freno ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.bracket`],
          fastener: fast('Tornillo de fijación del disco', 1, ['screwdriver'], 8, undefined, false),
          measurement: {
            label: 'Espesor del disco',
            unit: 'mm',
            nominal: discNom,
            limit: discMin,
            limitType: 'min',
            actual: r2(rnd(discMin + 0.45, discNom - 0.1)),
            requiresRemoved: [`${c}.caliper`],
          },
          catalogId: catId(archId, rearDisc ? 'DISCR' : 'DISCF'),
        }),
      );
    } else {
      add(
        mk({
          id: `${c}.drum`,
          kind: 'drum',
          label: `Tambor de freno ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.wheel`],
          fastener: fast('2 tornillos de retención del tambor', 2, ['screwdriver'], 6, undefined, false),
          measurement: {
            label: 'Diámetro interior del tambor',
            unit: 'mm',
            nominal: s.drumNominal ?? 200,
            limit: s.drumMax ?? 201,
            limitType: 'max',
            actual: r2(rnd((s.drumNominal ?? 200) + 0.1, (s.drumMax ?? 201) - 0.35)),
            requiresRemoved: [`${c}.drum`],
          },
          catalogId: catId(archId, 'DRUM'),
        }),
      );
      add(
        mk({
          id: `${c}.shoes`,
          kind: 'shoes',
          label: `Balatas ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.drum`],
          fastener: fast('Resortes de retorno y pasadores de sujeción', 4, ['screwdriver'], 0, undefined, false),
          measurement: {
            label: 'Espesor del forro de la balata',
            unit: 'mm',
            nominal: s.shoeNominal ?? 4.5,
            limit: s.shoeMin ?? 1.5,
            limitType: 'min',
            actual: r2(rnd((s.shoeMin ?? 1.5) + 1.3, (s.shoeNominal ?? 4.5) - 0.4)),
            requiresRemoved: [`${c}.drum`],
          },
          catalogId: catId(archId, 'SHOES'),
        }),
      );
      add(
        mk({
          id: `${c}.wcyl`,
          kind: 'wheelCylinder',
          label: `Cilindro de rueda ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.drum`, `${c}.shoes`],
          replaceRequires: [`${c}.line`],
          fastener: fast('2 pernos al plato porta-balatas (10 mm)', 2, wt(10), s.wcylTorque ?? 10, 10),
          catalogId: catId(archId, 'WCYL'),
        }),
      );
    }

    add(
      mk({
        id: `${c}.bleeder`,
        kind: 'bleeder',
        label: `Despiche (purgador) ${cn}`,
        zone: c,
        minLift: 1,
        bleeder: { sizeMm: s.bleederSize, torqueNm: s.bleederTorque, open: false, hose: false },
      }),
    );
    add(
      mk({
        id: `${c}.line`,
        kind: 'brakeLine',
        label: `Flexible de freno ${cn} (unión)`,
        zone: c,
        minLift: 1,
        fastener: fast(`Unión del flexible (${s.lineSize} mm)`, 1, wt(s.lineSize).filter((t) => t !== 'ratchet'), s.lineTorque, s.lineSize, false),
      }),
    );

    if (front) {
      add(
        mk({
          id: `${c}.cv`,
          kind: 'cvJoint',
          label: `Homocinética exterior ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.wheel`, `${c}.caliper`, `${c}.balljoint`],
          fastener: fast(`Tuerca de punta de eje (${s.axleNutSize} mm)`, 1, ['breaker', 'impact'], s.axleNutTorque, s.axleNutSize),
          catalogId: catId(archId, 'CV'),
        }),
      );
      add(
        mk({
          id: `${c}.boot`,
          kind: 'cvBoot',
          label: `Fuelle de homocinética ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.cv`],
          fastener: fast('2 abrazaderas del fuelle', 2, ['screwdriver'], 0, undefined, false),
          catalogId: catId(archId, 'BOOT'),
        }),
      );
      add(
        mk({
          id: `${c}.balljoint`,
          kind: 'ballJoint',
          label: `Rótula de bandeja inferior ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.wheel`],
          fastener: fast('Pernos rótula–bandeja (17 mm)', 3, wt(17), s.ballJointTorque, 17),
          catalogId: catId(archId, 'BJ'),
        }),
      );
      add(
        mk({
          id: `${c}.tierod`,
          kind: 'tieRod',
          label: `Terminal de dirección ${cn}`,
          zone: c,
          removable: true,
          minLift: 1,
          blockedBy: [`${c}.wheel`],
          fastener: fast('Tuerca castillo + chaveta (17 mm)', 1, wt(17), s.tieRodTorque, 17),
          catalogId: catId(archId, 'TIEROD'),
        }),
      );
    }

    add(
      mk({
        id: `${c}.shock`,
        kind: 'shock',
        label: `Amortiguador ${cn}`,
        zone: c,
        removable: true,
        minLift: 1,
        blockedBy: [`${c}.wheel`],
        fastener: fast('2 pernos inferiores (17 mm)', 2, wt(17), s.shockTorque, 17),
        catalogId: catId(archId, 'SHOCK'),
      }),
    );
  }

  // -------------------------------------------------------------------
  // Vano motor
  // -------------------------------------------------------------------
  add(
    mk({
      id: 'ENG.battery',
      kind: 'battery',
      label: 'Batería 12 V',
      zone: 'ENGINE',
      connector: { label: 'Borne negativo', connected: true },
      testPoints: [
        { id: 'batt.v', label: 'Voltaje en bornes (+ / −)', mode: 'VDC', unit: 'V', nominal: [12.4, 14.4], good: 12.6, dependsOn: [], dynamic: 'battery', hint: 'Apagado ≈12,6 V · Arranque >9,6 V · Cargando 13,8–14,4 V' },
      ],
    }),
  );
  add(
    mk({
      id: 'ENG.brakeRes',
      kind: 'brakeReservoir',
      label: 'Depósito líquido de frenos (bomba de freno)',
      zone: 'ENGINE',
    }),
  );
  add(
    mk({
      id: 'ENG.ecu',
      kind: 'ecu',
      label: 'ECU / PCM (módulo de control motor)',
      zone: 'ENGINE',
      testPoints: [
        ...(A.ckpType === 'inductive'
          ? [
              {
                id: 'ecu.ckp',
                label: 'Resistencia circuito CKP desde ECU (pines B37–B38)',
                mode: 'OHM',
                unit: 'Ω',
                nominal: [600, 1000],
                good: 790,
                badValues: { 'ENG.ckp': 'OL', 'ENG.ckpConn': 4120, 'ENG.ckpHarness': 'OL' },
                dependsOn: ['ENG.ckp', 'ENG.ckpConn', 'ENG.ckpHarness'],
                connectorOf: 'ENG.ckp',
                needs: { connector: 'connected', key: 'OFF' },
                hint: 'Mide sensor + ramal + enchufe en serie, desde el conector de la ECU.',
              } as TestPoint,
            ]
          : []),
        { id: 'ecu.gnd', label: 'Masa ECU (pin A1 → borne negativo)', mode: 'CONT', unit: 'Ω', nominal: [0, 0.5], good: 0.1, dependsOn: [], needs: { key: 'OFF' } },
      ],
    }),
  );

  // Sensor CKP + enchufe + ramal
  const ckpTps: TestPoint[] =
    A.ckpType === 'inductive'
      ? [
          { id: 'ckp.r', label: 'Resistencia bobinado CKP (pin 1–2, lado sensor)', mode: 'OHM', unit: 'Ω', nominal: s.ckpR ?? [600, 900], good: 760, dependsOn: ['ENG.ckp'], needs: { connector: 'disconnected' } },
          { id: 'ckp.wave', label: 'Señal CKP inductiva (rueda fónica 60-2)', mode: 'SCOPE', unit: 'V', nominal: [-8, 8], good: 0, dependsOn: ['ENG.ckp', 'ENG.ckpConn', 'ENG.ckpHarness'], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'ckpInductive' },
        ]
      : [
          { id: 'ckp.sup', label: 'Alimentación 5 V ref. (pin 1, lado ramal, contacto ON)', mode: 'VDC', unit: 'V', nominal: [4.8, 5.2], good: 5.02, badValues: { 'ENG.ckpHarness': 0.0 }, dependsOn: ['ENG.ckpHarness'], needs: { connector: 'disconnected', key: 'ON' } },
          { id: 'ckp.wave', label: 'Señal CKP Hall (rueda fónica 36-2)', mode: 'SCOPE', unit: 'V', nominal: [0, 5], good: 0, dependsOn: ['ENG.ckp', 'ENG.ckpConn', 'ENG.ckpHarness'], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'ckpHall' },
        ];
  add(
    mk({
      id: 'ENG.ckp',
      kind: 'ckp',
      label: A.ckpType === 'inductive' ? 'Sensor CKP inductivo (cigüeñal)' : 'Sensor CKP efecto Hall (cigüeñal)',
      zone: 'ENGINE',
      removable: true,
      connector: { label: 'Enchufe CKP', connected: true },
      fastener: fast('1 perno de fijación (10 mm)', 1, wt(10), 10, 10),
      testPoints: ckpTps,
      catalogId: catId(archId, 'CKP'),
    }),
  );
  add(
    mk({
      id: 'ENG.ckpConn',
      kind: 'connector',
      label: 'Enchufe del ramal CKP (terminales)',
      zone: 'ENGINE',
      repairKit: 'INS-CONNKIT',
      repairLabel: 'Limpiar con limpiacontactos y reemplazar terminales',
      repairNeedsUnplugged: 'ENG.ckp',
      testPoints: [
        { id: 'conn.cont', label: 'Continuidad terminal pin 1 enchufe → ECU B37', mode: 'CONT', unit: 'Ω', nominal: [0, 1], good: 0.3, badValues: { 'ENG.ckpConn': 3350, 'ENG.ckpHarness': 'OL' }, dependsOn: ['ENG.ckpConn', 'ENG.ckpHarness'], connectorOf: 'ENG.ckp', needs: { connector: 'disconnected', key: 'OFF' } },
      ],
    }),
  );
  add(
    mk({
      id: 'ENG.ckpHarness',
      kind: 'harness',
      label: 'Ramal eléctrico CKP → ECU (tramo bajo el block)',
      zone: 'ENGINE',
      repairKit: 'INS-HARNKIT',
      repairLabel: 'Empalmar con soldadura, termorretráctil y huincha aisladora',
      repairNeedsBatteryOff: true,
      testPoints: [
        { id: 'harn.cont', label: 'Continuidad cable señal (enchufe CKP → ECU B37), moviendo el ramal', mode: 'CONT', unit: 'Ω', nominal: [0, 1], good: 0.4, badValues: { 'ENG.ckpConn': 3350, 'ENG.ckpHarness': 'OL' }, dependsOn: ['ENG.ckpConn', 'ENG.ckpHarness'], connectorOf: 'ENG.ckp', needs: { connector: 'disconnected', key: 'OFF' } },
      ],
    }),
  );
  add(
    mk({
      id: 'ENG.cmp',
      kind: 'cmp',
      label: 'Sensor CMP efecto Hall (árbol de levas)',
      zone: 'ENGINE',
      removable: true,
      connector: { label: 'Enchufe CMP', connected: true },
      fastener: fast('1 perno de fijación (10 mm)', 1, wt(10), 10, 10),
      testPoints: [
        { id: 'cmp.sup', label: 'Alimentación 5 V ref. (pin 1, lado ramal, contacto ON)', mode: 'VDC', unit: 'V', nominal: [4.8, 5.2], good: 5.01, dependsOn: [], needs: { connector: 'disconnected', key: 'ON' } },
        { id: 'cmp.wave', label: 'Señal CMP Hall (pin 2)', mode: 'SCOPE', unit: 'V', nominal: [0, 5], good: 0, dependsOn: ['ENG.cmp'], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'cmpHall' },
      ],
      catalogId: catId(archId, 'CMP'),
    }),
  );

  if (A.fuel === 'bencina') {
    if (A.ignition === 'coilPack') {
      add(
        mk({
          id: 'ENG.coilpack',
          kind: 'coilPack',
          label: 'Paquete de bobinas + cables de bujía',
          zone: 'ENGINE',
          removable: true,
          connector: { label: 'Enchufe paquete de bobinas', connected: true },
          fastener: fast('3 pernos (10 mm)', 3, wt(10), 10, 10),
          testPoints: [
            { id: 'cp.pri', label: 'Resistencia primaria (pin 1–2)', mode: 'OHM', unit: 'Ω', nominal: s.coilPrimaryR ?? [0.5, 0.9], good: 0.72, dependsOn: ['ENG.coilpack'], needs: { connector: 'disconnected' } },
            { id: 'cp.sec14', label: 'Resistencia secundaria torres 1–4', mode: 'OHM', unit: 'Ω', nominal: s.coilSecondaryR ?? [10000, 14000], good: 12100, dependsOn: ['ENG.coilpack'], needs: { connector: 'disconnected' } },
            { id: 'cp.sec23', label: 'Resistencia secundaria torres 2–3', mode: 'OHM', unit: 'Ω', nominal: s.coilSecondaryR ?? [10000, 14000], good: 11880, dependsOn: ['ENG.coilpack'], needs: { connector: 'disconnected' } },
            { id: 'cp.wave', label: 'Primario de encendido (pin control)', mode: 'SCOPE', unit: 'V', nominal: [0, 400], good: 0, dependsOn: ['ENG.coilpack'], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'ignitionPrimary' },
          ],
          catalogId: catId(archId, 'COILPACK'),
        }),
      );
    }
    for (let n = 1; n <= 4; n++) {
      if (A.ignition === 'cop') {
        add(
          mk({
            id: `ENG.coil${n}`,
            kind: 'coil',
            label: `Bobina COP cilindro ${n}`,
            zone: 'ENGINE',
            cylinder: n,
            removable: true,
            connector: { label: `Enchufe bobina ${n}`, connected: true },
            fastener: fast('1 perno (10 mm)', 1, wt(10), 10, 10),
            testPoints: [
              { id: `cop${n}.sup`, label: 'Alimentación 12 V (pin 1, contacto ON)', mode: 'VDC', unit: 'V', nominal: [11.8, 12.8], good: 12.35, dependsOn: [], needs: { connector: 'disconnected', key: 'ON' } },
              { id: `cop${n}.sec`, label: 'Resistencia secundaria (torre – pin 2)', mode: 'OHM', unit: 'Ω', nominal: s.coilSecondaryR ?? [6000, 9000], good: 7350, dependsOn: [`ENG.coil${n}`], needs: { connector: 'disconnected' } },
              { id: `cop${n}.wave`, label: 'Primario de encendido (pin 3, control)', mode: 'SCOPE', unit: 'V', nominal: [0, 400], good: 0, dependsOn: [`ENG.coil${n}`], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'ignitionPrimary' },
            ],
            catalogId: catId(archId, 'COIL'),
          }),
        );
      }
      add(
        mk({
          id: `ENG.plug${n}`,
          kind: 'sparkPlug',
          label: `Bujía (chispero) cilindro ${n}`,
          zone: 'ENGINE',
          cylinder: n,
          removable: true,
          blockedBy: [A.ignition === 'cop' ? `ENG.coil${n}` : 'ENG.coilpack'],
          fastener: fast('Rosca bujía (dado 16 mm)', 1, ['ratchet'], s.plugTorque ?? 25, 16),
          catalogId: catId(archId, 'PLUG'),
        }),
      );
      add(
        mk({
          id: `ENG.inj${n}`,
          kind: 'injector',
          label: `Inyector cilindro ${n}`,
          zone: 'ENGINE',
          cylinder: n,
          removable: true,
          connector: { label: `Enchufe inyector ${n}`, connected: true },
          fastener: fast('Pernos del riel + clip de retención', 2, wt(10), 10, 10),
          testPoints: [
            { id: `inj${n}.r`, label: 'Resistencia bobina inyector (pin 1–2)', mode: 'OHM', unit: 'Ω', nominal: s.injR, good: 12.6, dependsOn: [`ENG.inj${n}`], needs: { connector: 'disconnected' } },
            { id: `inj${n}.sup`, label: 'Alimentación 12 V (pin 1, contacto ON)', mode: 'VDC', unit: 'V', nominal: [11.8, 12.8], good: 12.3, dependsOn: [], needs: { connector: 'disconnected', key: 'ON' } },
            { id: `inj${n}.wave`, label: 'Pulso de inyección (pin 2, control ECU)', mode: 'SCOPE', unit: 'V', nominal: [0, 70], good: 0, dependsOn: [`ENG.inj${n}`], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'injectorGas' },
          ],
          catalogId: catId(archId, 'INJ'),
        }),
      );
    }
    add(
      mk({
        id: 'ENG.fuelRail',
        kind: 'fuelRail',
        label: 'Riel de combustible (válvula Schrader)',
        zone: 'ENGINE',
      }),
    );
  } else {
    // Diésel Common Rail
    for (let n = 1; n <= 4; n++) {
      add(
        mk({
          id: `ENG.inj${n}`,
          kind: 'injector',
          label: `Inyector Common Rail cilindro ${n}`,
          zone: 'ENGINE',
          cylinder: n,
          removable: true,
          connector: { label: `Enchufe inyector ${n}`, connected: true },
          fastener: fast('Brida de fijación + cañería alta presión', 2, wt(12).concat(['wrench17']), 28, 12),
          testPoints: [
            { id: `crinj${n}.r`, label: 'Resistencia solenoide inyector', mode: 'OHM', unit: 'Ω', nominal: s.injR, good: 0.42, dependsOn: [`ENG.inj${n}`], needs: { connector: 'disconnected' } },
            { id: `crinj${n}.wave`, label: 'Pulso de control (peak & hold)', mode: 'SCOPE', unit: 'V', nominal: [0, 80], good: 0, dependsOn: [`ENG.inj${n}`], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'injectorDiesel' },
          ],
          catalogId: catId(archId, 'INJ'),
        }),
      );
      add(
        mk({
          id: `ENG.glow${n}`,
          kind: 'glowPlug',
          label: `Bujía incandescente cilindro ${n}`,
          zone: 'ENGINE',
          cylinder: n,
          removable: true,
          connector: { label: `Terminal barra incandescente ${n}`, connected: true },
          fastener: fast('Rosca bujía incandescente (dado 10 mm)', 1, ['ratchet'], s.glowTorque ?? 15, 10),
          testPoints: [
            { id: `glow${n}.r`, label: 'Resistencia bujía incandescente (terminal – masa)', mode: 'OHM', unit: 'Ω', nominal: s.glowR ?? [0.6, 1.2], good: 0.82, dependsOn: [`ENG.glow${n}`], needs: { connector: 'disconnected' } },
          ],
          catalogId: catId(archId, 'GLOW'),
        }),
      );
    }
    add(
      mk({
        id: 'ENG.fuelFilter',
        kind: 'fuelFilter',
        label: 'Filtro de petróleo + separador de agua',
        zone: 'ENGINE',
        removable: true,
        fastener: fast('Vaso / carcasa del filtro', 1, ['ratchet'], 25, undefined, false),
        catalogId: catId(archId, 'FFILTER'),
      }),
    );
    add(
      mk({
        id: 'ENG.primer',
        kind: 'primer',
        label: 'Bombín de cebado (purga de baja presión)',
        zone: 'ENGINE',
      }),
    );
    add(
      mk({
        id: 'ENG.scv',
        kind: 'scv',
        label: 'Válvula SCV (bomba de alta presión)',
        zone: 'ENGINE',
        removable: true,
        connector: { label: 'Enchufe SCV', connected: true },
        fastener: fast('2 pernos Allen', 2, ['ratchet'], 9, undefined, true),
        testPoints: [
          { id: 'scv.r', label: 'Resistencia bobina SCV (pin 1–2)', mode: 'OHM', unit: 'Ω', nominal: s.scvR ?? [2.6, 3.4], good: 2.94, dependsOn: ['ENG.scv'], needs: { connector: 'disconnected' } },
          { id: 'scv.wave', label: 'Control PWM SCV (pin 2)', mode: 'SCOPE', unit: 'V', nominal: [0, 14], good: 0, dependsOn: ['ENG.scv'], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'pwm' },
        ],
        catalogId: catId(archId, 'SCV'),
      }),
    );
    add(
      mk({
        id: 'ENG.rps',
        kind: 'railSensor',
        label: 'Sensor de presión de riel (RPS)',
        zone: 'ENGINE',
        removable: true,
        connector: { label: 'Enchufe RPS', connected: true },
        fastener: fast('Rosca sensor (dado 27 mm)', 1, ['ratchet'], 70),
        testPoints: [
          { id: 'rps.sup', label: 'Alimentación 5 V ref. (pin 3, contacto ON)', mode: 'VDC', unit: 'V', nominal: [4.8, 5.2], good: 5.0, dependsOn: [], needs: { connector: 'disconnected', key: 'ON' } },
          { id: 'rps.sig', label: 'Señal presión de riel (pin 2, motor en marcha)', mode: 'VDC', unit: 'V', nominal: [1.0, 1.6], good: 1.25, dependsOn: ['ENG.rps'], needs: { connector: 'connected', engine: 'running' }, dynamic: 'rps' },
          { id: 'rps.wave', label: 'Señal RPS en osciloscopio', mode: 'SCOPE', unit: 'V', nominal: [0.5, 4.5], good: 0, dependsOn: ['ENG.rps'], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'railSensor' },
        ],
        catalogId: catId(archId, 'RPS'),
      }),
    );
    add(
      mk({
        id: 'ENG.turbo',
        kind: 'turbo',
        label: 'Turbo VGT + actuador de geometría',
        zone: 'ENGINE',
      }),
    );
  }

  // Distractores cosméticos aleatorios (óxido superficial normal)
  for (const c of CORNERS) {
    const d = parts[`${c}.disc`] ?? parts[`${c}.drum`];
    if (d && Math.random() < 0.6) d.defects.push('rust');
    const w = parts[`${c}.wheel`];
    if (w && Math.random() < 0.4) w.defects.push('dust');
  }
  return parts;
}

export const cylinderCount = 4;
export const cornerOfPart = (id: string): Corner | null => {
  const z = id.split('.')[0];
  return z === 'FL' || z === 'FR' || z === 'RL' || z === 'RR' ? z : null;
};
