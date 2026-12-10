/* =====================================================================
 * Flota vehicular, herramientas, catálogo de repuestos, DTC y
 * constructor de componentes por arquitectura.
 * ===================================================================== */
import type { ArchId, CatalogItem, DtcDef, Fastener, TestPoint, ToolDef, ToolId, VehicleArchitecture, VehiclePart } from '@/types/simulator';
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
    models: ['Hatchback 1.4 GL', 'Hatchback 1.4 GLS', 'Hatchback 1.4 Comfort'],
    yearRange: [2014, 2021],
    kmRange: [68000, 185000],
    rearBrake: 'drum',
    frontDisc: 'solid',
    ignition: 'coilPack',
    ckpType: 'inductive',
    turbo: false,
    etc: false,
    suspension: 'McPherson del. / eje torsional tras.',
    layout: {
      'Freno delantero': 'Disco sólido + cáliper flotante 1 pistón',
      'Freno trasero': 'Tambor con balatas autoajustables',
      Encendido: 'Paquete de bobinas (chispa perdida) + cables',
      Inyección: 'Multipunto secuencial (MPI) + sensor MAF',
      Dirección: 'Asistida eléctrica (EPS)',
      Suspensión: 'McPherson del. / eje torsional tras.',
    },
    spec: {
      lugCount: 4, lugSize: 19, lugTorque: 100,
      frontDiscNominal: 13.0, frontDiscMin: 11.0, padNominal: 10.0, padMin: 3.0,
      caliperBoltSize: 12, caliperBoltTorque: 28, bracketBoltTorque: 90,
      bleederSize: 8, bleederTorque: 7, lineSize: 10, lineTorque: 15,
      drumNominal: 200.0, drumMax: 201.0, shoeNominal: 4.5, shoeMin: 1.5, wcylTorque: 10,
      axleNutSize: 30, axleNutTorque: 210, ballJointTorque: 60, tieRodTorque: 45, innerTieRodTorque: 80, shockTorque: 110,
      plugTorque: 25, plugGap: '1,0 – 1,1 mm', coilPrimaryR: [0.5, 0.9], coilSecondaryR: [10000, 14000],
      injR: [11, 16], ckpR: [600, 900], fuelBar: [3.0, 3.8],
      compNominal: 180, compMin: 145, compUnit: 'psi',
      idleRpm: 780, redline: 6500, tachMax: 8000, reservoirMl: 250,
      batteryAh: 45, batteryCca: 400, alternatorA: 90, oilLiters: 3.6, oilSpec: '5W-30 API SN', mafIdleGs: [2.2, 3.4],
    },
  },
  SEDAN_16T: {
    id: 'SEDAN_16T',
    name: 'Sedán Turbo Bencinero 1.6L',
    short: 'Sedán 1.6T',
    body: 'sedan',
    fuel: 'bencina',
    engineCode: '1.6L T-GDI 16V',
    power: '177 hp @ 5.500 rpm',
    models: ['Sedán 1.6T GT-Line', 'Sedán 1.6T Premium', 'Sedán 1.6T Sport'],
    yearRange: [2017, 2024],
    kmRange: [35000, 140000],
    rearBrake: 'disc',
    frontDisc: 'vented',
    ignition: 'cop',
    ckpType: 'hall',
    turbo: true,
    etc: true,
    suspension: 'McPherson del. / multilink tras.',
    layout: {
      'Freno delantero': 'Disco ventilado + cáliper flotante',
      'Freno trasero': 'Disco sólido + cáliper con freno de mano mecánico',
      Encendido: 'Bobinas individuales COP',
      Inyección: 'Turbo + cuerpo de aceleración electrónico (ETC) + MAF',
      Dirección: 'Asistida eléctrica en cremallera',
      Suspensión: 'McPherson del. / multilink tras.',
    },
    spec: {
      lugCount: 5, lugSize: 19, lugTorque: 110,
      frontDiscNominal: 25.0, frontDiscMin: 23.0, padNominal: 11.0, padMin: 3.0,
      caliperBoltSize: 14, caliperBoltTorque: 32, bracketBoltTorque: 100,
      rearDiscNominal: 10.0, rearDiscMin: 8.4, rearPadNominal: 9.5, rearCaliperBoltTorque: 27, rearBracketBoltTorque: 70,
      bleederSize: 10, bleederTorque: 8, lineSize: 10, lineTorque: 17,
      axleNutSize: 30, axleNutTorque: 220, ballJointTorque: 90, tieRodTorque: 45, innerTieRodTorque: 85, shockTorque: 130,
      plugTorque: 20, plugGap: '0,7 – 0,8 mm (iridio)', coilSecondaryR: [6000, 9000],
      injR: [11.5, 14.5], fuelBar: [3.5, 4.2],
      compNominal: 185, compMin: 155, compUnit: 'psi',
      idleRpm: 700, redline: 6300, tachMax: 8000, reservoirMl: 280,
      batteryAh: 60, batteryCca: 550, alternatorA: 130, oilLiters: 4.5, oilSpec: '5W-30 ACEA C3', mafIdleGs: [2.8, 4.2],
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
    turbo: false,
    etc: true,
    suspension: 'McPherson del. / multilink tras.',
    layout: {
      'Freno delantero': 'Disco ventilado + cáliper flotante',
      'Freno trasero': 'Disco ventilado + cáliper flotante',
      Encendido: 'Bobinas individuales COP',
      Inyección: 'Multipunto + cuerpo de aceleración electrónico (ETC) + MAF',
      Dirección: 'Asistida eléctrica en columna',
      Suspensión: 'McPherson independiente del. / multilink tras.',
    },
    spec: {
      lugCount: 5, lugSize: 21, lugTorque: 120,
      frontDiscNominal: 28.0, frontDiscMin: 26.0, padNominal: 11.0, padMin: 3.0,
      caliperBoltSize: 14, caliperBoltTorque: 35, bracketBoltTorque: 110,
      rearDiscNominal: 20.0, rearDiscMin: 18.0, rearPadNominal: 10.0, rearCaliperBoltTorque: 30, rearBracketBoltTorque: 90,
      bleederSize: 10, bleederTorque: 9, lineSize: 10, lineTorque: 18,
      axleNutSize: 32, axleNutTorque: 230, ballJointTorque: 100, tieRodTorque: 50, innerTieRodTorque: 90, shockTorque: 140,
      plugTorque: 20, plugGap: '0,8 – 0,9 mm (iridio)', coilSecondaryR: [6000, 9000],
      injR: [11.5, 14.5], fuelBar: [3.5, 4.2],
      compNominal: 190, compMin: 160, compUnit: 'psi',
      idleRpm: 720, redline: 6300, tachMax: 8000, reservoirMl: 300,
      batteryAh: 70, batteryCca: 620, alternatorA: 120, oilLiters: 4.8, oilSpec: '5W-30 API SP', mafIdleGs: [3.0, 4.5],
    },
  },
  PICKUP_28D: {
    id: 'PICKUP_28D',
    name: 'Camioneta Diésel 2.8L Common Rail',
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
    turbo: true,
    etc: false,
    suspension: 'Doble bandeja del. / eje rígido con ballestas tras.',
    layout: {
      'Freno delantero': 'Disco ventilado + cáliper de 2 pistones',
      'Freno trasero': 'Tambor con balatas (válvula LSPV)',
      Inyección: 'Common Rail alta presión (hasta 200 MPa)',
      Arranque: 'Bujías incandescentes de calentamiento rápido',
      Sobrealimentación: 'Turbo de geometría variable (VGT) + intercooler',
      Suspensión: 'Doble bandeja (superior / inferior) reforzada',
    },
    spec: {
      lugCount: 6, lugSize: 21, lugTorque: 130,
      frontDiscNominal: 30.0, frontDiscMin: 28.0, padNominal: 12.0, padMin: 3.0,
      caliperBoltSize: 14, caliperBoltTorque: 34, bracketBoltTorque: 125,
      bleederSize: 10, bleederTorque: 11, lineSize: 10, lineTorque: 20,
      drumNominal: 295.0, drumMax: 297.0, shoeNominal: 5.5, shoeMin: 1.5, wcylTorque: 15,
      axleNutSize: 36, axleNutTorque: 240, ballJointTorque: 120, tieRodTorque: 90, innerTieRodTorque: 110, shockTorque: 75,
      injR: [0.25, 0.6], glowR: [0.6, 1.2], glowTorque: 15, scvR: [2.6, 3.4], railIdleMPa: [30, 38], lowSideBar: [-0.25, -0.05],
      compNominal: 32, compMin: 25, compUnit: 'bar',
      idleRpm: 750, redline: 4400, tachMax: 6000, reservoirMl: 350,
      batteryAh: 90, batteryCca: 760, alternatorA: 130, oilLiters: 7.5, oilSpec: '5W-30 ACEA C2 (DPF)',
    },
  },
};

export const ARCH_LIST: ArchId[] = ['CITY_14', 'SEDAN_16T', 'SUV_20', 'PICKUP_28D'];

// ---------------------------------------------------------------------
// Herramientas
// ---------------------------------------------------------------------
export const TOOLS: ToolDef[] = [
  { id: 'hand', name: 'Mano · inspección y desmontaje', short: 'Mano', category: 'mecanica', description: 'Inspecciona, desmonta y monta piezas. En la rueda revisa juego en 12–6 (rótula) y 3–9 (terminal / axial).' },
  { id: 'impact', name: 'Llave de impacto neumática', short: 'Impacto', category: 'mecanica', description: 'Suelta y aproxima tuercas de rueda y tuerca de punta de eje. NO reemplaza el torque final.' },
  { id: 'ratchet', name: 'Chicharra + dados', short: 'Chicharra', category: 'mecanica', sized: true, description: 'Pernos de cáliper, porta-cáliper, bandeja, bobinas, bujías, alternador y sensores. Elige el dado correcto.' },
  { id: 'wrench', name: 'Llave punta corona', short: 'Punta corona', category: 'mecanica', sized: true, description: 'Despiches, uniones de flexible, borne de batería, axial y pernos sin espacio para la chicharra.' },
  { id: 'torque', name: 'Llave de torque (torquímetro)', short: 'Torquímetro', category: 'mecanica', description: 'Apriete final según manual. Ajusta los Nm antes de aplicar: bajo el valor queda suelto, sobre el valor estira el perno.' },
  { id: 'vernier', name: 'Pie de metro digital', short: 'Pie de metro', category: 'mecanica', description: 'Mide pastillas, discos, balatas y diámetro de tambor con resolución de 0,01 mm.' },
  { id: 'bleedKit', name: 'Kit de purga (manguera + botella)', short: 'Kit purga', category: 'mecanica', description: 'Conecta la manguera transparente al despiche para recoger el líquido y ver las burbujas.' },
  { id: 'dot4', name: 'Bidón de líquido de frenos DOT 4', short: 'DOT 4', category: 'mecanica', description: 'Rellena el depósito entre MIN y MAX. No dejes que se vacíe durante la purga.' },
  { id: 'oil', name: 'Bidón de aceite de motor', short: 'Aceite', category: 'mecanica', description: 'Rellena por la tapa de llenado y verifica con la varilla. Nivel entre las marcas MIN y MAX.' },
  { id: 'cleaner', name: 'Limpiacontactos en spray', short: 'Limpiacontactos', category: 'mecanica', description: 'Limpia terminales sulfatados, bornes de batería, sensor MAF y cuerpo de aceleración sin cambiar repuestos.' },
  { id: 'tape', name: 'Huincha aisladora + empalme', short: 'Huincha', category: 'mecanica', description: 'Repara cables cortados del ramal: empalme estañado y aislación. Con la batería desconectada.' },
  { id: 'scanner', name: 'Escáner automotriz OBD2 Pro', short: 'Escáner', category: 'diagnostico', description: 'Códigos DTC, cuadro congelado, datos en vivo y test de actuadores. Requiere contacto en ON.' },
  { id: 'multimeter', name: 'Multímetro digital TRMS', short: 'Multímetro', category: 'diagnostico', description: 'Voltaje DC, resistencia y continuidad con pitido. Haz clic en un componente para elegir dónde poner las puntas.' },
  { id: 'scope', name: 'Osciloscopio automotriz 2 canales', short: 'Osciloscopio', category: 'diagnostico', description: 'Formas de onda en tiempo real sincronizadas con las RPM. Asigna el canal A o B a un punto de prueba.' },
  { id: 'compression', name: 'Compresímetro de cilindros', short: 'Compresímetro', category: 'diagnostico', description: 'Saca la bujía (o la incandescente), rosca el compresímetro y da arranque.' },
  { id: 'fuelGauge', name: 'Manómetro de presión de combustible', short: 'Manómetro', category: 'diagnostico', description: 'Bencina: válvula Schrader del riel. Diésel: lado de baja presión, a la salida del filtro.' },
];

export const TOOL_MAP: Record<ToolId, ToolDef> = TOOLS.reduce((acc, t) => ({ ...acc, [t.id]: t }), {} as Record<ToolId, ToolDef>);

// ---------------------------------------------------------------------
// Catálogo — Casa de repuestos (precios CLP, costo taller IVA incl.)
// ---------------------------------------------------------------------
const PFX: Record<ArchId, string> = { CITY_14: 'C14', SEDAN_16T: 'S16', SUV_20: 'S20', PICKUP_28D: 'P28' };
export const catId = (arch: ArchId, key: string) => `${PFX[arch]}-${key}`;

type PriceRow = [number | null, number | null, number | null, number | null];

const CATALOG_SPEC: { key: string; name: string; category: CatalogItem['category']; prices: PriceRow; units?: number; unitLabel?: string }[] = [
  { key: 'PADF', name: 'Juego pastillas de freno delanteras (2 ruedas)', category: 'Frenos', prices: [24990, 34990, 38990, 45990], units: 2, unitLabel: 'lados' },
  { key: 'PADR', name: 'Juego pastillas de freno traseras (2 ruedas)', category: 'Frenos', prices: [null, 27990, 32990, null], units: 2, unitLabel: 'lados' },
  { key: 'DISCF', name: 'Disco de freno delantero', category: 'Frenos', prices: [29990, 46990, 54990, 69990] },
  { key: 'DISCR', name: 'Disco de freno trasero', category: 'Frenos', prices: [null, 36990, 44990, null] },
  { key: 'CALF', name: 'Cáliper (mordaza) delantero remanufacturado', category: 'Frenos', prices: [59990, 79990, 89990, 119990] },
  { key: 'CALR', name: 'Cáliper (mordaza) trasero', category: 'Frenos', prices: [null, 74990, 79990, null] },
  { key: 'DRUM', name: 'Tambor de freno trasero', category: 'Frenos', prices: [39990, null, null, 79990] },
  { key: 'SHOES', name: 'Juego de balatas traseras (2 ruedas)', category: 'Frenos', prices: [26990, null, null, 42990], units: 2, unitLabel: 'lados' },
  { key: 'WCYL', name: 'Cilindro de rueda trasero', category: 'Frenos', prices: [14990, null, null, 22990] },
  { key: 'FLEX', name: 'Flexible de freno (manguera)', category: 'Frenos', prices: [12990, 16990, 17990, 21990] },
  { key: 'CV', name: 'Homocinética exterior', category: 'Suspensión y dirección', prices: [49990, 64990, 69990, 99990] },
  { key: 'BOOT', name: 'Kit fuelle homocinética (fuelle + abrazaderas + grasa)', category: 'Suspensión y dirección', prices: [12990, 13990, 14990, 17990] },
  { key: 'BJ', name: 'Rótula de bandeja', category: 'Suspensión y dirección', prices: [19990, 26990, 29990, 39990] },
  { key: 'TIEROD', name: 'Terminal de dirección', category: 'Suspensión y dirección', prices: [15990, 19990, 22990, 29990] },
  { key: 'AXIAL', name: 'Axial de dirección (barra interior)', category: 'Suspensión y dirección', prices: [18990, 24990, 26990, 34990] },
  { key: 'SHOCK', name: 'Amortiguador', category: 'Suspensión y dirección', prices: [49990, 69990, 79990, 99990] },
  { key: 'PLUG', name: 'Bujía de encendido (chispero)', category: 'Encendido e inyección', prices: [4990, 11990, 12990, null] },
  { key: 'COILPACK', name: 'Paquete de bobinas (chispa perdida)', category: 'Encendido e inyección', prices: [54990, null, null, null] },
  { key: 'COIL', name: 'Bobina individual COP', category: 'Encendido e inyección', prices: [null, 42990, 39990, null] },
  { key: 'INJ', name: 'Inyector de combustible', category: 'Encendido e inyección', prices: [59990, 119990, 79990, 389990] },
  { key: 'FPUMP', name: 'Bomba de combustible eléctrica (módulo en estanque)', category: 'Encendido e inyección', prices: [69990, 99990, 89990, null] },
  { key: 'THROTTLE', name: 'Cuerpo de aceleración', category: 'Encendido e inyección', prices: [89990, 159990, 149990, null] },
  { key: 'CKP', name: 'Sensor CKP (posición cigüeñal)', category: 'Sensores y eléctrico', prices: [27990, 32990, 34990, 45990] },
  { key: 'CMP', name: 'Sensor CMP (posición árbol de levas)', category: 'Sensores y eléctrico', prices: [29990, 31990, 32990, 42990] },
  { key: 'MAF', name: 'Sensor MAF (flujo de aire)', category: 'Sensores y eléctrico', prices: [64990, 89990, 79990, null] },
  { key: 'O2', name: 'Sonda lambda (sensor de oxígeno)', category: 'Sensores y eléctrico', prices: [39990, 54990, 49990, null] },
  { key: 'BATT', name: 'Batería 12 V', category: 'Sensores y eléctrico', prices: [64990, 89990, 99990, 129990] },
  { key: 'ALT', name: 'Alternador remanufacturado', category: 'Sensores y eléctrico', prices: [119990, 169990, 159990, 219990] },
  { key: 'STARTER', name: 'Motor de partida remanufacturado', category: 'Sensores y eléctrico', prices: [99990, 139990, 129990, 189990] },
  { key: 'GLOW', name: 'Bujía incandescente', category: 'Diésel', prices: [null, null, null, 18990] },
  { key: 'FFILTER', name: 'Filtro de petróleo con separador de agua', category: 'Diésel', prices: [null, null, null, 24990] },
  { key: 'SCV', name: 'Válvula SCV (reguladora de caudal) bomba de alta', category: 'Diésel', prices: [null, null, null, 129990] },
  { key: 'RPS', name: 'Sensor de presión de riel (Common Rail)', category: 'Diésel', prices: [null, null, null, 159990] },
];

export const CATALOG: CatalogItem[] = [
  ...CATALOG_SPEC.flatMap((row) =>
    ARCH_ORDER().flatMap((arch, i) => {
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
  { id: 'INS-FUSE', archIds: 'all', name: 'Fusible tipo cuchilla (surtido 10–30 A)', ref: 'INS-FUSE-15', category: 'Sensores y eléctrico', price: 990, units: 1, etaSec: [2, 4] },
  { id: 'INS-RELAY', archIds: 'all', name: 'Relé 12 V 4 pines (30/85/86/87)', ref: 'INS-REL-04', category: 'Sensores y eléctrico', price: 6990, units: 1, etaSec: [3, 5] },
  { id: 'INS-DOT4', archIds: 'all', name: 'Líquido de frenos DOT 4 (500 ml)', ref: 'INS-DOT4-500', category: 'Insumos', price: 5990, units: 500, unitLabel: 'ml', etaSec: [3, 5] },
  { id: 'INS-OIL', archIds: 'all', name: 'Aceite de motor sintético (1 L)', ref: 'INS-OIL-1L', category: 'Insumos', price: 8990, units: 1, unitLabel: 'L', etaSec: [3, 5] },
  { id: 'INS-CLEANER', archIds: 'all', name: 'Limpiacontactos en spray (uso)', ref: 'INS-CLN-01', category: 'Insumos', price: 2500, units: 1, etaSec: [2, 3] },
  { id: 'INS-TAPE', archIds: 'all', name: 'Empalme + huincha aisladora (uso)', ref: 'INS-TAPE-01', category: 'Insumos', price: 1500, units: 1, etaSec: [2, 3] },
];

function ARCH_ORDER(): ArchId[] {
  return ['CITY_14', 'SEDAN_16T', 'SUV_20', 'PICKUP_28D'];
}

/** Insumos de taller siempre disponibles (se cobran por uso). */
export const SHOP_SUPPLIES = ['INS-CLEANER', 'INS-TAPE'];

export const CATALOG_MAP: Record<string, CatalogItem> = CATALOG.reduce((acc, c) => ({ ...acc, [c.id]: c }), {} as Record<string, CatalogItem>);

export const catalogFor = (arch: ArchId) => CATALOG.filter((c) => (c.archIds === 'all' || c.archIds.includes(arch)) && !SHOP_SUPPLIES.includes(c.id));

export const LABOR_RATE_CLP = 28000;
export const CLIENT_MARKUP = 1.35;

// ---------------------------------------------------------------------
// DTC — Diccionario (SAE J2012, descripción en español)
// ---------------------------------------------------------------------
const D = (code: string, text: string): [string, DtcDef] => [code, { code, text }];
export const DTC_DB: Record<string, DtcDef> = Object.fromEntries([
  D('P0087', 'Presión del riel de combustible demasiado baja'),
  D('P0101', 'Sensor de flujo de aire (MAF) – rango / rendimiento'),
  D('P0133', 'Sensor de oxígeno B1S1 – respuesta lenta'),
  D('P0171', 'Sistema demasiado pobre (banco 1)'),
  D('P0191', 'Sensor de presión de riel – rango / rendimiento'),
  D('P0201', 'Circuito inyector cilindro 1 – mal funcionamiento'),
  D('P0202', 'Circuito inyector cilindro 2 – mal funcionamiento'),
  D('P0203', 'Circuito inyector cilindro 3 – mal funcionamiento'),
  D('P0204', 'Circuito inyector cilindro 4 – mal funcionamiento'),
  D('P0251', 'Control de dosificación bomba de inyección "A" (SCV) – mal funcionamiento'),
  D('P0300', 'Falla de encendido aleatoria / múltiple detectada'),
  D('P0301', 'Falla de encendido detectada – cilindro 1'),
  D('P0302', 'Falla de encendido detectada – cilindro 2'),
  D('P0303', 'Falla de encendido detectada – cilindro 3'),
  D('P0304', 'Falla de encendido detectada – cilindro 4'),
  D('P0335', 'Circuito sensor de posición del cigüeñal (CKP) "A"'),
  D('P0340', 'Circuito sensor de posición del árbol de levas (CMP) "A"'),
  D('P0351', 'Circuito bobina de encendido "A" (cil. 1)'),
  D('P0352', 'Circuito bobina de encendido "B" (cil. 2)'),
  D('P0353', 'Circuito bobina de encendido "C" (cil. 3)'),
  D('P0354', 'Circuito bobina de encendido "D" (cil. 4)'),
  D('P0506', 'Régimen de ralentí más bajo que lo esperado'),
  D('P0562', 'Voltaje del sistema bajo'),
  D('P0627', 'Circuito de control de la bomba de combustible "A" abierto'),
  D('P0671', 'Circuito bujía incandescente cilindro 1'),
  D('P0672', 'Circuito bujía incandescente cilindro 2'),
  D('P0673', 'Circuito bujía incandescente cilindro 3'),
  D('P0674', 'Circuito bujía incandescente cilindro 4'),
]);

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
  return { faulty: false, defects: [], health: 100, installed: true, isNew: false, repaired: false, inspected: false, evidence: [], removable: false, blockedBy: [], ...p };
}

const RW: ToolId[] = ['ratchet', 'wrench'];

export function buildVehicleParts(archId: ArchId): Record<string, VehiclePart> {
  const A = ARCHS[archId];
  const s = A.spec;
  const gas = A.fuel === 'bencina';
  const parts: Record<string, VehiclePart> = {};
  const add = (p: VehiclePart) => {
    parts[p.id] = p;
  };

  for (const c of CORNERS) {
    const front = c[0] === 'F';
    const cn = CORNER_SHORT[c].toLowerCase();
    const drum = !front && A.rearBrake === 'drum';

    add(mk({ id: `${c}.wheel`, kind: 'wheel', label: `Rueda ${cn}`, zone: c, removable: true, minLift: 1, fastener: fast(`${s.lugCount} tuercas de rueda (${s.lugSize} mm)`, s.lugCount, ['impact'], s.lugTorque, s.lugSize) }));

    if (!drum) {
      const rearDisc = !front;
      const discNom = rearDisc ? s.rearDiscNominal ?? s.frontDiscNominal : s.frontDiscNominal;
      const discMin = rearDisc ? s.rearDiscMin ?? s.frontDiscMin : s.frontDiscMin;
      const padNom = rearDisc ? s.rearPadNominal ?? s.padNominal : s.padNominal;
      add(
        mk({
          id: `${c}.caliper`, kind: 'caliper', label: `Cáliper (mordaza) ${cn}`, zone: c, removable: true, minLift: 1,
          blockedBy: [`${c}.wheel`], replaceRequires: [`${c}.line`],
          fastener: fast(`2 pernos guía del cáliper (${s.caliperBoltSize} mm)`, 2, RW, rearDisc ? s.rearCaliperBoltTorque ?? s.caliperBoltTorque : s.caliperBoltTorque, s.caliperBoltSize),
          catalogId: catId(archId, rearDisc ? 'CALR' : 'CALF'),
        }),
      );
      add(
        mk({
          id: `${c}.pads`, kind: 'pads', label: `Pastillas de freno ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.caliper`],
          measurement: { label: 'Espesor del material de fricción', unit: 'mm', nominal: padNom, limit: s.padMin, limitType: 'min', actual: r2(rnd(s.padMin + 2.6, padNom - 0.8)), requiresRemoved: [`${c}.caliper`] },
          catalogId: catId(archId, rearDisc ? 'PADR' : 'PADF'),
        }),
      );
      add(
        mk({
          id: `${c}.bracket`, kind: 'bracket', label: `Porta-cáliper (soporte) ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.caliper`, `${c}.pads`],
          fastener: fast('2 pernos porta-cáliper (17 mm)', 2, RW, rearDisc ? s.rearBracketBoltTorque ?? s.bracketBoltTorque : s.bracketBoltTorque, 17),
        }),
      );
      add(
        mk({
          id: `${c}.disc`, kind: 'disc', label: `Disco de freno ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.bracket`],
          measurement: { label: 'Espesor del disco', unit: 'mm', nominal: discNom, limit: discMin, limitType: 'min', actual: r2(rnd(discMin + 0.45, discNom - 0.1)), requiresRemoved: [`${c}.caliper`] },
          catalogId: catId(archId, rearDisc ? 'DISCR' : 'DISCF'),
        }),
      );
    } else {
      add(
        mk({
          id: `${c}.drum`, kind: 'drum', label: `Tambor de freno ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.wheel`],
          measurement: { label: 'Diámetro interior del tambor', unit: 'mm', nominal: s.drumNominal ?? 200, limit: s.drumMax ?? 201, limitType: 'max', actual: r2(rnd((s.drumNominal ?? 200) + 0.1, (s.drumMax ?? 201) - 0.35)), requiresRemoved: [`${c}.drum`] },
          catalogId: catId(archId, 'DRUM'),
        }),
      );
      add(
        mk({
          id: `${c}.shoes`, kind: 'shoes', label: `Balatas ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.drum`],
          measurement: { label: 'Espesor del forro de la balata', unit: 'mm', nominal: s.shoeNominal ?? 4.5, limit: s.shoeMin ?? 1.5, limitType: 'min', actual: r2(rnd((s.shoeMin ?? 1.5) + 1.3, (s.shoeNominal ?? 4.5) - 0.4)), requiresRemoved: [`${c}.drum`] },
          catalogId: catId(archId, 'SHOES'),
        }),
      );
      add(
        mk({
          id: `${c}.wcyl`, kind: 'wheelCylinder', label: `Cilindro de rueda ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.drum`, `${c}.shoes`],
          replaceRequires: [`${c}.line`], fastener: fast('2 pernos al plato porta-balatas (10 mm)', 2, RW, s.wcylTorque ?? 10, 10), catalogId: catId(archId, 'WCYL'),
        }),
      );
    }

    add(mk({ id: `${c}.bleeder`, kind: 'bleeder', label: `Despiche (purgador) ${cn}`, zone: c, minLift: 1, bleeder: { sizeMm: s.bleederSize, torqueNm: s.bleederTorque, open: false, hose: false } }));
    add(
      mk({
        id: `${c}.line`, kind: 'brakeLine', label: `Flexible de freno ${cn}`, zone: c, minLift: 1, removable: true,
        blockedBy: [`${c}.wheel`],
        fastener: fast(`Unión del flexible (${s.lineSize} mm)`, 1, ['wrench'], s.lineTorque, s.lineSize, false),
        catalogId: catId(archId, 'FLEX'),
      }),
    );

    if (front) {
      add(
        mk({
          id: `${c}.cv`, kind: 'cvJoint', label: `Homocinética exterior ${cn}`, zone: c, removable: true, minLift: 1,
          blockedBy: [`${c}.wheel`, `${c}.caliper`, `${c}.balljoint`],
          fastener: fast(`Tuerca de punta de eje (${s.axleNutSize} mm)`, 1, ['impact'], s.axleNutTorque, s.axleNutSize),
          catalogId: catId(archId, 'CV'),
        }),
      );
      add(mk({ id: `${c}.boot`, kind: 'cvBoot', label: `Fuelle de homocinética ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.cv`], catalogId: catId(archId, 'BOOT') }));
      add(
        mk({
          id: `${c}.balljoint`, kind: 'ballJoint', label: `Rótula de bandeja ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.wheel`],
          fastener: fast('Pernos rótula–bandeja (17 mm)', 3, RW, s.ballJointTorque, 17), catalogId: catId(archId, 'BJ'),
        }),
      );
      add(
        mk({
          id: `${c}.tierod`, kind: 'tieRod', label: `Terminal de dirección ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.wheel`],
          fastener: fast('Tuerca castillo + chaveta (17 mm)', 1, RW, s.tieRodTorque, 17), catalogId: catId(archId, 'TIEROD'),
        }),
      );
      add(
        mk({
          id: `${c}.axial`, kind: 'innerTieRod', label: `Axial de dirección ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.tierod`],
          fastener: fast('Rótula axial a cremallera (llave 19 mm)', 1, ['wrench'], s.innerTieRodTorque, 19), catalogId: catId(archId, 'AXIAL'),
        }),
      );
    }

    add(
      mk({
        id: `${c}.shock`, kind: 'shock', label: `Amortiguador ${cn}`, zone: c, removable: true, minLift: 1, blockedBy: [`${c}.wheel`],
        fastener: fast(`Pernos inferiores (${front ? 17 : 19} mm)`, 2, RW, s.shockTorque, front ? 17 : 19), catalogId: catId(archId, 'SHOCK'),
      }),
    );
  }

  // -------------------------------------------------------------------
  // Vano motor — carga y arranque
  // -------------------------------------------------------------------
  add(
    mk({
      id: 'ENG.battery', kind: 'battery', label: `Batería 12 V ${s.batteryAh} Ah`, zone: 'ENGINE', removable: true,
      connector: { label: 'Borne negativo', connected: true },
      fastener: fast('Sujeción de batería (10 mm)', 1, RW, 8, 10, false),
      testPoints: [
        { id: 'batt.v', label: 'Voltaje en bornes (+ / −)', mode: 'VDC', unit: 'V', nominal: [12.4, 14.6], good: 12.6, dependsOn: [], dynamic: 'battery', hint: 'Reposo ≈ 12,6 V · Dando arranque > 9,6 V · Cargando 13,8–14,6 V' },
      ],
      catalogId: catId(archId, 'BATT'),
    }),
  );
  add(
    mk({
      id: 'ENG.battTerm', kind: 'batteryTerminal', label: 'Bornes y abrazaderas de batería', zone: 'ENGINE',
      repairTool: 'cleaner', repairLabel: 'Limpiar bornes con limpiacontactos y cepillo, apretar abrazaderas', repairNeedsBatteryOff: true,
      testPoints: [
        { id: 'term.drop', label: 'Caída de tensión borne (+) → abrazadera, dando arranque', mode: 'VDC', unit: 'V', nominal: [0, 0.2], good: 0.06, dependsOn: ['ENG.battTerm'], dynamic: 'termDrop', needs: { engine: 'crank' }, hint: 'Más de 0,2 V = mala conexión (sulfato) que limita la corriente de arranque.' },
      ],
    }),
  );
  add(
    mk({
      id: 'ENG.alternator', kind: 'alternator', label: `Alternador ${s.alternatorA} A`, zone: 'ENGINE', removable: true,
      connector: { label: 'Enchufe regulador (L / S)', connected: true },
      fastener: fast('2 pernos de fijación (13 mm)', 2, RW, 45, 13),
      testPoints: [
        { id: 'alt.out', label: 'Tensión de carga en B+ (motor en marcha)', mode: 'VDC', unit: 'V', nominal: [13.8, 14.6], good: 14.2, dependsOn: ['ENG.alternator'], dynamic: 'charging', needs: { engine: 'running' } },
        { id: 'alt.wave', label: 'Rizado (ripple) en B+ — diodos', mode: 'SCOPE', unit: 'V', nominal: [13.8, 14.6], good: 0, dependsOn: ['ENG.alternator'], needs: { engine: 'running' }, wave: 'alternator' },
      ],
      catalogId: catId(archId, 'ALT'),
    }),
  );
  add(
    mk({
      id: 'ENG.starter', kind: 'starter', label: 'Motor de partida', zone: 'ENGINE', removable: true,
      connector: { label: 'Terminal 50 (señal)', connected: true },
      fastener: fast('2 pernos a la caja (14 mm)', 2, RW, 50, 14),
      testPoints: [
        { id: 'st.30', label: 'Terminal 30 (B+) al motor de partida', mode: 'VDC', unit: 'V', nominal: [12.2, 12.9], good: 12.55, dependsOn: [], dynamic: 'battery' },
        { id: 'st.50', label: 'Terminal 50 (solenoide), llave en START', mode: 'VDC', unit: 'V', nominal: [9.6, 12.6], good: 10.8, dependsOn: [], dynamic: 'starter50', needs: { engine: 'crank' }, hint: 'Si llega tensión al 50 y el motor de partida no gira: falla interna (solenoide / carbones).' },
      ],
      catalogId: catId(archId, 'STARTER'),
    }),
  );
  add(
    mk({
      id: 'ENG.fuseMain', kind: 'fuse', label: 'Fusible F1 · ECU / EFI (15 A)', zone: 'ENGINE', removable: true, catalogId: 'INS-FUSE',
      testPoints: [{ id: 'fmain.cont', label: 'Continuidad del fusible (retirado)', mode: 'CONT', unit: 'Ω', nominal: [0, 0.5], good: 0.08, dependsOn: ['ENG.fuseMain'] }],
    }),
  );

  // -------------------------------------------------------------------
  // Vano motor — fluidos y generales
  // -------------------------------------------------------------------
  add(mk({ id: 'ENG.brakeRes', kind: 'brakeReservoir', label: 'Depósito de líquido de frenos (bomba de freno)', zone: 'ENGINE' }));
  add(mk({ id: 'ENG.oil', kind: 'oilLevel', label: 'Varilla y tapa de aceite de motor', zone: 'ENGINE' }));
  add(mk({ id: 'ENG.radiator', kind: 'radiator', label: 'Radiador y electroventilador', zone: 'ENGINE' }));
  add(
    mk({
      id: 'ENG.ecu', kind: 'ecu', label: 'ECU / PCM (módulo de control motor)', zone: 'ENGINE',
      testPoints: [
        ...(A.ckpType === 'inductive'
          ? [
              {
                id: 'ecu.ckp', label: 'Resistencia circuito CKP desde ECU (pines B37–B38)', mode: 'OHM', unit: 'Ω', nominal: [600, 1000], good: 790,
                badValues: { 'ENG.ckp': 'OL', 'ENG.ckpConn': 4120, 'ENG.ckpHarness': 'OL' }, dependsOn: ['ENG.ckp', 'ENG.ckpConn', 'ENG.ckpHarness'], connectorOf: 'ENG.ckp',
                needs: { connector: 'connected', key: 'OFF' }, hint: 'Mide sensor + ramal + enchufe en serie, desde el conector de la ECU.',
              } as TestPoint,
            ]
          : []),
        { id: 'ecu.gnd', label: 'Masa ECU (pin A1 → borne negativo)', mode: 'CONT', unit: 'Ω', nominal: [0, 0.5], good: 0.1, dependsOn: [], needs: { key: 'OFF' } },
        { id: 'ecu.pwr', label: 'Alimentación ECU pin A5 (contacto ON)', mode: 'VDC', unit: 'V', nominal: [11.8, 12.8], good: 12.3, badValues: { 'ENG.fuseMain': 0 }, dependsOn: ['ENG.fuseMain'], needs: { key: 'ON' } },
      ],
    }),
  );
  for (let n = 1; n <= 4; n++) add(mk({ id: `ENG.cyl${n}`, kind: 'cylinder', label: `Cilindro ${n} (anillos / válvulas / empaquetadura)`, zone: 'ENGINE', cylinder: n }));

  // -------------------------------------------------------------------
  // Sensores de RPM
  // -------------------------------------------------------------------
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
      id: 'ENG.ckp', kind: 'ckp', label: A.ckpType === 'inductive' ? 'Sensor CKP inductivo (cigüeñal)' : 'Sensor CKP efecto Hall (cigüeñal)', zone: 'ENGINE', removable: true,
      connector: { label: 'Enchufe CKP', connected: true }, fastener: fast('1 perno de fijación (10 mm)', 1, RW, 10, 10), testPoints: ckpTps, catalogId: catId(archId, 'CKP'),
    }),
  );
  add(
    mk({
      id: 'ENG.ckpConn', kind: 'connector', label: 'Enchufe del ramal CKP (terminales)', zone: 'ENGINE',
      repairTool: 'cleaner', repairLabel: 'Limpiar terminales con limpiacontactos y ajustar las hembras', repairNeedsUnplugged: 'ENG.ckp',
      testPoints: [
        { id: 'conn.cont', label: 'Continuidad pin 1 enchufe → ECU B37', mode: 'CONT', unit: 'Ω', nominal: [0, 1], good: 0.3, badValues: { 'ENG.ckpConn': 3350, 'ENG.ckpHarness': 'OL' }, dependsOn: ['ENG.ckpConn', 'ENG.ckpHarness'], connectorOf: 'ENG.ckp', needs: { connector: 'disconnected', key: 'OFF' } },
      ],
    }),
  );
  add(
    mk({
      id: 'ENG.ckpHarness', kind: 'harness', label: 'Ramal eléctrico CKP → ECU (tramo bajo el block)', zone: 'ENGINE',
      repairTool: 'tape', repairLabel: 'Empalmar el cable cortado y aislar con huincha aisladora', repairNeedsBatteryOff: true,
      testPoints: [
        { id: 'harn.cont', label: 'Continuidad cable señal (enchufe CKP → ECU B37), moviendo el ramal', mode: 'CONT', unit: 'Ω', nominal: [0, 1], good: 0.4, badValues: { 'ENG.ckpConn': 3350, 'ENG.ckpHarness': 'OL' }, dependsOn: ['ENG.ckpConn', 'ENG.ckpHarness'], connectorOf: 'ENG.ckp', needs: { connector: 'disconnected', key: 'OFF' } },
      ],
    }),
  );
  add(
    mk({
      id: 'ENG.cmp', kind: 'cmp', label: 'Sensor CMP efecto Hall (árbol de levas)', zone: 'ENGINE', removable: true,
      connector: { label: 'Enchufe CMP', connected: true }, fastener: fast('1 perno de fijación (10 mm)', 1, RW, 10, 10),
      testPoints: [
        { id: 'cmp.sup', label: 'Alimentación 5 V ref. (pin 1, lado ramal, contacto ON)', mode: 'VDC', unit: 'V', nominal: [4.8, 5.2], good: 5.01, dependsOn: [], needs: { connector: 'disconnected', key: 'ON' } },
        { id: 'cmp.wave', label: 'Señal CMP Hall (pin 2)', mode: 'SCOPE', unit: 'V', nominal: [0, 5], good: 0, dependsOn: ['ENG.cmp'], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'cmpHall' },
      ],
      catalogId: catId(archId, 'CMP'),
    }),
  );

  if (gas) {
    // -----------------------------------------------------------------
    // Bencina: alimentación de combustible, aire y encendido
    // -----------------------------------------------------------------
    add(
      mk({
        id: 'ENG.fusePump', kind: 'fuse', label: 'Fusible F18 · bomba de combustible (20 A)', zone: 'ENGINE', removable: true, catalogId: 'INS-FUSE',
        testPoints: [{ id: 'fpump.cont', label: 'Continuidad del fusible (retirado)', mode: 'CONT', unit: 'Ω', nominal: [0, 0.5], good: 0.07, dependsOn: ['ENG.fusePump'] }],
      }),
    );
    add(
      mk({
        id: 'ENG.relayPump', kind: 'relay', label: 'Relé de bomba de combustible (R4)', zone: 'ENGINE', removable: true, catalogId: 'INS-RELAY',
        testPoints: [
          { id: 'rpump.coil', label: 'Resistencia bobina del relé (85–86, retirado)', mode: 'OHM', unit: 'Ω', nominal: [65, 95], good: 81, dependsOn: ['ENG.relayPump'] },
          { id: 'rpump.87', label: 'Salida pin 87 hacia la bomba (contacto ON, primeros 2 s)', mode: 'VDC', unit: 'V', nominal: [11.5, 12.8], good: 12.2, badValues: { 'ENG.relayPump': 0, 'ENG.fusePump': 0 }, dependsOn: ['ENG.relayPump', 'ENG.fusePump'], needs: { key: 'ON' } },
        ],
      }),
    );
    add(
      mk({
        id: 'ENG.fuelPump', kind: 'fuelPump', label: 'Bomba de combustible (módulo en estanque, bajo el asiento trasero)', zone: 'ENGINE', removable: true,
        connector: { label: 'Enchufe módulo de bomba', connected: true },
        testPoints: [
          { id: 'pump.v', label: 'Alimentación en el enchufe de la bomba (contacto ON)', mode: 'VDC', unit: 'V', nominal: [11.5, 12.8], good: 12.1, badValues: { 'ENG.relayPump': 0, 'ENG.fusePump': 0 }, dependsOn: ['ENG.relayPump', 'ENG.fusePump'], dynamic: 'pumpSupply', needs: { connector: 'disconnected', key: 'ON' } },
          { id: 'pump.r', label: 'Resistencia del motor de la bomba (pin 1–4)', mode: 'OHM', unit: 'Ω', nominal: [0.8, 3.0], good: 1.6, dependsOn: ['ENG.fuelPump'], needs: { connector: 'disconnected' } },
        ],
        catalogId: catId(archId, 'FPUMP'),
      }),
    );
    add(
      mk({
        id: 'ENG.maf', kind: 'maf', label: 'Sensor MAF (flujo de aire)', zone: 'ENGINE', removable: true,
        connector: { label: 'Enchufe MAF', connected: true },
        repairTool: 'cleaner', repairLabel: 'Limpiar el hilo caliente del MAF con limpiacontactos (sin tocarlo)', repairNeedsUnplugged: 'ENG.maf',
        testPoints: [
          { id: 'maf.sup', label: 'Alimentación 12 V (pin 1, contacto ON)', mode: 'VDC', unit: 'V', nominal: [11.8, 12.8], good: 12.3, dependsOn: [], needs: { connector: 'disconnected', key: 'ON' } },
          { id: 'maf.sig', label: 'Señal MAF (pin 3) en ralentí', mode: 'VDC', unit: 'V', nominal: [0.9, 1.4], good: 1.12, dependsOn: ['ENG.maf'], dynamic: 'maf', needs: { connector: 'connected', engine: 'running' } },
        ],
        catalogId: catId(archId, 'MAF'),
      }),
    );
    add(
      mk({
        id: 'ENG.throttle', kind: 'throttle', label: A.etc ? 'Cuerpo de aceleración electrónico (ETC)' : 'Cuerpo de aceleración + válvula IAC', zone: 'ENGINE',
        connector: { label: 'Enchufe cuerpo de aceleración', connected: true },
        repairTool: 'cleaner', repairLabel: 'Limpiar mariposa y paso de aire con limpiacontactos', repairNeedsUnplugged: 'ENG.throttle',
        testPoints: [{ id: 'tps.sig', label: 'Señal TPS 1 (pin 2) contacto ON, pedal suelto', mode: 'VDC', unit: 'V', nominal: [0.45, 0.95], good: 0.62, dependsOn: ['ENG.throttle'], dynamic: 'tps', needs: { connector: 'connected', key: 'ON' } }],
        catalogId: catId(archId, 'THROTTLE'),
      }),
    );
    add(
      mk({
        id: 'ENG.o2', kind: 'o2', label: 'Sonda lambda B1S1 (antes del catalizador)', zone: 'ENGINE', removable: true,
        connector: { label: 'Enchufe sonda lambda', connected: true }, fastener: fast('Rosca sonda (dado ranurado 22 mm)', 1, ['ratchet'], 45),
        testPoints: [
          { id: 'o2.heat', label: 'Resistencia calefactor (pin 1–2)', mode: 'OHM', unit: 'Ω', nominal: [3, 8], good: 5.4, dependsOn: ['ENG.o2'], needs: { connector: 'disconnected' } },
          { id: 'o2.wave', label: 'Señal sonda (pin 4) motor caliente', mode: 'SCOPE', unit: 'V', nominal: [0.1, 0.9], good: 0, dependsOn: ['ENG.o2'], needs: { connector: 'connected', engine: 'running' }, wave: 'o2' },
        ],
        catalogId: catId(archId, 'O2'),
      }),
    );
    if (A.ignition === 'coilPack') {
      add(
        mk({
          id: 'ENG.coilpack', kind: 'coilPack', label: 'Paquete de bobinas + cables de bujía', zone: 'ENGINE', removable: true,
          connector: { label: 'Enchufe paquete de bobinas', connected: true }, fastener: fast('3 pernos (10 mm)', 3, RW, 10, 10),
          testPoints: [
            { id: 'cp.pri', label: 'Resistencia primaria (pin 1–2)', mode: 'OHM', unit: 'Ω', nominal: s.coilPrimaryR ?? [0.5, 0.9], good: 0.72, dependsOn: ['ENG.coilpack'], needs: { connector: 'disconnected' } },
            { id: 'cp.sec14', label: 'Resistencia secundaria torres 1–4', mode: 'OHM', unit: 'Ω', nominal: s.coilSecondaryR ?? [10000, 14000], good: 12100, dependsOn: ['ENG.coilpack'], needs: { connector: 'disconnected' } },
            { id: 'cp.sec23', label: 'Resistencia secundaria torres 2–3', mode: 'OHM', unit: 'Ω', nominal: s.coilSecondaryR ?? [10000, 14000], good: 11880, badValues: { 'ENG.coilpack': 11880 }, dependsOn: ['ENG.coilpack'], needs: { connector: 'disconnected' } },
            { id: 'cp.wave', label: 'Primario de encendido (pin control 1–4)', mode: 'SCOPE', unit: 'V', nominal: [0, 400], good: 0, dependsOn: ['ENG.coilpack'], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'ignitionPrimary' },
          ],
          catalogId: catId(archId, 'COILPACK'),
        }),
      );
    }
    for (let n = 1; n <= 4; n++) {
      if (A.ignition === 'cop') {
        add(
          mk({
            id: `ENG.coil${n}`, kind: 'coil', label: `Bobina COP cilindro ${n}`, zone: 'ENGINE', cylinder: n, removable: true,
            connector: { label: `Enchufe bobina ${n}`, connected: true }, fastener: fast('1 perno (10 mm)', 1, RW, 10, 10),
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
          id: `ENG.plug${n}`, kind: 'sparkPlug', label: `Bujía (chispero) cilindro ${n}`, zone: 'ENGINE', cylinder: n, removable: true,
          blockedBy: [A.ignition === 'cop' ? `ENG.coil${n}` : 'ENG.coilpack'],
          fastener: fast('Rosca de bujía (dado de bujía 16 mm)', 1, ['ratchet'], s.plugTorque ?? 25, 16), catalogId: catId(archId, 'PLUG'),
        }),
      );
      add(
        mk({
          id: `ENG.inj${n}`, kind: 'injector', label: `Inyector cilindro ${n}`, zone: 'ENGINE', cylinder: n, removable: true,
          connector: { label: `Enchufe inyector ${n}`, connected: true }, fastener: fast('Pernos del riel + clip (10 mm)', 2, RW, 10, 10),
          testPoints: [
            { id: `inj${n}.r`, label: 'Resistencia bobina del inyector (pin 1–2)', mode: 'OHM', unit: 'Ω', nominal: s.injR, good: 12.6, dependsOn: [`ENG.inj${n}`], needs: { connector: 'disconnected' } },
            { id: `inj${n}.sup`, label: 'Alimentación 12 V (pin 1, contacto ON)', mode: 'VDC', unit: 'V', nominal: [11.8, 12.8], good: 12.3, dependsOn: [], needs: { connector: 'disconnected', key: 'ON' } },
            { id: `inj${n}.wave`, label: 'Pulso de inyección (pin 2, control ECU)', mode: 'SCOPE', unit: 'V', nominal: [0, 70], good: 0, dependsOn: [`ENG.inj${n}`], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'injectorGas' },
          ],
          catalogId: catId(archId, 'INJ'),
        }),
      );
    }
    add(mk({ id: 'ENG.fuelRail', kind: 'fuelRail', label: 'Riel de combustible (válvula Schrader)', zone: 'ENGINE' }));
    if (A.turbo) add(mk({ id: 'ENG.turbo', kind: 'turbo', label: 'Turbocompresor + intercooler', zone: 'ENGINE' }));
  } else {
    // -----------------------------------------------------------------
    // Diésel Common Rail
    // -----------------------------------------------------------------
    for (let n = 1; n <= 4; n++) {
      add(
        mk({
          id: `ENG.inj${n}`, kind: 'injector', label: `Inyector Common Rail cilindro ${n}`, zone: 'ENGINE', cylinder: n, removable: true,
          connector: { label: `Enchufe inyector ${n}`, connected: true }, fastener: fast('Brida de fijación (12 mm) + cañería de alta', 2, RW, 28, 12),
          testPoints: [
            { id: `crinj${n}.r`, label: 'Resistencia solenoide del inyector', mode: 'OHM', unit: 'Ω', nominal: s.injR, good: 0.42, dependsOn: [`ENG.inj${n}`], needs: { connector: 'disconnected' } },
            { id: `crinj${n}.wave`, label: 'Pulso de control (peak & hold)', mode: 'SCOPE', unit: 'V', nominal: [0, 80], good: 0, dependsOn: [`ENG.inj${n}`], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'injectorDiesel' },
          ],
          catalogId: catId(archId, 'INJ'),
        }),
      );
      add(
        mk({
          id: `ENG.glow${n}`, kind: 'glowPlug', label: `Bujía incandescente cilindro ${n}`, zone: 'ENGINE', cylinder: n, removable: true,
          connector: { label: `Terminal barra incandescente ${n}`, connected: true }, fastener: fast('Rosca bujía incandescente (dado 10 mm)', 1, ['ratchet'], s.glowTorque ?? 15, 10),
          testPoints: [{ id: `glow${n}.r`, label: 'Resistencia bujía incandescente (terminal – masa)', mode: 'OHM', unit: 'Ω', nominal: s.glowR ?? [0.6, 1.2], good: 0.82, dependsOn: [`ENG.glow${n}`], needs: { connector: 'disconnected' } }],
          catalogId: catId(archId, 'GLOW'),
        }),
      );
    }
    add(
      mk({
        id: 'ENG.fuelFilter', kind: 'fuelFilter', label: 'Filtro de petróleo + separador de agua', zone: 'ENGINE', removable: true,
        fastener: fast('Vaso del filtro (llave de filtro)', 1, ['ratchet'], 25, undefined, false), catalogId: catId(archId, 'FFILTER'),
      }),
    );
    add(mk({ id: 'ENG.primer', kind: 'primer', label: 'Bombín de cebado (purga de baja presión)', zone: 'ENGINE' }));
    add(
      mk({
        id: 'ENG.scv', kind: 'scv', label: 'Válvula SCV (bomba de alta presión)', zone: 'ENGINE', removable: true,
        connector: { label: 'Enchufe SCV', connected: true }, fastener: fast('2 pernos (8 mm)', 2, RW, 9, 8),
        testPoints: [
          { id: 'scv.r', label: 'Resistencia bobina SCV (pin 1–2)', mode: 'OHM', unit: 'Ω', nominal: s.scvR ?? [2.6, 3.4], good: 2.94, dependsOn: ['ENG.scv'], needs: { connector: 'disconnected' } },
          { id: 'scv.wave', label: 'Control PWM de la SCV (pin 2)', mode: 'SCOPE', unit: 'V', nominal: [0, 14], good: 0, dependsOn: ['ENG.scv'], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'pwm' },
        ],
        catalogId: catId(archId, 'SCV'),
      }),
    );
    add(
      mk({
        id: 'ENG.rps', kind: 'railSensor', label: 'Sensor de presión de riel (RPS)', zone: 'ENGINE', removable: true,
        connector: { label: 'Enchufe RPS', connected: true }, fastener: fast('Rosca sensor (dado 27 mm con adaptador)', 1, ['ratchet'], 70),
        testPoints: [
          { id: 'rps.sup', label: 'Alimentación 5 V ref. (pin 3, contacto ON)', mode: 'VDC', unit: 'V', nominal: [4.8, 5.2], good: 5.0, dependsOn: [], needs: { connector: 'disconnected', key: 'ON' } },
          { id: 'rps.sig', label: 'Señal presión de riel (pin 2, motor en marcha)', mode: 'VDC', unit: 'V', nominal: [1.0, 1.6], good: 1.25, dependsOn: ['ENG.rps'], needs: { connector: 'connected', engine: 'running' }, dynamic: 'rps' },
          { id: 'rps.wave', label: 'Señal RPS en osciloscopio', mode: 'SCOPE', unit: 'V', nominal: [0.5, 4.5], good: 0, dependsOn: ['ENG.rps'], needs: { connector: 'connected', engine: 'crankOrRun' }, wave: 'railSensor' },
        ],
        catalogId: catId(archId, 'RPS'),
      }),
    );
    add(mk({ id: 'ENG.turbo', kind: 'turbo', label: 'Turbo VGT + actuador de geometría', zone: 'ENGINE' }));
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

export const cornerOfPart = (id: string) => {
  const z = id.split('.')[0];
  return z === 'FL' || z === 'FR' || z === 'RL' || z === 'RR' ? z : null;
};
