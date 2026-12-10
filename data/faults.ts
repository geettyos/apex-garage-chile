/* =====================================================================
 * Catálogo de fallas reales combinables (generador procedural).
 * Identificadores de pieza con placeholders: {S} lado · {O} opuesto ·
 * {A} eje (F/R) · {N} {M} cilindros.
 * Textos: {LADO} {LADA} {LADO_O} {EJE} {EJEA} {N} {M}.
 * ===================================================================== */
import type { ArchId, DefectTag, FaultMode, FaultSystem, RequiredRepair, StationId } from '@/types/simulator';

export interface FaultInjection {
  part: string;
  faultMode: FaultMode;
  defects?: DefectTag[];
  /** Valor medido relativo al límite del fabricante (negativo = bajo el mínimo). */
  measureRel?: [number, number];
  health?: number;
  /** false = sólo desgaste cosmético (no es la causa). */
  faulty?: boolean;
}

export interface FaultDef {
  id: string;
  /** Lo que reclama el cliente (título público de la OT). */
  complaint: string;
  /** Diagnóstico técnico real (se revela en el informe). */
  title: string;
  system: FaultSystem;
  archs: ArchId[];
  focus: StationId;
  difficulty: 1 | 2 | 3;
  hours: number;
  minutes: number;
  budget: [number, number];
  /** No combinar dos fallas del mismo grupo. */
  group?: 'noStart' | 'misfire' | 'hydraulic' | 'charging' | 'fuelSupply' | 'frontEnd';
  side?: 'front' | 'rear' | 'any';
  stories: string[];
  symptoms: string[];
  history?: string[];
  rootCause: string;
  faults: FaultInjection[];
  brake?: { reservoirPct?: number; air?: Record<string, number>; fluidDark?: boolean };
  engine?: { batterySoc?: number; oilPct?: number };
  required: RequiredRepair[];
  acceptable?: string[];
  needsScan?: boolean;
}

const ALL: ArchId[] = ['CITY_14', 'SEDAN_16T', 'SUV_20', 'PICKUP_28D'];
const GAS: ArchId[] = ['CITY_14', 'SEDAN_16T', 'SUV_20'];
const COP: ArchId[] = ['SEDAN_16T', 'SUV_20'];
const DRUM: ArchId[] = ['CITY_14', 'PICKUP_28D'];
const RDISC: ArchId[] = ['SEDAN_16T', 'SUV_20'];
const DIESEL: ArchId[] = ['PICKUP_28D'];

export const FAULTS: FaultDef[] = [
  // =================================================================
  // FRENOS
  // =================================================================
  {
    id: 'FR-PADS-F', complaint: 'Chilla adelante al frenar', title: 'Pastillas delanteras bajo el mínimo', system: 'Frenos', archs: ALL, focus: 'wheel', difficulty: 1,
    hours: 1.2, minutes: 10, budget: [80000, 150000],
    stories: ['Maestro, cuando freno adelante chilla como chancho, un pito agudo que da vergüenza en los semáforos.', 'Hace un par de semanas que al frenar suena un chillido metálico adelante. Me dijeron que eran las pastillas.'],
    symptoms: ['Chillido metálico al frenar (adelante)', 'Polvo de freno oscuro en las llantas'],
    history: ['Pastillas delanteras originales, nunca cambiadas'],
    rootCause: 'Las pastillas delanteras llegaron al testigo acústico: el material de fricción está bajo el mínimo del fabricante. Los discos siguen dentro de norma, así que solo corresponde cambiar el juego de pastillas del eje.',
    faults: [
      { part: 'FL.pads', faultMode: 'worn', defects: ['worn'], measureRel: [-1.6, -0.6], health: 12 },
      { part: 'FR.pads', faultMode: 'worn', defects: ['worn'], measureRel: [-1.4, -0.5], health: 14 },
    ],
    required: [{ type: 'replace', parts: ['FL.pads', 'FR.pads'], label: 'Reemplazar juego de pastillas delanteras (eje completo)', weight: 14 }],
  },
  {
    id: 'FR-PADS-R', complaint: 'Ruido atrás y freno de mano largo', title: 'Pastillas traseras bajo el mínimo', system: 'Frenos', archs: RDISC, focus: 'wheel', difficulty: 1,
    hours: 1.3, minutes: 11, budget: [80000, 150000],
    stories: ['Atrás suena como un roce cuando freno y tengo que tirar harto la palanca del freno de mano pa\' que sujete.'],
    symptoms: ['Roce metálico atrás al frenar', 'Freno de mano con recorrido largo'],
    rootCause: 'Las pastillas traseras están bajo el mínimo: además de ruido, el freno de mano (que actúa sobre el cáliper trasero) pierde retención. Se cambian las pastillas del eje trasero.',
    faults: [
      { part: 'RL.pads', faultMode: 'worn', defects: ['worn'], measureRel: [-1.5, -0.5], health: 12 },
      { part: 'RR.pads', faultMode: 'worn', defects: ['worn'], measureRel: [-1.3, -0.4], health: 14 },
    ],
    required: [{ type: 'replace', parts: ['RL.pads', 'RR.pads'], label: 'Reemplazar juego de pastillas traseras (eje completo)', weight: 14 }],
  },
  {
    id: 'FR-DISC-MIN', complaint: 'Frena mal y suena fierro con fierro', title: 'Discos delanteros bajo el espesor mínimo + pastillas', system: 'Frenos', archs: ALL, focus: 'wheel', difficulty: 2,
    hours: 2, minutes: 16, budget: [160000, 280000],
    stories: ['Suena fierro con fierro adelante cuando freno y siento que el auto demora más en parar.', 'Ignoré el chillido unos meses y ahora raspa feo adelante, maestro. Me da miedo.'],
    symptoms: ['Raspado metálico al frenar', 'Mayor distancia de frenado', 'Discos con ceja marcada'],
    rootCause: 'Las pastillas trabajaron metal con metal y rayaron los discos delanteros bajo el espesor mínimo grabado. Se reemplazan discos (par por eje) y pastillas.',
    faults: [
      { part: 'FL.pads', faultMode: 'worn', defects: ['worn'], measureRel: [-2.4, -1.6], health: 4 },
      { part: 'FR.pads', faultMode: 'worn', defects: ['worn'], measureRel: [-2.3, -1.4], health: 5 },
      { part: 'FL.disc', faultMode: 'scored', defects: ['scored', 'lip'], measureRel: [-0.9, -0.3], health: 10 },
      { part: 'FR.disc', faultMode: 'scored', defects: ['scored', 'lip', 'bluish'], measureRel: [-0.8, -0.25], health: 12 },
    ],
    required: [
      { type: 'replace', parts: ['FL.pads', 'FR.pads'], label: 'Reemplazar juego de pastillas delanteras', weight: 9 },
      { type: 'replace', parts: ['FL.disc', 'FR.disc'], label: 'Reemplazar discos delanteros bajo el mínimo', weight: 11 },
    ],
  },
  {
    id: 'FR-DISC-WARP', complaint: 'Vibra el manubrio al frenar', title: 'Discos delanteros alabeados por sobrecalentamiento', system: 'Frenos', archs: ALL, focus: 'wheel', difficulty: 2,
    hours: 1.8, minutes: 15, budget: [140000, 240000],
    stories: ['Cuando freno fuerte en la carretera me tiembla el manubrio y el pedal pulsa, como si fuera el ABS.', 'Bajando la cuesta, el volante vibra al frenar. Antes no pasaba.'],
    symptoms: ['Vibración en el volante al frenar', 'Pedal pulsante', 'Discos con manchas azuladas'],
    rootCause: 'Los discos delanteros se alabearon por sobrecalentamiento (manchas azuladas, variación de espesor). Aunque el espesor está sobre el mínimo, el alabeo provoca la vibración: se reemplazan ambos discos del eje.',
    faults: [
      { part: 'FL.disc', faultMode: 'warped', defects: ['bluish'], measureRel: [0.3, 1.0], health: 30 },
      { part: 'FR.disc', faultMode: 'warped', defects: ['bluish'], measureRel: [0.35, 1.1], health: 32 },
    ],
    required: [{ type: 'replace', parts: ['FL.disc', 'FR.disc'], label: 'Reemplazar ambos discos delanteros alabeados', weight: 14 }],
    acceptable: ['FL.pads', 'FR.pads'],
  },
  {
    id: 'FR-SHOES', complaint: 'El freno de mano no sujeta', title: 'Balatas traseras gastadas', system: 'Frenos', archs: DRUM, focus: 'wheel', difficulty: 2,
    hours: 1.6, minutes: 14, budget: [90000, 170000],
    stories: ['En la revisión técnica me rechazaron porque el freno de mano no sujeta. Hay que tirarlo hasta arriba.', 'Estaciono en la subida de mi casa y el auto se me corre un poco con el freno de mano puesto.'],
    symptoms: ['Freno de mano sin retención', 'Pedal algo más bajo'],
    history: ['Revisión técnica rechazada por freno de estacionamiento'],
    rootCause: 'Las balatas traseras están bajo el mínimo: el autoajuste llegó al tope y el freno de estacionamiento no logra retener. Se cambia el juego de balatas del eje.',
    faults: [
      { part: 'RL.shoes', faultMode: 'worn', defects: ['worn'], measureRel: [-0.7, -0.2], health: 15 },
      { part: 'RR.shoes', faultMode: 'worn', defects: ['worn'], measureRel: [-0.6, -0.15], health: 16 },
    ],
    required: [{ type: 'replace', parts: ['RL.shoes', 'RR.shoes'], label: 'Reemplazar juego de balatas traseras (eje completo)', weight: 14 }],
  },
  {
    id: 'FR-WCYL', complaint: 'Tira a un lado al frenar y moja la rueda trasera', title: 'Cilindro de rueda con fuga', system: 'Frenos', archs: DRUM, focus: 'wheel', difficulty: 3, group: 'hydraulic',
    hours: 2.2, minutes: 18, budget: [120000, 220000], side: 'rear',
    stories: ['Cuando freno fuerte el auto se me va pa\' un lado y la rueda trasera {LADA} está mojada por dentro.', 'Me dijeron en la bencinera que tengo una rueda de atrás mojada con algo aceitoso. Y el pedal quedó más bajo.'],
    symptoms: ['Frenado desbalanceado', 'Llanta trasera húmeda por dentro', 'Pedal más bajo'],
    rootCause: 'El cilindro de rueda trasero {LADO} filtra líquido: contaminó las balatas (pierden fricción) y bajó el nivel del depósito, entrando aire. Se reemplaza el cilindro, el juego de balatas del eje y se purga el circuito.',
    faults: [
      { part: 'R{S}.wcyl', faultMode: 'leak', defects: ['leak', 'wet'], health: 15 },
      { part: 'R{S}.shoes', faultMode: 'contaminated', defects: ['contaminated'], measureRel: [-0.3, 0.8], health: 10 },
      { part: 'R{O}.shoes', faultMode: 'worn', defects: ['worn'], measureRel: [0.1, 0.8], health: 45, faulty: false },
    ],
    brake: { reservoirPct: 34, air: { 'R{S}': 45, 'R{O}': 12 } },
    required: [
      { type: 'replace', parts: ['R{S}.wcyl'], label: 'Reemplazar cilindro de rueda trasero {LADO}', weight: 13 },
      { type: 'replace', parts: ['RL.shoes', 'RR.shoes'], label: 'Reemplazar juego de balatas traseras contaminadas', weight: 10 },
      { type: 'bleed', label: 'Purgar el circuito hasta líquido sin burbujas', weight: 12 },
      { type: 'refill', label: 'Dejar el nivel de DOT 4 entre MIN y MAX', weight: 5 },
    ],
    acceptable: ['R{O}.shoes'],
  },
  {
    id: 'FR-CALIPER', complaint: 'Pedal esponjoso y luz de freno encendida', title: 'Cáliper delantero con fuga + aire en el circuito', system: 'Frenos', archs: ALL, focus: 'wheel', difficulty: 3, group: 'hydraulic',
    hours: 2.5, minutes: 20, budget: [180000, 320000], side: 'front',
    stories: ['Tengo que bombear el freno pa\' que agarre y se prendió una luz roja con un signo de exclamación. Me da susto bajar el cerro con los cabros.', 'El pedal de freno se va hasta el fondo, está súper esponjoso, y la rueda de adelante tiene como aceite.'],
    symptoms: ['Pedal de freno largo / esponjoso', 'Testigo de freno (!) encendido', 'Llanta delantera húmeda por dentro'],
    history: ['Líquido de frenos nunca cambiado'],
    rootCause: 'El sello del pistón del cáliper delantero {LADO} filtra líquido: bajó el nivel del depósito y entró aire (pedal esponjoso). Se reemplaza el cáliper y se purgan las 4 ruedas en orden RR → RL → FR → FL.',
    faults: [{ part: 'F{S}.caliper', faultMode: 'leak', defects: ['leak', 'wet', 'seized'], health: 20 }],
    brake: { reservoirPct: 24, air: { 'F{S}': 75, 'F{O}': 35, RL: 30, RR: 32 }, fluidDark: true },
    required: [
      { type: 'replace', parts: ['F{S}.caliper'], label: 'Reemplazar cáliper delantero {LADO} con fuga', weight: 13 },
      { type: 'bleed', label: 'Purgar las 4 ruedas hasta líquido sin burbujas', weight: 14 },
      { type: 'refill', label: 'Dejar el nivel de DOT 4 entre MIN y MAX', weight: 6 },
    ],
    acceptable: ['FL.pads', 'FR.pads'],
  },
  {
    id: 'FR-AIR', complaint: 'Pedal blando después de otro taller', title: 'Aire en el circuito y líquido de frenos vencido', system: 'Frenos', archs: ALL, focus: 'wheel', difficulty: 2, group: 'hydraulic',
    hours: 1.2, minutes: 12, budget: [50000, 110000],
    stories: ['En otro taller me cambiaron un flexible y desde ahí el pedal quedó blando, se va lejos antes de frenar.', 'El pedal se siente como esponja, hay que bombearlo. El líquido se ve café oscuro.'],
    symptoms: ['Pedal esponjoso', 'Líquido de frenos oscuro', 'Nivel cerca del MIN'],
    history: ['Hace 3 semanas: cambio de flexible en otro taller (sin purga completa)'],
    rootCause: 'No hay piezas con falla: quedó aire en el circuito y el líquido absorbió humedad (oscuro). Se purgan las 4 ruedas en orden RR → RL → FR → FL y se deja el nivel entre MIN y MAX. Cambiar piezas aquí es "cambiar por cambiar".',
    faults: [],
    brake: { reservoirPct: 38, air: { FL: 45, FR: 50, RL: 60, RR: 55 }, fluidDark: true },
    required: [
      { type: 'bleed', label: 'Purgar las 4 ruedas hasta líquido sin burbujas', weight: 16 },
      { type: 'refill', label: 'Dejar el nivel de DOT 4 entre MIN y MAX', weight: 6 },
    ],
  },
  {
    id: 'FR-FLEX', complaint: 'Tira hacia un lado al frenar y una rueda se calienta', title: 'Flexible de freno delantero obstruido', system: 'Frenos', archs: ALL, focus: 'wheel', difficulty: 3, group: 'hydraulic',
    hours: 1.8, minutes: 16, budget: [80000, 160000], side: 'front',
    stories: ['Cuando freno el auto se va hacia el lado {LADO_O}, y después de andar una rueda de adelante queda hirviendo y huele a quemado.'],
    symptoms: ['Tira hacia un lado al frenar', 'Una rueda delantera más caliente que la otra', 'Olor a balata quemada'],
    rootCause: 'El flexible delantero {LADO} se deformó por dentro (efecto válvula): no deja pasar la presión correctamente y retiene la del cáliper, que queda frenando. Se reemplaza el flexible y se purga.',
    faults: [{ part: 'F{S}.line', faultMode: 'clogged', defects: ['swollen'], health: 25 }],
    brake: { air: { 'F{S}': 8 } },
    required: [
      { type: 'replace', parts: ['F{S}.line'], label: 'Reemplazar flexible de freno delantero {LADO}', weight: 13 },
      { type: 'bleed', label: 'Purgar el circuito después de abrirlo', weight: 10 },
    ],
  },
  {
    id: 'FR-DRUM', complaint: 'Ruido metálico atrás al frenar', title: 'Tambor trasero sobre el diámetro máximo', system: 'Frenos', archs: DRUM, focus: 'wheel', difficulty: 2,
    hours: 2, minutes: 17, budget: [120000, 220000], side: 'rear',
    stories: ['Atrás suena fierro con fierro cuando freno, sobre todo en la rueda {LADA}.'],
    symptoms: ['Ruido metálico atrás al frenar', 'Freno de mano débil'],
    rootCause: 'La balata trasera {LADO} se gastó hasta el remache y rayó el tambor por sobre el diámetro máximo grabado. Se reemplaza el tambor {LADO} y el juego de balatas del eje.',
    faults: [
      { part: 'R{S}.drum', faultMode: 'oversize', defects: ['scored', 'lip'], measureRel: [0.3, 0.9], health: 10 },
      { part: 'R{S}.shoes', faultMode: 'worn', defects: ['worn'], measureRel: [-1.1, -0.6], health: 5 },
      { part: 'R{O}.shoes', faultMode: 'worn', defects: ['worn'], measureRel: [-0.4, 0.2], health: 20 },
    ],
    required: [
      { type: 'replace', parts: ['R{S}.drum'], label: 'Reemplazar tambor trasero {LADO} fuera de norma', weight: 10 },
      { type: 'replace', parts: ['RL.shoes', 'RR.shoes'], label: 'Reemplazar juego de balatas traseras', weight: 10 },
    ],
    acceptable: ['R{O}.drum'],
  },

  // =================================================================
  // TREN DELANTERO Y SUSPENSIÓN
  // =================================================================
  {
    id: 'TD-BOOT', complaint: 'Grasa salpicada en la rueda delantera', title: 'Fuelle de homocinética roto', system: 'Tren delantero', archs: ALL, focus: 'wheel', difficulty: 2, group: 'frontEnd',
    hours: 2, minutes: 18, budget: [60000, 130000], side: 'front',
    stories: ['Lavando el auto vi grasa negra pegada por dentro de la llanta de adelante {LADA}. No hace ruido todavía.'],
    symptoms: ['Grasa salpicada en la cara interna de la llanta', 'Sin ruido al doblar (todavía)'],
    rootCause: 'El fuelle de la homocinética {LADO} está rajado y botó la grasa. La homocinética aún no tiene juego: se cambia solo el kit de fuelle (si se deja así, entra tierra y se daña la homocinética).',
    faults: [{ part: 'F{S}.boot', faultMode: 'torn', defects: ['torn', 'greaseThrown'], health: 10 }],
    required: [{ type: 'replace', parts: ['F{S}.boot'], label: 'Reemplazar kit de fuelle de homocinética {LADO}', weight: 14 }],
  },
  {
    id: 'TD-CV', complaint: 'Hace clac-clac al doblar', title: 'Homocinética exterior gastada + fuelle roto', system: 'Tren delantero', archs: ALL, focus: 'wheel', difficulty: 3, group: 'frontEnd',
    hours: 2.5, minutes: 22, budget: [130000, 240000], side: 'front',
    stories: ['Al doblar cerrado en el estacionamiento del súper suena clac-clac-clac adelante, como desde la rueda {LADA}.', 'Cuando doblo con el manubrio a fondo suena un tableteo adelante. Me dijeron que era la homocinética.'],
    symptoms: ['Clac-clac al doblar cerrado', 'Grasa salpicada en la llanta'],
    rootCause: 'La homocinética exterior {LADO} perdió la grasa por el fuelle roto, se contaminó y tiene juego en la jaula de bolas (clac-clac al doblar). Se reemplaza la homocinética y el fuelle.',
    faults: [
      { part: 'F{S}.cv', faultMode: 'play', defects: ['play'], health: 8 },
      { part: 'F{S}.boot', faultMode: 'torn', defects: ['torn', 'greaseThrown'], health: 5 },
    ],
    required: [
      { type: 'replace', parts: ['F{S}.cv'], label: 'Reemplazar homocinética exterior {LADO}', weight: 12 },
      { type: 'replace', parts: ['F{S}.boot'], label: 'Reemplazar fuelle de homocinética {LADO}', weight: 6 },
    ],
  },
  {
    id: 'TD-TIEROD', complaint: 'Juego en el manubrio y desgaste de neumático', title: 'Terminal de dirección con holgura', system: 'Tren delantero', archs: ALL, focus: 'wheel', difficulty: 2, group: 'frontEnd',
    hours: 1.3, minutes: 12, budget: [60000, 120000], side: 'front',
    stories: ['El manubrio tiene juego, en recta tengo que estar corrigiendo. Y el neumático de adelante {LADO} se está comiendo por el borde.'],
    symptoms: ['Juego en el volante', 'Desgaste irregular del neumático delantero', 'Golpeteo en calles en mal estado'],
    rootCause: 'El terminal de dirección {LADO} tiene holgura en la rótula (juego en 3–9 con la rueda en el aire). Se reemplaza y se recomienda alineación.',
    faults: [{ part: 'F{S}.tierod', faultMode: 'play', defects: ['play', 'torn'], health: 15 }],
    required: [{ type: 'replace', parts: ['F{S}.tierod'], label: 'Reemplazar terminal de dirección {LADO}', weight: 14 }],
  },
  {
    id: 'TD-AXIAL', complaint: 'Golpeteo en la dirección en calles malas', title: 'Axial de dirección gastado', system: 'Tren delantero', archs: ALL, focus: 'wheel', difficulty: 3, group: 'frontEnd',
    hours: 1.8, minutes: 16, budget: [70000, 140000], side: 'front',
    stories: ['Pasando por calles con hoyos suena un toc-toc en la dirección y el manubrio se siente suelto.'],
    symptoms: ['Golpeteo en la dirección', 'Juego en el volante'],
    rootCause: 'El axial (barra interior de dirección) {LADO} tiene juego en su rótula con la cremallera. El terminal está bien, pero hay que retirarlo para cambiar el axial. Se recomienda alineación.',
    faults: [{ part: 'F{S}.axial', faultMode: 'play', defects: ['play'], health: 15 }],
    required: [{ type: 'replace', parts: ['F{S}.axial'], label: 'Reemplazar axial de dirección {LADO}', weight: 14 }],
    acceptable: ['F{S}.tierod'],
  },
  {
    id: 'TD-BJ', complaint: 'Golpe seco adelante en los lomos de toro', title: 'Rótula de bandeja dañada', system: 'Tren delantero', archs: ALL, focus: 'wheel', difficulty: 2, group: 'frontEnd',
    hours: 1.6, minutes: 15, budget: [70000, 150000], side: 'front',
    stories: ['Cada vez que paso un lomo de toro suena un golpe seco adelante, como un "clonc".'],
    symptoms: ['Golpe seco al pasar lomos de toro', 'Ruido en baches'],
    rootCause: 'La rótula de bandeja {LADO} tiene el guardapolvo roto y juego vertical (12–6 con la rueda en el aire). Se reemplaza.',
    faults: [{ part: 'F{S}.balljoint', faultMode: 'play', defects: ['play', 'torn'], health: 12 }],
    required: [{ type: 'replace', parts: ['F{S}.balljoint'], label: 'Reemplazar rótula de bandeja {LADO}', weight: 14 }],
  },
  {
    id: 'SU-SHOCK', complaint: 'El auto rebota y se mueve mucho en curvas', title: 'Amortiguador reventado', system: 'Suspensión', archs: ALL, focus: 'wheel', difficulty: 2,
    hours: 1.6, minutes: 15, budget: [100000, 220000], side: 'any',
    stories: ['El auto quedó como bote: después de un lomo de toro rebota varias veces y en las curvas se inclina harto.'],
    symptoms: ['Rebote después de baches', 'Inclinación excesiva en curvas', 'Aceite en el cuerpo del amortiguador'],
    rootCause: 'El amortiguador {EJE} {LADO} perdió el aceite por el retén del vástago (reventado). Se reemplaza; lo ideal es cambiar el par del eje.',
    faults: [{ part: '{A}{S}.shock', faultMode: 'leak', defects: ['oilLeak'], health: 10 }],
    required: [{ type: 'replace', parts: ['{A}{S}.shock'], label: 'Reemplazar amortiguador {EJE} {LADO} reventado', weight: 14 }],
    acceptable: ['{A}{O}.shock'],
  },

  // =================================================================
  // ELÉCTRICO: CARGA Y ARRANQUE
  // =================================================================
  {
    id: 'EL-BATT', complaint: 'Le cuesta partir en las mañanas', title: 'Batería agotada (placas sulfatadas)', system: 'Eléctrico', archs: ALL, focus: 'engine', difficulty: 1, group: 'charging',
    hours: 0.6, minutes: 8, budget: [80000, 160000],
    stories: ['En las mañanas heladas el motor gira lento, lento, y a veces no parte. Ya me lo han tenido que empujar dos veces.', 'La batería tiene como 5 años. Cuesta que parta y las luces se ven débiles con el motor apagado.'],
    symptoms: ['Arranque lento (motor de partida gira despacio)', 'Luces débiles con motor apagado'],
    history: ['Batería original, ~5 años de uso'],
    rootCause: 'La batería está agotada por sulfatación interna de placas: en reposo marca bajo 12,2 V y al dar arranque cae bajo 9,6 V. El alternador carga bien. Se reemplaza la batería.',
    faults: [{ part: 'ENG.battery', faultMode: 'discharged', defects: ['swollen'], health: 15 }],
    engine: { batterySoc: 30 },
    required: [{ type: 'replace', parts: ['ENG.battery'], label: 'Reemplazar batería agotada', weight: 14 }],
  },
  {
    id: 'EL-TERM', complaint: 'A veces no da arranque, solo hace clic', title: 'Bornes de batería sulfatados', system: 'Eléctrico', archs: ALL, focus: 'engine', difficulty: 2, group: 'charging',
    hours: 0.5, minutes: 8, budget: [20000, 60000],
    stories: ['Hay días que giro la llave y solo hace "tac" o gira lentito. Moviendo los cables de la batería a veces parte.'],
    symptoms: ['Arranque intermitente / lento', 'Polvo blanco-verdoso en la batería'],
    rootCause: 'Los bornes y abrazaderas de la batería están sulfatados: la resistencia de contacto provoca una caída de tensión alta al dar arranque. La batería está buena. Se limpian con limpiacontactos y se aprietan (no hay que cambiar batería).',
    faults: [{ part: 'ENG.battTerm', faultMode: 'sulfated', defects: ['sulfated'], health: 20 }],
    required: [{ type: 'repair', parts: ['ENG.battTerm'], label: 'Limpiar y apretar bornes de batería', weight: 14 }],
  },
  {
    id: 'EL-ALT', complaint: 'Se prende la luz de la batería andando', title: 'Alternador sin carga (regulador / diodos)', system: 'Eléctrico', archs: ALL, focus: 'engine', difficulty: 2, group: 'charging',
    hours: 1.5, minutes: 15, budget: [160000, 280000],
    stories: ['Andando se me prendió la luz de la batería en el tablero y después de un rato las luces se ponen débiles.', 'Me quedé botado: el auto se apagó en la carretera y la luz de la batería estaba prendida desde la mañana.'],
    symptoms: ['Testigo de carga encendido con motor en marcha', 'Batería se descarga andando'],
    rootCause: 'El alternador no carga: con motor en marcha la tensión en B+ queda en ~12,1 V (debería estar en 13,8–14,6 V). Falla de regulador / diodos. La batería solo está descargada. Se reemplaza el alternador.',
    faults: [{ part: 'ENG.alternator', faultMode: 'weak', defects: [], health: 10 }],
    engine: { batterySoc: 55 },
    required: [{ type: 'replace', parts: ['ENG.alternator'], label: 'Reemplazar alternador sin carga', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'EL-STARTER', complaint: 'Gira la llave y solo suena un clic', title: 'Motor de partida con falla (solenoide / carbones)', system: 'Eléctrico', archs: ALL, focus: 'engine', difficulty: 2, group: 'noStart',
    hours: 1.8, minutes: 15, budget: [130000, 250000],
    stories: ['Giro la llave y suena un "clic" fuerte abajo, pero el motor no gira. Las luces del tablero prenden bien.'],
    symptoms: ['Clic al dar arranque, el motor no gira', 'Tablero y luces normales'],
    rootCause: 'El motor de partida está dañado: llega tensión al terminal 50 al dar arranque, pero el solenoide no cierra el contacto principal (carbones / platinos quemados). La batería está bien. Se reemplaza el motor de partida.',
    faults: [{ part: 'ENG.starter', faultMode: 'worn', defects: ['burnt'], health: 8 }],
    required: [{ type: 'replace', parts: ['ENG.starter'], label: 'Reemplazar motor de partida', weight: 14 }],
  },
  {
    id: 'EL-FUSE-PUMP', complaint: 'Da arranque pero no parte (de un día para otro)', title: 'Fusible de la bomba de combustible quemado', system: 'Eléctrico', archs: GAS, focus: 'engine', difficulty: 2, group: 'noStart',
    hours: 0.8, minutes: 12, budget: [30000, 80000],
    stories: ['Ayer andaba perfecto y hoy en la mañana da arranque pero no parte. No se escucha el zumbido de la bomba al dar contacto.'],
    symptoms: ['Da arranque pero no parte', 'Sin zumbido de la bomba al dar contacto'],
    rootCause: 'El fusible F18 de la bomba de combustible está quemado: no hay alimentación a la bomba ni presión en el riel. Se reemplaza el fusible (repuesto de bajo costo, no la bomba).',
    faults: [{ part: 'ENG.fusePump', faultMode: 'blown', defects: ['burnt'], health: 0 }],
    required: [{ type: 'replace', parts: ['ENG.fusePump'], label: 'Reemplazar fusible F18 de la bomba', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'EL-RELAY-PUMP', complaint: 'No parte, pero el tablero prende normal', title: 'Relé de la bomba de combustible pegado', system: 'Eléctrico', archs: GAS, focus: 'engine', difficulty: 3, group: 'noStart',
    hours: 0.9, minutes: 14, budget: [30000, 90000],
    stories: ['Da arranque, gira bien, pero no prende. Le dimos unos golpecitos a la caja de fusibles y una vez partió.'],
    symptoms: ['Da arranque pero no parte', 'Sin presión de combustible', 'Sin clic del relé al dar contacto'],
    rootCause: 'El relé de la bomba (R4) tiene los contactos pegados/quemados: la bobina mide bien, pero no conmuta y no sale tensión por el pin 87. El fusible y la bomba están buenos. Se reemplaza el relé.',
    faults: [{ part: 'ENG.relayPump', faultMode: 'stuck', defects: ['burnt'], health: 5 }],
    required: [{ type: 'replace', parts: ['ENG.relayPump'], label: 'Reemplazar relé de la bomba de combustible', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'EL-FUSE-EFI', complaint: 'No parte y el escáner no se conecta', title: 'Fusible EFI / ECU quemado', system: 'Eléctrico', archs: ALL, focus: 'engine', difficulty: 2, group: 'noStart',
    hours: 0.8, minutes: 12, budget: [30000, 80000],
    stories: ['El auto no parte y en el otro taller me dijeron que el escáner ni siquiera se conecta. Pensaron que era el computador.'],
    symptoms: ['Da arranque pero no parte', 'Escáner sin comunicación con la ECU'],
    rootCause: 'El fusible F1 de la ECU / EFI está quemado: la ECU no recibe alimentación, no hay comunicación con el escáner ni comando de inyección. La ECU está buena: cambiarla sería un error carísimo. Se reemplaza el fusible.',
    faults: [{ part: 'ENG.fuseMain', faultMode: 'blown', defects: ['burnt'], health: 0 }],
    required: [{ type: 'replace', parts: ['ENG.fuseMain'], label: 'Reemplazar fusible F1 de la ECU', weight: 14 }],
  },
  {
    id: 'EL-HARNESS', complaint: 'Se apaga andando y después no parte', title: 'Cable de señal CKP cortado en el ramal', system: 'Sensores', archs: ALL, focus: 'engine', difficulty: 3, group: 'noStart',
    hours: 1.5, minutes: 18, budget: [40000, 110000],
    stories: ['Venía andando, se apagó de golpe y ahora da arranque pero no parte. El tacómetro no se mueve cuando le doy arranque.'],
    symptoms: ['Da arranque pero no parte', 'Tacómetro sin movimiento al dar arranque', 'Check engine encendido'],
    history: ['Hace 2 meses: cambio de embrague (se desmontó la caja)'],
    rootCause: 'El cable de señal del CKP está cortado por roce contra el block (quedó mal sujeto tras el cambio de embrague). El sensor está bueno. Se empalma y aísla con huincha aisladora, con la batería desconectada: no hay que cambiar el sensor.',
    faults: [{ part: 'ENG.ckpHarness', faultMode: 'chafed', defects: ['chafed'], health: 5 }],
    required: [{ type: 'repair', parts: ['ENG.ckpHarness'], label: 'Reparar el ramal CKP (empalme + huincha aisladora)', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'EL-CONN', complaint: 'Se apaga cuando llueve y cuesta que parta', title: 'Enchufe del CKP sulfatado', system: 'Sensores', archs: ALL, focus: 'engine', difficulty: 3, group: 'noStart',
    hours: 1, minutes: 15, budget: [30000, 90000],
    stories: ['Los días de lluvia se me apaga en los semáforos y después no quiere partir. Cuando se seca parte de nuevo.'],
    symptoms: ['No parte con humedad', 'Tacómetro sin movimiento al dar arranque'],
    rootCause: 'Los terminales del enchufe del CKP están sulfatados por humedad: la resistencia de contacto corta la señal. El sensor y el ramal están buenos. Se limpian con limpiacontactos y se ajustan las hembras.',
    faults: [{ part: 'ENG.ckpConn', faultMode: 'sulfated', defects: ['sulfated'], health: 20 }],
    required: [{ type: 'repair', parts: ['ENG.ckpConn'], label: 'Limpiar terminales del enchufe CKP', weight: 14 }],
    needsScan: true,
  },

  // =================================================================
  // ENCENDIDO
  // =================================================================
  {
    id: 'IG-COP', complaint: 'Tironea y tiembla en ralentí', title: 'Bobina COP quemada', system: 'Encendido', archs: COP, focus: 'engine', difficulty: 2, group: 'misfire',
    hours: 0.9, minutes: 12, budget: [60000, 140000],
    stories: ['El motor tiembla en ralentí, tironea al acelerar y la luz del check pestañea en las subidas.', 'Se siente como si le faltara un cilindro, vibra entero el auto en los semáforos.'],
    symptoms: ['Ralentí inestable', 'Tirones al acelerar', 'Check engine parpadeando'],
    rootCause: 'La bobina COP del cilindro {N} tiene el secundario cortado: no hay chispa en ese cilindro (P030{N} + P035{N}). Se reemplaza solo esa bobina; las bujías están en buen estado.',
    faults: [{ part: 'ENG.coil{N}', faultMode: 'open', defects: ['carbonTrack'], health: 5 }],
    required: [{ type: 'replace', parts: ['ENG.coil{N}'], label: 'Reemplazar bobina COP del cilindro {N}', weight: 14 }],
    acceptable: ['ENG.plug{N}'],
    needsScan: true,
  },
  {
    id: 'IG-COILPACK', complaint: 'Tironea fuerte y pierde fuerza', title: 'Paquete de bobinas con falla (cilindros 1 y 4)', system: 'Encendido', archs: ['CITY_14'], focus: 'engine', difficulty: 2, group: 'misfire',
    hours: 1, minutes: 13, budget: [80000, 150000],
    stories: ['El auto se quedó sin fuerza, tironea en las subidas y tiembla mucho parado.'],
    symptoms: ['Falla de encendido en dos cilindros', 'Pérdida de potencia', 'Check engine parpadeando'],
    rootCause: 'El paquete de bobinas (chispa perdida) tiene abierto el secundario de las torres 1–4: fallan los cilindros 1 y 4 a la vez. Se reemplaza el paquete de bobinas.',
    faults: [{ part: 'ENG.coilpack', faultMode: 'open', defects: ['carbonTrack'], health: 5 }],
    required: [{ type: 'replace', parts: ['ENG.coilpack'], label: 'Reemplazar paquete de bobinas', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'IG-PLUG', complaint: 'Falla en frío y tironea', title: 'Bujía aislada (aislador fisurado)', system: 'Encendido', archs: GAS, focus: 'engine', difficulty: 2, group: 'misfire',
    hours: 0.8, minutes: 12, budget: [30000, 90000],
    stories: ['En las mañanas el motor tiembla y tironea, después se le pasa un poco pero sigue raro.'],
    symptoms: ['Falla de encendido en un cilindro', 'Ralentí inestable'],
    rootCause: 'La bujía del cilindro {N} tiene el aislador cerámico fisurado con huella de carbón: la chispa se va a masa. La bobina está buena. Se reemplaza la bujía (idealmente el juego).',
    faults: [{ part: 'ENG.plug{N}', faultMode: 'cracked', defects: ['cracked', 'carbonTrack'], health: 5 }],
    required: [{ type: 'replace', parts: ['ENG.plug{N}'], label: 'Reemplazar bujía del cilindro {N}', weight: 14 }],
    acceptable: ['ENG.plug1', 'ENG.plug2', 'ENG.plug3', 'ENG.plug4'],
    needsScan: true,
  },
  {
    id: 'IG-PLUGS-ALL', complaint: 'Consume mucha bencina y le cuesta partir', title: 'Bujías carbonizadas y gastadas', system: 'Encendido', archs: GAS, focus: 'engine', difficulty: 1, group: 'misfire',
    hours: 0.8, minutes: 11, budget: [40000, 100000],
    stories: ['El auto está gastando mucha bencina, le cuesta partir y se siente sin fuerza. Nunca le he cambiado las bujías.'],
    symptoms: ['Arranque difícil', 'Consumo elevado', 'Aceleración pobre'],
    history: ['Sin registro de cambio de bujías desde los 40.000 km'],
    rootCause: 'Las 4 bujías están carbonizadas y con el electrodo gastado (luz muy grande): chispa débil, arranque difícil y mala combustión. Se reemplaza el juego completo.',
    faults: [
      { part: 'ENG.plug1', faultMode: 'carbon', defects: ['carbon', 'worn'], health: 20 },
      { part: 'ENG.plug2', faultMode: 'carbon', defects: ['carbon', 'worn'], health: 20 },
      { part: 'ENG.plug3', faultMode: 'carbon', defects: ['carbon', 'worn'], health: 20 },
      { part: 'ENG.plug4', faultMode: 'carbon', defects: ['carbon', 'worn'], health: 20 },
    ],
    required: [{ type: 'replace', parts: ['ENG.plug1', 'ENG.plug2', 'ENG.plug3', 'ENG.plug4'], label: 'Reemplazar el juego de 4 bujías', weight: 14 }],
  },

  // =================================================================
  // INYECCIÓN Y SENSORES
  // =================================================================
  {
    id: 'IN-CKP', complaint: 'Da arranque pero no parte', title: 'Sensor CKP sin señal', system: 'Sensores', archs: ALL, focus: 'engine', difficulty: 3, group: 'noStart',
    hours: 1.2, minutes: 16, budget: [60000, 140000],
    stories: ['Esta mañana el auto no quiso partir: da arranque normal pero no prende. Tiene bencina, le eché un bidón por si acaso.'],
    symptoms: ['Da arranque pero no parte', 'Tacómetro sin movimiento al dar arranque', 'Check engine encendido'],
    rootCause: 'El sensor CKP está abierto internamente: no entrega señal de RPM y la ECU no comanda inyección ni encendido. Enchufe y ramal están buenos. Se reemplaza el sensor.',
    faults: [{ part: 'ENG.ckp', faultMode: 'open', defects: [], health: 0 }],
    required: [{ type: 'replace', parts: ['ENG.ckp'], label: 'Reemplazar sensor CKP', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'IN-CMP', complaint: 'Demora mucho en partir', title: 'Sensor CMP con falla', system: 'Sensores', archs: ALL, focus: 'engine', difficulty: 2,
    hours: 1, minutes: 13, budget: [50000, 120000],
    stories: ['Tengo que darle arranque como cinco segundos para que prenda. Después anda normal.'],
    symptoms: ['Arranque prolongado', 'Check engine encendido'],
    rootCause: 'El sensor CMP no entrega señal: la ECU no reconoce la fase del cilindro 1 y debe sincronizar por descarte (arranque largo). Se reemplaza el sensor CMP.',
    faults: [{ part: 'ENG.cmp', faultMode: 'open', defects: [], health: 0 }],
    required: [{ type: 'replace', parts: ['ENG.cmp'], label: 'Reemplazar sensor CMP', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'IN-MAF', complaint: 'Se ahoga al acelerar y gasta mucho', title: 'Sensor MAF contaminado', system: 'Sensores', archs: GAS, focus: 'engine', difficulty: 2, group: 'fuelSupply',
    hours: 0.8, minutes: 12, budget: [30000, 90000],
    stories: ['Cuando acelero de golpe el auto se ahoga, como que se queda pensando y después agarra. Además está gastando más.'],
    symptoms: ['Titubeo al acelerar', 'Mezcla pobre', 'Check engine encendido'],
    history: ['Filtro de aire de alto flujo aceitado instalado por el dueño'],
    rootCause: 'El hilo caliente del MAF está contaminado con aceite del filtro de alto flujo: mide menos aire del real y la mezcla queda pobre (P0101 / P0171). Se limpia con limpiacontactos: no hace falta cambiar el sensor.',
    faults: [{ part: 'ENG.maf', faultMode: 'contaminated', defects: ['dirty'], health: 30 }],
    required: [{ type: 'repair', parts: ['ENG.maf'], label: 'Limpiar el sensor MAF con limpiacontactos', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'IN-O2', complaint: 'Check encendido y consumo alto', title: 'Sonda lambda lenta (envejecida)', system: 'Sensores', archs: GAS, focus: 'engine', difficulty: 3,
    hours: 1, minutes: 14, budget: [60000, 130000],
    stories: ['Se me prendió el check y el auto está gastando más. Por lo demás anda bien.'],
    symptoms: ['Check engine encendido', 'Consumo elevado'],
    rootCause: 'La sonda lambda B1S1 responde lento: su señal casi no oscila entre 0,1 y 0,9 V (queda pegada cerca de 0,45 V). Se reemplaza la sonda.',
    faults: [{ part: 'ENG.o2', faultMode: 'stuck', defects: ['carbon'], health: 15 }],
    required: [{ type: 'replace', parts: ['ENG.o2'], label: 'Reemplazar sonda lambda', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'IN-PUMP', complaint: 'Se queda sin fuerza en las subidas', title: 'Bomba de combustible con baja presión', system: 'Inyección', archs: GAS, focus: 'engine', difficulty: 3, group: 'fuelSupply',
    hours: 2, minutes: 18, budget: [120000, 220000],
    stories: ['En la carretera, subiendo, el auto se queda sin fuerza y tironea. Abajo anda más o menos normal.'],
    symptoms: ['Falta de potencia en carga', 'Tirones a alta velocidad', 'Arranque algo lento'],
    rootCause: 'La bomba de combustible está desgastada: entrega presión bajo la especificación (≈ 2,1 bar) y la mezcla se empobrece en carga. Alimentación eléctrica OK. Se reemplaza el módulo de bomba.',
    faults: [{ part: 'ENG.fuelPump', faultMode: 'weak', defects: [], health: 20 }],
    required: [{ type: 'replace', parts: ['ENG.fuelPump'], label: 'Reemplazar bomba de combustible', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'IN-INJ-CLOG', complaint: 'Tiembla en ralentí, sin luces raras', title: 'Inyector tapado', system: 'Inyección', archs: GAS, focus: 'engine', difficulty: 3, group: 'misfire',
    hours: 1.3, minutes: 16, budget: [80000, 160000],
    stories: ['El motor está temblando en ralentí. Le cambié las bujías hace poco y sigue igual.'],
    symptoms: ['Ralentí inestable', 'Falla en un cilindro'],
    history: ['Hace 1 mes: cambio de bujías en otro taller'],
    rootCause: 'El inyector del cilindro {N} está tapado: eléctricamente mide bien y recibe pulso, pero casi no entrega combustible (el balance de cilindros lo delata). Se reemplaza el inyector.',
    faults: [{ part: 'ENG.inj{N}', faultMode: 'clogged', defects: [], health: 15 }],
    required: [{ type: 'replace', parts: ['ENG.inj{N}'], label: 'Reemplazar inyector del cilindro {N}', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'IN-INJ-OPEN', complaint: 'Le falta un cilindro', title: 'Inyector con bobina cortada', system: 'Inyección', archs: ALL, focus: 'engine', difficulty: 2, group: 'misfire',
    hours: 1.3, minutes: 15, budget: [80000, 420000],
    stories: ['El motor suena raro, como desparejo, y vibra harto en los semáforos. Se prendió el check.'],
    symptoms: ['Falla en un cilindro', 'Check engine encendido'],
    rootCause: 'La bobina del inyector del cilindro {N} está cortada (OL en el multímetro, sin pulso en el osciloscopio). Se reemplaza el inyector.',
    faults: [{ part: 'ENG.inj{N}', faultMode: 'open', defects: [], health: 0 }],
    required: [{ type: 'replace', parts: ['ENG.inj{N}'], label: 'Reemplazar inyector del cilindro {N}', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'IN-THROTTLE', complaint: 'Se apaga al soltar el acelerador', title: 'Cuerpo de aceleración sucio', system: 'Inyección', archs: GAS, focus: 'engine', difficulty: 2,
    hours: 0.8, minutes: 12, budget: [25000, 80000],
    stories: ['Cuando llego a un semáforo y suelto el acelerador, las RPM se caen y a veces se apaga.'],
    symptoms: ['Ralentí bajo e inestable', 'Se apaga al detenerse'],
    rootCause: 'El cuerpo de aceleración tiene carbonilla acumulada en la mariposa: el paso de aire en ralentí es insuficiente (P0506). Se limpia con limpiacontactos; no se cambia la pieza.',
    faults: [{ part: 'ENG.throttle', faultMode: 'clogged', defects: ['carbon', 'dirty'], health: 30 }],
    required: [{ type: 'repair', parts: ['ENG.throttle'], label: 'Limpiar el cuerpo de aceleración', weight: 14 }],
    needsScan: true,
  },

  // =================================================================
  // MOTOR
  // =================================================================
  {
    id: 'MO-COMP', complaint: 'Tiembla siempre y bota humo', title: 'Baja compresión en un cilindro', system: 'Motor', archs: ALL, focus: 'engine', difficulty: 3, group: 'misfire',
    hours: 1.2, minutes: 18, budget: [40000, 100000],
    stories: ['El motor tiembla parejo todo el rato, ya le cambiaron bujías y bobina en otro lado y sigue igual. A veces bota humo azul.'],
    symptoms: ['Falla en un cilindro', 'Humo azulado', 'Consumo de aceite'],
    history: ['Otro taller cambió bujías y bobina sin resultado'],
    rootCause: 'El cilindro {N} tiene baja compresión (anillos / válvula): la falla es mecánica. No sirve cambiar bobinas ni inyectores. El diagnóstico correcto es medir compresión en los 4 cilindros y derivar a rectificación de culata.',
    faults: [{ part: 'ENG.cyl{N}', faultMode: 'worn', defects: [], health: 20 }],
    required: [{ type: 'diagnose', parts: ['ENG.cyl{N}'], label: 'Medir compresión y confirmar el cilindro {N} con baja compresión', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'MO-OIL', complaint: 'Parpadea la luz del aceite en ralentí', title: 'Nivel de aceite bajo el mínimo', system: 'Motor', archs: ALL, focus: 'engine', difficulty: 1,
    hours: 0.3, minutes: 6, budget: [20000, 60000],
    stories: ['Cuando el motor está caliente y paro en un semáforo, pestañea la luz del aceite.'],
    symptoms: ['Testigo de aceite parpadea en ralentí caliente'],
    rootCause: 'El nivel de aceite está bajo el mínimo de la varilla: en ralentí caliente la presión cae y parpadea el testigo. Se rellena con el aceite especificado hasta entre MIN y MAX y se revisa si hay consumo o fuga.',
    faults: [],
    engine: { oilPct: 12 },
    required: [{ type: 'oil', label: 'Rellenar aceite de motor hasta entre MIN y MAX', weight: 12 }],
  },

  // =================================================================
  // DIÉSEL COMMON RAIL
  // =================================================================
  {
    id: 'DI-GLOW', complaint: 'Le cuesta partir en las mañanas frías y bota humo blanco', title: 'Bujías incandescentes quemadas', system: 'Diésel', archs: DIESEL, focus: 'engine', difficulty: 2,
    hours: 1.2, minutes: 16, budget: [60000, 140000],
    stories: ['En las mañanas heladas le cuesta mucho partir y bota humo blanco hasta que se calienta.'],
    symptoms: ['Arranque difícil en frío', 'Humo blanco al partir', 'Testigo de precalentamiento normal'],
    rootCause: 'Las bujías incandescentes de los cilindros {N} y {M} están cortadas (OL): esos cilindros no encienden en frío. Se reemplazan (idealmente el juego).',
    faults: [
      { part: 'ENG.glow{N}', faultMode: 'open', defects: ['burnt'], health: 0 },
      { part: 'ENG.glow{M}', faultMode: 'open', defects: ['burnt'], health: 0 },
    ],
    required: [{ type: 'replace', parts: ['ENG.glow{N}', 'ENG.glow{M}'], label: 'Reemplazar bujías incandescentes {N} y {M}', weight: 14 }],
    acceptable: ['ENG.glow1', 'ENG.glow2', 'ENG.glow3', 'ENG.glow4'],
    needsScan: true,
  },
  {
    id: 'DI-FILTER', complaint: 'Pierde fuerza y entra en modo emergencia', title: 'Filtro de petróleo tapado', system: 'Diésel', archs: DIESEL, focus: 'engine', difficulty: 2, group: 'fuelSupply',
    hours: 1, minutes: 15, budget: [50000, 110000],
    stories: ['En las subidas la camioneta se queda sin fuerza, se prende el check y después de apagarla vuelve a andar bien un rato.'],
    symptoms: ['Pérdida de potencia', 'Modo emergencia', 'Check engine encendido'],
    history: ['Filtro de petróleo sin cambio hace 40.000 km'],
    rootCause: 'El filtro de petróleo está saturado: la depresión antes de la bomba es excesiva y la presión real del riel no alcanza la deseada (P0087). Se reemplaza el filtro y se ceba el circuito de baja con el bombín.',
    faults: [{ part: 'ENG.fuelFilter', faultMode: 'clogged', defects: ['clogged'], health: 10 }],
    required: [
      { type: 'replace', parts: ['ENG.fuelFilter'], label: 'Reemplazar filtro de petróleo', weight: 10 },
      { type: 'prime', label: 'Cebar el circuito de baja presión con el bombín', weight: 6 },
    ],
    needsScan: true,
  },
  {
    id: 'DI-SCV', complaint: 'Tironea y se apaga a veces', title: 'Válvula SCV con falla', system: 'Diésel', archs: DIESEL, focus: 'engine', difficulty: 3, group: 'fuelSupply',
    hours: 1.8, minutes: 18, budget: [150000, 260000],
    stories: ['La camioneta tironea al acelerar, a veces se apaga sola y cuesta que vuelva a partir.'],
    symptoms: ['Tirones', 'Presión de riel baja', 'Modo emergencia'],
    rootCause: 'La bobina de la válvula SCV está cortada: la bomba de alta no regula el caudal y la presión de riel cae (P0251 / P0087). Se reemplaza la SCV.',
    faults: [{ part: 'ENG.scv', faultMode: 'open', defects: [], health: 5 }],
    required: [{ type: 'replace', parts: ['ENG.scv'], label: 'Reemplazar válvula SCV', weight: 14 }],
    needsScan: true,
  },
  {
    id: 'DI-RPS', complaint: 'Se queda sin fuerza sin motivo', title: 'Sensor de presión de riel errático', system: 'Diésel', archs: DIESEL, focus: 'engine', difficulty: 3, group: 'fuelSupply',
    hours: 1.5, minutes: 17, budget: [170000, 280000],
    stories: ['De repente la camioneta se queda sin fuerza, como si le cortaran el acelerador, y después vuelve.'],
    symptoms: ['Corte de potencia intermitente', 'Check engine encendido'],
    rootCause: 'El sensor de presión de riel entrega una señal errática con picos: la ECU desconfía de la lectura y limita la potencia (P0191). Se reemplaza el sensor RPS.',
    faults: [{ part: 'ENG.rps', faultMode: 'erratic', defects: [], health: 10 }],
    required: [{ type: 'replace', parts: ['ENG.rps'], label: 'Reemplazar sensor de presión de riel', weight: 14 }],
    needsScan: true,
  },
];

export const FAULT_MAP: Record<string, FaultDef> = Object.fromEntries(FAULTS.map((f) => [f.id, f]));

export const SYSTEM_FILTERS: { id: string; label: string; systems: FaultSystem[] }[] = [
  { id: 'any', label: 'Cualquier sistema', systems: [] },
  { id: 'brakes', label: 'Frenos', systems: ['Frenos'] },
  { id: 'chassis', label: 'Tren delantero y suspensión', systems: ['Tren delantero', 'Suspensión'] },
  { id: 'electric', label: 'Eléctrico (carga, arranque, fusibles)', systems: ['Eléctrico'] },
  { id: 'engine', label: 'Encendido, inyección y sensores', systems: ['Encendido', 'Inyección', 'Sensores', 'Motor'] },
  { id: 'diesel', label: 'Diésel Common Rail', systems: ['Diésel'] },
];
