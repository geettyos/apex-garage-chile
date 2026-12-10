/* =====================================================================
 * 6 Escenarios clínicos — APEX GARAGE CHILE
 * Placeholders resueltos al generar el caso:
 *   {S} = lado afectado (L/R) · {O} = lado opuesto · {N} = cilindro · {M} = 2º cilindro
 * ===================================================================== */
import type { Diagram, ScenarioDef } from '@/types/simulator';
import { ARCHS } from '@/data/vehicles';

const C = ARCHS.CITY_14.spec;
const S = ARCHS.SUV_20.spec;
const P = ARCHS.PICKUP_28D.spec;

// ---------------------------------------------------------------------
// Diagramas técnicos interactivos
// ---------------------------------------------------------------------
const W = { red: '#ef4444', black: '#94a3b8', yellow: '#facc15', green: '#22c55e', blue: '#38bdf8', orange: '#f97316', mech: '#64748b', violet: '#a78bfa' };

const DIAG_BRAKES: Diagram = {
  id: 'brake-hydraulic',
  title: 'Circuito hidráulico de frenos (división diagonal + ABS)',
  nodes: [
    { id: 'pedal', label: 'Pedal de freno', x: 30, y: 30, w: 160, h: 56, kind: 'mech', pinsR: ['Varilla'], info: 'Relación de palanca ~4:1. El recorrido largo/esponjoso indica aire o fuga interna.' },
    { id: 'servo', label: 'Servo (hidrovac)', sub: 'Asistencia por vacío', x: 240, y: 30, w: 170, h: 56, kind: 'mech', pinsL: ['Varilla'], pinsR: ['Empuje'], info: 'Multiplica la fuerza del pie con vacío del múltiple (bencina) o bomba de vacío (diésel).' },
    { id: 'res', label: 'Depósito DOT 4', sub: 'MIN – MAX', x: 240, y: 150, w: 170, h: 56, kind: 'hydraulic', pinsR: ['Alimentación'], partId: 'ENG.brakeRes', info: 'Si baja de MIN durante la purga, la bomba aspira aire. Sensor de nivel enciende testigo de freno.' },
    { id: 'mc', label: 'Bomba de freno tándem', sub: 'Circuitos 1 y 2', x: 460, y: 60, w: 170, h: 120, kind: 'hydraulic', pinsL: ['Empuje', 'Depósito'], pinsR: ['Circuito 1', 'Circuito 2'], info: 'Dos pistones en serie: si un circuito falla, el otro sigue frenando (diagonal DI+TD / DD+TI).' },
    { id: 'abs', label: 'Unidad ABS / HCU', x: 460, y: 240, w: 170, h: 150, kind: 'hydraulic', pinsL: ['C1', 'C2'], pinsR: ['Del. izq.', 'Del. der.', 'Tras. izq.', 'Tras. der.'], info: 'Válvulas de entrada/salida por rueda. Purga convencional con contacto OFF salvo aire en el HCU (requiere escáner).' },
    { id: 'FL', label: 'Rueda del. izq.', sub: 'Cáliper + despiche', x: 710, y: 200, w: 170, h: 40, kind: 'hydraulic', pinsL: ['Flexible'], partId: 'FL.caliper', info: 'Último en la secuencia de purga (más cercano a la bomba).' },
    { id: 'FR', label: 'Rueda del. der.', sub: 'Cáliper + despiche', x: 710, y: 255, w: 170, h: 40, kind: 'hydraulic', pinsL: ['Flexible'], partId: 'FR.caliper', info: 'Tercero en la secuencia de purga.' },
    { id: 'RL', label: 'Rueda tras. izq.', sub: 'Cáliper / cilindro', x: 710, y: 310, w: 170, h: 40, kind: 'hydraulic', pinsL: ['Flexible'], info: 'Segundo en la secuencia de purga.' },
    { id: 'RR', label: 'Rueda tras. der.', sub: 'Cáliper / cilindro', x: 710, y: 365, w: 170, h: 40, kind: 'hydraulic', pinsL: ['Flexible'], info: 'Primero en la secuencia: la más lejana a la bomba de freno.' },
  ],
  wires: [
    { from: ['pedal', 'R', 0], to: ['servo', 'L', 0], color: W.mech, label: 'Varilla' },
    { from: ['servo', 'R', 0], to: ['mc', 'L', 0], color: W.mech },
    { from: ['res', 'R', 0], to: ['mc', 'L', 1], color: W.yellow, label: 'DOT 4' },
    { from: ['mc', 'R', 0], to: ['abs', 'L', 0], color: W.orange },
    { from: ['mc', 'R', 1], to: ['abs', 'L', 1], color: W.orange },
    { from: ['abs', 'R', 0], to: ['FL', 'L', 0], color: W.orange },
    { from: ['abs', 'R', 1], to: ['FR', 'L', 0], color: W.orange },
    { from: ['abs', 'R', 2], to: ['RL', 'L', 0], color: W.orange },
    { from: ['abs', 'R', 3], to: ['RR', 'L', 0], color: W.orange },
  ],
};

const DIAG_FRONT_END: Diagram = {
  id: 'front-end',
  title: 'Tren delantero doble bandeja 4x4 — despiece funcional',
  nodes: [
    { id: 'shock', label: 'Amortiguador + espiral', x: 30, y: 30, w: 180, h: 56, kind: 'mech', pinsR: ['Base'], info: `Torque pernos inferiores: ${P.shockTorque} Nm. Revisar fuga de aceite en el vástago.` },
    { id: 'upper', label: 'Bandeja superior', sub: 'Rótula superior', x: 300, y: 30, w: 190, h: 56, kind: 'mech', pinsL: ['Buje chasis'], pinsR: ['Rótula sup.'], info: 'Revisar bujes agrietados y juego en 12–6 con la rueda en el aire.' },
    { id: 'knuckle', label: 'Mangueta / porta-masa', sub: 'Rodamiento de masa', x: 330, y: 170, w: 170, h: 120, kind: 'mech', pinsL: ['Brazo dirección', 'Rótula sup.', 'Rótula inf.'], pinsR: ['Masa / estrías'], info: 'Une rótulas, terminal de dirección y punta de eje de la homocinética.' },
    { id: 'lower', label: 'Bandeja inferior', sub: 'Rótula inferior', x: 300, y: 370, w: 190, h: 56, kind: 'mech', pinsR: ['Rótula inf.'], info: `Pernos rótula–bandeja: ${P.ballJointTorque} Nm. Juego en 12–6 = rótula.` },
    { id: 'tie', label: 'Terminal de dirección', x: 60, y: 175, w: 180, h: 56, kind: 'mech', pinsR: ['Rótula terminal'], info: `Tuerca castillo ${P.tieRodTorque} Nm + chaveta nueva. Juego en 3–9 = terminal/axial.` },
    { id: 'rack', label: 'Caja de dirección + axial', x: 60, y: 300, w: 180, h: 56, kind: 'mech', pinsR: ['Axial'], info: 'Revisar fuelles de cremallera y juego axial.' },
    { id: 'cv', label: 'Homocinética exterior', sub: 'Fuelle + abrazaderas', x: 570, y: 170, w: 170, h: 120, kind: 'mech', pinsL: ['Punta de eje'], pinsR: ['Semieje'], info: `Clac-clac al doblar cerrado = jaula/bolas gastadas. Tuerca de punta de eje ${P.axleNutTorque} Nm.` },
    { id: 'diff', label: 'Diferencial del. 4x4', x: 775, y: 200, w: 115, h: 60, kind: 'mech', pinsL: ['Homo int.'], info: 'Tracción delantera conectable.' },
  ],
  wires: [
    { from: ['shock', 'R', 0], to: ['upper', 'L', 0], color: W.mech },
    { from: ['upper', 'R', 0], to: ['knuckle', 'L', 1], color: W.mech },
    { from: ['tie', 'R', 0], to: ['knuckle', 'L', 0], color: W.violet },
    { from: ['rack', 'R', 0], to: ['tie', 'R', 0], color: W.violet, label: 'Axial' },
    { from: ['lower', 'R', 0], to: ['knuckle', 'L', 2], color: W.mech },
    { from: ['knuckle', 'R', 0], to: ['cv', 'L', 0], color: W.orange },
    { from: ['cv', 'R', 0], to: ['diff', 'L', 0], color: W.orange, label: 'Semieje' },
  ],
};

const DIAG_CKP: Diagram = {
  id: 'ckp-inductive',
  title: 'Circuito sensor CKP inductivo — Citycar 1.4 MPI',
  nodes: [
    { id: 'wheel', label: 'Rueda fónica 60-2', sub: 'Polea cigüeñal', x: 30, y: 30, w: 170, h: 56, kind: 'mech', info: '58 dientes + hueco de 2 dientes = referencia de PMS cil. 1.' },
    { id: 'ckp', label: 'Sensor CKP inductivo', sub: 'Bobina + imán', x: 30, y: 130, w: 170, h: 90, kind: 'sensor', pinsR: ['1 Señal +', '2 Señal −'], partId: 'ENG.ckp', info: `Resistencia bobinado ${C.ckpR?.[0]}–${C.ckpR?.[1]} Ω a 20 °C. Señal AC: >1,5 Vpp dando arranque.` },
    { id: 'conn', label: 'Enchufe C-23', sub: '2 vías', x: 270, y: 130, w: 120, h: 90, kind: 'mech', pinsL: ['1', '2'], pinsR: ['1', '2'], partId: 'ENG.ckpConn', info: 'Revisar sulfatación (polvo verde) y terminales abiertos. Limpiar con limpiacontactos.' },
    { id: 'harn', label: 'Ramal bajo block', sub: 'Malla trenzada', x: 450, y: 130, w: 130, h: 90, kind: 'mech', pinsL: ['1', '2'], pinsR: ['1', '2'], partId: 'ENG.ckpHarness', info: 'Zona de roce con el block y temperatura. Prueba de continuidad moviendo el ramal.' },
    { id: 'ecu', label: 'ECU / PCM', sub: 'Conector B (gris)', x: 660, y: 40, w: 210, h: 340, kind: 'ecu', pinsL: ['B37 CKP +', 'B38 CKP −', 'B12 Malla', 'A5 +12 V IGN', 'A1 Masa'], partId: 'ENG.ecu', info: 'Sin señal CKP la ECU no comanda inyección ni encendido: da arranque pero no parte.' },
    { id: 'batt', label: 'Batería 12 V', x: 30, y: 300, w: 170, h: 60, kind: 'power', pinsR: ['+', '−'], partId: 'ENG.battery', info: 'En reposo 12,4–12,8 V. En arranque no debe bajar de 9,6 V.' },
    { id: 'relay', label: 'Relé principal + F15 (15 A)', x: 300, y: 290, w: 200, h: 60, kind: 'relay', pinsL: ['30'], pinsR: ['87'], info: 'Alimenta ECU con contacto ON.' },
    { id: 'gnd', label: 'Masa motor G101', x: 300, y: 390, w: 200, h: 44, kind: 'ground', pinsL: ['G'], pinsR: ['G'], info: 'Punto de masa en culata. Caída de tensión < 0,1 V.' },
  ],
  wires: [
    { from: ['ckp', 'R', 0], to: ['conn', 'L', 0], color: W.yellow, label: 'AM' },
    { from: ['ckp', 'R', 1], to: ['conn', 'L', 1], color: W.green, label: 'VE' },
    { from: ['conn', 'R', 0], to: ['harn', 'L', 0], color: W.yellow },
    { from: ['conn', 'R', 1], to: ['harn', 'L', 1], color: W.green },
    { from: ['harn', 'R', 0], to: ['ecu', 'L', 0], color: W.yellow, label: 'AM' },
    { from: ['harn', 'R', 1], to: ['ecu', 'L', 1], color: W.green, label: 'VE' },
    { from: ['batt', 'R', 0], to: ['relay', 'L', 0], color: W.red, label: 'RO' },
    { from: ['relay', 'R', 0], to: ['ecu', 'L', 3], color: W.red, label: '+12 V' },
    { from: ['batt', 'R', 1], to: ['gnd', 'L', 0], color: W.black, label: 'NE' },
    { from: ['gnd', 'R', 0], to: ['ecu', 'L', 4], color: W.black, label: 'NE' },
  ],
};

const DIAG_IGN_INJ: Diagram = {
  id: 'ign-inj-suv',
  title: 'Encendido COP + inyección MPI — SUV 2.0',
  nodes: [
    { id: 'batt', label: 'Batería 12 V', x: 20, y: 190, w: 140, h: 60, kind: 'power', pinsR: ['+'], partId: 'ENG.battery', info: 'Alimentación general.' },
    { id: 'relay', label: 'Relé EFI + F20', sub: 'Contacto ON', x: 200, y: 180, w: 150, h: 80, kind: 'relay', pinsL: ['30'], pinsR: ['87 bobinas', '87 inyectores'], info: 'Alimenta pin 1 de bobinas e inyectores (12 V con contacto ON).' },
    { id: 'coils', label: 'Bobinas COP 1–4', sub: 'Encendedor integrado', x: 410, y: 30, w: 170, h: 170, kind: 'actuator', pinsL: ['Pin 1 +12 V'], pinsR: ['Ctrl cil. 1', 'Ctrl cil. 2', 'Ctrl cil. 3', 'Ctrl cil. 4'], info: `Secundario ${S.coilSecondaryR?.[0]}–${S.coilSecondaryR?.[1]} Ω (torre–pin 2). Primario en osciloscopio: chispa ~300 V, línea de quemado 1–2 ms.` },
    { id: 'injs', label: 'Inyectores 1–4', sub: 'Alta impedancia', x: 410, y: 250, w: 170, h: 170, kind: 'actuator', pinsL: ['Pin 1 +12 V'], pinsR: ['Ctrl cil. 1', 'Ctrl cil. 2', 'Ctrl cil. 3', 'Ctrl cil. 4'], info: `Resistencia ${S.injR[0]}–${S.injR[1]} Ω. Pulso a masa 2,5–4 ms en ralentí con pico inductivo 60–70 V.` },
    { id: 'ecu', label: 'ECU / PCM', x: 670, y: 30, w: 210, h: 390, kind: 'ecu', pinsL: ['E1 Bobina 1', 'E2 Bobina 2', 'E3 Bobina 3', 'E4 Bobina 4', 'J1 Iny. 1', 'J2 Iny. 2', 'J3 Iny. 3', 'J4 Iny. 4'], partId: 'ENG.ecu', info: 'Comanda a masa. Detecta falla de encendido por variación de velocidad del cigüeñal (CKP).' },
  ],
  wires: [
    { from: ['batt', 'R', 0], to: ['relay', 'L', 0], color: W.red },
    { from: ['relay', 'R', 0], to: ['coils', 'L', 0], color: W.red, label: '+12 V' },
    { from: ['relay', 'R', 1], to: ['injs', 'L', 0], color: W.red, label: '+12 V' },
    { from: ['coils', 'R', 0], to: ['ecu', 'L', 0], color: W.blue },
    { from: ['coils', 'R', 1], to: ['ecu', 'L', 1], color: W.blue },
    { from: ['coils', 'R', 2], to: ['ecu', 'L', 2], color: W.blue },
    { from: ['coils', 'R', 3], to: ['ecu', 'L', 3], color: W.blue },
    { from: ['injs', 'R', 0], to: ['ecu', 'L', 4], color: W.green },
    { from: ['injs', 'R', 1], to: ['ecu', 'L', 5], color: W.green },
    { from: ['injs', 'R', 2], to: ['ecu', 'L', 6], color: W.green },
    { from: ['injs', 'R', 3], to: ['ecu', 'L', 7], color: W.green },
  ],
};

const DIAG_CR: Diagram = {
  id: 'common-rail',
  title: 'Sistema Common Rail + incandescencia — Camioneta 2.8D',
  nodes: [
    { id: 'tank', label: 'Estanque', x: 20, y: 30, w: 120, h: 56, kind: 'hydraulic', pinsR: ['Salida'], info: 'Retorno de inyectores y bomba al estanque.' },
    { id: 'filter', label: 'Filtro + separador', sub: 'Bombín de cebado', x: 180, y: 30, w: 160, h: 56, kind: 'hydraulic', pinsL: ['Entrada'], pinsR: ['Salida'], partId: 'ENG.fuelFilter', info: `Depresión normal antes de la bomba: ${P.lowSideBar?.[0]} a ${P.lowSideBar?.[1]} bar. Más vacío = filtro obstruido. Tras cambiarlo: cebar con bombín.` },
    { id: 'pump', label: 'Bomba alta presión', sub: 'con válvula SCV', x: 380, y: 20, w: 170, h: 80, kind: 'hydraulic', pinsL: ['Baja presión'], pinsR: ['Alta presión', 'SCV'], partId: 'ENG.scv', info: `SCV regula caudal de entrada. Bobina ${P.scvR?.[0]}–${P.scvR?.[1]} Ω, control PWM a masa.` },
    { id: 'rail', label: 'Riel común', sub: 'Sensor RPS + limitador', x: 600, y: 20, w: 150, h: 80, kind: 'hydraulic', pinsL: ['Entrada AP'], pinsR: ['Inyectores', 'Señal RPS'], partId: 'ENG.rps', info: `Ralentí: ${P.railIdleMPa?.[0]}–${P.railIdleMPa?.[1]} MPa. Señal RPS 1,0–1,6 V en ralentí (0,5–4,5 V rango).` },
    { id: 'inj', label: 'Inyectores 1–4', x: 790, y: 20, w: 100, h: 80, kind: 'actuator', pinsL: ['AP'], info: `Solenoide ${P.injR[0]}–${P.injR[1]} Ω. Prueba de retorno para detectar fuga interna.` },
    { id: 'batt', label: 'Batería 12 V', x: 20, y: 250, w: 140, h: 60, kind: 'power', pinsR: ['+'], partId: 'ENG.battery', info: 'En arranque en frío la caída de tensión es mayor: medir > 9,6 V.' },
    { id: 'glowr', label: 'Módulo incandescentes', x: 220, y: 240, w: 170, h: 80, kind: 'relay', pinsL: ['30'], pinsR: ['Salida', 'Diag.'], info: 'Pre y post-calentamiento. Consumo total 40–60 A (4 bujías).' },
    { id: 'glow', label: 'Bujías incandescentes 1–4', x: 220, y: 360, w: 170, h: 70, kind: 'actuator', pinsL: ['+'], info: `Resistencia ${P.glowR?.[0]}–${P.glowR?.[1]} Ω c/u. OL = filamento cortado. Torque ${P.glowTorque} Nm.` },
    { id: 'ecu', label: 'ECU diésel', x: 600, y: 200, w: 210, h: 230, kind: 'ecu', pinsL: ['SCV (PWM)', 'RPS señal', 'Incandescentes', 'CKP', 'CMP'], pinsR: ['Iny. 1–4'], partId: 'ENG.ecu', info: 'Compara presión deseada vs real. Diferencia > 10 MPa sostenida → P0087 + modo emergencia.' },
  ],
  wires: [
    { from: ['tank', 'R', 0], to: ['filter', 'L', 0], color: W.blue, label: 'Baja' },
    { from: ['filter', 'R', 0], to: ['pump', 'L', 0], color: W.blue },
    { from: ['pump', 'R', 0], to: ['rail', 'L', 0], color: W.orange, label: 'AP' },
    { from: ['rail', 'R', 0], to: ['inj', 'L', 0], color: W.orange },
    { from: ['pump', 'R', 1], to: ['ecu', 'L', 0], color: W.violet, label: 'PWM' },
    { from: ['rail', 'R', 1], to: ['ecu', 'L', 1], color: W.yellow, label: 'RPS' },
    { from: ['batt', 'R', 0], to: ['glowr', 'L', 0], color: W.red },
    { from: ['glowr', 'R', 0], to: ['glow', 'L', 0], color: W.red, label: '+12 V' },
    { from: ['glowr', 'R', 1], to: ['ecu', 'L', 2], color: W.green, label: 'Diag' },
  ],
};

// ---------------------------------------------------------------------
// Escenarios
// ---------------------------------------------------------------------
export const SCENARIOS: ScenarioDef[] = [
  // =================================================================
  // 1. FRENOS DELANTEROS + PURGA COMPLETA (SUV)
  // =================================================================
  {
    id: 'S1-FRENOS-PURGA',
    code: 'OT-FR-01',
    title: 'Pedal esponjoso y chillido delantero',
    subtitle: 'Frenos de disco ventilado + purga completa del circuito',
    archId: 'SUV_20',
    system: 'Frenos hidráulicos',
    focus: 'lift',
    difficulty: 2,
    flatRateHours: 2.5,
    targetMinutes: 18,
    budgetRange: [230000, 380000],
    stories: [
      'Oiga maestro, el pedal de freno se me va hasta el fondo, está súper esponjoso, y adelante chilla feo cuando freno.',
      'Tengo que bombear el freno pa\' que agarre y suena como fierro con fierro adelante. Me da susto bajar el cerro con los cabros.',
      'Se me prendió una luz roja con un signo de exclamación y el freno está blando, blando. Además chirría al frenar.',
    ],
    symptoms: ['Pedal de freno largo / esponjoso', 'Chillido metálico al frenar (adelante)', 'Testigo de freno (!) encendido'],
    history: ['60.000 km: mantención mayor (aceite, filtros, bujías)', 'Hace 14 meses: cambio de pastillas traseras en otro taller', 'Líquido de frenos nunca cambiado'],
    skills: ['Desarme secuencial de rueda', 'Medición con pie de metro', 'Reemplazo de cáliper', 'Purga RR → RL → FR → FL', 'Torque final'],
    variants: [
      {
        id: 'A',
        label: 'Cáliper {S} con fuga + pastillas bajo mínimo (discos en norma)',
        rootCause:
          'El sello del pistón del cáliper delantero {S} filtra líquido: bajó el nivel del depósito y entró aire al circuito (pedal esponjoso). Las pastillas delanteras están bajo el mínimo (chillido del testigo acústico). Los discos están dentro de norma: NO corresponde cambiarlos.',
        faults: [
          { part: 'F{S}.caliper', faultMode: 'leak', defects: ['leak', 'wet', 'seized'], health: 20 },
          { part: 'FL.pads', faultMode: 'worn', defects: ['worn'], measure: [1.5, 2.2], health: 15 },
          { part: 'FR.pads', faultMode: 'worn', defects: ['worn'], measure: [1.7, 2.4], health: 18 },
        ],
        brake: { reservoirPct: 22, air: { 'F{S}': 75, 'F{O}': 40, RL: 30, RR: 35 }, fluidDark: true },
        required: [
          { type: 'replace', parts: ['F{S}.caliper'], label: 'Reemplazar cáliper {S} con fuga', weight: 12 },
          { type: 'replace', parts: ['FL.pads', 'FR.pads'], label: 'Reemplazar juego de pastillas delanteras (par por eje)', weight: 12 },
          { type: 'bleed', label: 'Purgar las 4 ruedas hasta líquido sin burbujas', weight: 18 },
          { type: 'refill', label: 'Dejar nivel DOT 4 entre MIN y MAX', weight: 8 },
        ],
        acceptable: [],
      },
      {
        id: 'B',
        label: 'Cáliper {S} con fuga + pastillas y discos bajo mínimo',
        rootCause:
          'Fuga en el cáliper delantero {S} con ingreso de aire. Pastillas metal-con-metal rayaron ambos discos delanteros por debajo del espesor mínimo grabado: se reemplazan discos (par por eje), pastillas y cáliper, y se purga todo el sistema.',
        faults: [
          { part: 'F{S}.caliper', faultMode: 'leak', defects: ['leak', 'wet', 'seized'], health: 20 },
          { part: 'FL.pads', faultMode: 'worn', defects: ['worn'], measure: [0.9, 1.6], health: 5 },
          { part: 'FR.pads', faultMode: 'worn', defects: ['worn'], measure: [1.0, 1.8], health: 6 },
          { part: 'FL.disc', faultMode: 'scored', defects: ['scored', 'bluish', 'lip'], measure: [25.2, 25.7], health: 10 },
          { part: 'FR.disc', faultMode: 'scored', defects: ['scored', 'lip'], measure: [25.3, 25.8], health: 12 },
        ],
        brake: { reservoirPct: 24, air: { 'F{S}': 70, 'F{O}': 35, RL: 30, RR: 30 }, fluidDark: true },
        required: [
          { type: 'replace', parts: ['F{S}.caliper'], label: 'Reemplazar cáliper {S} con fuga', weight: 10 },
          { type: 'replace', parts: ['FL.pads', 'FR.pads'], label: 'Reemplazar juego de pastillas delanteras', weight: 9 },
          { type: 'replace', parts: ['FL.disc', 'FR.disc'], label: 'Reemplazar discos delanteros bajo mínimo', weight: 9 },
          { type: 'bleed', label: 'Purgar las 4 ruedas hasta líquido sin burbujas', weight: 15 },
          { type: 'refill', label: 'Dejar nivel DOT 4 entre MIN y MAX', weight: 7 },
        ],
        acceptable: [],
      },
    ],
    manual: {
      title: 'Manual técnico — Frenos SUV 2.0 (disco ventilado 4 ruedas)',
      specs: [
        { item: 'Tuercas de rueda', value: `${S.lugTorque} Nm`, note: `${S.lugCount} tuercas ${S.lugSize} mm · patrón en estrella` },
        { item: 'Pernos guía cáliper delantero', value: `${S.caliperBoltTorque} Nm`, note: `${S.caliperBoltSize} mm` },
        { item: 'Pernos porta-cáliper delantero', value: `${S.bracketBoltTorque} Nm`, note: '17 mm · fijador de roscas' },
        { item: 'Pernos guía cáliper trasero', value: `${S.rearCaliperBoltTorque} Nm` },
        { item: 'Despiche (purgador)', value: `${S.bleederTorque} Nm`, note: `Llave punta corona ${S.bleederSize} mm` },
        { item: 'Unión flexible de freno', value: `${S.lineTorque} Nm`, note: `${S.lineSize} mm · golilla de cobre nueva` },
        { item: 'Disco delantero: nominal / mínimo', value: `${S.frontDiscNominal.toFixed(1)} / ${S.frontDiscMin.toFixed(1)} mm` },
        { item: 'Disco trasero: nominal / mínimo', value: `${S.rearDiscNominal?.toFixed(1)} / ${S.rearDiscMin?.toFixed(1)} mm` },
        { item: 'Pastilla (material fricción): nueva / mínimo', value: `${S.padNominal.toFixed(1)} / ${S.padMin.toFixed(1)} mm` },
        { item: 'Líquido de frenos', value: 'DOT 4', note: `Capacidad sistema ≈ ${S.reservoirMl} ml en depósito · cambio cada 2 años` },
        { item: 'Secuencia de purga', value: 'RR → RL → FR → FL', note: 'De la rueda más lejana a la más cercana a la bomba' },
      ],
      procedure: [
        'Recepción: escuchar al cliente, verificar testigo de freno con contacto ON y revisar nivel del depósito.',
        'Subir el vehículo a media altura en el elevador de dos columnas.',
        'Soltar las tuercas de rueda con llave de impacto y retirar la rueda.',
        'Inspección visual: fugas en cáliper/flexible, estado de pasadores y polvo de freno.',
        'Soltar pernos guía (chicharra o punta corona) y colgar el cáliper SIN tensionar el flexible.',
        'Medir pastillas y disco con pie de metro. Comparar contra mínimo del fabricante.',
        'Si el cáliper filtra: desconectar flexible (circuito abierto = entra aire), montar cáliper nuevo y reconectar.',
        'Montar pastillas (par por eje), cáliper y aplicar torque en pernos guía y porta-cáliper.',
        'Purga: manguera + botella en el despiche → abrir con punta corona → bombear pedal en cabina hasta que no salgan burbujas → cerrar despiche. Repetir RR, RL, FR, FL.',
        'No dejar que el depósito baje de MIN durante la purga: rellenar con DOT 4.',
        'Montar ruedas, aproximar con impacto y aplicar torque final con torquímetro en estrella.',
        'Bajar el elevador, verificar pedal firme y realizar prueba de ruta.',
      ],
      diagram: DIAG_BRAKES,
      notes: ['Nunca reutilizar líquido purgado.', 'Las pastillas siempre se cambian por eje completo.', 'Cambiar un disco dentro de norma es "cambiar por cambiar".'],
    },
  },

  // =================================================================
  // 2. TAMBOR / BALATAS TRASERO (CITYCAR)
  // =================================================================
  {
    id: 'S2-TAMBOR',
    code: 'OT-FR-02',
    title: 'Freno trasero que no sujeta y tira a un lado',
    subtitle: 'Tambor, balatas contaminadas y cilindro de rueda con fuga',
    archId: 'CITY_14',
    system: 'Frenos de tambor',
    focus: 'lift',
    difficulty: 2,
    flatRateHours: 2.0,
    targetMinutes: 16,
    budgetRange: [120000, 220000],
    stories: [
      'Atrás suena como fierro con fierro cuando freno y el freno de mano ya no sujeta nada, maestro.',
      'Cuando freno fuerte el auto se me va pa\' un lado y siento que el pedal quedó más bajo que antes.',
      'Me dijeron en la revisión técnica que el freno de mano no pasa y que hay una rueda mojada atrás.',
    ],
    symptoms: ['Freno de mano sin retención', 'Ruido metálico atrás al frenar', 'Frenado desbalanceado', 'Pedal más bajo'],
    history: ['Revisión técnica rechazada por freno de estacionamiento', 'Último servicio de frenos: hace 3 años'],
    skills: ['Desmontaje de tambor', 'Medición de balatas y diámetro de tambor', 'Cambio de cilindro de rueda', 'Purga del eje trasero'],
    variants: [
      {
        id: 'A',
        label: 'Cilindro de rueda {S} con fuga + balatas contaminadas',
        rootCause:
          'El cilindro de rueda trasero {S} filtra líquido: contaminó las balatas (pierden fricción → frenado desbalanceado y freno de mano débil). Balatas bajo mínimo. Se reemplaza cilindro, juego de balatas (eje completo) y se purga.',
        faults: [
          { part: 'R{S}.wcyl', faultMode: 'leak', defects: ['leak', 'wet'], health: 15 },
          { part: 'R{S}.shoes', faultMode: 'contaminated', defects: ['contaminated', 'worn'], measure: [0.9, 1.3], health: 10 },
          { part: 'R{O}.shoes', faultMode: 'worn', defects: ['worn'], measure: [1.6, 2.1], health: 40, faulty: false },
        ],
        brake: { reservoirPct: 34, air: { 'R{S}': 40, 'R{O}': 12 }, fluidDark: false },
        required: [
          { type: 'replace', parts: ['R{S}.wcyl'], label: 'Reemplazar cilindro de rueda {S}', weight: 14 },
          { type: 'replace', parts: ['RL.shoes', 'RR.shoes'], label: 'Reemplazar juego de balatas traseras (eje completo)', weight: 14 },
          { type: 'bleed', label: 'Purgar circuito trasero (y verificar delantero)', weight: 15 },
          { type: 'refill', label: 'Nivel DOT 4 entre MIN y MAX', weight: 7 },
        ],
        acceptable: ['R{O}.shoes'],
      },
      {
        id: 'B',
        label: 'Cilindro {S} con fuga + tambor {S} sobre diámetro máximo',
        rootCause:
          'Fuga en cilindro de rueda {S}; balatas contaminadas y gastadas que rayaron el tambor {S} por sobre el diámetro máximo grabado. Se reemplaza tambor (el opuesto es opcional por par), cilindro y balatas; se purga.',
        faults: [
          { part: 'R{S}.wcyl', faultMode: 'leak', defects: ['leak', 'wet'], health: 15 },
          { part: 'R{S}.shoes', faultMode: 'contaminated', defects: ['contaminated', 'worn'], measure: [0.6, 1.1], health: 5 },
          { part: 'R{O}.shoes', faultMode: 'worn', defects: ['worn'], measure: [1.6, 2.0], health: 40, faulty: false },
          { part: 'R{S}.drum', faultMode: 'oversize', defects: ['scored', 'lip'], measure: [201.4, 201.9], health: 10 },
        ],
        brake: { reservoirPct: 32, air: { 'R{S}': 45, 'R{O}': 10 } },
        required: [
          { type: 'replace', parts: ['R{S}.wcyl'], label: 'Reemplazar cilindro de rueda {S}', weight: 11 },
          { type: 'replace', parts: ['RL.shoes', 'RR.shoes'], label: 'Reemplazar juego de balatas traseras', weight: 11 },
          { type: 'replace', parts: ['R{S}.drum'], label: 'Reemplazar tambor {S} fuera de norma', weight: 9 },
          { type: 'bleed', label: 'Purgar circuito de frenos', weight: 13 },
          { type: 'refill', label: 'Nivel DOT 4 entre MIN y MAX', weight: 6 },
        ],
        acceptable: ['R{O}.shoes', 'R{O}.drum'],
      },
    ],
    manual: {
      title: 'Manual técnico — Freno trasero de tambor Citycar 1.4',
      specs: [
        { item: 'Tuercas de rueda', value: `${C.lugTorque} Nm`, note: `${C.lugCount} tuercas ${C.lugSize} mm` },
        { item: 'Tambor: diámetro nominal / máximo', value: `${C.drumNominal?.toFixed(1)} / ${C.drumMax?.toFixed(1)} mm`, note: 'Valor máximo grabado en el tambor' },
        { item: 'Balata (forro): nueva / mínimo', value: `${C.shoeNominal?.toFixed(1)} / ${C.shoeMin?.toFixed(1)} mm` },
        { item: 'Pernos cilindro de rueda', value: `${C.wcylTorque} Nm`, note: '10 mm' },
        { item: 'Despiche cilindro de rueda', value: `${C.bleederTorque} Nm`, note: `Llave punta corona ${C.bleederSize} mm` },
        { item: 'Unión cañería de freno', value: `${C.lineTorque} Nm`, note: `${C.lineSize} mm (llave de cañería)` },
        { item: 'Disco delantero nominal / mínimo', value: `${C.frontDiscNominal.toFixed(1)} / ${C.frontDiscMin.toFixed(1)} mm` },
        { item: 'Secuencia de purga', value: 'RR → RL → FR → FL' },
      ],
      procedure: [
        'Subir a media altura, soltar tuercas con impacto y retirar rueda trasera.',
        'Retirar tornillos de retención del tambor (destornillador) y desmontar tambor.',
        'Inspeccionar: humedad en cilindro de rueda, contaminación de balatas, resortes y autoajustador.',
        'Medir diámetro interior del tambor y espesor de balatas con pie de metro.',
        'Desmontar resortes y balatas. Desmontar cilindro: desconectar cañería (entra aire) y soltar 2 pernos.',
        'Montar cilindro nuevo, conectar cañería, montar balatas (eje completo) y tambor.',
        'Purgar con manguera + botella siguiendo la secuencia, cuidando el nivel del depósito.',
        'Torque de ruedas, regular freno de mano, bajar y probar.',
      ],
      diagram: DIAG_BRAKES,
      notes: ['Balatas contaminadas con líquido NO se limpian: se reemplazan.', 'Siempre cambiar balatas por eje completo.'],
    },
  },

  // =================================================================
  // 3. TREN DELANTERO / HOMOCINÉTICA (CAMIONETA)
  // =================================================================
  {
    id: 'S3-HOMOCINETICA',
    code: 'OT-TD-03',
    title: 'Clac-clac-clac al doblar cerrado',
    subtitle: 'Homocinética exterior, fuelle roto y rótulas — tren delantero doble bandeja',
    archId: 'PICKUP_28D',
    system: 'Tren delantero y transmisión',
    focus: 'lift',
    difficulty: 3,
    flatRateHours: 3.0,
    targetMinutes: 20,
    budgetRange: [180000, 340000],
    stories: [
      'Al doblar cerrado suena un clac-clac-clac adelante, sobre todo cuando salgo del estacionamiento del supermercado.',
      'Cuando doblo con la 4x4 puesta suena como matraca adelante, y vi como grasa salpicada en la llanta.',
      'Maestro, hace un ruido como de cadena adelante al hacer la U. Trabajo con la camioneta en faena y no me puede dejar botado.',
    ],
    symptoms: ['Ruido "clac-clac" al doblar cerrado con carga', 'Grasa salpicada en el interior de la llanta', 'Golpeteo leve en baches (variante)'],
    history: ['Uso en faena minera (caminos de ripio)', 'Cambio de amortiguadores hace 30.000 km'],
    skills: ['Inspección de juego 12–6 / 3–9', 'Prueba de ruta dirigida', 'Desmontaje de homocinética y rótula', 'Torque de punta de eje'],
    variants: [
      {
        id: 'A',
        label: 'Homocinética {S} gastada + fuelle roto',
        rootCause:
          'El fuelle de la homocinética exterior {S} está roto: perdió la grasa y entró tierra; la jaula y las bolas se desgastaron (clac-clac al doblar cerrado, más notorio hacia el lado contrario). Se reemplazan homocinética y fuelle. Terminales y rótulas sin juego: NO cambiar.',
        faults: [
          { part: 'F{S}.cv', faultMode: 'worn', defects: ['play', 'greaseThrown'], health: 15 },
          { part: 'F{S}.boot', faultMode: 'torn', defects: ['torn', 'greaseThrown'], health: 5 },
          { part: 'F{O}.tierod', faultMode: 'worn', defects: ['rust', 'dust'], faulty: false },
        ],
        required: [
          { type: 'replace', parts: ['F{S}.cv'], label: 'Reemplazar homocinética exterior {S}', weight: 28 },
          { type: 'replace', parts: ['F{S}.boot'], label: 'Reemplazar fuelle de homocinética {S}', weight: 22 },
        ],
        acceptable: [],
      },
      {
        id: 'B',
        label: 'Homocinética {S} + fuelle + rótula inferior {S} con juego',
        rootCause:
          'Fuelle roto en lado {S} con homocinética gastada. Además la rótula inferior {S} presenta juego en 12–6 (golpeteo en baches). Se reemplazan homocinética, fuelle y rótula; luego torque de rótula y punta de eje.',
        faults: [
          { part: 'F{S}.cv', faultMode: 'worn', defects: ['play', 'greaseThrown'], health: 15 },
          { part: 'F{S}.boot', faultMode: 'torn', defects: ['torn', 'greaseThrown'], health: 5 },
          { part: 'F{S}.balljoint', faultMode: 'play', defects: ['play', 'torn'], health: 20 },
        ],
        required: [
          { type: 'replace', parts: ['F{S}.cv'], label: 'Reemplazar homocinética exterior {S}', weight: 20 },
          { type: 'replace', parts: ['F{S}.boot'], label: 'Reemplazar fuelle de homocinética {S}', weight: 14 },
          { type: 'replace', parts: ['F{S}.balljoint'], label: 'Reemplazar rótula inferior {S}', weight: 16 },
        ],
        acceptable: [],
        stories: ['Al doblar cerrado suena clac-clac adelante y en los baches siento un golpe seco en la dirección.'],
      },
    ],
    manual: {
      title: 'Manual técnico — Tren delantero Camioneta 2.8D 4x4',
      specs: [
        { item: 'Tuercas de rueda', value: `${P.lugTorque} Nm`, note: `${P.lugCount} tuercas ${P.lugSize} mm` },
        { item: 'Tuerca punta de eje (homocinética)', value: `${P.axleNutTorque} Nm`, note: `${P.axleNutSize} mm · barrote · tuerca nueva y chaveta` },
        { item: 'Pernos rótula – bandeja', value: `${P.ballJointTorque} Nm`, note: '17 mm' },
        { item: 'Tuerca castillo terminal de dirección', value: `${P.tieRodTorque} Nm`, note: 'Chaveta nueva' },
        { item: 'Pernos guía cáliper', value: `${P.caliperBoltTorque} Nm`, note: `${P.caliperBoltSize} mm` },
        { item: 'Pernos amortiguador inferior', value: `${P.shockTorque} Nm` },
        { item: 'Juego radial admisible rótula', value: '0,0 mm', note: 'Cualquier juego en 12–6 = reemplazo' },
        { item: 'Grasa homocinética', value: 'Bisulfuro de molibdeno', note: 'Cantidad incluida en kit' },
      ],
      procedure: [
        'Prueba de ruta dirigida: doblar cerrado a baja velocidad a ambos lados. El ruido es mayor cuando la homocinética afectada va por el exterior de la curva.',
        'Subir a media altura. Inspección visual de fuelles (grasa salpicada) con la rueda montada.',
        'Inspección de juego: rueda 12–6 (rótulas / rodamiento) y 3–9 (terminal / axial).',
        'Retirar rueda (impacto), colgar cáliper, soltar tuerca de punta de eje con barrote.',
        'Soltar pernos de rótula inferior para desacoplar la mangueta y extraer la homocinética.',
        'Retirar fuelle dañado, montar fuelle nuevo con grasa y abrazaderas, instalar homocinética.',
        'Reacoplar rótula y aplicar torque, torque de punta de eje, montar cáliper con torque.',
        'Montar rueda, torque final y prueba de ruta.',
      ],
      diagram: DIAG_FRONT_END,
      notes: ['Fuelle roto sin ruido = cambiar sólo fuelle a tiempo (ahorra la homocinética).', 'Nunca golpear la punta de eje sin la tuerca protegiendo la rosca.'],
    },
  },

  // =================================================================
  // 4. CKP — NO PARTE (CITYCAR)
  // =================================================================
  {
    id: 'S4-CKP',
    code: 'OT-EL-04',
    title: 'Da arranque pero no parte — check encendido',
    subtitle: 'Sensor CKP inductivo, enchufe y ramal: multímetro + osciloscopio',
    archId: 'CITY_14',
    system: 'Autotrónica — sensores',
    focus: 'engine',
    difficulty: 3,
    flatRateHours: 1.5,
    targetMinutes: 15,
    budgetRange: [90000, 160000],
    stories: [
      'En las mañanas le cuesta caleta partir y me prendió el check. Hoy derechamente no partió, tuve que traerlo con grúa.',
      'Me dejó botado en la Alameda: da arranque, da arranque, pero no prende ni a palos.',
      'Se me apagó andando y ahora el motor gira pero no parte. El tablero prende normal.',
    ],
    symptoms: ['Motor gira (arranque OK) pero no parte', 'Testigo check engine encendido', 'Tacómetro no se mueve al dar arranque'],
    history: ['Lavado de motor con hidrolavadora hace 2 semanas', 'Batería nueva hace 6 meses'],
    skills: ['Lectura de DTC y datos en vivo', 'Diagrama eléctrico', 'Medición de resistencia y continuidad', 'Osciloscopio en señal CKP', 'Reparación de ramal'],
    variants: [
      {
        id: 'A',
        label: 'Sensor CKP con bobinado cortado',
        rootCause:
          'El bobinado interno del sensor CKP está abierto (OL entre pines 1–2). Sin señal de RPM la ECU no comanda inyección ni chispa. Enchufe y ramal con continuidad correcta: se reemplaza el sensor.',
        faults: [{ part: 'ENG.ckp', faultMode: 'open', defects: [], health: 0 }],
        required: [{ type: 'replace', parts: ['ENG.ckp'], label: 'Reemplazar sensor CKP (bobinado abierto)', weight: 50 }],
        acceptable: [],
      },
      {
        id: 'B',
        label: 'Enchufe CKP sulfatado (sensor OK)',
        rootCause:
          'El lavado de motor dejó humedad en el enchufe del CKP: terminales sulfatados con alta resistencia de contacto. El sensor mide en norma en banco. Se repara el enchufe (limpieza + terminales). Cambiar el sensor es "cambiar por cambiar".',
        faults: [{ part: 'ENG.ckpConn', faultMode: 'sulfated', defects: ['sulfated'], health: 10 }],
        required: [{ type: 'repair', parts: ['ENG.ckpConn'], label: 'Reparar enchufe del CKP (terminales sulfatados)', weight: 50 }],
        acceptable: [],
      },
      {
        id: 'C',
        label: 'Ramal CKP cortado por roce con el block',
        rootCause:
          'El cable de señal del CKP está pelado y cortado por roce con el block (sin continuidad enchufe → ECU). Sensor y enchufe en buen estado. Se repara el ramal con soldadura y termorretráctil, con batería desconectada.',
        faults: [{ part: 'ENG.ckpHarness', faultMode: 'chafed', defects: ['chafed'], health: 5 }],
        required: [{ type: 'repair', parts: ['ENG.ckpHarness'], label: 'Reparar ramal CKP (empalme soldado + aislación)', weight: 50 }],
        acceptable: [],
      },
    ],
    manual: {
      title: 'Manual técnico — Sensor CKP inductivo Citycar 1.4 MPI',
      specs: [
        { item: 'Resistencia bobinado CKP (20 °C)', value: `${C.ckpR?.[0]} – ${C.ckpR?.[1]} Ω`, note: 'Enchufe desconectado, pines 1–2 del sensor' },
        { item: 'Continuidad cable señal enchufe → ECU', value: '< 1 Ω', note: 'Contacto OFF, enchufe desconectado' },
        { item: 'Resistencia circuito desde ECU (B37–B38)', value: '600 – 1.000 Ω', note: 'Sensor conectado, mide todo en serie' },
        { item: 'Señal en arranque (≈250 rpm)', value: '> 1,5 Vpp', note: 'Senoidal con hueco de 2 dientes' },
        { item: 'Señal en ralentí', value: '6 – 12 Vpp', note: 'Amplitud y frecuencia aumentan con RPM' },
        { item: 'Voltaje batería en arranque', value: '> 9,6 V' },
        { item: 'Torque perno sensor CKP', value: '10 Nm', note: 'Entrehierro fijo 0,5–1,5 mm' },
        { item: 'Presión de combustible (KOEO)', value: `${C.fuelBar?.[0]} – ${C.fuelBar?.[1]} bar` },
      ],
      procedure: [
        'Verificar batería (> 12,4 V) y voltaje en arranque (> 9,6 V).',
        'Escáner: leer DTC y Freeze Frame. Datos en vivo: ¿RPM = 0 dando arranque?',
        'Consultar diagrama eléctrico: sensor → enchufe → ramal → ECU B37/B38.',
        'Osciloscopio en señal CKP dando arranque (mantener llave en START).',
        'Desconectar enchufe y medir resistencia del sensor (pines 1–2).',
        'Medir continuidad pin del enchufe → ECU, moviendo el ramal.',
        'Inspeccionar enchufe (sulfatación) y ramal (roces, cortes).',
        'Reparar o reemplazar SOLO el elemento con falla. Para reparar ramal: desconectar borne negativo.',
        'Reconectar, borrar DTC, verificar arranque, señal y prueba de ruta.',
      ],
      diagram: DIAG_CKP,
      dtcs: ['P0335', 'P0336'],
      notes: ['Sin señal CKP no hay chispa ni inyección: no pierdas tiempo cambiando bujías.', 'Mide antes de cambiar: el sensor es el sospechoso habitual, no siempre el culpable.'],
    },
  },

  // =================================================================
  // 5. FALLA DE ENCENDIDO / INYECTOR (SUV)
  // =================================================================
  {
    id: 'S5-MISFIRE',
    code: 'OT-EL-05',
    title: 'Tironea, tiembla en ralentí y parpadea el check',
    subtitle: 'Falla de encendido cilindro {N}: bobina COP, inyector o bujía',
    archId: 'SUV_20',
    system: 'Autotrónica — encendido e inyección',
    focus: 'engine',
    difficulty: 3,
    flatRateHours: 1.5,
    targetMinutes: 15,
    budgetRange: [110000, 220000],
    stories: [
      'Tirita entero en ralentí, le falta fuerza en las subidas y el check parpadea cuando acelero.',
      'Cuando acelero se pega tirones y huele a bencina por el escape. En la carretera se siente que le falta un cilindro.',
      'La camioneta (SUV) está temblando harto en los semáforos, como si se fuera a apagar.',
    ],
    symptoms: ['Ralentí inestable (motor tiembla)', 'Check engine parpadeando bajo carga', 'Pérdida de potencia', 'Olor a combustible sin quemar'],
    history: ['Cambio de bujías a los 60.000 km', 'Uso mayoritario urbano con tacos'],
    skills: ['DTC de falla de encendido', 'Test de balance de cilindros', 'Medición de bobina e inyector', 'Osciloscopio primario', 'Compresión'],
    variants: [
      {
        id: 'A',
        label: 'Bobina COP cilindro {N} con secundario abierto',
        rootCause:
          'La bobina COP del cilindro {N} tiene el secundario abierto (OL): no hay chispa en ese cilindro. Inyector y bujía en norma, compresión pareja. Se reemplaza la bobina {N}.',
        faults: [{ part: 'ENG.coil{N}', faultMode: 'open', defects: ['carbonTrack'], health: 5 }],
        required: [{ type: 'replace', parts: ['ENG.coil{N}'], label: 'Reemplazar bobina COP cilindro {N}', weight: 50 }],
        acceptable: [],
      },
      {
        id: 'B',
        label: 'Inyector cilindro {N} con bobina abierta',
        rootCause:
          'El solenoide del inyector {N} está abierto (OL, sin pulso en osciloscopio). El cilindro {N} no recibe combustible. Bobina COP y bujía en norma. Se reemplaza el inyector {N}.',
        faults: [{ part: 'ENG.inj{N}', faultMode: 'open', defects: [], health: 5 }],
        required: [{ type: 'replace', parts: ['ENG.inj{N}'], label: 'Reemplazar inyector cilindro {N}', weight: 50 }],
        acceptable: [],
      },
      {
        id: 'C',
        label: 'Bujía cilindro {N} con aislador fisurado',
        rootCause:
          'La bujía del cilindro {N} tiene el aislador cerámico fisurado con huella de carbón: la chispa se fuga a masa. Bobina e inyector miden en norma. Se reemplaza la bujía (aceptable cambiar el juego completo).',
        faults: [{ part: 'ENG.plug{N}', faultMode: 'cracked', defects: ['cracked', 'carbonTrack'], health: 5 }],
        required: [{ type: 'replace', parts: ['ENG.plug{N}'], label: 'Reemplazar bujía cilindro {N}', weight: 50 }],
        acceptable: ['ENG.plug1', 'ENG.plug2', 'ENG.plug3', 'ENG.plug4'],
      },
    ],
    manual: {
      title: 'Manual técnico — Encendido COP e inyección SUV 2.0',
      specs: [
        { item: 'Resistencia secundaria bobina COP', value: `${(S.coilSecondaryR?.[0] ?? 0) / 1000} – ${(S.coilSecondaryR?.[1] ?? 0) / 1000} kΩ`, note: 'Torre de alta – pin 2' },
        { item: 'Alimentación bobina / inyector', value: '11,8 – 12,8 V', note: 'Pin 1, contacto ON' },
        { item: 'Resistencia inyector', value: `${S.injR[0]} – ${S.injR[1]} Ω`, note: 'Alta impedancia' },
        { item: 'Pulso de inyección en ralentí', value: '2,5 – 3,5 ms', note: 'Pico inductivo 60–70 V al cierre' },
        { item: 'Primario de encendido', value: '250 – 400 V pico', note: 'Línea de quemado 1,0–2,0 ms' },
        { item: 'Bujía: separación / torque', value: `${S.plugGap} · ${S.plugTorque} Nm` },
        { item: 'Compresión nominal / mínima', value: `${S.compNominal} / ${S.compMin} psi`, note: 'Diferencia máx. entre cilindros 10 %' },
        { item: 'Presión de combustible', value: `${S.fuelBar?.[0]} – ${S.fuelBar?.[1]} bar` },
        { item: 'Pernos bobina / riel', value: '10 Nm' },
      ],
      procedure: [
        'Escáner: leer DTC (P030X) y contadores de falla por cilindro en datos en vivo.',
        'Test de actuadores: balance de cilindros (corte de inyector) para confirmar cilindro sin aporte.',
        'Osciloscopio: primario de bobina e inyector del cilindro sospechoso vs uno sano.',
        'Desconectar y medir: resistencia secundaria de la bobina, resistencia del inyector, alimentación 12 V.',
        'Desmontar bobina, retirar bujía e inspeccionar aislador y electrodos.',
        'Prueba de compresión en el cilindro sospechoso para descartar falla mecánica.',
        'Reemplazar SOLO el componente defectuoso, torque y conexión de enchufes.',
        'Borrar DTC, verificar ralentí estable y prueba de ruta.',
      ],
      diagram: DIAG_IGN_INJ,
      dtcs: ['P0300', 'P0301', 'P0302', 'P0303', 'P0304', 'P0201', 'P0202', 'P0203', 'P0204', 'P0351', 'P0352', 'P0353', 'P0354'],
      notes: ['Check parpadeando = falla que puede dañar el catalizador: no prolongar la prueba de ruta.'],
    },
  },

  // =================================================================
  // 6. DIÉSEL COMMON RAIL (CAMIONETA)
  // =================================================================
  {
    id: 'S6-COMMON-RAIL',
    code: 'OT-DI-06',
    title: 'Le cuesta partir, bota humo y no tiene fuerza',
    subtitle: 'Common Rail: baja presión de riel, SCV y bujías incandescentes',
    archId: 'PICKUP_28D',
    system: 'Diésel Common Rail',
    focus: 'engine',
    difficulty: 3,
    flatRateHours: 2.0,
    targetMinutes: 18,
    budgetRange: [140000, 300000],
    stories: [
      'En las mañanas le cuesta caleta partir, bota humo blanco y no tiene fuerza en las subidas. Se prendió el check.',
      'Anda sin fuerza, como ahogada, y sobre las 2.500 vueltas se queda pegada. Cargué petróleo en una bomba de carretera.',
      'Me tiene que dar como 5 segundos de arranque para que prenda en frío, y tirita los primeros minutos.',
    ],
    symptoms: ['Arranque prolongado en frío', 'Humo blanco / gris al partir', 'Pérdida de potencia / modo emergencia', 'Check engine encendido'],
    history: ['Filtro de petróleo: no registrado en la pauta', 'Uso en zona rural con petróleo de calidad variable'],
    skills: ['Datos en vivo presión deseada vs real', 'Manómetro lado de baja', 'Medición SCV y bujías incandescentes', 'Cebado del sistema'],
    variants: [
      {
        id: 'A',
        label: 'Filtro de petróleo obstruido (agua/sedimento)',
        rootCause:
          'El filtro de petróleo está saturado: alta depresión en el lado de baja, la bomba no alcanza la presión deseada de riel (P0087) → partida larga, humo y modo emergencia. Se reemplaza el filtro y se ceba el sistema con el bombín.',
        faults: [{ part: 'ENG.fuelFilter', faultMode: 'clogged', defects: ['clogged'], health: 10 }],
        required: [
          { type: 'replace', parts: ['ENG.fuelFilter'], label: 'Reemplazar filtro de petróleo', weight: 35 },
          { type: 'prime', label: 'Cebar el sistema de baja presión con el bombín', weight: 15 },
        ],
        acceptable: [],
      },
      {
        id: 'B',
        label: 'Válvula SCV con bobina abierta',
        rootCause:
          'La bobina de la válvula SCV está abierta (OL): la ECU pierde el control del caudal de la bomba de alta, presión real muy bajo la deseada (P0251 + P0087). Filtro y lado de baja en norma. Se reemplaza la SCV.',
        faults: [{ part: 'ENG.scv', faultMode: 'open', defects: [], health: 5 }],
        required: [{ type: 'replace', parts: ['ENG.scv'], label: 'Reemplazar válvula SCV', weight: 50 }],
        acceptable: [],
      },
      {
        id: 'C',
        label: 'Bujías incandescentes {N} y {M} cortadas',
        rootCause:
          'Dos bujías incandescentes (cil. {N} y {M}) tienen el filamento cortado (OL). En frío esos cilindros no encienden: arranque largo, humo blanco y tiriteo hasta calentar. La presión de riel es normal. Se reemplazan las bujías defectuosas (aceptable el juego completo).',
        faults: [
          { part: 'ENG.glow{N}', faultMode: 'open', defects: [], health: 0 },
          { part: 'ENG.glow{M}', faultMode: 'open', defects: [], health: 0 },
        ],
        required: [
          { type: 'replace', parts: ['ENG.glow{N}'], label: 'Reemplazar bujía incandescente cil. {N}', weight: 25 },
          { type: 'replace', parts: ['ENG.glow{M}'], label: 'Reemplazar bujía incandescente cil. {M}', weight: 25 },
        ],
        acceptable: ['ENG.glow1', 'ENG.glow2', 'ENG.glow3', 'ENG.glow4'],
        stories: ['Me tiene que dar como 5 segundos de arranque para que prenda en frío, bota humo blanco y tirita hasta que se calienta. Después anda bien.'],
      },
    ],
    manual: {
      title: 'Manual técnico — Common Rail Camioneta 2.8D',
      specs: [
        { item: 'Presión de riel en ralentí', value: `${P.railIdleMPa?.[0]} – ${P.railIdleMPa?.[1]} MPa`, note: 'Deseada vs real: diferencia < 5 MPa' },
        { item: 'Presión de riel en arranque', value: '> 25 MPa', note: 'Bajo esto la ECU no habilita inyección' },
        { item: 'Depresión lado de baja (entrada bomba)', value: `${P.lowSideBar?.[0]} a ${P.lowSideBar?.[1]} bar`, note: 'Más negativo = restricción (filtro)' },
        { item: 'Resistencia válvula SCV', value: `${P.scvR?.[0]} – ${P.scvR?.[1]} Ω` },
        { item: 'Resistencia bujía incandescente', value: `${P.glowR?.[0]} – ${P.glowR?.[1]} Ω`, note: `Torque ${P.glowTorque} Nm` },
        { item: 'Resistencia solenoide inyector', value: `${P.injR[0]} – ${P.injR[1]} Ω` },
        { item: 'Señal RPS en ralentí', value: '1,0 – 1,6 V', note: 'Alimentación 5 V' },
        { item: 'Compresión nominal / mínima', value: `${P.compNominal} / ${P.compMin} bar`, note: 'Diferencia máx. 10 %' },
        { item: 'Cebado tras cambio de filtro', value: '≥ 6 bombeos', note: 'Hasta que el bombín quede duro' },
      ],
      procedure: [
        'Escáner: DTC y Freeze Frame. Datos en vivo: presión de riel deseada vs real, estado incandescentes, temperatura.',
        'Si hay P067X: medir resistencia de cada bujía incandescente (barra desconectada).',
        'Si hay P0087: manómetro en el lado de baja (salida del filtro) con motor en marcha.',
        'Medir bobina de SCV y ver su control PWM en osciloscopio; test de actuador SCV.',
        'Reemplazar el componente defectuoso. Tras cambio de filtro: cebar con el bombín hasta que quede duro.',
        'Borrar DTC, arrancar, verificar presión de riel y prueba de ruta con carga.',
      ],
      diagram: DIAG_CR,
      dtcs: ['P0087', 'P0251', 'P0191', 'P0671', 'P0672', 'P0673', 'P0674'],
      notes: ['Nunca abrir cañerías de alta presión con el motor en marcha.', 'Limpieza extrema al abrir el sistema de combustible.'],
    },
  },
];

export const SCENARIO_MAP: Record<string, ScenarioDef> = SCENARIOS.reduce(
  (acc, s) => ({ ...acc, [s.id]: s }),
  {} as Record<string, ScenarioDef>,
);
